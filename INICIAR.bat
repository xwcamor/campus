@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js no esta instalado. Instala Node 20.19+ o 22.12+. & pause & exit /b 1)
if not exist node_modules (echo Instalando dependencias... & call npm install || (echo Error instalando dependencias. & pause & exit /b 1))
call npm run dev
pause
