$choices = @(foreach ($adapter in (Get-NetAdapter -Physical | Where-Object Status -eq 'Up')) {
    $index = $adapter.ifIndex
    $profile = Get-NetConnectionProfile -InterfaceIndex $index -ErrorAction SilentlyContinue
    if ($profile.NetworkCategory -ne 'Private') { continue }
    $route = Get-NetRoute -InterfaceIndex $index -DestinationPrefix '0.0.0.0/0' -ErrorAction SilentlyContinue | Sort-Object RouteMetric | Select-Object -First 1
    if (!$route) { continue }
    foreach ($address in (Get-NetIPAddress -InterfaceIndex $index -AddressFamily IPv4 -AddressState Preferred)) {
        if (!$address.SkipAsSource -and $address.IPAddress -match '^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)') {
            [pscustomobject]@{ IP=$address.IPAddress; Bits=$address.PrefixLength; Cost=($route.RouteMetric+$route.InterfaceMetric); Name=$adapter.Name }
        }
    }
})
if (!$choices.Count) { throw 'Serve una rete domestica Privata su Ethernet o Wi-Fi. Sito disponibile solo sul PC.' }
$choice = $choices | Sort-Object Cost,IP | Select-Object -First 1
Write-Host "Interfaccia scelta: $($choice.Name)"
$ip = $choice.IP
$rule = Get-NetFirewallRule -PolicyStore ActiveStore -Name WeddingLocalBackend -ErrorAction SilentlyContinue
if (!$rule -or $rule.Enabled -ne 'True' -or $rule.Action -ne 'Block' -or $rule.Direction -ne 'Inbound' -or $rule.Profile -ne 'Any') {
    throw 'Esegui Protect-Wedding.ps1 come amministratore. Vedi docs/LOCAL_DEVELOPMENT.md.'
}
$ports = @($rule | Get-NetFirewallPortFilter | ForEach-Object LocalPort)
$published = @(docker ps --filter 'name=_wedding-rsvp$' --format '{{.Ports}}')
if ($LASTEXITCODE -or !$published.Count) { throw 'Controllo Docker fallito.' }
foreach ($binding in [regex]::Matches(($published -join ' '),'(?:0\.0\.0\.0|\[::\]):(\d+)->')) {
    if ($binding.Groups[1].Value -notin $ports) { throw 'Porte Docker non isolate. Controlla Protect-Wedding.ps1.' }
}
if (!(Get-NetFirewallProfile -Name Private).Enabled) { throw 'Firewall Privato non attivo.' }
$url = "http://$($ip):3000"
foreach ($p in $lan) {
    if (!$p.CommandLine.Contains(" $ip $($choice.Bits)")) { Stop-WeddingProcess $p }
}
if (!(Get-NetTCPConnection -LocalAddress $ip -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue)) {
    Start-Process node.exe -ArgumentList ('"'+$mobile+'" '+$ip+' '+$choice.Bits) -WindowStyle Hidden -WorkingDirectory $root
}
Wait-Wedding 'Verifico il sito sulla LAN' {
    try { return (Invoke-WebRequest $url -UseBasicParsing -TimeoutSec 5).Content.Contains('hero-title') } catch { return $false }
} 30
Write-Host "Sul telefono apri $url (massimo due ore). Avvia sito termina la condivisione."
& "$PSScriptRoot\Show-WeddingQR.ps1" -Url $url
