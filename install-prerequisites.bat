@echo off
echo ============================================================
echo   CopperFlow - Automatic Environment Setup Installer
echo   Installing: Java 17, Apache Maven, MySQL 8
echo ============================================================
echo.

:: Check for admin rights
net session >nul 2>&1
if %errorLevel% neq 0 (
    echo [ERROR] Please RIGHT-CLICK this file and select "Run as Administrator"
    pause
    exit /b 1
)

echo [1/3] Installing Java 17 JDK (Eclipse Temurin)...
winget install --id EclipseAdoptium.Temurin.17.JDK --accept-source-agreements --accept-package-agreements -e --silent
if %errorLevel% == 0 (
    echo [OK] Java 17 installed successfully!
) else (
    echo [WARN] Java may already be installed or check winget availability.
)
echo.

echo [2/3] Installing Apache Maven...
winget install --id Apache.Maven --accept-source-agreements --accept-package-agreements -e --silent
if %errorLevel% == 0 (
    echo [OK] Apache Maven installed successfully!
) else (
    echo [WARN] Maven may already be installed or failed. See manual steps below.
)
echo.

echo [3/3] Installing MySQL Server 8...
winget install --id Oracle.MySQL --accept-source-agreements --accept-package-agreements -e
if %errorLevel% == 0 (
    echo [OK] MySQL installed successfully!
) else (
    echo [WARN] MySQL may already be installed or failed. See manual steps below.
)
echo.

echo ============================================================
echo   Refreshing Environment Variables...
echo ============================================================
:: Refresh PATH for current session
for /f "tokens=2*" %%A in ('reg query "HKLM\SYSTEM\CurrentControlSet\Control\Session Manager\Environment" /v Path 2^>nul') do set "SYSPATH=%%B"
for /f "tokens=2*" %%A in ('reg query "HKCU\Environment" /v Path 2^>nul') do set "USERPATH=%%B"
set "PATH=%SYSPATH%;%USERPATH%"

echo.
echo ============================================================
echo   Verifying Installations...
echo ============================================================
echo.

echo Checking Java version:
java -version 2>&1
echo.

echo Checking Maven version:
mvn -version 2>&1
echo.

echo Checking MySQL:
mysql --version 2>&1
echo.

echo ============================================================
echo   NEXT STEPS:
echo ============================================================
echo.
echo 1. CLOSE this window and OPEN A NEW PowerShell terminal
echo    (so the new PATH takes effect)
echo.
echo 2. Create the database - open MySQL Workbench and run:
echo    CREATE DATABASE IF NOT EXISTS expense_tracker;
echo    Then run the file: C:\Users\Lenovo\Desktop\tracker\database\schema.sql
echo.
echo 3. Start the backend:
echo    cd C:\Users\Lenovo\Desktop\tracker\backend
echo    mvn spring-boot:run
echo.
echo 4. In a SECOND terminal, start the frontend:
echo    cd C:\Users\Lenovo\Desktop\tracker\frontend
echo    npm run dev
echo.
echo 5. Open your browser at: http://localhost:5173
echo.
echo ============================================================
echo   If MySQL root password was set during install, update:
echo   C:\Users\Lenovo\Desktop\tracker\backend\src\main\resources\application.properties
echo   Change: spring.datasource.password=root
echo   To:     spring.datasource.password=YOUR_ACTUAL_PASSWORD
echo ============================================================
echo.
pause
