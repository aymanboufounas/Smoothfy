@echo off
setlocal
cd /d "%~dp0" || exit /b 1
where cargo >nul 2>&1
if errorlevel 1 (
  echo Install Rust MSVC 1.90+ and Visual Studio C++ Build Tools with a Windows SDK first.
  goto :error
)
if /I "%~1"=="--native-only" goto :native
where node >nul 2>&1
if errorlevel 1 (
  echo Install Node.js 24 x64 first, or use Build.cmd --native-only for the Rust tools.
  goto :error
)
node packaging\build.cjs
if errorlevel 1 goto :error
echo Open out\Smoothfy\Smoothfy.exe or use the installer if built.
pause
exit /b 0
:native
cargo test --locked -p smooth-shell --bin smooth-sensors
if errorlevel 1 goto :error
cargo build --locked --release -p smooth-shell --bins
if errorlevel 1 goto :error
copy /Y "target\release\smooth-sensors.exe" ".\smooth-sensors.exe" >nul
if errorlevel 1 goto :error
copy /Y "target\release\smooth.exe" ".\SmoothAI.exe" >nul
if errorlevel 1 goto :error
echo Done. Exit the original Smooth first. Run Try-Shell.cmd to test both parts.
pause
exit /b 0
:error
echo Build failed. Close any previous local build before retrying.
pause
exit /b 1
