@echo off
REM ============================================================
REM  start.bat - starts the AI Career Assistant for local testing
REM  Double-click this file. Two windows open:
REM    backend  -> http://localhost:5000   (Express API)
REM    frontend -> http://localhost:3000   (React app, opens in your browser)
REM  Close both windows to stop the app.
REM ============================================================
title AI Career Assistant - launcher
cd /d "%~dp0"

if not exist "backend\.env" (
  echo [!] backend\.env is missing.
  echo     Copy backend\.env.example to backend\.env and add your GROQ_API_KEY.
  pause
  exit /b 1
)

if not exist "backend\node_modules" (
  echo Installing backend packages, first run only...
  pushd backend
  call npm install
  popd
)

if not exist "frontend\node_modules" (
  echo Installing frontend packages, first run only - this can take a few minutes...
  pushd frontend
  call npm install
  popd
)

echo Starting backend on http://localhost:5000 ...
start "CareerAI backend (port 5000)" cmd /k "cd /d "%~dp0backend" && npm run dev"

echo Starting frontend on http://localhost:3000 ...
start "CareerAI frontend (port 3000)" cmd /k "cd /d "%~dp0frontend" && npm start"

echo.
echo Both servers are starting in their own windows.
echo The app will open at http://localhost:3000 in about 20-30 seconds.
timeout /t 8 >nul
