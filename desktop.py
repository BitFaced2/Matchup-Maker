"""Windows desktop shell; assets and Python are bundled for end users."""
import base64
import ctypes
from functools import partial
from http.server import ThreadingHTTPServer
import json
import logging
import math
import os
from pathlib import Path
import re
import subprocess
import threading
import updates

from launch import Handler, ROOT
from batch_store import BatchStore

VERSION = '0.3.0'
APP_DATA = Path(os.environ.get('LOCALAPPDATA', Path.home())) / 'Matchup Maker'


class Preferences:
    """Expose bounded template/layout preferences, never arbitrary filesystem access."""
    def __init__(self):
        self.batches = BatchStore(APP_DATA / 'batches')
        self._update_lock = threading.Lock()
        self._offer = self._download = self._pending_install = None

    def check_for_updates(self):
        with self._update_lock:
            self._offer = self._download = None
            self._offer = updates.check(VERSION)
            return {'current': VERSION, 'available': self._offer.version if self._offer else None}

    def download_update(self):
        with self._update_lock:
            if not self._offer:
                raise ValueError('Check for updates first.')
            self._download = None
            self._download = self._offer.download(APP_DATA / 'updates')

    def install_update(self):
        import webview
        with self._update_lock:
            if not self._download:
                raise ValueError('Download the update first.')
            self._offer.verify(self._download)
            self._pending_install = (self._offer, self._download)
            try:
                webview.windows[0].destroy()
            except Exception:
                self._pending_install = None
                raise

    def list_batches(self):
        return self.batches.list()

    def load_batch(self, batch_id):
        return self.batches.load(batch_id)

    def delete_batch(self, batch_id):
        self.batches.delete(batch_id)

    def save_batch(self, data):
        self.batches.save(data)

    def save_batch_changes(self, data):
        self.batches.save_changes(data)

    @staticmethod
    def _validate_team(team):
        if (not isinstance(team, dict) or set(team) != {'id', 'name', 'primary_color', 'logo'}
                or not all(isinstance(v, str) for v in team.values())
                or not re.fullmatch(r'custom-[a-f0-9-]{36}', team['id'])
                or not 1 <= len(team['name'].strip()) <= 64
                or not re.fullmatch(r'#[a-fA-F0-9]{6}', team['primary_color'])
                or len(team['logo']) > 6_000_000 or not team['logo'].startswith('data:image/png;base64,')
                or not base64.b64decode(team['logo'].split(',', 1)[1], validate=True).startswith(b'\x89PNG\r\n\x1a\n')):
            raise ValueError('Invalid team name, color or logo')
        return team

    def list_teams(self):
        teams = []
        for path in (APP_DATA / 'teams').glob('*.json'):
            try:
                teams.append(self._validate_team(json.loads(path.read_text(encoding='utf-8'))))
            except (OSError, ValueError):
                logging.warning('Could not read team %s', path.name)
        return teams

    def add_team(self, team):
        self._validate_team(team)
        path = APP_DATA / 'teams' / (team['id'] + '.json')
        with preferences_lock:
            if path.exists() or any(t['name'].casefold() == team['name'].casefold() for t in self.list_teams()):
                raise ValueError('This team already exists')
            path.parent.mkdir(parents=True, exist_ok=True)
            temporary = path.with_suffix('.tmp')
            temporary.write_text(json.dumps(team), encoding='utf-8')
            temporary.replace(path)

    def begin_batch_export(self, name):
        import webview
        folders = webview.windows[0].create_file_dialog(webview.FileDialog.FOLDER)
        if not folders:
            return None
        return self.batches.begin_export(folders[0], name)

    def write_batch_export(self, token, name, encoded):
        return self.batches.write_export(token, name, encoded)

    def end_batch_export(self, token):
        self.batches.end_export(token)

    @staticmethod
    def validate_layout(layout):
        if not isinstance(layout, dict) or len(layout) > 2000:
            raise ValueError('Invalid layout')
        for key, offset in layout.items():
            if not isinstance(key, str) or not 1 <= len(key) < 240 or not isinstance(offset, list) or len(offset) != 2:
                raise ValueError('Invalid layout entry')
            for value, limit in zip(offset, (1920, 1080)):
                if isinstance(value, bool) or not isinstance(value, (int, float)) or not math.isfinite(value) or abs(value) > limit:
                    raise ValueError('Invalid layout offset')
        return layout

    def get_layout(self):
        try:
            return self.validate_layout(json.loads((APP_DATA / 'layouts.json').read_text(encoding='utf-8')))
        except (OSError, ValueError, TypeError):
            return {}

    def set_layout(self, layout):
        self.validate_layout(layout)
        with preferences_lock:
            temporary = APP_DATA / 'layouts.tmp'
            temporary.write_text(json.dumps(layout), encoding='utf-8')
            temporary.replace(APP_DATA / 'layouts.json')

    def get_template(self):
        try:
            return json.loads((APP_DATA / 'preferences.json').read_text(encoding='utf-8')).get('template', 'classic')
        except (OSError, ValueError, AttributeError):
            return 'classic'

    def set_template(self, template):
        if not isinstance(template, str) or not re.fullmatch(r'[a-z][a-z0-9-]{0,63}', template):
            raise ValueError('Invalid template')
        with preferences_lock:
            temporary = APP_DATA / 'preferences.tmp'
            temporary.write_text(json.dumps({'template': template}), encoding='utf-8')
            temporary.replace(APP_DATA / 'preferences.json')


