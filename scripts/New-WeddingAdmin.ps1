$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath (Split-Path $PSScriptRoot -Parent)
$email = Read-Host 'Email del nuovo amministratore locale'
$password = Read-Host 'Password (almeno 12 caratteri)' -AsSecureString
$ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($password)
try {
    $OutputEncoding = New-Object Text.UTF8Encoding($false)
    @{ email=$email; password=[Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr) } |
        ConvertTo-Json -Compress | node --env-file=.env.local scripts/new-admin.cjs
    if ($LASTEXITCODE) { throw 'Creazione fallita. Verifica email, password e Supabase locale. Usa una nuova email.' }
} finally {
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr)
    $password.Dispose()
}
