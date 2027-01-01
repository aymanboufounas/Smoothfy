@echo off
setlocal
set "SMOOTHFY_OFFLINE=1"
call "%~dp0Start.cmd"
exit /b %errorlevel%
