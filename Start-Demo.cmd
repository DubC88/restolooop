@echo off
setlocal
cd /d "%~dp0"
where npm.cmd >nul 2>&1
if errorlevel 1 goto neednode
node -e "process.exit(Number(process.versions.node.split('.')[0]) >= 22 ? 0 : 1)"
if errorlevel 1 goto neednode
if exist "node_modules\next\dist\bin\next" goto ready
echo Installing project dependencies. Internet access is needed on first run.
call npm.cmd ci --legacy-peer-deps
if errorlevel 1 goto failed
:ready
echo Keep this window open. Once Ready appears, open http://localhost:3000/demo
call npm.cmd run dev:demo
if errorlevel 1 goto failed
exit /b 0
:neednode
echo Install Node.js 24 LTS from https://nodejs.org/ then run this file again.
pause
exit /b 1
:failed
echo Startup failed. Check the first error above.
pause
exit /b 1
