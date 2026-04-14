@echo off
cd /d "%~dp0backend"
call myenv\Scripts\activate.bat
uvicorn app.main:app --host 127.0.0.1 --port 7000 --reload
pause
