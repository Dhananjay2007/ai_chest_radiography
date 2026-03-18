# Test if backend is running and accessible
Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "🧪 TESTING BACKEND API" -ForegroundColor Cyan
Write-Host "========================================`n" -ForegroundColor Cyan

$baseUrl = "http://localhost:5000"

# Test 1: Health Check
Write-Host "Test 1: Health Check Endpoint" -ForegroundColor Yellow
try {
    $response = Invoke-WebRequest -Uri "$baseUrl/api/health" -Method GET -UseBasicParsing
    $data = $response.Content | ConvertFrom-Json
    Write-Host "✅ Health check passed!" -ForegroundColor Green
    Write-Host "   Status: $($data.status)" -ForegroundColor White
    Write-Host "   Message: $($data.message)" -ForegroundColor White
    Write-Host "   Gemini Available: $($data.gemini_available)" -ForegroundColor White
} catch {
    Write-Host "❌ Health check failed: $_" -ForegroundColor Red
    Write-Host "`n⚠️  Make sure backend is running:" -ForegroundColor Yellow
    Write-Host "   cd backend" -ForegroundColor White
    Write-Host "   python app.py" -ForegroundColor White
    exit 1
}

Write-Host ""

# Test 2: Check if analyze endpoint exists
Write-Host "Test 2: Analysis Endpoint (OPTIONS)" -ForegroundColor Yellow
try {
    $response = Invoke-WebRequest -Uri "$baseUrl/api/analyze" -Method OPTIONS -UseBasicParsing
    Write-Host "✅ Analysis endpoint accessible!" -ForegroundColor Green
    Write-Host "   Status Code: $($response.StatusCode)" -ForegroundColor White
} catch {
    Write-Host "❌ Analysis endpoint test failed: $_" -ForegroundColor Red
    exit 1
}

Write-Host ""

# Test 3: Check OCR endpoint
Write-Host "Test 3: OCR Endpoint Check" -ForegroundColor Yellow
try {
    $headers = @{
        "Content-Type" = "application/json"
    }
    $body = @{
        "test" = "true"
    } | ConvertTo-Json
    
    $response = Invoke-WebRequest -Uri "$baseUrl/api/ocr/extract" -Method POST -Headers $headers -Body $body -UseBasicParsing -ErrorAction SilentlyContinue
    if ($response.StatusCode -eq 400 -or $response.StatusCode -eq 503) {
        Write-Host "✅ OCR endpoint exists (returned expected error)" -ForegroundColor Green
    }
} catch {
    if ($_.Exception.Response.StatusCode -eq 400 -or $_.Exception.Response.StatusCode -eq 503) {
        Write-Host "✅ OCR endpoint exists (returned expected error)" -ForegroundColor Green
    } else {
        Write-Host "⚠️  OCR endpoint check inconclusive" -ForegroundColor Yellow
    }
}

Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "✅ BACKEND API TESTS COMPLETE!" -ForegroundColor Green
Write-Host "========================================`n" -ForegroundColor Cyan

Write-Host "📋 Available Endpoints:" -ForegroundColor Cyan
Write-Host "   • GET  $baseUrl/api/health" -ForegroundColor White
Write-Host "   • POST $baseUrl/api/analyze" -ForegroundColor White
Write-Host "   • POST $baseUrl/api/ocr/extract" -ForegroundColor White
Write-Host "   • POST $baseUrl/api/ocr/batch" -ForegroundColor White
Write-Host "   • POST $baseUrl/api/rag/chat" -ForegroundColor White

Write-Host "`n💡 Next steps:" -ForegroundColor Yellow
Write-Host "   1. Start frontend: npm run dev" -ForegroundColor White
Write-Host "   2. Upload images in the app" -ForegroundColor White
Write-Host "   3. Watch backend console for analysis logs" -ForegroundColor White
