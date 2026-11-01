@echo off
rem One-click start: build (if needed) + background start + open browser
chcp 65001 >nul
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts-user\start.ps1"
echo.
pause
