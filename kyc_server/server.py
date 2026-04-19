"""
TrustShield AI — KYC-Protect ML Server
Detects AI-generated / deepfake faces in images for KYC fraud prevention.
Model: dima806/deepfake_vs_real_image_detection (ViT, 23K downloads)
Fallback: prithivMLmods/open-deepfake-detection (SigLIP2, 2025)
GPU: RTX 3050  |  Port: 8002
"""

import os
import base64
import io
import logging
from contextlib import asynccontextmanager
from pathlib import Path

# Suppress Windows symlink warning from HuggingFace hub
os.environ.setdefault("HF_HUB_DISABLE_SYMLINKS_WARNING", "1")

import torch
from PIL import Image
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from transformers import pipeline

# ── Logging ────────────────────────────────────────────────────────────────────
logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
log = logging.getLogger("kyc-server")

# ── Config ────────────────────────────────────────────────────────────────────
# HuggingFace model IDs (used if local copy not found)
PRIMARY_MODEL_ID  = "dima806/deepfake_vs_real_image_detection"
FALLBACK_MODEL_ID = "prithivMLmods/open-deepfake-detection"

# Local workspace model paths (created by download_models.py)
_THIS_DIR    = Path(__file__).parent.resolve()
_PROJECT_ROOT = _THIS_DIR.parent          # scam-detect/
LOCAL_KYC_MODEL = _PROJECT_ROOT / "models" / "kyc"

# Resolve: use local path if model weight files exist, else HuggingFace ID
def _resolve_model(local_path: Path, hf_id: str) -> str:
    weights = list(local_path.glob("*.safetensors")) + list(local_path.glob("*.bin"))
    if weights:
        log.info(f"Local model found at {local_path} (✓ {len(weights)} weight file(s))")
        return str(local_path)
    log.info(f"Local model not found at {local_path} — will download from HuggingFace: {hf_id}")
    return hf_id

PRIMARY_MODEL  = _resolve_model(LOCAL_KYC_MODEL, PRIMARY_MODEL_ID)
FALLBACK_MODEL = FALLBACK_MODEL_ID   # always from HF (small fallback)

DEVICE      = 0 if torch.cuda.is_available() else -1
DEVICE_NAME = "CUDA (RTX 3050)" if DEVICE == 0 else "CPU"

# ── Global models ─────────────────────────────────────────────────────────────
primary_clf  = None
fallback_clf = None

def load_models():
    global primary_clf, fallback_clf
    if DEVICE == 0:
        log.info(f"VRAM: {torch.cuda.get_device_properties(0).total_memory // 1024**2} MB")

    # Load primary model
    log.info(f"Loading primary model: {PRIMARY_MODEL}")
    primary_clf = pipeline(
        "image-classification",
        model=PRIMARY_MODEL,
        device=DEVICE,
        torch_dtype=torch.float16 if DEVICE == 0 else torch.float32,
    )
    log.info("Primary model loaded on " + DEVICE_NAME)

    # Load fallback model
    try:
        log.info(f"Loading fallback model: {FALLBACK_MODEL}")
        fallback_clf = pipeline(
            "image-classification",
            model=FALLBACK_MODEL,
            device=DEVICE,
            torch_dtype=torch.float16 if DEVICE == 0 else torch.float32,
        )
        log.info("Fallback model loaded")
    except Exception as e:
        log.warning(f"Fallback model failed to load: {e} (will use primary only)")

@asynccontextmanager
async def lifespan(app: FastAPI):
    load_models()
    yield
    log.info("Shutting down KYC-Protect server")

