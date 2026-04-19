@echo off
title TrustShield AI - KYC-Protect ML Server (RTX 3050)
color 0B
echo.
echo ================================================================
echo  TrustShield AI - KYC-Protect ML Server
echo  Models: ViT Deepfake Detection (dima806)
echo  GPU: NVIDIA RTX 3050 Laptop  |  Port: 8002
echo ================================================================
echo.

cd /d "%~dp0"

python --version >nul 2>&1
if errorlevel 1 ( echo [ERROR] Python not found! & pause & exit /b 1 )

echo [1/2] Installing dependencies...
pip install torch torchvision --index-url https://download.pytorch.org/whl/cu124 -q
pip install fastapi uvicorn[standard] transformers huggingface_hub pillow accelerate -q
echo [OK] Dependencies ready

echo.
echo [2/2] Starting KYC-Protect ML Server on port 8002...
echo       Primary model : dima806/deepfake_vs_real_image_detection (ViT)
echo       Fallback model: prithivMLmods/open-deepfake-detection (SigLIP2)
echo       Models download once, then cached. First start may take 2-5 minutes.
echo.
echo Press Ctrl+C to stop.
echo ================================================================
echo.

python server.py
pause
