$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot
$photoDirectory = Join-Path $root 'assets\pic'
$outputPath = Join-Path $photoDirectory 'photos.js'
$imageExtensions = @('.avif', '.gif', '.jpg', '.jpeg', '.png', '.webp')

# A fresh checkout has the public copies but no private camera originals.
$originals = Get-ChildItem -LiteralPath $photoDirectory -File |
  Where-Object { $imageExtensions -contains $_.Extension.ToLowerInvariant() }
$large = [ordered]@{}
$previews = [ordered]@{}
function Get-PhotoVersions($folder, $versions) {
  $directory = Join-Path $photoDirectory $folder
  if (!(Test-Path -LiteralPath $directory)) { return }
  foreach ($copy in Get-ChildItem -LiteralPath $directory -File -Filter '*.webp') {
    $original = Get-Item -LiteralPath (Join-Path $photoDirectory $copy.BaseName) -ErrorAction SilentlyContinue
    if (!$original -or $copy.LastWriteTimeUtc -ge $original.LastWriteTimeUtc) {
      $versions[$copy.BaseName] = (Get-FileHash -LiteralPath $copy.FullName -Algorithm SHA256).Hash.Substring(0, 12).ToLowerInvariant()
    }
  }
}
Get-PhotoVersions 'large' $large
Get-PhotoVersions 'previews' $previews
[string[]]$files = @(
  (@($large.Keys) + @($originals.Name)) | Where-Object { $_ } |
    Sort-Object -Unique -Property @{ Expression = { [regex]::Replace($_, '\d+', { param($n) $n.Value.PadLeft(10, '0') }) } } -Culture zh-CN
)

$json = ConvertTo-Json -InputObject $files
$versions = ConvertTo-Json -InputObject $previews
$copies = ConvertTo-Json -InputObject $large
$content = "window.SIWEI_PHOTOS = $json;`nwindow.SIWEI_PREVIEWS = $versions;`nwindow.SIWEI_LARGE = $copies;`n"
$encoding = [System.Text.UTF8Encoding]::new($false)
[System.IO.File]::WriteAllText($outputPath, $content.Replace("`r`n", "`n"), $encoding)
$version = (Get-FileHash -LiteralPath $outputPath -Algorithm SHA256).Hash.Substring(0, 12).ToLowerInvariant()
foreach ($page in @('index.html', 'journey.html')) {
  $path = Join-Path $root $page
  $markup = [System.IO.File]::ReadAllText($path)
  $markup = $markup -replace 'assets/pic/photos\.js(\?v=[a-f0-9]+)?', "assets/pic/photos.js?v=$version"
  [System.IO.File]::WriteAllText($path, $markup, $encoding)
}
Write-Host "Updated $($files.Count) photos, $($large.Count) large copies and $($previews.Count) previews."
