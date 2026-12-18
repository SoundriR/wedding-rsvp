param([switch]$KeepSupabase,[switch]$NoBrowser)
. "$PSScriptRoot\Wedding.ps1"
try {
    $held = $lock.WaitOne(180000)
    if (!$held) { throw 'Avvio ancora in corso.' }
    $processes = @(Get-WeddingProcesses)
    foreach ($p in ($processes | Sort-Object { !$_.CommandLine.Contains($next) })) { Stop-WeddingProcess $p }
    if (!$KeepSupabase -and (Test-Engine)) {
        & $cli stop --project-id wedding-rsvp
        if ($LASTEXITCODE) { throw 'Arresto Supabase fallito. Controlla Docker Desktop.' }
    }
    Write-Host 'Sito arrestato.'
} catch {
    if ($held) { $lock.ReleaseMutex(); $held = $false }
    Show-WeddingError $_
    exit 1
} finally {
    if ($held) { $lock.ReleaseMutex() }
    $lock.Dispose()
}
