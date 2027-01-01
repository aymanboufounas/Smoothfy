# Read packaged applications from the local Start menu. Win32 shortcuts are
# indexed separately so the desktop dock can appear while this list loads.
[Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)
$ProgressPreference = 'SilentlyContinue'
$icons = $false
try {
    Add-Type -Path ([IO.Path]::Combine([Environment]::CurrentDirectory,'AppIcon.cs')) -ReferencedAssemblies System.Drawing -ErrorAction Stop
    $icons = $true
} catch {}
$rows = @(Get-StartApps | Where-Object { $_.AppID -match '^[a-z0-9.-]+_[a-z0-9]+![a-z0-9._-]+$' } | Select-Object -First 128 | ForEach-Object {
    $png = ''
    if ($icons) { $png = [AppIcon]::Read($_.AppID) }
    @{id=$_.AppID;name=$_.Name;icon=$png}
})
[Console]::WriteLine((ConvertTo-Json -InputObject $rows -Compress))
