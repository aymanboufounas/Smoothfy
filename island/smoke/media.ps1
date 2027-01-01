# CI only. Publish a silent Windows media session for the duration of this check.
# No accounts, audio, other players' metadata or playback commands are used.
$ErrorActionPreference = 'Stop'
if ($env:GITHUB_ACTIONS -ne 'true') { throw 'Run this only on the Windows test runner.' }
Add-Type -Path (Join-Path $PSScriptRoot '../windows/Desktop.cs')
$source = Get-Content -Raw (Join-Path $PSScriptRoot '../windows/Session.ps1')
$begin = $source.IndexOf('function Send-Event')
$end = $source.IndexOf('$manager = $selection')
. ([scriptblock]::Create($source.Substring($begin, $end - $begin)))
function Send-Event($value) {
    if ($value.ContainsKey('track')) {
        $script:seen = $value.track
        if ($seen.cover) { $script:art = $seen.cover }
    }
}
Connect-Media
if (@($manager.GetSessions()).Count) { throw 'Expected a fresh runner with no other players.' }
$player = [Windows.Media.Playback.MediaPlayer,Windows.Media.Playback,ContentType=WindowsRuntime]::new()
try {
    $player.CommandManager.IsEnabled = $false
    $controls = $player.SystemMediaTransportControls
    $controls.IsPlayEnabled = $true
    $controls.IsPauseEnabled = $true
    $controls.IsNextEnabled = $true
    $controls.IsEnabled = $true
    $display = $controls.DisplayUpdater
    $display.Type = [Windows.Media.MediaPlaybackType,Windows.Media,ContentType=WindowsRuntime]::Music
    $display.MusicProperties.Title = 'Smoothfy test session'
    $display.MusicProperties.Artist = 'Windows fixture'
    Add-Type -AssemblyName System.Drawing
    $imagePath = [IO.Path]::Combine([IO.Path]::GetTempPath(),'smoothfy-fixture.png')
    $picture = New-Object Drawing.Bitmap(320,320)
    $g = [Drawing.Graphics]::FromImage($picture)
    $g.Clear([Drawing.Color]::Blue)
    $g.Dispose()
    $picture.Save($imagePath,[Drawing.Imaging.ImageFormat]::Png)
    $picture.Dispose()
    $storage = [Windows.Storage.StorageFile,Windows.Storage,ContentType=WindowsRuntime]
    $file = Wait-Result ($storage::GetFileFromPathAsync($imagePath)) $storage
    Write-Host 'Created artwork fixture.'
    $display.Thumbnail = [Windows.Storage.Streams.RandomAccessStreamReference,Windows.Storage.Streams,ContentType=WindowsRuntime]::CreateFromFile($file)
    $direct = Read-Cover $display.Thumbnail
    Write-Host ('Direct Windows thumbnail length ' + $direct.Length)
    if (!$direct) { throw 'Could not read the fixture image reference.' }
    $display.Update()
    $controls.PlaybackStatus = [Windows.Media.MediaPlaybackStatus,Windows.Media,ContentType=WindowsRuntime]::Playing
    for ($n=0; $n -lt 20; $n++) {
        Start-Sleep -Milliseconds 250
        Read-Session $null
        if ($seen.title -eq 'Smoothfy test session' -and $seen.playing -and $art) { break }
    }
    if ($seen.title -ne 'Smoothfy test session' -or $seen.artist -ne 'Windows fixture' -or !$seen.playing -or !$seen.next) {
        throw 'The temporary media session was not detected with the expected metadata and controls.'
    }
    if (!$art) {
        $properties = Wait-Result ($manager.GetCurrentSession().TryGetMediaPropertiesAsync()) $propsType
        Write-Host ('Published thumbnail available ' + [bool]$properties.Thumbnail)
        throw 'Windows cover art missing.'
    }
    Write-Host 'Windows media cover read successfully.'
    $controls.PlaybackStatus = [Windows.Media.MediaPlaybackStatus,Windows.Media,ContentType=WindowsRuntime]::Paused
    for ($n=0; $n -lt 12; $n++) {
        Start-Sleep -Milliseconds 250
        Read-Session $null
        if (!$seen.playing) { break }
    }
    if ($seen.playing -or !$seen) { throw 'Missing Windows pause state.' }
    Write-Host 'Read title, artist, controls, playing and paused states from a Windows media session.'
} finally {
    if ($controls) { $controls.IsEnabled = $false }
    try { $player.Dispose() } catch { Write-Host 'The test process will release the Windows player.' }
}
