@echo off
echo ===================================================================
echo Launching AegisBed AI (Backend + Frontend) for AI Presentation
echo ===================================================================
start "AegisBed AI - FastAPI Backend" cmd /k "run_backend.bat"
timeout /t 3 /nobreak >nul
start "AegisBed AI - React Frontend" cmd /k "run_frontend.bat"
timeout /t 2 /nobreak >nul
start http://localhost:5173
echo Both services launched! Access the app at http://localhost:5173
