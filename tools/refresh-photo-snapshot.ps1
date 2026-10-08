$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot
$photoDirectory = Join-Path $root 'assets\pic'
$outputPath = Join-Path $photoDirectory 'photos.js'
$imageExtensions = @('.avif', '.gif', '.jpg', '.jpeg', '.png', '.webp')

$files = @(
  Get-ChildItem -LiteralPath $photoDirectory -File |
    Where-Object { $imageExtensions -contains $_.Extension.ToLowerInvariant() } |
    Sort-Object Name |
    Select-Object -ExpandProperty Name
)

$json = ConvertTo-Json -InputObject $files
$content = "window.SIWEI_PHOTOS = $json;`n"
[System.IO.File]::WriteAllText($outputPath, $content, [System.Text.UTF8Encoding]::new($false))

Write-Host "Updated assets/pic/photos.js with $($files.Count) photo(s)."
