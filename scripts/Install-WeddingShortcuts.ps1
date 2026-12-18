$ErrorActionPreference = 'Stop'
$desktop = [Environment]::GetFolderPath('DesktopDirectory')
$shell = New-Object -ComObject WScript.Shell
foreach ($item in @{'Avvia sito'='Home'; 'Admin'='Admin'; 'Test mobile'='Mobile'; 'Arresta sito'='Stop'}.GetEnumerator()) {
    $file = Join-Path $desktop "Roberto & Sara - $($item.Key).lnk"
    $link = $shell.CreateShortcut($file)
    $link.TargetPath = "$env:SystemRoot\System32\WindowsPowerShell\v1.0\powershell.exe"
    $link.WorkingDirectory = Split-Path $PSScriptRoot -Parent
    $argsText = if ($item.Value -eq 'Stop') { '"' + $PSScriptRoot + '\Stop-Wedding.ps1"' } else { '"' + $PSScriptRoot + '\Start-Wedding.ps1" -Mode ' + $item.Value }
    $link.Arguments = '-NoProfile -ExecutionPolicy Bypass -File ' + $argsText
    $link.Save()
    if ($shell.CreateShortcut($file).Arguments -ne $link.Arguments) { throw "Controlla $file" }
    Write-Host $file
}
