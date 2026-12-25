# Local alias runner (no AI tokens needed).
#   .\alias.ps1                          list all aliases
#   .\alias.ps1 alias <name> <command>   define/replace an alias (command is any PowerShell)
#   .\alias.ps1 <name>                   run an alias
# Aliases live in aliases.json next to this script.
param([Parameter(ValueFromRemainingArguments)][string[]]$Rest)

$file = Join-Path $PSScriptRoot "aliases.json"
$map = [ordered]@{}
if (Test-Path $file) {
    (Get-Content $file -Raw | ConvertFrom-Json).PSObject.Properties | ForEach-Object { $map[$_.Name] = $_.Value }
}

if (-not $Rest -or $Rest.Count -eq 0 -or ($Rest[0] -eq 'alias' -and $Rest.Count -eq 1)) {
    if ($map.Count -eq 0) { "No aliases defined." } else { $map.GetEnumerator() | ForEach-Object { "{0} = {1}" -f $_.Key, $_.Value } }
    return
}

if ($Rest[0] -eq 'alias') {
    if ($Rest.Count -lt 3) { "Usage: alias <name> <command>"; return }
    $map[$Rest[1]] = ($Rest[2..($Rest.Count - 1)] -join ' ')
    $map | ConvertTo-Json | Set-Content $file -Encoding utf8
    "Alias '$($Rest[1])' = $($map[$Rest[1]])"
    return
}

$name = $Rest[0]
if (-not $map.Contains($name)) { "Unknown alias '$name'. Defined: $($map.Keys -join ', ')"; return }
Push-Location $PSScriptRoot
try { Invoke-Expression $map[$name] } finally { Pop-Location }
