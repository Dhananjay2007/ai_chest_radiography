# Quick start script for Flask backend
# Run this after setup.ps1 to start the server

Write-Host "=== Starting Flask Backend Server ===" -ForegroundColor Cyan
Write-Host ""

# Activate virtual environment
if (Test-Path "venv\Scripts\Activate.ps1") {
    & "venv\Scripts\Activate.ps1"
    Write-Host "✓ Virtual environment activated" -ForegroundColor Green
} else {
    Write-Host "✗ Virtual environment not found! Run setup.ps1 first." -ForegroundColor Red
    exit 1
}

# Start Flask server
Write-Host ""
Write-Host "Starting Flask server on http://localhost:5000" -ForegroundColor Yellow
Write-Host "API Documentation: http://localhost:5000/api/health" -ForegroundColor Cyan
Write-Host ""
Write-Host "Press Ctrl+C to stop the server" -ForegroundColor Yellow
Write-Host ""

python app.py
