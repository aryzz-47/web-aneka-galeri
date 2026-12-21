@echo off
cd /d "%~dp0"
echo Menjalankan server lokal Aneka Galeri...
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0serve.ps1"
pause
