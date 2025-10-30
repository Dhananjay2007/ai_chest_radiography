# Flask Backend Setup Script for Windows
# This script automates the setup process for the OCR backend

Write-Host "=== AI Radiologist Backend Setup ===" -ForegroundColor Cyan
Write-Host ""

# Step 1: Check Python installation
Write-Host "Checking Python installation..." -ForegroundColor Yellow
try {
    $pythonVersion = python --version 2>&1
    Write-Host "✓ Found: $pythonVersion" -ForegroundColor Green
} catch {
    Write-Host "✗ Python not found! Please install Python 3.9+ from https://www.python.org/" -ForegroundColor Red
    exit 1
}

# Step 2: Check/Install Tesseract OCR
Write-Host ""
Write-Host "Checking Tesseract OCR installation..." -ForegroundColor Yellow
$tesseractPath = "C:\Program Files\Tesseract-OCR\tesseract.exe"
if (Test-Path $tesseractPath) {
    Write-Host "✓ Tesseract OCR already installed at: $tesseractPath" -ForegroundColor Green
} else {
    Write-Host "✗ Tesseract OCR not found!" -ForegroundColor Red
    Write-Host "  Installing via Chocolatey..." -ForegroundColor Yellow
    
    # Check if Chocolatey is installed
    if (Get-Command choco -ErrorAction SilentlyContinue) {
        choco install tesseract -y
        Write-Host "✓ Tesseract OCR installed successfully!" -ForegroundColor Green
    } else {
        Write-Host "  Chocolatey not found. Please install manually:" -ForegroundColor Yellow
        Write-Host "  1. Download from: https://github.com/UB-Mannheim/tesseract/wiki" -ForegroundColor White
        Write-Host "  2. Install and add to PATH" -ForegroundColor White
        Write-Host "  3. Re-run this script" -ForegroundColor White
        exit 1
    }
}

# Step 3: Create virtual environment
Write-Host ""
Write-Host "Creating virtual environment..." -ForegroundColor Yellow
if (Test-Path "venv") {
    Write-Host "✓ Virtual environment already exists" -ForegroundColor Green
} else {
    python -m venv venv
    Write-Host "✓ Virtual environment created" -ForegroundColor Green
}

# Step 4: Activate virtual environment and install dependencies
Write-Host ""
Write-Host "Installing Python dependencies..." -ForegroundColor Yellow
& "venv\Scripts\Activate.ps1"
pip install -r requirements.txt
Write-Host "✓ Dependencies installed successfully!" -ForegroundColor Green

# Step 5: Create .env file if it doesn't exist
Write-Host ""
Write-Host "Configuring environment variables..." -ForegroundColor Yellow
if (Test-Path ".env") {
    Write-Host "✓ .env file already exists" -ForegroundColor Green
} else {
    Copy-Item ".env.example" ".env"
    Write-Host "✓ Created .env file from template" -ForegroundColor Green
}

# Step 6: Test installation
Write-Host ""
Write-Host "Testing Flask server..." -ForegroundColor Yellow
Write-Host "Starting server on http://localhost:5000" -ForegroundColor Cyan
Write-Host ""
Write-Host "Press Ctrl+C to stop the server" -ForegroundColor Yellow
Write-Host ""
python app.py
