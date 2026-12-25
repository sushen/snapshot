@echo off
cd /d "%~dp0"
echo Starting Sthirchitro (Snapshot) local book server at http://localhost:8000 ...
echo Local preview: all poems are open. Press Ctrl+C or close this window to stop the server.
start "" "http://localhost:8000"
where node >nul 2>&1
if %errorlevel%==0 (
    node server.mjs
    goto end
)
where python >nul 2>&1
if %errorlevel%==0 (
    python -m http.server 8000
) else (
    py -m http.server 8000
)
:end
pause
