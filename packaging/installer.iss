#define AppVersion "0.1.13"
[Setup]
AppId={{5948E1FC-CC1A-438A-A1BF-4B58EA47E116}
AppName=Matchup Maker
AppVersion={#AppVersion}
AppPublisher=Total Media Sports
AppPublisherURL=https://github.com/BitFaced2/Matchup-Maker
DefaultDirName={localappdata}\Programs\Matchup Maker
DefaultGroupName=Matchup Maker
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
DisableProgramGroupPage=yes
OutputDir=..\dist\installer
OutputBaseFilename=Matchup-Maker-Setup-{#AppVersion}
SetupIconFile=matchup-maker.ico
UninstallDisplayIcon={app}\Matchup Maker.exe
Compression=lzma2
SolidCompression=yes
WizardStyle=modern
CloseApplications=yes
AppMutex=Local\TMS.MatchupMaker.Desktop

[Files]
Source: "..\dist\Matchup Maker\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
Name: "{autoprograms}\Matchup Maker"; Filename: "{app}\Matchup Maker.exe"; AppUserModelID: "TMS.MatchupMaker"
Name: "{autodesktop}\Matchup Maker"; Filename: "{app}\Matchup Maker.exe"; AppUserModelID: "TMS.MatchupMaker"

[Run]
Filename: "{app}\Matchup Maker.exe"; Description: "Open Matchup Maker"; Flags: nowait postinstall skipifsilent

[Code]
function InitializeSetup(): Boolean;
var Version: String;
begin
  Result := RegQueryStringValue(HKLM32, 'SOFTWARE\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}', 'pv', Version)
    or RegQueryStringValue(HKCU, 'SOFTWARE\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}', 'pv', Version);
  if not Result then
    MsgBox('Microsoft Edge WebView2 Runtime is required. Install it from https://developer.microsoft.com/microsoft-edge/webview2/ and run this installer again.', mbInformation, MB_OK);
end;
