@echo off
chcp 65001 >nul
call "%~dp0paper-tools.cmd" collect --author all --limit 100
pause
