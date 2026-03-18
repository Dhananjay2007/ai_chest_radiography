# Quick Reset Mock Data Script
# Opens the reset tool in your default browser

Write-Host ""
Write-Host "================================" -ForegroundColor Cyan
Write-Host "  MOCK DATA RESET TOOL" -ForegroundColor Yellow
Write-Host "================================" -ForegroundColor Cyan
Write-Host ""

$htmlFile = "reset-mock-data.html"
$fullPath = Join-Path -Path $PSScriptRoot -ChildPath $htmlFile

if (Test-Path $fullPath) {
    Write-Host "[OK] Found reset tool at:" -ForegroundColor Green
    Write-Host "   $fullPath" -ForegroundColor Gray
    Write-Host ""
    Write-Host "Opening in browser..." -ForegroundColor Cyan
    Write-Host ""
    
    # Open in default browser
    Start-Process $fullPath
    
    Write-Host "Instructions:" -ForegroundColor Yellow
    Write-Host "   1. Click 'Clear All' button" -ForegroundColor White
    Write-Host "   2. Click 'Reset to Mock' button" -ForegroundColor White
    Write-Host "   3. Sign in as vishnu@gmail.com" -ForegroundColor White
    Write-Host "   4. Check Timeline page" -ForegroundColor White
    Write-Host ""
    Write-Host "Expected: 2 COVID-19, 2 Thyroid, 1 Normal record" -ForegroundColor Green
    Write-Host ""
} else {
    Write-Host "[ERROR] reset-mock-data.html not found!" -ForegroundColor Red
    Write-Host "   Expected location: $fullPath" -ForegroundColor Gray
    Write-Host ""
}

Write-Host "Press any key to close..." -ForegroundColor Gray
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