preferences_lock = threading.Lock()


def acquire_instance():
    """Return a mutex, or focus the existing application and return None."""
    kernel = ctypes.windll.kernel32
    kernel.CreateMutexW.restype = ctypes.c_void_p
    handle = kernel.CreateMutexW(None, False, 'Local\\TMS.MatchupMaker.Desktop')
    if not handle:
        raise OSError('Could not create application mutex')
    if kernel.GetLastError() == 183:
        user = ctypes.windll.user32
        user.FindWindowW.restype = ctypes.c_void_p
        window = user.FindWindowW(None, 'Matchup Maker')
        if window:
            user.ShowWindow(ctypes.c_void_p(window), 9)
            user.SetForegroundWindow(ctypes.c_void_p(window))
        kernel.CloseHandle(ctypes.c_void_p(handle))
        return None
    return handle


def main():
    APP_DATA.mkdir(parents=True, exist_ok=True)
    logging.basicConfig(filename=str(APP_DATA / 'desktop.log'), level=logging.INFO,
                        format='%(asctime)s %(levelname)s %(message)s')
    mutex = acquire_instance()
    if mutex is None:
        return
    server = None
    try:
        import webview
        ctypes.windll.shell32.SetCurrentProcessExplicitAppUserModelID('TMS.MatchupMaker')
        # Own the server for the lifetime of this window; never reuse a stale preview.
        server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Handler, directory=str(ROOT / 'web')))
        server.daemon_threads = True
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        url = f'http://127.0.0.1:{server.server_port}/?desktop=1'
        webview.settings['ALLOW_DOWNLOADS'] = True
        webview.settings['ALLOW_FILE_URLS'] = False
        webview.settings['OPEN_DEVTOOLS_IN_DEBUG'] = False
        # Opt-in local debugging is useful for testing the actual packaged WebView2.
        debug_port = os.environ.get('MATCHUP_MAKER_DEBUG_PORT')
        if debug_port:
            webview.settings['REMOTE_DEBUGGING_PORT'] = int(debug_port)
        api = Preferences()
        webview.create_window('Matchup Maker', url, js_api=api, width=1440, height=900,
                              min_size=(900, 620), maximized=True, background_color='#0b1017')
        logging.info('Matchup Maker %s started', VERSION)
        webview.start(gui='edgechromium', private_mode=False, storage_path=str(APP_DATA / 'WebView2'),
                      icon=str(ROOT / 'packaging' / 'matchup-maker.ico'))
    except Exception:
        logging.exception('Desktop startup failed')
        ctypes.windll.user32.MessageBoxW(None,
            'Matchup Maker could not start. Please check that Microsoft Edge WebView2 Runtime is installed.\n\n'
            f'Details: {APP_DATA / "desktop.log"}', 'Matchup Maker', 0x10)
        return
    finally:
        if server:
            server.shutdown()
            server.server_close()
        ctypes.windll.kernel32.CloseHandle(ctypes.c_void_p(mutex))

    # Setup checks the application mutex. Launch only after the window and server exit.
    if api._pending_install:
        offer, path = api._pending_install
        try:
            offer.verify(path)
            subprocess.Popen([str(path)], cwd=str(path.parent))
        except (OSError, ValueError):
            logging.exception('Update launch failed')
            ctypes.windll.user32.MessageBoxW(None, 'Could not start the update. Reopen Matchup Maker '
                'and check for updates again.', 'Matchup Maker', 0x10)


if __name__ == '__main__':
    main()
