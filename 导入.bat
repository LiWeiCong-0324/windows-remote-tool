@echo off
chcp 65001 >nul
cd /d "%~dp0"
set "TXT=%~dp0新建 文本文档.txt"
if not exist "%TXT%" (
  echo 未找到: %TXT%
  echo 请将 txt 放在本目录，或拖放文件到 import-cli.exe
  pause
  exit /b 1
)
if exist "%~dp0import-cli.exe" (
  "%~dp0import-cli.exe" "%TXT%"
) else if exist "%~dp0remote-tool\src-tauri\target\release\import-cli.exe" (
  "%~dp0remote-tool\src-tauri\target\release\import-cli.exe" "%TXT%"
) else (
  echo 未找到 import-cli.exe，请先运行 build.bat 构建
  pause
  exit /b 1
)
pause
