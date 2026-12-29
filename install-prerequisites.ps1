# ============================================================
# CopperFlow - Automatic Environment Setup Installer
# Run this as Administrator in PowerShell
# ============================================================

Write-Host ""
Write-Host "============================================================" -ForegroundColor Cyan
Write-Host "  CopperFlow - Automatic Environment Setup" -ForegroundColor Cyan
Write-Host "  Installing: Java 17, Apache Maven, MySQL 8" -ForegroundColor Cyan
Write-Host "============================================================" -ForegroundColor Cyan
Write-Host ""

# Check for admin
$isAdmin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $isAdmin) {
    Write-Host "[ERROR] Please run PowerShell as Administrator!" -ForegroundColor Red
    Write-Host "Right-click PowerShell -> 'Run as Administrator'" -ForegroundColor Yellow
    Read-Host "Press Enter to exit"
    exit
}

# ---- Step 1: Java 17 ----
Write-Host "[1/3] Installing Java 17 JDK (Eclipse Temurin)..." -ForegroundColor Yellow
winget install --id EclipseAdoptium.Temurin.17.JDK --accept-source-agreements --accept-package-agreements -e --silent
if ($LASTEXITCODE -eq 0) {
    Write-Host "[OK] Java 17 installed!" -ForegroundColor Green
} else {
    Write-Host "[WARN] Java install may have failed or already installed." -ForegroundColor Yellow
}
Write-Host ""

# ---- Step 2: Maven ----
Write-Host "[2/3] Installing Apache Maven..." -ForegroundColor Yellow
winget install --id Apache.Maven --accept-source-agreements --accept-package-agreements -e --silent
if ($LASTEXITCODE -eq 0) {
    Write-Host "[OK] Maven installed!" -ForegroundColor Green
} else {
    Write-Host "[WARN] Maven install may have failed or already installed." -ForegroundColor Yellow
}
Write-Host ""

# ---- Step 3: MySQL ----
Write-Host "[3/3] Installing MySQL 8 Server..." -ForegroundColor Yellow
Write-Host "      (MySQL installer will open - follow the setup wizard)" -ForegroundColor Gray
winget install --id Oracle.MySQL --accept-source-agreements --accept-package-agreements -e
if ($LASTEXITCODE -eq 0) {
    Write-Host "[OK] MySQL installed!" -ForegroundColor Green
} else {
    Write-Host "[WARN] MySQL install may have failed or already installed." -ForegroundColor Yellow
}
Write-Host ""

Write-Host "============================================================" -ForegroundColor Cyan
Write-Host "  Refreshing system PATH..." -ForegroundColor Cyan
Write-Host "============================================================" -ForegroundColor Cyan

# Refresh environment for current session
$env:Path = [System.Environment]::GetEnvironmentVariable("Path","Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path","User")

Write-Host ""
Write-Host "============================================================" -ForegroundColor Cyan
Write-Host "  Verifying Installations (open a NEW terminal to confirm):" -ForegroundColor Cyan
Write-Host "============================================================" -ForegroundColor Cyan

Write-Host ""
Write-Host "Java:" -ForegroundColor White
try { java -version 2>&1 | Write-Host -ForegroundColor Green } catch { Write-Host "Not found yet - open a new terminal" -ForegroundColor Yellow }

Write-Host ""
Write-Host "Maven:" -ForegroundColor White
try { mvn -version 2>&1 | Write-Host -ForegroundColor Green } catch { Write-Host "Not found yet - open a new terminal" -ForegroundColor Yellow }

Write-Host ""
Write-Host "MySQL:" -ForegroundColor White
try { mysql --version 2>&1 | Write-Host -ForegroundColor Green } catch { Write-Host "Not found yet - open a new terminal" -ForegroundColor Yellow }

Write-Host ""
Write-Host "============================================================" -ForegroundColor Green
Write-Host "  INSTALLATION COMPLETE! NEXT STEPS:" -ForegroundColor Green
Write-Host "============================================================" -ForegroundColor Green
Write-Host ""
Write-Host "1. Open a NEW PowerShell terminal (for PATH to refresh)" -ForegroundColor White
Write-Host ""
Write-Host "2. Open MySQL Workbench -> Run this SQL:" -ForegroundColor White
Write-Host "   CREATE DATABASE IF NOT EXISTS expense_tracker;" -ForegroundColor Cyan
Write-Host "   Then run: C:\Users\Lenovo\Desktop\tracker\database\schema.sql" -ForegroundColor Cyan
Write-Host ""
Write-Host "3. If you set a MySQL password, update application.properties:" -ForegroundColor White
Write-Host "   File: C:\Users\Lenovo\Desktop\tracker\backend\src\main\resources\application.properties" -ForegroundColor Cyan
Write-Host "   Line: spring.datasource.password=YOUR_PASSWORD" -ForegroundColor Cyan
Write-Host ""
Write-Host "4. Start Backend (Terminal 1):" -ForegroundColor White
Write-Host "   cd C:\Users\Lenovo\Desktop\tracker\backend" -ForegroundColor Cyan
Write-Host "   mvn spring-boot:run" -ForegroundColor Cyan
Write-Host ""
Write-Host "5. Start Frontend (Terminal 2):" -ForegroundColor White
Write-Host "   cd C:\Users\Lenovo\Desktop\tracker\frontend" -ForegroundColor Cyan
Write-Host "   npm run dev" -ForegroundColor Cyan
Write-Host ""
Write-Host "6. Open browser at: http://localhost:5173" -ForegroundColor Green
Write-Host ""
Read-Host "Press Enter to close"
