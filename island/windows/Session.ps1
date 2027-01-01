# Windows PowerShell 5.1, in a single child process. All commands are fixed
# operations on GSMTC sessions. Text from the pipe is data, never script.
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
Add-Type -Path ([IO.Path]::Combine([Environment]::CurrentDirectory,'Desktop.cs'))
[DesktopMonitor]::Start([uint32]$env:SMOOTHFY_OWNER)

function Send-Event($value) {
    [Console]::WriteLine((ConvertTo-Json -Compress -Depth 4 -InputObject $value))
}
function Wait-Result($operation, [Type]$type) {
    $task = $script:asTask.MakeGenericMethod($type).Invoke($null, @($operation))
    if (!$task.Wait(2200)) {
        try { $operation.Cancel() } catch {}
        throw 'Timed out waiting for Windows media.'
    }
    return $task.Result
}
function Read-Cover($thumb) {
    if (!$thumb) { return '' }
    $stream = $inputStream = $memory = $bitmap = $png = $null
    try {
        $stream = Wait-Result ($thumb.OpenReadAsync()) ([Windows.Storage.Streams.IRandomAccessStreamWithContentType,Windows.Storage.Streams,ContentType=WindowsRuntime])
        if ($stream.Size -gt 8388608) { return '' }
        $inputStream = [IO.WindowsRuntimeStreamExtensions]::AsStreamForRead($stream)
        $memory = [IO.MemoryStream]::new()
        $buffer = New-Object byte[] 65536
        while (($read = $inputStream.Read($buffer,0,$buffer.Length)) -gt 0) {
            if ($memory.Length + $read -gt 8388608) { return '' }
            $memory.Write($buffer,0,$read)
        }
        $memory.Position = 0
        try {
            Add-Type -AssemblyName System.Drawing
            $bitmap = [System.Drawing.Image]::FromStream($memory)
            $png = [IO.MemoryStream]::new()
            $bitmap.Save($png,[System.Drawing.Imaging.ImageFormat]::Png)
            if ($png.Length -lt 2097152) { return [Convert]::ToBase64String($png.ToArray()) }
        } catch {}
        return [Convert]::ToBase64String($memory.ToArray())
    } catch {
        if ($env:GITHUB_ACTIONS -eq 'true') { Write-Host ('Cover error ' + $_.Exception.Message + ' ' + $_.InvocationInfo.PositionMessage) }
        return ''
    }
    finally {
        foreach ($resource in @($bitmap,$png,$memory,$inputStream,$stream)) {
            if ($resource) { try { $resource.Dispose() } catch {} }
        }
    }
}
function Connect-Media {
    Add-Type -AssemblyName System.Runtime.WindowsRuntime
    $script:asTask = [System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
        $_.Name -eq 'AsTask' -and $_.IsGenericMethod -and $_.GetParameters().Count -eq 1 -and
        $_.GetParameters()[0].ParameterType.Name -eq ('IAsyncOperation' + [char]96 + '1')
    } | Select-Object -First 1
    $type = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager,Windows.Media.Control,ContentType=WindowsRuntime]
    $script:propsType = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties,Windows.Media.Control,ContentType=WindowsRuntime]
    $script:manager = Wait-Result ($type::RequestAsync()) $type
    if (!$script:manager) { throw 'No session manager.' }
    Send-Event @{media='ready'}
}
function Read-Session($cmd) {
    $sessions = @($script:manager.GetSessions())
    if (!$sessions.Count) {
        if ($null -ne $script:key) { Send-Event @{track=$null} }
        $script:key = $script:selection = $null
        return
    }
    $current = $script:manager.GetCurrentSession()
    $ids = @($sessions | ForEach-Object { $_.SourceAppUserModelId })
    $i = -1
    if ($script:selection) { $i = [Array]::IndexOf($ids,$script:selection) }
    if ($i -lt 0) {
        $script:selection = $null
        if ($current) { $i = [Array]::IndexOf($ids,$current.SourceAppUserModelId) }
        if ($i -lt 0) { $i = 0 }
        for ($j=0; $j -lt $sessions.Count; $j++) {
            if ($ids[$j] -match 'Spotify') { $i = $j; break }
        }
    }
    if ($cmd.op -eq 'source') {
        $i = [int]$cmd.index % $sessions.Count
        $script:selection = $ids[$i]
    }
    $s = $sessions[$i]
    if ($cmd -and $cmd.op -ne 'source') {
        if ($ids[$i] -ne $script:lastId) {
            Send-Event @{mediaError='Player changed. Try again.'}
        } else {
            $operation = switch ($cmd.op) {
                'previous' { $s.TrySkipPreviousAsync() }
                'next' { $s.TrySkipNextAsync() }
                'toggle' { $s.TryTogglePlayPauseAsync() }
                'seek' { $s.TryChangePlaybackPositionAsync([long]($cmd.at * 10000000)) }
                default { $null }
            }
            if ($operation -and !(Wait-Result $operation ([bool]))) {
                Send-Event @{mediaError='The player declined that control.'}
            }
        }
    }
    $play = $s.GetPlaybackInfo()
    $line = $s.GetTimelineProperties()
    $meta = Wait-Result ($s.TryGetMediaPropertiesAsync()) $script:propsType
    $duration = [Math]::Max(0.0,[double]$line.EndTime.TotalSeconds)
    $at = [double]$line.Position.TotalSeconds
    $playing = $play.PlaybackStatus.ToString() -eq 'Playing'
    if ($playing -and $duration -gt 0 -and $line.LastUpdatedTime) {
        $lag = ([DateTimeOffset]::Now - $line.LastUpdatedTime).TotalSeconds
        if ($lag -gt 0 -and $lag -lt $duration) { $at += $lag }
    }
    $data = @{
        title=[string]$meta.Title; artist=[string]$meta.Artist; playing=$playing
        at=[Math]::Min($duration,[Math]::Max(0.0,$at)); duration=$duration
        seek=[bool]$play.Controls.IsPlaybackPositionEnabled
        next=[bool]$play.Controls.IsNextEnabled; prev=[bool]$play.Controls.IsPreviousEnabled
        index=$i; sources=$sessions.Count; spotify=($ids[$i] -match 'Spotify')
    }
    $key = @($ids[$i],$meta.Title,$meta.Artist,$meta.AlbumTitle) -join [char]31
    if ($key -cne $script:key) {
        $script:coverAttempts = 0
        $script:hasArt = $false
        $data.cover = ''
        $script:key = $key
    }
    if (!$script:hasArt -and $script:coverAttempts -lt 6) {
        $script:coverAttempts++
        $image = Read-Cover $meta.Thumbnail
        if ($image) { $data.cover = $image; $script:hasArt = $true }
    }
    $script:lastId = $ids[$i]
    Send-Event @{track=$data}
}

