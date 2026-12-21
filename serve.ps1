param(
  [int]$Port = 8080,
  [switch]$NoBrowser
)

$ErrorActionPreference = 'Stop'
$root = [System.IO.Path]::GetFullPath($PSScriptRoot)
$rootPrefix = $root.TrimEnd('\') + '\'
$listener = New-Object System.Net.Sockets.TcpListener([System.Net.IPAddress]::Loopback, $Port)

try {
  $listener.Start()
} catch {
  Write-Host "Gagal memulai server di port $Port. Pastikan port tidak dipakai aplikasi lain." -ForegroundColor Red
  Write-Host $_.Exception.Message
  exit 1
}

$url = "http://localhost:$Port/index.html"
Write-Host ""
Write-Host "Aneka Galeri - local server aktif" -ForegroundColor Cyan
Write-Host "Toko   : http://localhost:$Port/index.html"
Write-Host "Admin  : http://localhost:$Port/admin.html"
Write-Host "Tekan Ctrl+C untuk menghentikan server."
Write-Host ""

if (-not $NoBrowser) {
  try {
    Start-Process $url | Out-Null
  } catch {
    # Browser tidak bisa dibuka otomatis; buka URL secara manual.
  }
}

function Send-Response {
  param(
    [System.Net.Sockets.NetworkStream]$Stream,
    [int]$StatusCode,
    [string]$StatusText,
    [string]$ContentType,
    [byte[]]$Body,
    [string]$Method
  )

  $headers = "HTTP/1.1 $StatusCode $StatusText`r`n" +
             "Content-Type: $ContentType`r`n" +
             "Content-Length: $($Body.Length)`r`n" +
             "Cache-Control: no-store, no-cache, must-revalidate`r`n" +
             "X-Content-Type-Options: nosniff`r`n" +
             "Connection: close`r`n`r`n"
  $headerBytes = [System.Text.Encoding]::ASCII.GetBytes($headers)
  $Stream.Write($headerBytes, 0, $headerBytes.Length)
  if ($Method -ne 'HEAD' -and $Body.Length -gt 0) {
    $Stream.Write($Body, 0, $Body.Length)
  }
  $Stream.Flush()
}

try {
  while ($true) {
    $client = $listener.AcceptTcpClient()
    try {
      $client.ReceiveTimeout = 5000
      $client.SendTimeout = 5000
      $stream = $client.GetStream()
      $reader = New-Object System.IO.StreamReader($stream, [System.Text.Encoding]::ASCII, $false, 1024, $true)

      $requestLine = $reader.ReadLine()
      if ([string]::IsNullOrWhiteSpace($requestLine)) {
        $client.Close()
        continue
      }

      while ($true) {
        $line = $reader.ReadLine()
        if ($null -eq $line -or $line -eq '') { break }
      }

      $parts = $requestLine -split ' '
      $method = if ($parts.Length -ge 1) { $parts[0].ToUpperInvariant() } else { 'GET' }
      $rawPath = if ($parts.Length -ge 2) { $parts[1] } else { '/' }

      if ($method -ne 'GET' -and $method -ne 'HEAD') {
        $body = [System.Text.Encoding]::UTF8.GetBytes('405 Method Not Allowed')
        Send-Response -Stream $stream -StatusCode 405 -StatusText 'Method Not Allowed' -ContentType 'text/plain; charset=utf-8' -Body $body -Method $method
        $client.Close()
        continue
      }

      $pathOnly = $rawPath.Split('?')[0]
      try {
        $pathOnly = [System.Uri]::UnescapeDataString($pathOnly)
      } catch {
        # Biarkan path apa adanya jika gagal decode.
      }

      $relative = $pathOnly.TrimStart('/').Replace('/', '\')
      if ([string]::IsNullOrWhiteSpace($relative)) { $relative = 'index.html' }

      $full = [System.IO.Path]::GetFullPath((Join-Path $root $relative))
      if (-not $full.StartsWith($rootPrefix, [System.StringComparison]::OrdinalIgnoreCase)) {
        $body = [System.Text.Encoding]::UTF8.GetBytes('403 Forbidden')
        Send-Response -Stream $stream -StatusCode 403 -StatusText 'Forbidden' -ContentType 'text/plain; charset=utf-8' -Body $body -Method $method
        $client.Close()
        continue
      }

      if (Test-Path -LiteralPath $full -PathType Container) {
        $full = Join-Path $full 'index.html'
      }

      if (Test-Path -LiteralPath $full -PathType Leaf) {
        $ext = [System.IO.Path]::GetExtension($full).ToLowerInvariant()
        $contentType = switch ($ext) {
          '.html' { 'text/html; charset=utf-8' }
          '.css'  { 'text/css; charset=utf-8' }
          '.js'   { 'application/javascript; charset=utf-8' }
          '.json' { 'application/json; charset=utf-8' }
          '.svg'  { 'image/svg+xml' }
          '.png'  { 'image/png' }
          '.jpg'  { 'image/jpeg' }
          '.jpeg' { 'image/jpeg' }
          '.webp' { 'image/webp' }
          '.ico'  { 'image/x-icon' }
          '.txt'  { 'text/plain; charset=utf-8' }
          default { 'application/octet-stream' }
        }
        $bytes = [System.IO.File]::ReadAllBytes($full)
        Send-Response -Stream $stream -StatusCode 200 -StatusText 'OK' -ContentType $contentType -Body $bytes -Method $method
      } else {
        $body = [System.Text.Encoding]::UTF8.GetBytes('404 Not Found')
        Send-Response -Stream $stream -StatusCode 404 -StatusText 'Not Found' -ContentType 'text/plain; charset=utf-8' -Body $body -Method $method
      }
    } catch {
      # Lanjutkan melayani request berikutnya.
    } finally {
      try { $client.Close() } catch { }
    }
  }
} finally {
  try { $listener.Stop() } catch { }
}
