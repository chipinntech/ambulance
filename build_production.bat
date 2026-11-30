@echo off
echo ===================================================================
echo  billybed - Building Frontend & Bundling into Backend
echo ===================================================================
cd frontend
echo [1/3] Compiling React frontend with Vite...
call npm run build
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Frontend build failed!
    cd ..
    pause
    exit /b %ERRORLEVEL%
)
cd ..

echo [2/3] Bundling static files into backend\static...
if exist "backend\static" rmdir /s /q "backend\static"
xcopy /E /I /Q /Y "frontend\dist" "backend\static"

echo [3/3] Checking backend and model...
python -c "import os; print('[OK] Bundled static size:', sum(os.path.getsize(os.path.join(r, f)) for r, d, files in os.walk('backend/static') for f in files) / 1024, 'KB')"
python -c "import os; print('[OK] ML model size:', os.path.getsize('backend/models/bed_forecaster.joblib') / 1024, 'KB')"

echo ===================================================================
echo  SUCCESS! App is bundled for lightweight single-server hosting.
echo  Start server: cd backend && python main.py
echo ===================================================================
pause
