"""Keep installed runtime and packaging license notices with the desktop bundle."""
import importlib.metadata
from pathlib import Path
import shutil
import sys

root = Path(__file__).resolve().parents[1]
target = root / 'build/licenses'
target.mkdir(parents=True, exist_ok=True)
for dist in importlib.metadata.distributions():
    if dist.metadata['Name'].lower() == 'pip':
        continue
    for item in dist.files or []:
        if any(part.lower().startswith(('license', 'copying', 'notice')) for part in item.parts):
            source = Path(dist.locate_file(item))
            if source.is_file():
                dest = target / dist.metadata['Name'] / item.name
                dest.parent.mkdir(parents=True, exist_ok=True)
                shutil.copyfile(source, dest)
shutil.copyfile(Path(sys.base_prefix) / 'LICENSE.txt', target / 'Python-LICENSE.txt')
shutil.copyfile(root / 'README.md', target / 'Matchup-Maker-README.md')
