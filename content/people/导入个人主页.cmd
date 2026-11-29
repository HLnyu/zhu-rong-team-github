@echo off
setlocal
chcp 65001 >nul
if "%~1"=="" (
  echo Drag the downloaded profile-*.json file onto this command.
  pause
  exit /b 1
)
set "RUNTIME=%PEOPLE_PYTHON%"
if not defined RUNTIME set "RUNTIME=%USERPROFILE%\.cache\codex-runtimes\codex-primary-runtime\dependencies\python\python.exe"
if not exist "%RUNTIME%" set "RUNTIME=%ProgramFiles%\WindowsApps\OpenAI.CodexPrimaryRuntime.v26-1123-915-0_26.1123.915.0_x64__3k8sg7r9htsxt\dependencies\python\python.exe"
if not exist "%RUNTIME%" for /f "usebackq delims=" %%P in (`powershell -NoProfile -Command "$pkg = @(Get-AppxPackage -Name 'OpenAI.CodexPrimaryRuntime*' -ErrorAction SilentlyContinue); if ($pkg.Count) { Join-Path $pkg[0].InstallLocation 'dependencies\python\python.exe' }"`) do set "RUNTIME=%%P"
if exist "%RUNTIME%" (
  "%RUNTIME%" -X utf8 "%~dp0..\..\scripts\import-profile-draft.py" "%~1" --apply
) else (
  where py >nul 2>nul
  if errorlevel 1 (
    python -X utf8 "%~dp0..\..\scripts\import-profile-draft.py" "%~1" --apply
  ) else (
    py -3 -X utf8 "%~dp0..\..\scripts\import-profile-draft.py" "%~1" --apply
  )
)
set "RESULT=%errorlevel%"
pause
exit /b %RESULT%
