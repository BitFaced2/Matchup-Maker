# Build with .venv-desktop/Scripts/pyinstaller.exe MatchupMaker.spec
from pathlib import Path
root = Path(SPECPATH)
a = Analysis([str(root / 'desktop.py')], pathex=[str(root)],
             binaries=[], datas=[(str(root / 'web'), 'web'),
                                 (str(root / 'packaging' / 'matchup-maker.ico'), 'packaging'),
                                 (str(root / 'build' / 'licenses'), 'licenses')],
             hiddenimports=['webview.platforms.edgechromium'],
             excludes=['PyQt5', 'PyQt6', 'PySide2', 'PySide6', 'tkinter'])
pyz = PYZ(a.pure)
exe = EXE(pyz, a.scripts, [], exclude_binaries=True, name='Matchup Maker',
          debug=False, strip=False, upx=False, console=False,
          icon=str(root / 'packaging' / 'matchup-maker.ico'),
          version=str(root / 'packaging' / 'version.txt'))
coll = COLLECT(exe, a.binaries, a.datas, strip=False, upx=False, name='Matchup Maker')
