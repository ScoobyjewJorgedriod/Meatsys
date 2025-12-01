# MeatSys - PowerShell HTTP Server
# Simple HTTP server for serving the MeatSys application on localhost:8000

param(
    [int]$Port = 8000
)

Write-Host " Mercado Meat Shop HTTP Server" -ForegroundColor Cyan
Write-Host "=" * 60 -ForegroundColor Cyan
Write-Host "Starting HTTP Server..." -ForegroundColor Green
Write-Host ""

# Get the directory where this script is located
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path

$HttpListener = New-Object System.Net.HttpListener
$HttpListener.Prefixes.Add("http://localhost:$Port/")

try {
    $HttpListener.Start()
    Write-Host "✓ Server running on http://localhost:$Port" -ForegroundColor Green
    Write-Host "✓ Open browser and go to: http://localhost:$Port/index.html" -ForegroundColor Green
    Write-Host ""
    Write-Host "Press Ctrl+C to stop the server" -ForegroundColor Yellow
    Write-Host "=" * 60 -ForegroundColor Cyan
    Write-Host ""

    while ($HttpListener.IsListening) {
        $Context = $HttpListener.GetContext()
        $Request = $Context.Request
        $Response = $Context.Response

        # Get requested path
        $Path = $Request.Url.LocalPath
        if ($Path -eq "/") {
            $Path = "/index.html"
        }

        # Build full file path
        $FilePath = Join-Path $ScriptDir $Path.TrimStart("/")
        
        Write-Host "[$([DateTime]::Now.ToString('HH:mm:ss'))] $($Request.HttpMethod) $Path" -ForegroundColor Yellow

        if (Test-Path $FilePath) {
            # Serve the file
            $FileContent = [System.IO.File]::ReadAllBytes($FilePath)
            $Response.ContentType = Get-ContentType $FilePath
            $Response.ContentLength64 = $FileContent.Length
            $Response.OutputStream.Write($FileContent, 0, $FileContent.Length)
            Write-Host "  → 200 OK" -ForegroundColor Green
        } else {
            # 404 Not Found
            $Response.StatusCode = 404
            $NotFoundContent = [System.Text.Encoding]::UTF8.GetBytes("404 Not Found: $Path")
            $Response.OutputStream.Write($NotFoundContent, 0, $NotFoundContent.Length)
            Write-Host "  → 404 Not Found" -ForegroundColor Red
        }

        $Response.OutputStream.Close()
    }
} catch {
    Write-Host "Error: $_" -ForegroundColor Red
} finally {
    $HttpListener.Stop()
    $HttpListener.Close()
    Write-Host ""
    Write-Host "Server stopped" -ForegroundColor Yellow
}

function Get-ContentType {
    param([string]$Path)
    
    $Extension = [System.IO.Path]::GetExtension($Path).ToLower()
    
    switch ($Extension) {
        ".html" { return "text/html; charset=utf-8" }
        ".css" { return "text/css" }
        ".js" { return "application/javascript" }
        ".json" { return "application/json" }
        ".png" { return "image/png" }
        ".jpg" { return "image/jpeg" }
        ".gif" { return "image/gif" }
        ".svg" { return "image/svg+xml" }
        ".ico" { return "image/x-icon" }
        ".ttf" { return "font/ttf" }
        ".woff" { return "font/woff" }
        ".woff2" { return "font/woff2" }
        default { return "application/octet-stream" }
    }
}
