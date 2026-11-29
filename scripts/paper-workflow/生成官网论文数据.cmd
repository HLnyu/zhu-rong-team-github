@echo off
chcp 65001 >nul
call "%~dp0paper-tools.cmd" refresh --once
pause
