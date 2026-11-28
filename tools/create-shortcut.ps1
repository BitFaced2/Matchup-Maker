$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
$pythonWindowless = (Get-Command pythonw.exe -ErrorAction Stop).Source
$desktopDirectory = [Environment]::GetFolderPath('Desktop')
$shortcutFile = Join-Path $desktopDirectory 'Matchup Maker.lnk'
if (Test-Path -LiteralPath $shortcutFile) {
    $backup = "$shortcutFile.previous"
    if (Test-Path -LiteralPath $backup) { throw 'A previous shortcut backup already exists; keep it before replacing the shortcut.' }
    Copy-Item -LiteralPath $shortcutFile -Destination $backup
}
$shellObject = New-Object -ComObject WScript.Shell
$shortcut = $shellObject.CreateShortcut($shortcutFile)
$shortcut.TargetPath = $pythonWindowless
$shortcut.Arguments = '"' + (Join-Path $projectRoot 'launch.py') + '"'
$shortcut.WorkingDirectory = $projectRoot
$shortcut.Description = 'Matchup Maker - TMS basketball template preview'
$shortcut.IconLocation = "$env:SystemRoot\System32\shell32.dll,167"
$shortcut.Save()
Write-Output "Created $shortcutFile"
