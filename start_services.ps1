# RESQ-MESH Multi-Service Launcher
# Starts the AI Service (:8100), BLE Gateway (:8000), and Node.js Backend (:8080)

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "  RESQ-MESH Disaster Response Ecosystem - Starting Services" -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

$Root = Split-Path -Parent $MyInvocation.MyCommand.Path

# 1. Start Python AI Service (:8100)
Write-Host "`n[1/3] Starting AI Service on port 8100..." -ForegroundColor Yellow
$AiJob = Start-Process python -ArgumentList "-m uvicorn main:app --host 0.0.0.0 --port 8100" -WorkingDirectory "$Root\Model\backend" -PassThru -NoNewWindow
Write-Host "      AI Service PID: $($AiJob.Id) (http://localhost:8100/health)" -ForegroundColor Green

# 2. Start Python BLE Mesh Gateway (:8000)
Write-Host "`n[2/3] Starting BLE Mesh Gateway on port 8000..." -ForegroundColor Yellow
$GwJob = Start-Process python -ArgumentList "-m uvicorn main:app --host 0.0.0.0 --port 8000" -WorkingDirectory "$Root\BLE_MESH\server" -PassThru -NoNewWindow
Write-Host "      BLE Gateway PID: $($GwJob.Id) (http://localhost:8000/docs)" -ForegroundColor Green

# 3. Start Node.js Backend (:8080)
Write-Host "`n[3/3] Starting Node.js Backend on port 8080..." -ForegroundColor Yellow
Write-Host "      REST API:    http://localhost:8080/api/v1/health" -ForegroundColor Green
Write-Host "      Socket.io:   ws://localhost:8080" -ForegroundColor Green
Write-Host "`nPress Ctrl+C to terminate all services." -ForegroundColor Cyan

try {
    Set-Location "$Root"
    node Backend/app.js
} finally {
    Write-Host "`nShutting down microservices..." -ForegroundColor Yellow
    if ($AiJob -and !$AiJob.HasExited) { Stop-Process -Id $AiJob.Id -Force }
    if ($GwJob -and !$GwJob.HasExited) { Stop-Process -Id $GwJob.Id -Force }
    Write-Host "All services stopped cleanly." -ForegroundColor Green
}
