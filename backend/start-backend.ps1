# ============================================================================
# 🚀 AI RADIOLOGIST BACKEND - STARTUP SCRIPT
# ============================================================================

Write-Host "`n" -NoNewline
Write-Host "============================================================================" -ForegroundColor Cyan
Write-Host "🚀 AI RADIOLOGIST BACKEND - STARTING UP" -ForegroundColor Cyan
Write-Host "============================================================================`n" -ForegroundColor Cyan

# Check if in backend directory
if (-not (Test-Path "app.py")) {
    Write-Host "❌ Error: app.py not found!" -ForegroundColor Red
    Write-Host "   Please run this script from the backend/ directory" -ForegroundColor Yellow
    Write-Host "   cd backend" -ForegroundColor White
    exit 1
}

# Check Python installation
Write-Host "📦 Checking Python installation..." -ForegroundColor Yellow
try {
    $pythonVersion = python --version 2>&1
    Write-Host "   ✅ $pythonVersion" -ForegroundColor Green
} catch {
    Write-Host "   ❌ Python not found! Please install Python 3.8+" -ForegroundColor Red
    exit 1
}

# Check virtual environment
if (Test-Path ".venv") {
    Write-Host "📦 Activating virtual environment..." -ForegroundColor Yellow
    & ".\.venv\Scripts\Activate.ps1"
    Write-Host "   ✅ Virtual environment activated" -ForegroundColor Green
} else {
    Write-Host "⚠️  No virtual environment found (.venv)" -ForegroundColor Yellow
    Write-Host "   Using global Python installation" -ForegroundColor White
}

# Check if requirements are installed
Write-Host "`n📦 Checking dependencies..." -ForegroundColor Yellow
$missingPackages = @()

$requiredPackages = @("flask", "flask_cors", "PIL", "numpy", "google.generativeai", "torch")
foreach ($package in $requiredPackages) {
    python -c "import $package" 2>$null
    if ($LASTEXITCODE -ne 0) {
        $missingPackages += $package
    }
}

if ($missingPackages.Count -gt 0) {
    Write-Host "   ⚠️  Missing packages detected!" -ForegroundColor Yellow
    Write-Host "   Missing: $($missingPackages -join ', ')" -ForegroundColor Red
    Write-Host "`n   Installing dependencies..." -ForegroundColor Yellow
    pip install -r requirements.txt
    if ($LASTEXITCODE -ne 0) {
        Write-Host "   ❌ Failed to install dependencies!" -ForegroundColor Red
        exit 1
    }
} else {
    Write-Host "   ✅ All dependencies installed" -ForegroundColor Green
}

# Check for .env file
Write-Host "`n🔐 Checking configuration..." -ForegroundColor Yellow
if (-not (Test-Path ".env")) {
    Write-Host "   ⚠️  No .env file found!" -ForegroundColor Yellow
    Write-Host "   Creating .env from .env.example..." -ForegroundColor White
    if (Test-Path ".env.example") {
        Copy-Item ".env.example" ".env"
        Write-Host "   ✅ .env file created" -ForegroundColor Green
        Write-Host "   ⚠️  Please add your GEMINI_API_KEY to .env" -ForegroundColor Yellow
        Write-Host "   Get API key: https://aistudio.google.com/app/apikey" -ForegroundColor Cyan
    }
} else {
    Write-Host "   ✅ .env file found" -ForegroundColor Green
}

# Check for COVID model file
Write-Host "`n🧠 Checking AI models..." -ForegroundColor Yellow
if (Test-Path "covid_classifier_quicktest.pth") {
    Write-Host "   ✅ COVID-19 model found (covid_classifier_quicktest.pth)" -ForegroundColor Green
} else {
    Write-Host "   ⚠️  COVID-19 model not found!" -ForegroundColor Yellow
    Write-Host "   Expected: covid_classifier_quicktest.pth" -ForegroundColor White
    Write-Host "   Analysis will work without it, but COVID detection will be disabled" -ForegroundColor Yellow
}

# Check if port 5000 is available
Write-Host "`n🔌 Checking port availability..." -ForegroundColor Yellow
$portInUse = Get-NetTCPConnection -LocalPort 5000 -ErrorAction SilentlyContinue
if ($portInUse) {
    Write-Host "   ⚠️  Port 5000 is already in use!" -ForegroundColor Yellow
    Write-Host "   Attempting to kill existing process..." -ForegroundColor White
    $processId = $portInUse[0].OwningProcess
    Stop-Process -Id $processId -Force -ErrorAction SilentlyContinue
    Start-Sleep -Seconds 2
    Write-Host "   ✅ Port 5000 is now available" -ForegroundColor Green
} else {
    Write-Host "   ✅ Port 5000 is available" -ForegroundColor Green
}

Write-Host "`n" -NoNewline
Write-Host "============================================================================" -ForegroundColor Cyan
Write-Host "✅ PRE-FLIGHT CHECKS COMPLETE - STARTING SERVER" -ForegroundColor Green
Write-Host "============================================================================`n" -ForegroundColor Cyan

Write-Host "🌐 Server will start on: http://localhost:5000" -ForegroundColor Cyan
Write-Host "📝 Press Ctrl+C to stop the server`n" -ForegroundColor Yellow

# Start the server
python app.py
