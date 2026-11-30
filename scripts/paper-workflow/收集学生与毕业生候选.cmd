@echo off
chcp 65001 >nul
call "%~dp0paper-tools.cmd" --help >nul
set "PAPER_PY=%USERPROFILE%\.cache\codex-runtimes\codex-primary-runtime\dependencies\python\python.exe"
if exist "%PAPER_PY%" (
  "%PAPER_PY%" -B -X utf8 "%~dp0discover-members.py" --mentor-sweep --limit 200 --retry-failed
 ) else (
  py -3 -B -X utf8 "%~dp0discover-members.py" --mentor-sweep --limit 200 --retry-failed
)
pause
