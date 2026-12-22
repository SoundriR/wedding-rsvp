$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
Set-Location -LiteralPath $root
$base = 'http://127.0.0.1:3000'
$cli = Join-Path $root 'node_modules\.bin\supabase.cmd'
$next = Join-Path $root 'node_modules\next\dist\bin\next'
$mobile = Join-Path $root 'scripts\mobile.cjs'
$lock = New-Object System.Threading.Mutex($false,'Local\Wedding-RSVP-3000')

function Wait-Wedding($description, $test, $seconds = 120) {
    Write-Host "$description..."
    $until = (Get-Date).AddSeconds($seconds)
    do {
        if (& $test) { return }
        Start-Sleep 2
    } while ((Get-Date) -lt $until)
    throw "Timeout: $description. Controlla Docker Desktop e la porta 3000."
}

function Test-Engine {
    $ErrorActionPreference = "Continue"
    docker info --format '{{.ServerVersion}}' *> $null
    return ($LASTEXITCODE -eq 0)
}

function Test-WeddingBackend {
    $ErrorActionPreference = "Continue"
    docker exec supabase_db_wedding-rsvp pg_isready -U postgres *> $null
    if ($LASTEXITCODE) { return $false }
    node --env-file=.env.local scripts/check-local.cjs *> $null
    return ($LASTEXITCODE -eq 0)
}

function Get-WeddingProcesses {
    $worker = Join-Path $root 'node_modules\next\dist\server\lib\start-server.js'
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Where-Object {
        $_.CommandLine -match ('^("[^"]+"|\S+)\s+(?:(?:-r|--require) \./scripts/private-logs\.cjs )?"?' + [regex]::Escape($worker) + '"?(\s|$)') -or
        $_.CommandLine -match ('^("[^"]+"|\S+)\s+(?:(?:-r|--require) \./scripts/private-logs\.cjs )?"?' + [regex]::Escape($next) + '"?\s+dev(\s|$)') -or
        $_.CommandLine -match ('^("[^"]+"|\S+)\s+(?:(?:-r|--require) \./scripts/private-logs\.cjs )?"?' + [regex]::Escape($mobile) + '"?\s')
    }
}

function Stop-WeddingProcess($process) {
    $current = Get-CimInstance Win32_Process -Filter "ProcessId=$($process.ProcessId)"
    if ($current -and $current.CreationDate -eq $process.CreationDate -and $current.CommandLine -eq $process.CommandLine) {
        Stop-Process -Id $current.ProcessId -ErrorAction SilentlyContinue
    }
}

function Test-WeddingPage {
    try {
        $response = Invoke-WebRequest $base -UseBasicParsing -TimeoutSec 10
        return ($response.StatusCode -eq 200 -and $response.Content.Contains('hero-title'))
    } catch { return $false }
}

function Show-WeddingError($failure) {
    Write-Host $failure.Exception.Message -ForegroundColor Red
    if (!$NoBrowser) { Read-Host 'Premi Invio per chiudere' | Out-Null }
}
