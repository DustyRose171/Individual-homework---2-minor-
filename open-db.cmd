@echo off
rem Double-click launcher: snapshot of data\app.db + DB Browser for SQLite.
rem Node.js is not in PATH in this environment, so check the default location first.
chcp 65001 >nul
cd /d "%~dp0"

set "NODE_EXE=C:\Program Files\nodejs\node.exe"
if exist "%NODE_EXE%" goto run
set "NODE_EXE=node"

:run
"%NODE_EXE%" scripts\db-view.mjs
if errorlevel 1 (
  echo.
  echo Something went wrong. See the message above.
  pause
)
