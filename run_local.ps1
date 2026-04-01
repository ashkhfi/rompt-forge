# Prompt Forge - Smarter Local Run Script (Windows)

Write-Host "--- FORGE GRID INITIALIZATION ---" -ForegroundColor Yellow

# 0. Kill existing processes on target ports (Prevent Zombies)
Write-Host "Checking for orphan processes on port 8001 and 5173..." -ForegroundColor Gray
$pids = Get-NetTCPConnection -LocalPort 8001, 5173 -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess -Unique
foreach ($p in $pids) {
    try {
        Stop-Process -Id $p -Force
        Write-Host "Terminated orphan PID: $p" -ForegroundColor Cyan
    } catch {}
}

# 1. Start Backend with Watchdog
Write-Host "Launching Backend (Port 8001)..." -ForegroundColor Green
cd backend
if (!(Test-Path venv)) {
    python -m venv venv
    .\venv\Scripts\pip install -r requirements.txt watchfiles
}

# Run Uvicorn in a way that respects reload correctly
# Using --reload-dir to focus only on backend folder
$backendJob = Start-Process -FilePath ".\venv\Scripts\python.exe" -ArgumentList "-m uvicorn main:app --host 0.0.0.0 --port 8001 --reload --reload-dir ." -NoNewWindow -PassThru
cd ..

# 2. Start Frontend
Write-Host "Launching Frontend (Port 5173)..." -ForegroundColor Magenta
cd frontend
if (!(Test-Path node_modules)) {
    npm install
}
$frontendJob = Start-Process -FilePath "npm.cmd" -ArgumentList "run dev -- --host" -NoNewWindow -PassThru
cd ..

Write-Host "`n---" -ForegroundColor Yellow
Write-Host "MESH STABLE v1.5 READY" -ForegroundColor Green
Write-Host "Backend Telemetry: http://localhost:8001" -ForegroundColor Green
Write-Host "Frontend Interface: http://localhost:5173" -ForegroundColor Magenta
Write-Host "---`n" -ForegroundColor Yellow

Write-Host "KEEP THIS WINDOW OPEN. Press Ctrl+C to stop both services." -ForegroundColor White

# Keep script alive and trap exit
try {
    while ($true) { Start-Sleep -Seconds 1 }
} finally {
    Write-Host "`nShutting down FORGE Cluster..." -ForegroundColor Red
    Stop-Process -Id $backendJob.Id -ErrorAction SilentlyContinue
    Stop-Process -Id $frontendJob.Id -ErrorAction SilentlyContinue
    Write-Host "Cleanup complete." -ForegroundColor Gray
}
