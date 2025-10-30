# Install Tesseract OCR for Windows
# Run this script as Administrator

Write-Host "=== Tesseract OCR Installation ===" -ForegroundColor Cyan
Write-Host ""

# Check if running as Administrator
$isAdmin = ([Security.Principal.WindowsPrincipal] [Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)

if (-not $isAdmin) {
    Write-Host "❌ This script must be run as Administrator!" -ForegroundColor Red
    Write-Host ""
    Write-Host "Right-click PowerShell and select 'Run as Administrator'" -ForegroundColor Yellow
    Write-Host "Then run this script again." -ForegroundColor Yellow
    pause
    exit 1
}

# Method 1: Try Chocolatey (recommended)
Write-Host "Checking for Chocolatey package manager..." -ForegroundColor Yellow
if (Get-Command choco -ErrorAction SilentlyContinue) {
    Write-Host "✅ Chocolatey found! Installing Tesseract..." -ForegroundColor Green
    choco install tesseract -y
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host ""
        Write-Host "✅ Tesseract OCR installed successfully!" -ForegroundColor Green
        Write-Host ""
        Write-Host "Testing installation..." -ForegroundColor Yellow
        tesseract --version
        
        Write-Host ""
        Write-Host "✅ Installation complete!" -ForegroundColor Green
        Write-Host "   Now restart the Flask backend server." -ForegroundColor Cyan
        pause
        exit 0
    } else {
        Write-Host "❌ Chocolatey installation failed!" -ForegroundColor Red
        Write-Host "   Trying manual installation..." -ForegroundColor Yellow
    }
} else {
    Write-Host "⚠️  Chocolatey not found. Installing Chocolatey first..." -ForegroundColor Yellow
    Write-Host ""
    Write-Host "Option 1: Install Chocolatey (recommended)" -ForegroundColor Cyan
    Write-Host "Run this command in PowerShell (Admin):" -ForegroundColor White
    Write-Host 'Set-ExecutionPolicy Bypass -Scope Process -Force; [System.Net.ServicePointManager]::SecurityProtocol = [System.Net.ServicePointManager]::SecurityProtocol -bor 3072; iex ((New-Object System.Net.WebClient).DownloadString("https://community.chocolatey.org/install.ps1"))' -ForegroundColor Gray
    Write-Host ""
    Write-Host "Then run: choco install tesseract -y" -ForegroundColor White
}

# Method 2: Manual download
Write-Host ""
Write-Host "=== Manual Installation Instructions ===" -ForegroundColor Cyan
Write-Host ""
Write-Host "1. Download Tesseract OCR installer:" -ForegroundColor Yellow
Write-Host "   https://github.com/UB-Mannheim/tesseract/wiki" -ForegroundColor White
Write-Host ""
Write-Host "2. Recommended version:" -ForegroundColor Yellow
Write-Host "   tesseract-ocr-w64-setup-5.3.3.20231005.exe" -ForegroundColor White
Write-Host ""
Write-Host "3. Run installer and install to:" -ForegroundColor Yellow
Write-Host "   C:\Program Files\Tesseract-OCR" -ForegroundColor White
Write-Host ""
Write-Host "4. Add to PATH (installer should do this automatically)" -ForegroundColor Yellow
Write-Host ""
Write-Host "5. Verify installation:" -ForegroundColor Yellow
Write-Host "   tesseract --version" -ForegroundColor White
Write-Host ""
Write-Host "6. Restart Flask backend:" -ForegroundColor Yellow
Write-Host "   cd backend" -ForegroundColor White
Write-Host "   python app.py" -ForegroundColor White
Write-Host ""

# Try to open download page
$response = Read-Host "Open download page in browser? (Y/N)"
if ($response -eq 'Y' -or $response -eq 'y') {
    Start-Process "https://github.com/UB-Mannheim/tesseract/wiki"
}

Write-Host ""
Write-Host "After manual installation, run the Flask backend again." -ForegroundColor Cyan
pause
