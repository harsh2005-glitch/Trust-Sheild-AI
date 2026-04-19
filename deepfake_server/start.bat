@echo off
title TrustShield AI - DeepFake Shield ML Server (RTX 3050)
color 0A
echo.
echo ================================================================
echo  TrustShield AI - DeepFake Shield ML Server
echo  GPU: NVIDIA RTX 3050 Laptop  |  Port: 8001
echo ================================================================
echo.

cd /d "%~dp0"

:: ── Step 1: Check Python ─────────────────────────────────────────
python --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Python not found! Install Python 3.10+ from https://python.org
    pause
    exit /b 1
)

:: ── Step 2: Install PyTorch with CUDA 12.1 (RTX 3050) ──────────
echo [1/3] Checking PyTorch + CUDA 12.1...
python -c "import torch; assert torch.cuda.is_available(), 'no CUDA'" >nul 2>&1
if errorlevel 1 (
    echo       Installing PyTorch with CUDA 12.4 support (Python 3.13 compatible)...
    echo       This downloads ~2.5GB — please wait...
    pip install torch torchaudio --index-url https://download.pytorch.org/whl/cu124
    if errorlevel 1 (
        echo [WARN] CUDA install failed — falling back to CPU version
        pip install torch torchaudio
    )
) else (
    echo [OK]   PyTorch + CUDA already installed
)

:: ── Step 3: Install other dependencies ───────────────────────────
echo [2/3] Installing FastAPI and other dependencies...
pip install fastapi uvicorn[standard] transformers huggingface_hub soundfile pydantic -q
if errorlevel 1 (
    echo [ERROR] Failed to install dependencies
    pause
    exit /b 1
)
echo [OK]   Dependencies ready

:: ── Step 4: Download model if needed ─────────────────────────────
echo [3/3] Checking model cache...
echo       Model: Gustking/wav2vec2-large-xlsr-deepfake-audio-classification
echo       Size: 1.26 GB - downloads once, cached at ~/.cache/huggingface/
echo.

:: ── Step 5: Start server ─────────────────────────────────────────
echo ================================================================
echo  Starting server on http://localhost:8001
echo  Health check: http://localhost:8001/health
echo  Press Ctrl+C to stop
echo ================================================================
echo.

python server.py

pause
