@echo off
cd /d "%~dp0"
set PAYWALL=1
set PORT=8001
echo Starting Sthirchitro (Snapshot) WITH bKash paywall at http://localhost:8001 ...
echo First 5 poems are free; flip to Poem 6 to test the bKash registration and checkout flow.
echo Press Ctrl+C or close this window to stop the server.
where node >nul 2>&1
if %errorlevel%==0 (
    start "" "http://localhost:8001"
    node server.mjs
    goto end
)
echo Node.js is required to test the bKash payment server locally.
echo Please install Node.js from https://nodejs.org and double-click this file again.
:end
pause
