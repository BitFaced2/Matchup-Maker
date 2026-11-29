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

    def load(self, batch_id):
        return json.loads(self._path(batch_id).read_text(encoding='utf-8'))

    def save(self, data):
        if not isinstance(data, dict) or data.get('version') != 1:
            raise ValueError('Unsupported batch format')
        path = self._path(data.get('id'))
        if not isinstance(data.get('name'), str) or not 1 <= len(data['name'].strip()) <= 120:
            raise ValueError('Enter a batch name (up to 120 characters)')
        games = data.get('games')
        if not isinstance(games, list) or len(games) > 200:
            raise ValueError('A batch can contain up to 200 games')
        ids = set()
        for game in games:
            if not isinstance(game, dict):
                raise ValueError('Invalid saved matchup')
            self._path(game.get('id'))
            if game['id'] in ids or not isinstance(game.get('snapshot'), dict):
                raise ValueError('Invalid saved matchup')
            ids.add(game['id'])
        raw = json.dumps(data, allow_nan=False, ensure_ascii=False)
        if len(raw.encode('utf-8')) > 256_000_000:
            raise ValueError('Batch is too large; use smaller logo files or fewer games')
        with self.lock:
            self.root.mkdir(parents=True, exist_ok=True)
            temporary = path.with_suffix('.tmp')
            temporary.write_text(raw, encoding='utf-8')
            temporary.replace(path)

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
