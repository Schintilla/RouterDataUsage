@echo off
setlocal
title Set Router Password
echo This updates ROUTER_PASSWORD in router-tracker\login.env.
echo.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0set-router-password.ps1"
if errorlevel 1 (
  echo.
  echo Password was not updated.
  pause
  exit /b 1
)
echo.
choice /c YN /m "Restart the tracker now"
if errorlevel 2 goto :end

echo Restarting tracker...
taskkill /f /im node.exe >nul 2>&1
pushd "%~dp0"
start "" /b node server.js
popd
timeout /t 2 /nobreak >nul
start chrome --maximized "http://localhost:3000"

:end
endlocal
