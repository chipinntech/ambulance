@echo off
echo ===================================================================
echo  Starting billybed Single Lightweight Server (Port 8000)
echo  Serving BOTH Frontend (React) and Backend (FastAPI + AI Model)
echo ===================================================================
timeout /t 2 /nobreak >nul
start "" http://localhost:8000
cd backend
python main.py
pause
