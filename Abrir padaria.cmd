@echo off
setlocal
cd /d "%~dp0"
set "PADARIA_DB="
if exist ".venv\Scripts\python.exe" (
  ".venv\Scripts\python.exe" -m streamlit run app.py --server.address 127.0.0.1 --server.port 8501
) else (
  py -m streamlit run app.py --server.address 127.0.0.1 --server.port 8501
)
if errorlevel 1 pause
endlocal
