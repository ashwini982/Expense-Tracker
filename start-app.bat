@echo off
echo ============================================================
echo   Starting Smart Expense Tracker
echo ============================================================
echo.
echo 1. Starting Spring Boot Backend (Java)...
start "Backend (Spring Boot)" cmd /c "cd /d %~dp0backend && mvn spring-boot:run || (echo. && echo [ERROR] Failed to start backend. Do you have Maven installed? && pause)"

echo 2. Starting React Frontend (Node.js)...
start "Frontend (React)" cmd /c "cd /d %~dp0frontend && npm run dev || (echo. && echo [ERROR] Failed to start frontend. Do you have Node.js installed? && pause)"

echo.
echo Both servers are starting in separate windows!
echo It may take a few seconds for them to load.
echo.
echo Once they are running, open your browser and go to:
echo http://localhost:5173
echo.
echo (Press any key to close this launcher window)
pause >nul
