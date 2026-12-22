param([ValidateSet('Home','Admin','Mobile')][string]$Mode='Home',[switch]$NoBrowser)
. "$PSScriptRoot\Wedding.ps1"
try {
    $held = $lock.WaitOne(180000)
    if (!$held) { throw 'Avvio in corso. Riprova tra poco.' }
    foreach ($tool in 'node.exe','npm.cmd','docker.exe',$cli,$next,'.env.local') {
        if (!(Test-Path -LiteralPath $tool) -and !(Get-Command $tool -ErrorAction SilentlyContinue)) { throw "Manca $tool. Controlla installazione e dipendenze." }
    }
    if ([version](node -p process.versions.node) -lt [version]"20.6.0") { throw "Usa Node 22 o 24." }
    node scripts/check-local.cjs --config
    if ($LASTEXITCODE) { throw 'Verifica .env.local: servono URL e chiavi locali Supabase.' }
    if (!(Test-Engine)) {
        Write-Host 'Avvio Docker Desktop'
        Start-Process docker.exe -ArgumentList 'desktop start' -WindowStyle Hidden
        Wait-Wedding 'Attendo Docker Engine' { Test-Engine } 180
    }
    if (!(Test-WeddingBackend)) {
        Write-Host 'Avvio Supabase locale'
        $ErrorActionPreference = "Continue"
        docker network inspect wedding_local_only *> $null
        if ($LASTEXITCODE) {
            docker network create --driver bridge --opt com.docker.network.bridge.host_binding_ipv4=127.0.0.1 wedding_local_only | Out-Null
            if ($LASTEXITCODE) { throw 'Creazione rete Docker fallita.' }
        }
        & $cli start --network-id wedding_local_only -x vector,logflare *> $null
        $ErrorActionPreference = "Stop"
        Wait-Wedding 'Attendo database, Auth, REST e Storage' { Test-WeddingBackend }
    }
    $owned = @(Get-WeddingProcesses)
    $listeners = @(Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue)
    foreach ($socket in $listeners) {
        if (($Mode -eq 'Mobile' -or $socket.LocalAddress -in '127.0.0.1','0.0.0.0','::') -and $socket.OwningProcess -notin $owned.ProcessId) { throw "Porta 3000 occupata dal PID $($socket.OwningProcess). Nessun processo estraneo arrestato." }
    }
    $lan = @($owned | Where-Object { $_.CommandLine.Contains($mobile) })
    if ($Mode -eq 'Home') { foreach ($p in $lan) { Stop-WeddingProcess $p } }
    if (!$listeners.Where({$_.LocalAddress -eq '127.0.0.1'}).Count) {
        if ($owned.Where({!$_.CommandLine.Contains($mobile)}).Count) { throw 'Next del progetto presente su altra porta o in avvio. Usa Arresta sito e riprova.' }
        Write-Host 'Avvio Next.js sulla porta 3000'
        Start-Process node.exe -ArgumentList ('--require ./scripts/private-logs.cjs "'+$next+'" dev --webpack -H 127.0.0.1 -p 3000') -WorkingDirectory $root -WindowStyle Hidden
    }
    Wait-Wedding 'Verifico la homepage' { Test-WeddingPage }
    $url = $base
    if ($Mode -eq 'Admin') { $url += '/admin' }
    if ($Mode -eq 'Mobile') { . "$PSScriptRoot\Mobile.ps1" }
    $lock.ReleaseMutex()
    $held = $false
    Write-Host "Sito pronto: $url"
    if (!$NoBrowser) { Start-Process $url }
    if ($Mode -eq 'Mobile' -and !$NoBrowser) { Read-Host 'Premi Invio per chiudere la finestra' | Out-Null }
} catch {
    if ($held) { $lock.ReleaseMutex(); $held = $false }
    Show-WeddingError $_
    exit 1
} finally {
    if ($held) { $lock.ReleaseMutex() }
    $lock.Dispose()
}
