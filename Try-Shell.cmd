@echo off
setlocal
cd /d "%~dp0" || exit /b 1
if not exist "SmoothAI.exe" (
  echo Run Build.cmd --native-only once before trying the modified shell. Start.cmd also works without a build.
  pause
  exit /b 1
)
tasklist /FI "IMAGENAME eq smooth.exe" /NH | findstr /I /L /C:"smooth.exe" >nul
if not errorlevel 1 (
  echo Exit the original Smooth before trying a second shell.
  pause
  exit /b 1
)
call Start.cmd
if errorlevel 1 exit /b 1
start "" "%CD%\SmoothAI.exe" --try
