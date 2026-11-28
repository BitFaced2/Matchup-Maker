param([string]$InnoCompiler = '')
$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
Push-Location $projectRoot
try {
    $buildPython = Join-Path $projectRoot '.venv-desktop\Scripts\python.exe'
    if (-not (Test-Path -LiteralPath $buildPython)) {
        python -m venv .venv-desktop
        if ($LASTEXITCODE -ne 0) { throw 'Could not create build environment.' }
    }
    & $buildPython -m pip install -r requirements-desktop-lock.txt
    if ($LASTEXITCODE -ne 0) { throw 'Could not install build dependencies.' }
    & $buildPython tools/collect-desktop-licenses.py
    if ($LASTEXITCODE -ne 0) { throw 'Could not collect dependency notices.' }
    & $buildPython -m PyInstaller --noconfirm MatchupMaker.spec
    if ($LASTEXITCODE -ne 0) { throw 'Desktop build failed.' }
    if ($InnoCompiler) {
        & $InnoCompiler 'packaging\installer.iss'
        if ($LASTEXITCODE -ne 0) { throw 'Installer build failed.' }
    }
    Write-Output "Built $projectRoot\dist\Matchup Maker\Matchup Maker.exe"
} finally { Pop-Location }
