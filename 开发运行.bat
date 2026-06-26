@echo off
chcp 65001 >nul
cd /d "%~dp0remote-tool"
call npm run tauri:dev
