@echo off
rem Duel of the Martial Forest - starts the local server if it is down, then opens the game.
rem Both this window and the installed app load http://127.0.0.1:8791, so they share one save.
rem Set MURIM_NO_BROWSER=1 to start only the server.
setlocal
cd /d "%~dp0"
set "URL=http://127.0.0.1:8791/"

curl -s -o nul --max-time 1 "%URL%" && goto open

where bun >nul 2>&1
if %errorlevel%==0 (
  start "" /b cmd /c "bun server.js >nul 2>&1"
) else (
  where python >nul 2>&1
  if %errorlevel%==0 (
    start "" /b cmd /c "python -m http.server 8791 --bind 127.0.0.1 >nul 2>&1"
  ) else (
    echo No bun or python found. Install one of them to run the local server.
    pause
    exit /b 1
  )
)

for /l %%i in (1,1,20) do (
  curl -s -o nul --max-time 1 "%URL%" && goto open
  "%SystemRoot%\System32\timeout.exe" /t 1 /nobreak >nul
)
echo The server did not start. Run "bun server.js" in this folder to see why.
pause
exit /b 1

:open
if defined MURIM_NO_BROWSER exit /b 0
set "CHROME=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if not exist "%CHROME%" set "CHROME=%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
if not exist "%CHROME%" set "CHROME=%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe"
if not exist "%CHROME%" set "CHROME=%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"
if not exist "%CHROME%" set "CHROME=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
if not exist "%CHROME%" (
  echo No Chrome or Edge found. Open %URL% in your browser.
  pause
  exit /b 1
)
start "" "%CHROME%" --app=%URL%
exit /b 0
