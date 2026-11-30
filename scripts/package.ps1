$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)
$root = (Get-Location).Path
$dist = Join-Path $root 'dist'
node scripts/build.cjs
if ($LASTEXITCODE -ne 0) { throw 'Build failed' }
$manifest = Get-Content -Raw -LiteralPath (Join-Path $dist 'manifest.json') | ConvertFrom-Json
$id = $manifest.id
if ($id -ne 'obsidian-singularity-graph') { throw 'Unexpected plugin ID' }
$version = $manifest.version
if ($version -notmatch '^\d+\.\d+\.\d+$') { throw 'Unexpected version' }
$stage = Join-Path $dist $id
New-Item -ItemType Directory -Force -Path $stage | Out-Null
$files = @('main.js','manifest.json','styles.css')
foreach ($file in $files) { Copy-Item -LiteralPath (Join-Path $dist $file) -Destination (Join-Path $stage $file) -Force }
$zip = Join-Path $dist "$id-$version.zip"
Compress-Archive -LiteralPath $stage -DestinationPath $zip -Force
$hashes = @()
foreach ($file in $files) { $h = Get-FileHash -LiteralPath (Join-Path $stage $file) -Algorithm SHA256; $hashes += "$($h.Hash.ToLowerInvariant())  $file" }
$h = Get-FileHash -LiteralPath $zip -Algorithm SHA256
$hashes += "$($h.Hash.ToLowerInvariant())  $id-$version.zip"
$hashes | Set-Content -LiteralPath (Join-Path $dist 'SHA256SUMS.txt') -Encoding ascii
node scripts/demo-vault.cjs
if ($LASTEXITCODE -ne 0) { throw 'Demo generation failed' }
Write-Output "Packaged: $zip"
