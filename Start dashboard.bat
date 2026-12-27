@echo off
title Reading dashboard
cd /d "%~dp0"

rem Already running? Then just open it.
curl -s -o nul http://127.0.0.1:3000 && goto open

if not exist node_modules call npm.cmd install || goto failed
if not exist data\reading.db call npm.cmd run setup || goto failed
if not exist .next\BUILD_ID call npm.cmd run build || goto failed

echo.
echo Starting. Chrome will open in a few seconds.
echo Keep this window open while you use the dashboard. Close it to stop.
echo.
start "" /b cmd /c "ping -n 5 127.0.0.1 >nul & start chrome http://localhost:3000"
rem Only this computer can reach it.
call npm.cmd start -- -H 127.0.0.1
goto failed

:open
start chrome http://localhost:3000
exit /b 0

:failed
echo.
echo The dashboard stopped. If you did not close it yourself, copy the message above and ask for help.
pause
