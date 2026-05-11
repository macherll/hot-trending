@echo off
chcp 65001 >nul
for /f "tokens=2 delims=," %%a in ('wmic process where "CommandLine like '%%server.js%%' and name='node.exe'" get ProcessId /format:csv 2^>nul ^| findstr /r [0-9]') do (
  taskkill /PID %%a /F >nul 2>&1
)
echo Done.
