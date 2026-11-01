@echo off
rem Factory reset: list what will be wiped, ask y/n, reinit like a fresh install
chcp 65001 >nul
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts-user\reinit.ps1"
echo.
pause
