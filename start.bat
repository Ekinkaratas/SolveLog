@echo off
title LeetCode
cd /d "%~dp0"
if not exist node_modules call npm run setup
if not exist client\node_modules call npm run setup
if not exist .env call npm run init-env
set "APP_PORT=3000"
if exist .env for /f "usebackq eol=# tokens=1,* delims==" %%a in (".env") do if /i "%%a"=="PORT" if not "%%b"=="" set "APP_PORT=%%b"
start "" powershell -NoProfile -WindowStyle Hidden -Command "for($i=0;$i -lt 120;$i++){try{Invoke-WebRequest http://127.0.0.1:%APP_PORT%/api/problems -UseBasicParsing -TimeoutSec 2 | Out-Null; Start-Process 'http://localhost:%APP_PORT%'; break}catch{Start-Sleep -Seconds 1}}"
echo Kapatmak icin Ctrl+C / Press Ctrl+C to stop (a backup is taken on shutdown).
call npm start
pause
