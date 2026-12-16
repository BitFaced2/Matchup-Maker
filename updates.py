"""Manual update checks against the stable Windows release on GitHub."""
from dataclasses import dataclass
import hashlib
import json
from pathlib import Path
import re
import tempfile
from urllib.parse import urlsplit
from urllib.request import build_opener, HTTPRedirectHandler, Request

REPO = 'BitFaced2/Matchup-Maker'
LATEST = f'https://api.github.com/repos/{REPO}/releases/latest'


class GitHubRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        dest = urlsplit(newurl)
        if dest.scheme != 'https' or dest.netloc not in {
                'github.com', 'api.github.com', 'release-assets.githubusercontent.com',
                'objects.githubusercontent.com'}:
            raise ValueError('Unexpected update download location.')
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def fetch(url):
    request = Request(url, headers={'User-Agent': 'TMS-Matchup-Maker'})
    return build_opener(GitHubRedirect()).open(request, timeout=30)


@dataclass(frozen=True)
class Installer:
    version: str
    url: str
    size: int
    digest: str

    def verify(self, path):
        if path.stat().st_size == self.size:
            digest = hashlib.sha256()
            with path.open('rb') as source:
                while chunk := source.read(256 * 1024):
                    digest.update(chunk)
            if digest.hexdigest() == self.digest:
                return
        raise ValueError('The installer failed verification. Please download it again.')

    def download(self, folder):
        folder.mkdir(parents=True, exist_ok=True)
        destination = folder / 'Matchup-Maker-Setup.exe'
        with tempfile.TemporaryDirectory(dir=folder) as temp:
            partial = Path(temp) / 'installer.tmp'
            with partial.open('wb') as output, fetch(self.url) as response:
                while chunk := response.read(256 * 1024):
                    if output.tell() + len(chunk) > self.size:
                        raise ValueError('Unexpected update size.')
                    output.write(chunk)
            self.verify(partial)
            partial.replace(destination)
            return destination


def check(current):
    with fetch(LATEST) as response:
        release = json.loads(response.read(1024 * 1024))
    tag = release.get('tag_name', '')
    if (release.get('draft') or release.get('prerelease')
            or not re.fullmatch(r'v\d+\.\d+\.\d+', tag)):
        raise ValueError('Invalid release metadata.')
    version = tag[1:]
    if tuple(map(int, version.split('.'))) <= tuple(map(int, current.split('.'))):
        return None
    name = f'Matchup-Maker-Setup-{version}.exe'
    url = f'https://github.com/{REPO}/releases/download/{tag}/{name}'
    for asset in release['assets']:
        size = asset.get('size')
        digest = asset.get('digest') or ''
        if (asset.get('name') == name and asset.get('state') == 'uploaded'
                and asset.get('browser_download_url') == url
                and type(size) is int and 0 < size <= 256 * 1024 * 1024
                and re.fullmatch(r'sha256:[a-f0-9]{64}', digest)):
            return Installer(version, url, size, digest[7:])
    raise ValueError('No verified Windows installer is available for this release.')
