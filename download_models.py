"""
TrustShield AI — Local Model Downloader
Downloads all ML models into the workspace /models/ directory so they
work offline and don't depend on HuggingFace cache being present.

Usage:
    python download_models.py           # download all models
    python download_models.py --kyc     # only KYC face model
    python download_models.py --audio   # only audio deepfake model

Run from the project root:
    cd C:\\Users\\Harshit Maurya\\OneDrive\\Desktop\\EDC\\scam-detect
    python download_models.py
"""

import os
import sys
import argparse
from pathlib import Path

# ── Workspace paths ────────────────────────────────────────────────────────────
PROJECT_ROOT  = Path(__file__).parent.resolve()
MODELS_DIR    = PROJECT_ROOT / "models"
KYC_MODEL_DIR = MODELS_DIR / "kyc"
AUDIO_DIR     = MODELS_DIR / "deepfake_audio"

# ── Model IDs ─────────────────────────────────────────────────────────────────
KYC_MODEL_ID   = "dima806/deepfake_vs_real_image_detection"   # ViT, 346 MB
AUDIO_MODEL_ID = "Gustking/wav2vec2-large-xlsr-deepfake-audio-classification"  # wav2vec2, 1.2 GB

def check_deps():
    try:
        from huggingface_hub import snapshot_download
    except ImportError:
        print("[ERROR] huggingface_hub not installed. Run: pip install huggingface_hub")
        sys.exit(1)

def download_model(model_id: str, local_dir: Path, name: str):
    from huggingface_hub import snapshot_download
    local_dir.mkdir(parents=True, exist_ok=True)

    # Check if already downloaded
    safetensors = list(local_dir.glob("*.safetensors")) + list(local_dir.glob("*.bin"))
    if safetensors:
        print(f"[SKIP] {name} already downloaded at {local_dir}")
        return

    print(f"\n{'='*60}")
    print(f"  Downloading: {name}")
    print(f"  HuggingFace: {model_id}")
    print(f"  Saving to  : {local_dir}")
    print(f"{'='*60}")

    try:
        snapshot_download(
            repo_id=model_id,
            local_dir=str(local_dir),
            local_dir_use_symlinks=False,   # Windows-safe: copy files, no symlinks
            ignore_patterns=["*.msgpack", "flax_model*", "tf_model*", "rust_model*"],
        )
        # Quick verify
        final_files = list(local_dir.glob("*.safetensors")) + list(local_dir.glob("*.bin"))
        size_mb  = sum(f.stat().st_size for f in local_dir.rglob("*") if f.is_file()) / 1024**2
        print(f"\n[OK] {name} downloaded successfully!")
        print(f"     Files: {len(list(local_dir.rglob('*')))} | Size: {size_mb:.0f} MB")
    except Exception as e:
        print(f"\n[ERROR] Download failed for {name}: {e}")
        print("Check your internet connection and try again.")

def main():
    parser = argparse.ArgumentParser(description="TrustShield Model Downloader")
    parser.add_argument("--kyc",   action="store_true", help="Download KYC face model only")
    parser.add_argument("--audio", action="store_true", help="Download audio deepfake model only")
    args = parser.parse_args()

    check_deps()
    do_all = not args.kyc and not args.audio

    print("\n" + "="*60)
    print("  TrustShield AI — Model Downloader")
    print(f"  Project root: {PROJECT_ROOT}")
    print(f"  Models dir  : {MODELS_DIR}")
    print("="*60)

    if do_all or args.kyc:
        download_model(KYC_MODEL_ID, KYC_MODEL_DIR, "KYC-Protect ViT (Face Deepfake)")

    if do_all or args.audio:
        download_model(AUDIO_MODEL_ID, AUDIO_DIR, "DeepFake Shield wav2vec2 (Audio)")

    print("\n" + "="*60)
    print("  All done! Models saved to:")
    print(f"    KYC face model : {KYC_MODEL_DIR}")
    print(f"    Audio model    : {AUDIO_DIR}")
    print("\n  Update server.py files to load from these local paths.")
    print("="*60)

if __name__ == "__main__":
    main()
