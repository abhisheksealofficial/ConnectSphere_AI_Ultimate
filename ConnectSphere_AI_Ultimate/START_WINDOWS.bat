@echo off
cd /d "%~dp0"
where node >nul 2>&1 || (echo Install Node.js first & pause & exit /b 1)
cd backend
if not exist node_modules call npm install
if errorlevel 1 (pause & exit /b 1)
start "ConnectSphere Backend" cmd /k "npm start"
cd ..\frontend
if not exist node_modules call npm install
if errorlevel 1 (pause & exit /b 1)
call npm start
pause
