# Loaded with the production Read-Session function. No Windows player is touched.
function Wait-Result($operation,$type) { return $operation }
function New-Session($id) {
    $s = [pscustomobject]@{ SourceAppUserModelId=$id; Playing=$true }
    $s | Add-Member ScriptMethod GetPlaybackInfo {
        $status = if ($this.Playing) { 'Playing' } else { 'Paused' }
        return @{PlaybackStatus=$status;Controls=@{IsNextEnabled=$true;IsPreviousEnabled=$false;IsPlaybackPositionEnabled=$true}}
    }
    $s | Add-Member ScriptMethod GetTimelineProperties { return @{EndTime=[timespan]::FromMinutes(3);Position=[timespan]::FromSeconds(17)} }
    $s | Add-Member ScriptMethod TryGetMediaPropertiesAsync { return @{Title=$this.SourceAppUserModelId;Artist='Artist'} }
    $s | Add-Member ScriptMethod TryTogglePlayPauseAsync { $this.Playing = !$this.Playing; return $true }
    return $s
}
$manager = [pscustomobject]@{ Players=@((New-Session 'Browser'),(New-Session 'Spotify.exe')) }
$manager | Add-Member ScriptMethod GetSessions { return $this.Players }
$manager | Add-Member ScriptMethod GetCurrentSession { return $this.Players[0] }
Read-Session $null
Read-Session @{op='toggle'}
Read-Session @{op='source';index=0}
Read-Session $null
$manager.Players = @()
Read-Session $null
