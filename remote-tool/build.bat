@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo 正在构建 windows远程工具（完整打包）...
call npm run tauri:build
if errorlevel 1 (
  echo 构建失败
  pause
  exit /b 1
)
copy /Y "src-tauri\target\release\remote-tool.exe" "..\windows远程工具.exe" >nul
copy /Y "src-tauri\target\release\import-cli.exe" "..\import-cli.exe" >nul
echo.
echo 构建完成: %~dp0..\windows远程工具.exe
echo 注意: 必须使用 tauri build 完整打包，不能只用 cargo build
pause