$manager = $selection = $lastId = $key = $null
$failures = 0
$retry = $next = [DateTime]::MinValue
while ($true) {
    $raw = [DesktopMonitor]::Read(200)
    if ($null -eq $raw) { break }
    $cmd = $null
    if ($raw) {
        try { $cmd = ConvertFrom-Json -InputObject $raw } catch { continue }
    }
    if (!$manager) {
        if ([DateTime]::UtcNow -lt $retry) { continue }
        try { Connect-Media }
        catch {
            Send-Event @{media='unavailable';track=$null}
            $retry = [DateTime]::UtcNow.AddSeconds(12)
            continue
        }
    }
    if (![DesktopMonitor]::Active -and !$cmd) { $next = [DateTime]::MinValue; continue }
    if (!$cmd -and [DateTime]::UtcNow -lt $next) { continue }
    try {
        Read-Session $cmd
        $failures = 0
    } catch {
        if ($cmd) { Send-Event @{mediaError='Windows could not apply this control.'} }
        $failures++
        if ($failures -ge 3) {
            $manager = $key = $null
            Send-Event @{media='unavailable';track=$null}
            $retry = [DateTime]::UtcNow.AddSeconds(5)
            $failures = 0
        }
    }
    $next = [DateTime]::UtcNow.AddMilliseconds($(if ($cmd) { 250 } else { 1300 }))
}