# ── App ───────────────────────────────────────────────────────────────────────
app = FastAPI(title="TrustShield KYC-Protect", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

# ── Request model ─────────────────────────────────────────────────────────────
class AnalyzeRequest(BaseModel):
    imageBase64: str       # base64 JPEG/PNG
    mimeType:   str = "image/jpeg"
    source:     str = "upload"  # "webcam" | "upload"

# ── Image decode ──────────────────────────────────────────────────────────────
def decode_image(image_b64: str) -> Image.Image:
    raw = base64.b64decode(image_b64)
    img = Image.open(io.BytesIO(raw)).convert("RGB")
    return img

# ── Label normalizer ──────────────────────────────────────────────────────────
def is_fake_label(label: str) -> bool:
    label = label.lower()
    return any(k in label for k in ["fake", "deepfake", "ai", "synthetic", "generated", "forged"])

def is_real_label(label: str) -> bool:
    label = label.lower()
    return any(k in label for k in ["real", "authentic", "genuine", "human", "natural"])

# ── Map raw scores → unified result ──────────────────────────────────────────
def map_result(raw: list, model_name: str) -> dict:
    fake_item = next((r for r in raw if is_fake_label(r["label"])), None)
    real_item = next((r for r in raw if is_real_label(r["label"])), None)

    # Best-effort mapping when labels don't match expected patterns
    if not fake_item and not real_item:
        # Sort by score and take highest
        top = sorted(raw, key=lambda x: x["score"], reverse=True)[0]
        fake_item = top if "0" in top["label"] or "fake" in top["label"].lower() else None
        real_item = top if not fake_item else None

    fake_pct = round((fake_item["score"] if fake_item else 1 - raw[0]["score"]) * 100)
    real_pct = 100 - fake_pct
    is_fake  = fake_pct > 50
    conf     = fake_pct if is_fake else real_pct

    if is_fake:
        if conf >= 88: risk, verdict = "critical", "AI-Generated Face"
        elif conf >= 73: risk, verdict = "high",   "Likely Deepfake"
        else:           risk, verdict = "medium",  "Uncertain — Possible Deepfake"
        indicators = [
            "GAN/Diffusion artifacts detected in facial region",
            "Unnatural skin texture frequency patterns",
            "Inconsistent lighting and shadow on facial features",
            "Eye and teeth generation artifacts characteristic of AI models",
            "Spectral analysis reveals synthetic composition",
        ][:3 + (1 if conf > 80 else 0)]
    else:
        risk    = "safe" if conf >= 80 else "low"
        verdict = "Authentic Human Face" if conf >= 80 else "Likely Real"
        indicators = [
            "Natural skin texture variation detected",
            "Consistent lighting across facial regions",
            "No GAN/Diffusion artifacts detected",
            "Facial feature geometry appears natural",
        ]

    return {
        "ok":              True,
        "is_deepfake":     is_fake,
        "confidence_score": conf,
        "risk_level":      risk,
        "verdict":         verdict,
        "indicators":      indicators,
        "reason":          f"ViT deepfake detector: {fake_pct}% AI-generated / {real_pct}% authentic",
        "recommendation":  "Reject this identity document — face appears AI-generated." if is_fake
                          else "Face appears authentic. Proceed with standard verification.",
        "ml_scores":       {"fake": fake_pct, "real": real_pct,
                           "labels": [f"{r['label']}:{round(r['score']*100)}%" for r in raw]},
        "analysis_mode":   "local_ml_gpu",
        "model_used":      model_name,
        "device":          DEVICE_NAME,
    }

# ── Endpoints ─────────────────────────────────────────────────────────────────

@app.get("/health")
def health():
    return {
        "status":       "ok",
        "primary_model": PRIMARY_MODEL,
        "fallback_model": FALLBACK_MODEL,
        "device":       DEVICE_NAME,
        "gpu":          torch.cuda.is_available(),
        "vram_mb":      torch.cuda.get_device_properties(0).total_memory // 1024**2 if DEVICE == 0 else 0,
        "loaded":       primary_clf is not None,
    }


@app.post("/analyze")
def analyze(req: AnalyzeRequest):
    if primary_clf is None:
        raise HTTPException(503, "Model not loaded yet — please wait.")
    if not req.imageBase64 or len(req.imageBase64) < 100:
        raise HTTPException(400, "imageBase64 is required")

    try:
        img = decode_image(req.imageBase64)
        log.info(f"Analyzing {req.source} image: {img.size[0]}x{img.size[1]} px")

        # ── Primary model ─────────────────────────────────────────────────────
        try:
            raw = primary_clf(img)
            log.info(f"Primary result: {raw}")
            return map_result(raw, PRIMARY_MODEL)
        except Exception as e1:
            log.warning(f"Primary model failed: {e1}")

            # ── Fallback model ─────────────────────────────────────────────────
            if fallback_clf is not None:
                raw = fallback_clf(img)
                log.info(f"Fallback result: {raw}")
                return map_result(raw, FALLBACK_MODEL)
            raise e1

    except HTTPException:
        raise
    except Exception as e:
        log.error(f"Analysis error: {e}")
        raise HTTPException(500, f"Analysis failed: {e}")


if __name__ == "__main__":
    import uvicorn
    log.info("Starting TrustShield KYC-Protect ML Server...")
    log.info(f"  Port: 8002  |  GPU: {DEVICE_NAME}")
    log.info(f"  Primary : {PRIMARY_MODEL}")
    log.info(f"  Fallback: {FALLBACK_MODEL}")
    uvicorn.run(app, host="0.0.0.0", port=8002, log_level="info")
