# Runs only on an isolated Windows build runner. No taskbar replacement.
$ErrorActionPreference = 'Stop'
$out = Join-Path $PSScriptRoot '..\out'
$setup = Join-Path $out 'Smoothfy-Setup-x64.exe'
$expected = (Get-Content -LiteralPath "$setup.sha256" -Raw).Split(' ')[0]
if ((Get-FileHash -LiteralPath $setup -Algorithm SHA256).Hash -ne $expected) { throw 'Installer hash mismatch.' }
$install = Join-Path $env:RUNNER_TEMP ('Smoothfy install ' + [guid]::NewGuid())
function Invoke-SetupProcess([string]$file, [string]$arguments) {
    $p = Start-Process -FilePath $file -ArgumentList $arguments -Wait -PassThru
    if ($p.ExitCode -ne 0) { throw "$file returned $($p.ExitCode)." }
}
function Test-Smoothfy([string]$folder) {
    Write-Host "Launching $folder"
    $exe = Join-Path $folder 'Smoothfy.exe'
    $sensors = Join-Path $folder 'smooth-sensors.exe'
    foreach ($item in @('resources\app\main.cjs','resources\app\windows\Session.ps1',
                          'resources\smooth.ico','SmoothAI.exe','Smoothfy-source.zip','Smoothfy-GPL-3.0.txt','LICENSE')) {
        if (!(Test-Path -LiteralPath (Join-Path $folder $item))) { throw "Missing $item." }
    }
    $reply = '{"op":"gpu"}' | & $sensors
    if ($LASTEXITCODE -ne 0 -or !($reply -match '"ready":true') -or !($reply -match '"gpus":') -or !($reply -match '"battery":') -or !($reply -match '"network":')) {
        throw 'The native helper did not respond.'
    }
    $p = Start-Process -FilePath $exe -PassThru
    try {
        $ready = $false
        for ($i=0; $i -lt 30; $i++) {
            Start-Sleep -Seconds 1
            if ($p.HasExited) { throw "App exited early with code $($p.ExitCode)." }
            $children = Get-CimInstance Win32_Process -Filter "ParentProcessId = $($p.Id)"
            $renderers = @($children | Where-Object { $_.Name -eq 'Smoothfy.exe' -and $_.CommandLine -match '--type=renderer' })
            if ($renderers.Count -ge 3 -and $children.Name -contains 'smooth-sensors.exe' -and $children.Name -contains 'powershell.exe') {
                $ready = $true
                break
            }
        }
        if (!$ready) { throw "Missing renderer or helper. Children: $($children.Name -join ', ')" }
        Write-Host 'Three renderers, the desktop bridge and native sensors are running.'
        Start-Process -FilePath $exe -ArgumentList '--quit' -Wait
        if (!$p.WaitForExit(15000) -or $p.ExitCode -ne 0) { throw 'Clean exit failed.' }
        Write-Host 'Quit through the running instance.'
    } finally {
        if (!$p.HasExited) { $p.Kill($true) }
    }
}
Test-Smoothfy (Join-Path $out 'Smoothfy')
Invoke-SetupProcess $setup ('/VERYSILENT /SUPPRESSMSGBOXES /NORESTART /DIR="' + $install + '"')
Test-Smoothfy $install
Invoke-SetupProcess (Join-Path $install 'unins000.exe') '/VERYSILENT /SUPPRESSMSGBOXES /NORESTART'
if (Test-Path (Join-Path $install 'Smoothfy.exe')) { throw 'Uninstall failed.' }
Write-Host 'Portable, installation, launch, shutdown and removal passed.'
