@echo off
echo Starting MarketPulse Project...

:: Kill existing servers on port 8000 and 3000 to prevent conflicts
echo Cleaning up existing processes...
FOR /F "tokens=5" %%T IN ('netstat -a -n -o ^| findstr :8000') DO TaskKill.exe /PID %%T /F 2>nul
FOR /F "tokens=5" %%T IN ('netstat -a -n -o ^| findstr :3000') DO TaskKill.exe /PID %%T /F 2>nul
FOR /F "tokens=5" %%T IN ('netstat -a -n -o ^| findstr :5173') DO TaskKill.exe /PID %%T /F 2>nul

:: Start Backend
echo Starting Backend API...
cd backend
start cmd /k "python -m venv venv && call venv\Scripts\activate.bat && pip install -r requirements.txt && uvicorn main:app --reload --port 8000"

:: Start Frontend
echo Starting Frontend Application...
cd ..\frontend
start cmd /k "npm install && npm run dev"

echo.
echo ===================================================
echo   MarketPulse is running!
echo   Frontend: http://localhost:5173 or http://localhost:3000
echo   Backend API: http://localhost:8000
echo   Admin Panel will be accessible within the app
echo ===================================================
echo.
echo Keep this window open. Close it to stop nothing (the other two windows host the servers).
echo You can close the other two CMD windows to stop the servers.
pause
