#Requires -RunAsAdministrator
$ErrorActionPreference = 'Stop'
if (!(Get-NetFirewallRule -Name WeddingLocalBackend -ErrorAction SilentlyContinue)) {
    New-NetFirewallRule -Name WeddingLocalBackend -DisplayName 'Wedding - blocca porte Supabase' -Direction Inbound -Action Block -Profile Any -Protocol TCP -LocalPort 54321,54322,54323,54327,55324
}
if (!(Get-NetFirewallRule -Name WeddingPrivateSite -ErrorAction SilentlyContinue)) {
    New-NetFirewallRule -Name WeddingPrivateSite -DisplayName 'Wedding - sito privato' -Direction Inbound -Action Allow -Profile Private -Protocol TCP -LocalPort 3000 -RemoteAddress LocalSubnet -Program (Get-Command node.exe).Source
}
