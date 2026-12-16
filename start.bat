@echo off
chcp 65001 >nul
title NiibuCustoms — локальный запуск
cd /d "%~dp0"

echo.
echo   NiibuCustoms: запуск сайта с приёмом заявок
echo   -------------------------------------------
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo   [!] Не найден Node.js.
  echo       Скачайте LTS: https://nodejs.org/ru
  echo       Установите, закройте окно, запустите start.bat снова.
  echo.
  pause
  exit /b 1
)

for /f "delims=" %%v in ('node --version') do echo   Node.js: %%v

if not exist node_modules (
  echo   Первый запуск: ставлю зависимости...
  call npm install --silent
  if errorlevel 1 (
    echo   [!] npm install не сработал. Проверьте интернет.
    pause
    exit /b 1
  )
)

if not exist .env if exist .env.example copy /y .env.example .env >nul

echo.
echo   Открываю http://localhost:8787
echo.
start "" http://localhost:8787
node server\index.js

echo.
echo   Сервер остановлен.
pause
