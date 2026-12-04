@echo off
REM ============================================================
REM  restart.bat - stops the running AI Career Assistant servers
REM  (whatever is listening on ports 5000 and 3000) and starts
REM  them again with start.bat.
REM ============================================================
title AI Career Assistant - restart
cd /d "%~dp0"

echo Stopping servers on ports 5000 (backend) and 3000 (frontend)...
for %%P in (5000 3000) do (
  for /f "tokens=5" %%I in ('netstat -ano ^| findstr /r /c:":%%P  *[^ ]*  *LISTENING"') do (
    echo   port %%P - stopping process %%I
    taskkill /F /T /PID %%I >nul 2>&1
  )
)

REM give Windows a moment to free the ports
timeout /t 2 >nul

echo.
echo You can close the old backend/frontend windows.
echo.
call "%~dp0start.bat"
