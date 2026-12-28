@echo off
cd /d "%~dp0"
where python >nul 2>nul || (echo Install Python 3 first. & pause & exit /b 1)
start "" "http://127.0.0.1:8127/"
python -m http.server 8127 --bind 127.0.0.1 --directory studio
pause
