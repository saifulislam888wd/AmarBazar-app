@echo off
setlocal

pushd "%~dp0server" || (
    echo Could not find the server directory.
    pause
    exit /b 1
)

echo Running Laravel database migrations...
call php artisan migrate
if errorlevel 1 (
    echo.
    echo WARNING: Migration failed. Check that XAMPP MySQL is running and the server .env settings are correct.
    echo Starting Laravel anyway. Database-dependent features may not work until the database is available.
)

echo.
echo Starting Laravel on http://127.0.0.1:8000
call php artisan serve --port=8000
set "exit_code=%errorlevel%"
popd
exit /b %exit_code%
