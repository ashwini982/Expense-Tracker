@echo off
setlocal enabledelayedexpansion
set "TRACKER=C:\Users\Lenovo\Desktop\tracker"
set "JAVA_HOME=%TRACKER%\jdk17\jdk-17.0.10+7"
set "JAVAC=%JAVA_HOME%\bin\javac.exe"
set "JAVA=%JAVA_HOME%\bin\java.exe"
set "MYSQL_JAR=%TRACKER%\lib\mysql-connector-j-8.3.0.jar"
set "M2_MYSQL_JAR=%USERPROFILE%\.m2\repository\com\mysql\mysql-connector-j\8.3.0\mysql-connector-j-8.3.0.jar"

echo ============================================================
echo   CopperFlow - Unified Web App (React + Java + JDBC + MySQL)
echo ============================================================
echo.

if not exist "%TRACKER%\lib" mkdir "%TRACKER%\lib"
if not exist "%MYSQL_JAR%" (
    if exist "%M2_MYSQL_JAR%" (
        copy "%M2_MYSQL_JAR%" "%MYSQL_JAR%" >nul
    ) else (
        echo [ERROR] MySQL JDBC Driver jar not found!
        echo Expected: %M2_MYSQL_JAR%
        pause
        exit /b 1
    )
)

echo [1/4] Building React frontend bundle into frontend\dist ...
where npm >nul 2>&1
if errorlevel 1 (
    echo       npm not found - falling back to pure HTML/CSS/JS web\ folder.
) else (
    cd /d "%TRACKER%\frontend"
    if not exist "node_modules" (
        echo       Installing npm packages...
        call npm install
    )
    call npm run build
    if errorlevel 1 (
        echo       React build failed - falling back to web\ folder.
    )
)

echo [2/4] Freeing port 8080 if already in use...
powershell -NoProfile -Command "Get-NetTCPConnection -LocalPort 8080 -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess -Unique | Where-Object { $_ -gt 0 } | ForEach-Object { Stop-Process -Id $_ -Force -ErrorAction SilentlyContinue }" >nul 2>&1
timeout /t 2 /nobreak >nul

echo [3/4] Compiling pure Java + JDBC backend...
if not exist "%TRACKER%\out" mkdir "%TRACKER%\out"
dir /s /b "%TRACKER%\src\*.java" > "%TRACKER%\out\sources.txt"
"%JAVAC%" -encoding UTF-8 -cp "%MYSQL_JAR%" -d "%TRACKER%\out" @"%TRACKER%\out\sources.txt"
if errorlevel 1 (
    echo [ERROR] Compilation failed!
    pause
    exit /b 1
)

echo [4/4] Starting unified server on http://localhost:8080 ...
echo.
cd /d "%TRACKER%"
"%JAVA%" -cp "out;%MYSQL_JAR%" com.tracker.server.AppServer
pause
