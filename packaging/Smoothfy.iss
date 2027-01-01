; Per-user installer. Only the island is launched. The Rust shell is opt-in.
[Setup]
AppId={{9384C61F-EF09-4214-A5BC-7BA732041709}
AppName=Smoothfy
AppVersion={#AppVersion}
AppPublisher=Smoothfy contributors
AppPublisherURL=https://github.com/aymanboufounas/Smoothfy
VersionInfoVersion={#AppVersion}.0
DefaultDirName={localappdata}\Programs\Smoothfy
DisableProgramGroupPage=yes
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
SetupIconFile=..\crates\shell\res\smooth.ico
UninstallDisplayIcon={app}\resources\smooth.ico
OutputDir=..\out
OutputBaseFilename=Smoothfy-Setup-x64
WizardStyle=modern
Compression=lzma2/fast
SolidCompression=yes
CloseApplications=yes
RestartApplications=no

[Tasks]
Name: "desktopicon"; Description: "{cm:CreateDesktopIcon}"; GroupDescription: "{cm:AdditionalIcons}"; Flags: unchecked

[Files]
Source: "..\out\Smoothfy\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
Name: "{userprograms}\Smoothfy"; Filename: "{app}\Smoothfy.exe"; IconFilename: "{app}\resources\smooth.ico"; WorkingDir: "{app}"
Name: "{userdesktop}\Smoothfy"; Filename: "{app}\Smoothfy.exe"; IconFilename: "{app}\resources\smooth.ico"; WorkingDir: "{app}"; Tasks: desktopicon

[Run]
Filename: "{app}\Smoothfy.exe"; Description: "Open Smoothfy (press Win+D to see your desktop)"; WorkingDir: "{app}"; Flags: nowait postinstall skipifsilent
