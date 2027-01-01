@echo off
setlocal
cd /d "%~dp0" || exit /b 1
where node >nul 2>&1
if errorlevel 1 (
  echo Install Node.js 24 or newer to run the standalone unit tests.
  goto :error
)
pushd island
node --test
if errorlevel 1 goto :error
popd
where cargo >nul 2>&1
if errorlevel 1 (
  echo Node tests passed. Rust compiler unavailable, native checks skipped.
  pause
  exit /b 0
)
cargo check --locked --workspace --all-targets
if errorlevel 1 goto :error
cargo test --locked -p smooth-shell --bin smooth-sensors
if errorlevel 1 goto :error
echo Checks passed.
pause
exit /b 0
:error
echo A check failed. Review the log above.
pause
exit /b 1
