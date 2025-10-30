# Add Tesseract to System PATH permanently
# Run this script as Administrator

Write-Host "=== Adding Tesseract OCR to System PATH ===" -ForegroundColor Cyan
Write-Host ""

# Check if running as Administrator
$isAdmin = ([Security.Principal.WindowsPrincipal] [Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)

if (-not $isAdmin) {
    Write-Host "❌ This script must be run as Administrator!" -ForegroundColor Red
    Write-Host ""
    Write-Host "Right-click PowerShell and select 'Run as Administrator'" -ForegroundColor Yellow
    pause
    exit 1
}

$tesseractPath = "C:\Program Files\Tesseract-OCR"

# Check if Tesseract is installed
if (-not (Test-Path "$tesseractPath\tesseract.exe")) {
    Write-Host "❌ Tesseract not found at: $tesseractPath" -ForegroundColor Red
    Write-Host ""
    Write-Host "Please install Tesseract first:" -ForegroundColor Yellow
    Write-Host "  choco install tesseract" -ForegroundColor White
    Write-Host "  OR download from: https://github.com/UB-Mannheim/tesseract/wiki" -ForegroundColor White
    pause
    exit 1
}

Write-Host "✅ Tesseract found at: $tesseractPath" -ForegroundColor Green

# Get current PATH
$currentPath = [Environment]::GetEnvironmentVariable("Path", "Machine")

# Check if Tesseract is already in PATH
if ($currentPath -like "*$tesseractPath*") {
    Write-Host "✅ Tesseract is already in System PATH" -ForegroundColor Green
} else {
    Write-Host "Adding Tesseract to System PATH..." -ForegroundColor Yellow
    
    # Add to PATH
    $newPath = "$currentPath;$tesseractPath"
    [Environment]::SetEnvironmentVariable("Path", $newPath, "Machine")
    
    Write-Host "✅ Tesseract added to System PATH!" -ForegroundColor Green
}

Write-Host ""
Write-Host "Testing Tesseract..." -ForegroundColor Yellow

# Refresh PATH for current session
$env:PATH = [Environment]::GetEnvironmentVariable("Path", "Machine") + ";" + [Environment]::GetEnvironmentVariable("Path", "User")

# Test Tesseract
try {
    $version = tesseract --version 2>&1 | Select-Object -First 1
    Write-Host "✅ $version" -ForegroundColor Green
} catch {
    Write-Host "⚠️  Please restart PowerShell for PATH changes to take effect" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "=== Setup Complete ===" -ForegroundColor Cyan
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Yellow
Write-Host "1. Close and reopen PowerShell (to apply PATH changes)" -ForegroundColor White
Write-Host "2. Start Flask backend: cd backend; python app.py" -ForegroundColor White
Write-Host "3. Test OCR from React app" -ForegroundColor White
Write-Host ""
pause
