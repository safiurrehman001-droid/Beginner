@echo off
setlocal
cd /d "%~dp0"

echo ==========================================
echo   Structural Load Tool - Windows Launcher
echo ==========================================
echo.

echo Checking Python...
where py >nul 2>nul
if %errorlevel%==0 goto use_py

where python >nul 2>nul
if %errorlevel%==0 goto use_python

echo.
echo Python was not found on this computer.
echo Please install Python from https://www.python.org/downloads/windows/
echo IMPORTANT: During install, tick "Add python.exe to PATH".
echo.
pause
exit /b 1

:use_py
echo Starting local web server with: py -m http.server 8080
start "" http://localhost:8080
py -m http.server 8080
goto end

:use_python
echo Starting local web server with: python -m http.server 8080
start "" http://localhost:8080
python -m http.server 8080
goto end

:end
echo.
echo Server stopped.
pause
