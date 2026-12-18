param([string]$Url)
$ErrorActionPreference = 'Stop'
if (!$Url) {
    $site = Get-NetTCPConnection -LocalPort 3000 -State Listen | Where-Object LocalAddress -Match '^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)' | Select-Object -First 1
    if (!$site) { throw 'Avvia prima Test mobile.' }
    $link = (Get-Clipboard -Raw).Trim()
    if ($link -notmatch '^http://127\.0\.0\.1:3000/invite/([a-fA-F0-9]{64})$') { throw 'Copia un link demo dalla dashboard.' }
    $Url = "http://$($site.LocalAddress):3000/invite/$($Matches[1])"
}
$env:WEDDING_QR_LIB = Join-Path (Split-Path (Get-Command npm.cmd).Source) 'node_modules\npm\node_modules\qrcode-terminal'
if (Test-Path $env:WEDDING_QR_LIB) {
    $Url | node -e "require(process.env.WEDDING_QR_LIB).generate(require('fs').readFileSync(0,'utf8').trim(),{small:true})"
} else { Write-Host 'QR non disponibile in questa installazione npm.' }
