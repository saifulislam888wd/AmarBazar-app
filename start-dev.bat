@echo off
setlocal

pushd "%~dp0client" || (
    echo Could not find the client directory.
    pause
    exit /b 1
)

call npm run dev
set "exit_code=%errorlevel%"
popd

if not "%exit_code%"=="0" pause
exit /b %exit_code%
