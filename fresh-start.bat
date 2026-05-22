@echo off
echo Stopping any running Node processes...
taskkill /f /im node.exe >nul 2>&1

echo Clearing browser cache instructions...
echo.
echo Please manually clear your browser cache:
echo 1. Press Ctrl+Shift+Delete
echo 2. Select "All time" 
echo 3. Check "Cached images and files"
echo 4. Click "Clear data"
echo.

echo Starting fresh server...
cd /d "C:\Users\Sruthi\Desktop\patient-diagnosis-dashboard1"
node backend/server.js