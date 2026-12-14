@echo off
cd /d "%~dp0.."
start "Game server" /min python -m http.server 8765 --bind 127.0.0.1
timeout /t 1 /nobreak >nul
start "" chrome --user-data-dir="%TEMP%\pass_or_perish_profile" --autoplay-policy=no-user-gesture-required --app=http://127.0.0.1:8765/menu/
