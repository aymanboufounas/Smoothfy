@echo off
setlocal
cd /d "%~dp0" || exit /b 1
if not exist "island\package.json" goto :problem
if exist "runtime\electron.exe" if exist "runtime\.smooth-45.8.3" goto :ready
if exist "runtime" (
  echo A different or incomplete runtime folder already exists. Use a clean extraction.
  goto :problem
)
echo First launch downloads the Electron 45.8.3 Windows runtime from GitHub, about 159 MB.
echo The download is checked against its published SHA-256 before extraction.
powershell.exe -NoLogo -NoProfile -NonInteractive -Command ^
 "$ErrorActionPreference='Stop'; $ProgressPreference='SilentlyContinue';" ^
 "$arch=$env:PROCESSOR_ARCHITEW6432; if(!$arch){$arch=$env:PROCESSOR_ARCHITECTURE};" ^
 "switch ($arch) { 'ARM64' {$a='arm64';$sha='e247a247a9fb8751a72dedffa3fee00017a5b734f0a33afd83c76916e087753f'} 'AMD64' {$a='x64';$sha='ecd177071a451c969516cc945187ea1c9dcd5c95804c852081e8d36a994c7600'} default {throw 'Windows 11 x64 or ARM64 required'} };" ^
 "$file=Join-Path $PWD ([guid]::NewGuid().ToString()+'.zip'); $url='https://github.com/electron/electron/releases/download/v45.8.3/electron-v45.8.3-win32-'+$a+'.zip';" ^
 "try { Invoke-WebRequest -UseBasicParsing -Uri $url -OutFile $file; if ((Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash -ne $sha) {throw 'Unexpected download. Stopping.'}; Expand-Archive -LiteralPath $file -DestinationPath runtime; New-Item -ItemType File -Path 'runtime\.smooth-45.8.3' | Out-Null } finally { if(Test-Path -LiteralPath $file){Remove-Item -LiteralPath $file} }"
if errorlevel 1 goto :problem
:ready
set ELECTRON_RUN_AS_NODE=
start "" "%CD%\runtime\electron.exe" "%CD%\island"
exit /b 0
:problem
echo Could not start Smooth AI. See README.md for the alternative npm method.
pause
exit /b 1
