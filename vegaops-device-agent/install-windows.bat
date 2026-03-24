@echo off
:: VegaOps Device Agent — Windows Installer
:: Registers a Task Scheduler task that launches the agent on every user logon.
:: No admin required (runs as current user).

setlocal EnableDelayedExpansion

set AGENT_DIR=%~dp0
set NODE_EXE=node
set TASK_NAME=VegaOpsDeviceAgent
set VEGAOPS_API=http://localhost:8084

echo ============================================================
echo   VegaOps Device Agent — Windows Setup
echo ============================================================

:: Check Node.js
where node >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Node.js not found. Download it from https://nodejs.org/
    pause
    exit /b 1
)

:: Install npm dependencies
echo [1/3] Installing dependencies...
pushd "%AGENT_DIR%"
call npm install --omit=dev
if errorlevel 1 (
    echo [ERROR] npm install failed.
    pause
    exit /b 1
)
popd

:: Ask for backend URL
set /p VEGAOPS_API_INPUT=Enter VegaOps backend URL [default: %VEGAOPS_API%]:
if not "%VEGAOPS_API_INPUT%"=="" set VEGAOPS_API=%VEGAOPS_API_INPUT%

:: Create the Task Scheduler task
echo [2/3] Registering Windows Task Scheduler task "%TASK_NAME%"...

schtasks /delete /tn "%TASK_NAME%" /f >nul 2>&1

schtasks /create ^
  /tn "%TASK_NAME%" ^
  /tr "cmd /c \"set VEGAOPS_API_URL=%VEGAOPS_API% && %NODE_EXE% \"%AGENT_DIR%agent.js\" >> \"%TEMP%\vegaops-agent.log\" 2>&1\"" ^
  /sc ONLOGON ^
  /delay 0000:30 ^
  /rl LIMITED ^
  /f

if errorlevel 1 (
    echo [ERROR] Failed to create scheduled task.
    pause
    exit /b 1
)

:: Start it now without waiting for next login
echo [3/3] Starting agent now...
schtasks /run /tn "%TASK_NAME%"

echo.
echo ============================================================
echo   Installation complete!
echo   Agent will auto-start on every Windows login.
echo   Running at: http://127.0.0.1:7777
echo   Log: %TEMP%\vegaops-agent.log
echo ============================================================
pause
