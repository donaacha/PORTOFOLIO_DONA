@echo off
if not exist .venv\Scripts\python.exe (
  echo Membuat virtual environment...
  "C:\Users\advan\Anaconda\python.exe" -m venv .venv
)
.venv\Scripts\python.exe -m pip install -r requirements.txt
.venv\Scripts\python.exe app.py
pause
