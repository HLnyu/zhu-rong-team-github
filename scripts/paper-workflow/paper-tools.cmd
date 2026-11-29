@echo off
setlocal
set "PAPER_PY=%USERPROFILE%\.cache\codex-runtimes\codex-primary-runtime\dependencies\python\python.exe"
if exist "%PAPER_PY%" (
  "%PAPER_PY%" -X utf8 "%~dp0papers.py" %*
  exit /b
)
where py >nul 2>nul
if not errorlevel 1 (
  py -3 -X utf8 "%~dp0papers.py" %*
  exit /b
)
python -X utf8 "%~dp0papers.py" %*
