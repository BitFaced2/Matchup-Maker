$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
$installedApp = Join-Path $env:LOCALAPPDATA 'Programs\Matchup Maker\Matchup Maker.exe'
$builtApp = Join-Path $projectRoot 'dist\Matchup Maker\Matchup Maker.exe'
$appPath = if (Test-Path -LiteralPath $installedApp) { $installedApp } elseif (Test-Path -LiteralPath $builtApp) { $builtApp } else { throw 'Install or build the desktop app first.' }
$desktopDirectory = [Environment]::GetFolderPath('Desktop')
$shortcutFile = Join-Path $desktopDirectory 'Matchup Maker.lnk'
if (Test-Path -LiteralPath $shortcutFile) {
    $backup = "$shortcutFile.$(Get-Date -Format 'yyyyMMdd-HHmmss').previous"
    Copy-Item -LiteralPath $shortcutFile -Destination $backup
}
$shellObject = New-Object -ComObject WScript.Shell
$shortcut = $shellObject.CreateShortcut($shortcutFile)
$shortcut.TargetPath = $appPath
$shortcut.Arguments = ''
$shortcut.WorkingDirectory = Split-Path -Parent $appPath
$shortcut.Description = 'Matchup Maker - Total Media Sports'
$shortcut.IconLocation = "$appPath,0"
$shortcut.Save()
Write-Output "Created $shortcutFile"
