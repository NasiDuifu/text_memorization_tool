; Tells Inno Setup how to make the installer: one file that copies the app folder to the
; user's computer, adds shortcuts, and lets them uninstall the app from Windows Settings.
;
; build.py runs this file after it builds the app folder. Lines that start with a
; semicolon are comments, except in the [Code] section, where they start with //.

; The app folder that PyInstaller made, and the file that opens the app
#define AppName "Text Memorization Tool"
#define AppFolder "..\dist\" + AppName
#define AppExe AppName + ".exe"

; The version and publisher come from the app itself, so they only have to be changed in
; app.spec
#define AppVersion GetStringFileInfo(AppFolder + "\" + AppExe, "ProductVersion")
#define AppPublisher GetStringFileInfo(AppFolder + "\" + AppExe, "CompanyName")

; Microsoft's setup for WebView2, which shows the app's page. build.py downloads it.
#define WebView2Setup "MicrosoftEdgeWebview2Setup.exe"

[Setup]
; Windows uses the AppId to recognize the app, so that a newer installer updates it
; instead of installing a second copy. Never change it.
AppId={{59C841B8-1A3A-4459-BBC7-94A8210AB84B}
AppName={#AppName}
AppVersion={#AppVersion}
AppPublisher={#AppPublisher}

; Install only for the current user, which doesn't need an administrator's password. That
; makes {autopf} the "Programs" folder inside of the user's own AppData folder.
PrivilegesRequired=lowest
DefaultDirName={autopf}\{#AppName}
DisableProgramGroupPage=yes

; The app needs 64-bit Windows 10 or newer
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
MinVersion=10.0

; What the installer looks like, and where it's saved
WizardStyle=modern
SetupIconFile=icon.ico
UninstallDisplayIcon={app}\{#AppExe}
UninstallDisplayName={#AppName}
VersionInfoVersion={#AppVersion}
OutputDir=..\dist
OutputBaseFilename=TextMemorizationTool-Setup-{#AppVersion}

[Tasks]
Name: "desktopicon"; Description: "{cm:CreateDesktopIcon}"; GroupDescription: "{cm:AdditionalIcons}"; Flags: unchecked

; When updating, delete the old version's files first, in case the new one doesn't use
; all of them
[InstallDelete]
Type: filesandordirs; Name: "{app}\_internal"

[Files]
Source: "{#AppFolder}\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs
Source: "..\build\{#WebView2Setup}"; DestDir: "{tmp}"; Flags: deleteafterinstall; Check: IsWebView2Missing

[Icons]
Name: "{autoprograms}\{#AppName}"; Filename: "{app}\{#AppExe}"
Name: "{autodesktop}\{#AppName}"; Filename: "{app}\{#AppExe}"; Tasks: desktopicon

; Offer to open the app at the end
[Run]
Filename: "{app}\{#AppExe}"; Description: "{cm:LaunchProgram,{#AppName}}"; Flags: nowait postinstall skipifsilent

; There's nothing here about the user's sessions and settings. They're in a separate
; folder (.text_memorization_tool), so they're kept when the app is updated or
; uninstalled.

[Code]
const
  // Where Windows keeps the version of WebView2 that's installed
  WebView2Key = 'Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}';

// Checks one place where WebView2's version can be.
// Inputs: RootKey (Integer) - the part of the registry to look in.
//         Path (String) - the location inside of that part.
// Output: Boolean - True if there's a version there.
function HasWebView2Version(RootKey: Integer; Path: String): Boolean;
var
  Version: String;
begin
  Result := RegQueryStringValue(RootKey, Path, 'pv', Version)
    and (Version <> '') and (Version <> '0.0.0.0');
end;

// Checks whether WebView2 has to be installed. Most computers already have it.
// Inputs: none.
// Output: Boolean - True if it isn't installed for all users or for the current one.
function IsWebView2Missing: Boolean;
begin
  Result := not HasWebView2Version(HKLM32, 'SOFTWARE\' + WebView2Key)
    and not HasWebView2Version(HKCU, 'Software\' + WebView2Key);
end;

// Installs WebView2 with Microsoft's setup, which downloads it. Shows a message if that
// doesn't work, since the app can't open without it.
// Inputs: none.
// Outputs: none.
procedure InstallWebView2;
var
  ExitCode: Integer;
begin
  WizardForm.StatusLabel.Caption := 'Installing Microsoft WebView2. This may take a few minutes...';
  Exec(ExpandConstant('{tmp}\{#WebView2Setup}'), '/silent /install', '', SW_HIDE,
    ewWaitUntilTerminated, ExitCode);

  if IsWebView2Missing then
    SuppressibleMsgBox('Microsoft WebView2 couldn''t be installed, and {#AppName} needs it '
      + 'to open. Please check your internet connection, and then run this installer again.',
      mbError, MB_OK, IDOK);
end;

// Inno Setup calls this at each step of the installation.
// Input:  CurStep (TSetupStep) - the step. ssPostInstall is after the files are copied.
// Outputs: none.
procedure CurStepChanged(CurStep: TSetupStep);
begin
  if (CurStep = ssPostInstall) and IsWebView2Missing then
    InstallWebView2;
end;
