$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path $PSScriptRoot -Parent
$manifest = Get-Content -LiteralPath (Join-Path $projectRoot 'manifest.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$version = $manifest.version
if ($version -notmatch '^\d+\.\d+\.\d+$') { throw 'Invalid manifest version' }
$files = @('manifest.json', 'dom-adapter.js', 'i18n.js', 'language-select.js', 'background.js', 'content.js', 'posts.js', 'replies.js', 'images.js', 'reply-bridge.js', 'page-bridge.js', 'popup.html', 'popup.js', 'options.html', 'options.css', 'options.js', 'relay-client.js', 'worker.js', 'relay-worker.js', 'gemini-worker.js', 'ollama-worker.js', 'image-worker.js', 'posts.css', 'post-cache.js', 'README.md', 'PRIVACY.md', 'CHANGELOG.md')
$files += Get-ChildItem -LiteralPath (Join-Path $projectRoot 'icons') -File | ForEach-Object { 'icons/' + $_.Name }
$files += 'assets/logo.svg'
$files += Get-ChildItem -LiteralPath (Join-Path $projectRoot 'offscreen') -Recurse -File | ForEach-Object { $_.FullName.Substring($projectRoot.Length + 1).Replace('\', '/') }
$files += Get-ChildItem -LiteralPath (Join-Path $projectRoot 'vendor') -Recurse -File | ForEach-Object { $_.FullName.Substring($projectRoot.Length + 1).Replace('\', '/') }
$files += Get-ChildItem -LiteralPath (Join-Path $projectRoot '_locales') -Recurse -File | ForEach-Object { $_.FullName.Substring($projectRoot.Length + 1).Replace('\', '/') }
foreach ($file in $files) {
  if (-not (Test-Path -LiteralPath (Join-Path $projectRoot $file) -PathType Leaf)) { throw "Missing package file: $file" }
}
foreach ($script in @('dom-adapter.js', 'i18n.js', 'language-select.js', 'background.js', 'content.js', 'posts.js', 'replies.js', 'images.js', 'reply-bridge.js', 'page-bridge.js', 'popup.js', 'options.js', 'worker.js', 'relay-client.js', 'relay-worker.js', 'gemini-worker.js', 'ollama-worker.js', 'image-worker.js', 'post-cache.js')) {
  & node --check (Join-Path $projectRoot $script)
  if ($LASTEXITCODE -ne 0) { throw "Syntax error: $script" }
}
$releaseDir = Join-Path $projectRoot 'release'
New-Item -ItemType Directory -Force -Path $releaseDir | Out-Null
$destination = Join-Path $releaseDir "XTrans-$version.zip"
if (Test-Path -LiteralPath $destination) { throw "Package already exists: $destination" }
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip = [IO.Compression.ZipFile]::Open($destination, [IO.Compression.ZipArchiveMode]::Create)
try {
  foreach ($file in $files) {
    [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, (Join-Path $projectRoot $file), $file, [IO.Compression.CompressionLevel]::Optimal) | Out-Null
  }
} finally { $zip.Dispose() }
$hash = (Get-FileHash -LiteralPath $destination -Algorithm SHA256).Hash.ToLowerInvariant()
[IO.File]::WriteAllText("$destination.sha256", "$hash  $([IO.Path]::GetFileName($destination))`n")
Write-Output "$destination`nSHA256: $hash"
