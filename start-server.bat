@echo off
chcp 65001 >nul
title Королевства - сервер
cd /d "%~dp0"
where node >nul 2>nul || (echo Не найден Node.js. Установите версию LTS с https://nodejs.org и запустите снова. & pause & exit /b)
set OPEN_BROWSER=1
node server.js
pause
