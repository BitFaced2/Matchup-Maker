import hashlib
from io import BytesIO
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

import desktop
import updates


class UpdateTests(unittest.TestCase):
    def setUp(self):
        self.body = b'test installer'
        name = 'Matchup-Maker-Setup-0.10.0.exe'
        self.asset = dict(name=name, state='uploaded', size=len(self.body),
                          digest='sha256:' + hashlib.sha256(self.body).hexdigest(),
                          browser_download_url=f'https://github.com/{updates.REPO}/releases/download/v0.10.0/{name}')
        self.release = dict(tag_name='v0.10.0', prerelease=False, draft=False, assets=[self.asset])
        temp = TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.folder = Path(temp.name)

    def check(self, version='0.9.9'):
        with patch('updates.fetch', return_value=BytesIO(json.dumps(self.release).encode())) as fetch:
            result = updates.check(version)
            fetch.assert_called_once_with(updates.LATEST)
            return result

    def test_only_newer_stable_releases(self):
        self.assertEqual(self.check().version, '0.10.0')
        self.assertIsNone(self.check('0.10.0'))
        self.assertIsNone(self.check('1.0.0'))
        for flag in ('prerelease', 'draft'):
            with patch.dict(self.release, {flag: True}), self.assertRaises(ValueError):
                self.check()

    def test_refuses_untrusted_installers(self):
        for key, value in [('name', 'other.exe'), ('browser_download_url', 'https://example.com/'),
                           ('size', 0), ('size', 999999999), ('state', 'pending'), ('digest', None)]:
            with patch.dict(self.asset, {key: value}), self.assertRaises(ValueError):
                self.check()
        for location in ('http://github.com/', 'https://github.com.example.com/'):
            with self.assertRaises(ValueError):
                updates.GitHubRedirect().redirect_request(None, None, 302, '', {}, location)

    def test_rejects_corrupt_or_partial_download(self):
        offer = self.check()
        for data in (self.body[:-1], self.body+b'!', b'x'*len(self.body)):
            with patch('updates.fetch', return_value=BytesIO(data)), self.assertRaises(ValueError):
                offer.download(self.folder)
            self.assertEqual(list(self.folder.iterdir()), [])

    def test_install_requires_verified_download_and_rechecks_file(self):
        with patch.object(desktop, 'APP_DATA', self.folder), patch.dict('sys.modules', {'webview': unittest.mock.Mock()}):
            import webview
            window = unittest.mock.Mock()
            webview.windows = [window]
            api = desktop.Preferences()
            with self.assertRaises(ValueError):
                api.download_update()
            with patch('updates.fetch', return_value=BytesIO(json.dumps(self.release).encode())):
                self.assertEqual(api.check_for_updates()['available'], '0.10.0')
            with patch('updates.fetch', return_value=BytesIO(self.body)):
                api.download_update()
            api._download.write_bytes(b'x'*len(self.body))
            with self.assertRaises(ValueError):
                api.install_update()
            window.destroy.assert_not_called()
            self.assertIsNone(api._pending_install)
            api._download.write_bytes(self.body)
            api.install_update()
            window.destroy.assert_called_once()
            self.assertEqual(api._pending_install[1], api._download)
