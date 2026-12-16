"""Durable matchup batches and exports restricted to a user-selected directory."""
import base64
import json
from pathlib import Path
import re
import threading
import uuid


class BatchStore:
    def __init__(self, root):
        self.root = Path(root)
        self.lock = threading.Lock()
        self.exports = {}
        self._active_id = None
        self._encoded_games = {}

    def _path(self, batch_id):
        if not isinstance(batch_id, str) or not re.fullmatch(r'[a-f0-9-]{36}', batch_id):
            raise ValueError('Invalid batch ID')
        return self.root / (batch_id + '.json')

    def list(self):
        result = []
        for path in self.root.glob('*.json'):
            try:
                data = json.loads(path.read_text(encoding='utf-8'))
                result.append({'id': data['id'], 'name': data['name'], 'count': len(data['games']), 'updated': data.get('updated', '')})
            except (OSError, ValueError, KeyError, TypeError):
                continue
        return sorted(result, key=lambda b: b['updated'], reverse=True)

    @staticmethod
    def _encode(value):
        return json.dumps(value, allow_nan=False, ensure_ascii=False).encode('utf-8')

    def load(self, batch_id):
        with self.lock:
            data = json.loads(self._path(batch_id).read_text(encoding='utf-8'))
            self._encoded_games = {game['id']: self._encode(game) for game in data['games']}
            self._active_id = batch_id
            return data

    def delete(self, batch_id):
        with self.lock:
            self._path(batch_id).unlink()
            if batch_id == self._active_id:
                self._active_id = None
                self._encoded_games = {}

    def save(self, data):
        with self.lock:
            self._save(data, {})

    def save_changes(self, data):
        # References only resolve against the last successful load/save of this batch.
        with self.lock:
            if not isinstance(data, dict) or self._active_id != data.get('id'):
                raise ValueError('Reopen the batch before saving changes')
            self._save(data, self._encoded_games)

    def _save(self, data, previous):
        if not isinstance(data, dict) or data.get('version') != 1:
            raise ValueError('Unsupported batch format')
        path = self._path(data.get('id'))
        if not isinstance(data.get('name'), str) or not 1 <= len(data['name'].strip()) <= 120:
            raise ValueError('Enter a batch name (up to 120 characters)')
        games = data.get('games')
        if not isinstance(games, list) or len(games) > 200:
            raise ValueError('A batch can contain up to 200 games')
        # Keep a self-contained v1 file. Stream the already serialized games so a
        # single edit does not require copying every image into another JSON string.
        encoded = {}
        for game in games:
            if isinstance(game, str) and game in previous:
                key, raw = game, previous[game]
            elif isinstance(game, dict) and isinstance(game.get('snapshot'), dict):
                key = game.get('id')
                self._path(key)
                raw = self._encode(game)
            else:
                raise ValueError('Invalid saved matchup')
            if key in encoded:
                raise ValueError('Duplicate matchup ID')
            encoded[key] = raw
        header = self._encode({k:v for k,v in data.items() if k != 'games'})[:-1] + b', "games": ['
        size = len(header) + sum(map(len, encoded.values())) + max(0, len(encoded)-1) + 2
        if size > 256_000_000:
            raise ValueError('Batch is too large; use smaller logo files or fewer games')
        self.root.mkdir(parents=True, exist_ok=True)
        temporary = path.with_suffix('.tmp')
        with temporary.open('wb') as stream:
            stream.write(header)
            for index, raw in enumerate(encoded.values()):
                if index:
                    stream.write(b',')
                stream.write(raw)
            stream.write(b']}')
        temporary.replace(path)
        self._active_id = data['id']
        self._encoded_games = encoded

    def begin_export(self, directory, name):
        """Directory comes only from the native folder picker."""
        safe = re.sub(r'[^a-zA-Z0-9 ()_-]', '', str(name))
        prefix = re.sub(r'\s+', ' ', safe)[:70].strip() or 'Matchups'
        if re.fullmatch(r'(?i:CON|PRN|AUX|NUL|COM[0-9]|LPT[0-9])', prefix):
            prefix = 'Matchups - ' + prefix
        parent = Path(directory).resolve()
        with self.lock:
            for number in range(1000):
                target = parent / (prefix + (f' ({number+1})' if number else ''))
                try:
                    target.mkdir()
                    break
                except FileExistsError:
                    continue
            else:
                raise ValueError('Could not create an export folder')
            token = str(uuid.uuid4())
            self.exports[token] = target
        return {'token': token, 'path': str(target)}

    def write_export(self, token, name, encoded):
        if not isinstance(name, str) or not re.fullmatch(r'[a-zA-Z0-9][a-zA-Z0-9 ()_-]{0,189}\.(png|jpg|gtzip|psd)', name):
            raise ValueError('Invalid export filename')
        if not isinstance(encoded, str) or len(encoded) > 200_000_000:
            raise ValueError('Export file is too large')
        data = base64.b64decode(encoded, validate=True)
        with self.lock:
            folder = self.exports.get(token)
            if folder is None:
                raise ValueError('Export session has ended')
            format_folder = folder / name.rsplit('.', 1)[1].upper()
            format_folder.mkdir(exist_ok=True)
            # A replaced format directory must not redirect writes outside this export.
            if format_folder.resolve().parent != folder:
                raise ValueError('Invalid export folder')
            path = format_folder / name
            # Never overwrite another export, even if a caller repeats a filename.
            with path.open('xb') as stream:
                stream.write(data)
        return len(data)

    def end_export(self, token):
        with self.lock:
            self.exports.pop(token, None)
