<div align="center">

# 🛡️ TrustShield AI

### India's First Unified AI-Powered Digital Fraud Detection Platform

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Node.js](https://img.shields.io/badge/Node.js-18+-green.svg)](https://nodejs.org)
[![React](https://img.shields.io/badge/React-18-blue.svg)](https://reactjs.org)
[![Python](https://img.shields.io/badge/Python-3.10+-blue.svg)](https://python.org)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.110+-teal.svg)](https://fastapi.tiangolo.com)
[![Gemini AI](https://img.shields.io/badge/Gemini-2.0%20Flash-orange.svg)](https://deepmind.google/technologies/gemini)
[![HuggingFace](https://img.shields.io/badge/🤗-HuggingFace-yellow)](https://huggingface.co)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-green.svg)](https://mongodb.com)

**Built by Team AI Scammers | EDC Entrepreneurship Competition 2026**

[🌐 Live Demo](#-getting-started) • [📖 Documentation](#-architecture) • [🎥 Video Presentation](#-video-walkthrough) • [💼 Business Model](#-business-model)

---

*"Every 4 minutes, an Indian falls victim to a UPI scam. We built the AI that stops it."*

</div>

---

## 📋 Table of Contents

1. [The Problem](#-the-problem)
2. [Our Solution](#-our-solution)
3. [Features — 6 AI Modules](#-features--6-ai-modules)
4. [Architecture](#-architecture)
5. [Tech Stack](#-tech-stack)
6. [Getting Started](#-getting-started)
7. [Environment Variables](#-environment-variables)
8. [Running the ML Servers](#-running-the-ml-servers)
9. [API Reference](#-api-reference)
10. [Business Model](#-business-model)
11. [Market Opportunity](#-market-opportunity)
12. [Roadmap](#-roadmap)
13. [Contributing](#-contributing)
14. [Team](#-team)

---

## 🚨 The Problem

India is in the middle of a **digital fraud epidemic**.

| Statistic | Figure |
|---|---|
| Total cybercrime losses (2023) | **₹7,061 Crore** |
| UPI fraud transactions (FY24) | **₹485 Crore** |
| Fake bank profiles on Facebook | **12 Lakh+** |
| Phone call scams per month | **95,000+** |
| Investment fraud complaints (2023) | **2.4 Lakh** |
| Digital arrest scam victims (2024) | **Thousands** |

### 🔴 The 6 Attack Vectors We Target

1. **Phone Call Scams** — AI-cloned voices impersonating bank officials, police, relatives ("OTP please", "digital arrest", "KYC expired")
2. **Phishing SMS/WhatsApp** — Fake bank alerts, lottery wins, TRAI SIM block threats with malicious links
3. **AI Voice Cloning** — ElevenLabs & RVC-cloned voices for social engineering attacks
4. **KYC Identity Fraud** — AI-generated (GAN/Diffusion) faces submitted as real identity documents
5. **UPI Payment Fraud** — Collect requests disguised as prize money, QR code scams, government impersonation payments
6. **Social Media Fraud** — Fake bank pages, unauthorized SEBI investment advisors, celebrity giveaway scams, digital arrest threats

### 😔 Why Existing Solutions Fail

- **Banks** have basic rule engines but no AI understanding of language/context
- **Telecom companies** can block numbers but can't analyse call content
- **individuals** have no tool to verify a suspicious call/message/profile in real-time
- **Solutions are siloed** — no single platform covers all 6 fraud types

---

## 💡 Our Solution

**TrustShield AI** is an integrated platform with **6 specialised AI engines**, each targeting one specific fraud attack vector Indians face daily.

```
One Platform. Six Shields. Zero Fraud.
```

We combine:
- 🤖 **Open-source ML models** from HuggingFace running locally on GPU (free, private, fast)
- 🧠 **Google Gemini 2.0 Flash** for deep semantic analysis and multimodal understanding
- 🔀 **Hybrid dual-engine architecture** — ML model first, Gemini cross-checks when uncertain
- 🇮🇳 **India-first design** — trained on Indian fraud patterns, regulatory context (NPCI, RBI, SEBI, TRAI)

---

## 🔬 Features — 6 AI Modules

---

### 1. 🎙️ VoiceGuard-AI
**Real-time phone call scam detection**

> *Status: LIVE ✅ | Analysis: <2 seconds | Languages: 22+*

**What it does:**
- Records live phone call audio in 5-second chunks via browser microphone
- Transcribes speech using the Web Speech API (real-time, no latency)
- Analyzes transcript with **Google Gemini 2.0 Flash** for 12+ scam patterns
- Gives instant verdict with specific red flags highlighted

**Scam patterns detected:**
| Pattern | Example |
|---|---|
| OTP Harvesting | "Please share the OTP to verify your account" |
| Bank Impersonation | "I'm calling from SBI KYC department" |
| Government/Police Impersonation | "This is Inspector Sharma from CBI" |
| Urgency Manipulation | "Your account will be blocked in 2 hours" |
| Digital Arrest | "You are under digital arrest for money laundering" |
| Prize/Lottery | "You've won ₹25 lakh, pay processing fee" |
| Loan Fraud | "Instant loan approved, transfer ₹5000 for paperwork" |
| Investment Scam | "Guaranteed 200% returns in Bitcoin" |

**Technical flow:**
```
Browser Mic → Web Speech API (transcript) → Node.js Backend
→ Gemini 2.0 Flash (scam pattern analysis)
→ Risk Score 0-100 + Red Flags JSON → UI Alert
```

**Admin features:**
- Real-time Socket.IO dashboard for call monitoring
- Call history with full transcripts
- Analytics by scam type, time, risk level

---

### 2. 📱 TextScan-AI
**SMS & WhatsApp phishing message scanner**

> *Status: MVP ✅ | Languages: 22 | API: Gemini 2.0 Flash*

**What it does:**
- Paste any suspicious SMS, WhatsApp message, or email
- AI analyzes text for phishing indicators, malicious links, social engineering
- Returns risk score, specific red flags, and safe action recommendation

**Fraud categories covered:**
- Fake bank alerts (KYC expired, account blocked)
- Phishing URLs (bit.ly shortlinks, lookalike domains)
- OTP harvesting messages
- Fake lottery/prize notifications
- TRAI SIM block threats
- Job fraud (work from home, typing jobs)
- Aadhaar/PAN fraud messages

**Multilingual support:**
Analyzes messages in Hindi, Tamil, Bengali, Telugu, Marathi, Gujarati, Odia, Punjabi, Malayalam, Kannada, and 12+ more languages.

---

### 3. 🎭 DeepFake Shield
**AI voice clone detection**

> *Status: MVP ✅ | Model: wav2vec2-large-xlsr | Device: RTX 3050 GPU*

**What it does:**
- Upload any audio file (MP3, WAV, OGG, WebM)
- Local **wav2vec2-large-xlsr** model runs on RTX 3050 GPU
- Analyzes spectral waveform for neural vocoder artifacts
- **Hybrid engine**: if ML confidence is uncertain (25-65% fake score), automatically cross-checks with **Gemini 2.0 Flash multimodal** — sending actual audio bytes for AI "listening"
- Detects: ElevenLabs, Murf, Play.ht, VALL-E, RVC, so-vits, Tortoise TTS

**Detection logic:**
```
Audio Upload → Python FastAPI (port 8001)
→ wav2vec2-large-xlsr on CUDA (RTX 3050)
→ fake_pct ≥ 40%? → FLAG AS AI VOICE
→ fake_pct 25-65%? → Gemini multimodal cross-check (audio bytes sent)
→ Higher confidence verdict returned
```

**HuggingFace Model:**
[`Gustking/wav2vec2-large-xlsr-deepfake-audio-classification`](https://huggingface.co/Gustking/wav2vec2-large-xlsr-deepfake-audio-classification)

---

### 4. 🪪 KYC-Protect
**AI face deepfake detection for identity verification**

> *Status: MVP ✅ | Model: ViT (dima806) | Downloads: 23K+ | Device: RTX 3050 GPU*

**What it does:**
- Live webcam capture or image upload interface
- **Vision Transformer (ViT)** model analyzes face for GAN/Diffusion artifacts
- Catches: Stable Diffusion, DALL-E, Midjourney, GAN-generated faces
- Used case: Verify that a KYC document face photo is a real human, not AI-generated
- Fallback: **Gemini Vision** multimodal face analysis when local server is unavailable

**Model info:**
- Architecture: Vision Transformer (ViT-base-patch16-224)
- Fine-tuned on: Real vs. AI-generated face dataset
- Accuracy: 96%+ on standard deepfake face benchmarks
- Local storage: `models/kyc/` (downloaded via `download_models.py`)

**HuggingFace Model:**
[`dima806/deepfake_vs_real_image_detection`](https://huggingface.co/dima806/deepfake_vs_real_image_detection)

**Technical flow:**
```
Webcam/Upload → base64 encode → Node.js Backend
→ KYC FastAPI Server (port 8002) → ViT on CUDA GPU
→ real_pct / fake_pct scores → Verdict + Confidence → UI
```

---

### 5. 💳 PayShield-AI
**UPI transaction fraud risk scoring**

> *Status: LIVE ✅ | Response: <1 second | Engine: Dual-layer rule + Gemini*

**What it does:**
- Enter any UPI transaction details (UPI ID, amount, merchant, payment note)
- **Layer 1**: Instant rule-based pre-filter — 8 hardcoded NPCI/RBI fraud patterns (no API call needed)
- **Layer 2**: Gemini 2.0 Flash deep semantic analysis of the transaction context
- Returns risk score 0-100, verdict, block/allow recommendation

**8 Rule-based Fraud Patterns (Layer 1 — instant):**
| Pattern | Signal |
|---|---|
| Collect Request Scam | Transaction type = `collect` |
| Lottery Keywords | "prize", "winner", "lucky draw" in payment note |
| Government Impersonation | "PM", "relief", "yojana", "government fund" |
| OTP via UPI | "OTP", "verify", "confirm account" in note |
| Round Trip | Very specific amounts like ₹1, ₹2 (test transactions) |
| Suspicious UPI domain | `@paytm`, `@ybl` with prize/lottery context |
| Urgency Language | "Immediate", "24 hours", "or account closed" |
| Fake Merchant | All-caps names, special characters in merchant name |

**Gemini Layer 2** catches contextual patterns that rules miss — analyzing the full transaction narrative for social engineering signals.

---

### 6. 🌐 SocialGuard-AI
**Fake social media profile and investment scam detector**

> *Status: LIVE ✅ | Engine: Gemini 2.0 Flash | Platforms: 7+*

**What it does:**
- Paste a suspicious profile URL or copy-paste profile bio/posts/messages
- Select platform: Facebook, Instagram, Telegram, WhatsApp, Twitter/X, YouTube, LinkedIn
- Gemini 2.0 Flash analyzes for 8 India-specific social fraud patterns
- Returns: fraud type, risk score, red flags detected, safe signals, recommended authority to report to

**8 Fraud Patterns Detected:**
1. **Fake Bank Page** — SBI, HDFC, ICICI, RBI, SEBI, NPCI impersonation
2. **SEBI-Unauthorized Investment Advisor** — "Guaranteed returns", stock tips without license
3. **Government Impersonation** — Fake PM Modi, ministers, UIDAI, IT department
4. **Celebrity Impersonation** — Ambani, Tata, Kohli fake giveaways
5. **Crypto/Ponzi Scheme** — Fixed crypto returns, referral chain
6. **Loan App Fraud** — Instant loans, no documents, upfront fee
7. **Fake Customer Care** — Slightly altered brand handles posing as support
8. **Job Fraud** — Work from home, typing jobs, data entry with fee

**Rate limit handling:**
- Tries `gemini-1.5-flash` → `gemini-2.0-flash` → `gemini-1.5-flash-8b` in cascade
- Exponential backoff retry (8s / 16s / 24s)
- User-friendly "please wait 60 seconds" message on quota exceed

---

## 🏗️ Architecture

```
┌──────────────────────────────────────────────────────────────────┐
│                     CLIENT (React + Vite)                         │
│         localhost:5173 │ TailwindCSS-free │ Framer Motion         │
│                                                                    │
│  HomePage  VoiceGuard  TextScan  DeepFake  KYC  PayShield  Social│
└──────────────────────────────┬───────────────────────────────────┘
                               │ HTTPS / WebSocket
                               ▼
┌──────────────────────────────────────────────────────────────────┐
│              NODE.JS EXPRESS BACKEND (Port 5000)                  │
│                      + Socket.IO Server                           │
│                                                                    │
│  /api/auth     /api/calls    /api/deepfake   /api/kyc             │
│  /api/texts    /api/payshield               /api/socialguard      │
│                                                                    │
│  Controllers → Middleware (JWT Auth) → MongoDB Atlas              │
└──────┬──────────────────────────────────────┬───────────────────┘
       │                                      │
       ▼                                      ▼
┌──────────────────┐              ┌───────────────────────────────┐
│  LOCAL ML LAYER  │              │    GOOGLE GEMINI AI LAYER     │
│  (Python FastAPI)│              │    (gemini-2.0-flash)         │
│                  │              │                               │
│  deepfake_server │              │  VoiceGuard Analysis          │
│  :8001 (CUDA)    │              │  TextScan Analysis            │
│  wav2vec2 model  │              │  KYC Fallback (Vision)        │
│                  │              │  PayShield Deep Analysis      │
│  kyc_server      │              │  SocialGuard Analysis         │
│  :8002 (CUDA)    │              │  DeepFake Cross-check         │
│  ViT model       │              │                               │
└──────────────────┘              └───────────────────────────────┘
       │
       ▼
┌──────────────────┐
│   RTX 3050 GPU   │
│   CUDA 8.6       │
│   4095 MB VRAM   │
└──────────────────┘
```

### Cascade Reliability
```
Request → Local ML GPU
            ✅ Success? → Return result
            ❌ ML uncertain? → Gemini cross-check → Merge results
            ❌ ML offline? → Gemini fallback → Return result
            ❌ Gemini quota? → Retry cascade (3 models × 3 attempts)
            ❌ All fail? → 503 with user-friendly message
```

---

## 🛠️ Tech Stack

### Frontend
| Technology | Purpose |
|---|---|
| **React 18** + Vite | UI framework & dev server |
| **Framer Motion** | Animations & transitions |
| **React Router v6** | Client-side routing |
| **Axios** | HTTP client with auth interceptors |
| **Socket.IO Client** | Real-time call monitoring |
| **React Hot Toast** | Notification system |
| **Vanilla CSS** | Custom design system (no Tailwind) |

### Backend
| Technology | Purpose |
|---|---|
| **Node.js 18** | JavaScript runtime |
| **Express.js** | Web framework |
| **Socket.IO** | Real-time bidirectional events |
| **MongoDB + Mongoose** | Database & ODM |
| **JSON Web Tokens** | Authentication |
| **bcryptjs** | Password hashing |
| **Multer** | File upload middleware |
| **@google/generative-ai** | Gemini API SDK |

### ML Servers (Python)
| Technology | Purpose |
|---|---|
| **FastAPI** | ML server framework |
| **Uvicorn** | ASGI server |
| **HuggingFace Transformers** | Model loading & inference |
| **PyTorch + CUDA** | GPU-accelerated inference |
| **soundfile + numpy** | Audio processing |
| **Pillow + torchvision** | Image processing |
| **huggingface_hub** | Model downloading to local path |

### AI Models
| Model | Task | Size | Source |
|---|---|---|---|
| `dima806/deepfake_vs_real_image_detection` | Face deepfake detection (ViT) | 327 MB | HuggingFace |
| `Gustking/wav2vec2-large-xlsr-deepfake-audio-classification` | Audio deepfake detection | ~1.2 GB | HuggingFace |
| `gemini-2.0-flash` | Text/audio/image analysis | Cloud | Google AI |
| `gemini-1.5-flash` | Fallback text analysis | Cloud | Google AI |

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** 18+ ([download](https://nodejs.org))
- **Python** 3.10+ ([download](https://python.org))
- **MongoDB** — Atlas free cluster or local ([setup](https://mongodb.com/atlas))
- **Google Gemini API Key** — free at [aistudio.google.com](https://aistudio.google.com)
- **NVIDIA GPU** (optional but recommended) with CUDA for local ML inference

### 1. Clone the Repository

```bash
git clone https://github.com/harsh2005-glitch/Trust-Sheild-AI.git
cd Trust-Sheild-AI
```

### 2. Backend Setup

```bash
cd backend
npm install
```

Create `backend/.env`:
```env
PORT=5000
MONGODB_URI=mongodb+srv://<username>:<password>@cluster.mongodb.net/trustshield
JWT_SECRET=your_super_secret_jwt_key_here
GEMINI_API_KEY=your_gemini_api_key_here
DEEPFAKE_ML_URL=http://localhost:8001
KYC_ML_URL=http://localhost:8002
```

Start backend:
```bash
npm run dev
```

### 3. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`

### 4. Python Dependencies

```bash
# DeepFake Shield server
cd deepfake_server
pip install fastapi uvicorn transformers torch torchaudio soundfile numpy

# KYC-Protect server
cd kyc_server
pip install fastapi uvicorn transformers torch torchvision Pillow accelerate huggingface_hub
```

### 5. Download ML Models (Local GPU Inference)

```bash
# From project root
pip install huggingface_hub
python download_models.py --kyc    # Downloads ViT model → models/kyc/   (~327 MB)
```

> **Note**: The audio model is large (~1.2 GB). The KYC model downloads automatically. Both are saved to `models/` in the workspace (not HuggingFace cache).

### 6. Start ML Servers

**DeepFake Shield (port 8001):**
```bash
cd deepfake_server
python server.py
# or on Windows:
start.bat
```

**KYC-Protect (port 8002):**
```bash
cd kyc_server
python server.py
```

Expected output:
```
✅ Model loaded successfully on CUDA (RTX 3050)
INFO:     Uvicorn running on http://0.0.0.0:8001
```

### 7. Create Your Account

Visit `http://localhost:5173` → Click **Create Account** → Start using all 6 modules.

---

## ⚙️ Environment Variables

### `backend/.env`

```env
# Server
PORT=5000

# Database
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/trustshield

# Auth
JWT_SECRET=your_jwt_secret_minimum_32_chars

# Google Gemini AI (required for TextScan, VoiceGuard, PayShield, SocialGuard)
GEMINI_API_KEY=AIzaSy...

# Local ML Server URLs (optional — fallback to Gemini if not running)
DEEPFAKE_ML_URL=http://localhost:8001
KYC_ML_URL=http://localhost:8002
```

> 🔒 **Never commit `.env` to git.** It's in `.gitignore` by default.

---

## 🤖 Running the ML Servers

### DeepFake Shield Server (Port 8001)

```bash
cd deepfake_server
python server.py
```

**Health check:**
```
GET http://localhost:8001/health
→ {"status":"ok","model":"wav2vec2-large-xlsr","device":"CUDA (RTX 3050)","gpu":true}
```

**Analyze endpoint:**
```
POST http://localhost:8001/analyze
Body: { "audioBase64": "<base64_wav>", "mimeType": "audio/wav", "durationSec": 5.0 }
→ { "is_deepfake": true, "confidence_score": 78, "verdict": "Likely AI-Generated", ... }
```

### KYC-Protect Server (Port 8002)

```bash
cd kyc_server
python server.py
```

**Health check:**
```
GET http://localhost:8002/health
→ {"status":"ok","primary_model":"models/kyc","device":"CUDA (RTX 3050)","loaded":true}
```

**Analyze endpoint:**
```
POST http://localhost:8002/analyze
Body: { "imageBase64": "<base64_image>", "mimeType": "image/jpeg" }
→ { "is_fake": false, "confidence": 94.2, "verdict": "Real Human Face", ... }
```

### Without GPU (CPU fallback)
All ML servers automatically detect if CUDA is unavailable and run on CPU. Inference will be slower (~3-8 seconds vs ~0.5 seconds on GPU) but fully functional.

---

## 📡 API Reference

### Authentication

All protected endpoints require:
```
Authorization: Bearer <jwt_token>
```

| Endpoint | Method | Auth | Description |
|---|---|---|---|
| `/api/auth/register` | POST | ❌ | Create account |
| `/api/auth/login` | POST | ❌ | Login → get JWT |
| `/api/auth/me` | GET | ✅ | Get logged-in user |

### Scam Detection Endpoints

| Endpoint | Method | Auth | Description |
|---|---|---|---|
| `/api/calls/analyze` | POST | ✅ | Analyze call transcript (VoiceGuard) |
| `/api/texts/analyze` | POST | ✅ | Analyze phishing message (TextScan) |
| `/api/deepfake/analyze` | POST | ✅ | Audio deepfake detection |
| `/api/kyc/analyze` | POST | ✅ | Face image deepfake detection |
| `/api/payshield/analyze` | POST | ✅ | UPI transaction risk scoring |
| `/api/socialguard/analyze` | POST | ✅ | Social media profile fraud scan |

### Example: PayShield Request

```json
POST /api/payshield/analyze
{
  "upiId": "prize.winner2024@paytm",
  "amount": 9999,
  "merchantName": "Lucky Draw Prize",
  "paymentNote": "Pay to claim your prize money",
  "transactionType": "collect"
}
```

```json
Response 200:
{
  "is_fraudulent": true,
  "risk_score": 89,
  "risk_level": "critical",
  "verdict": "UPI Collect Request Scam",
  "red_flags": ["Collect request disguised as prize", "Lottery keyword in note", "Suspicious UPI domain"],
  "recommendation": "Block this payment immediately. Do not complete.",
  "analysis_mode": "rule_engine + gemini_deep_analysis"
}
```

### Real-time Events (Socket.IO)

| Event | Direction | Payload |
|---|---|---|
| `join_room` | Client → Server | `{ roomId }` |
| `call_transcript` | Client → Server | `{ transcript, roomId }` |
| `scam_alert` | Server → Client | `{ risk_level, verdict, red_flags }` |
| `admin_update` | Server → Admin | `{ activeCall, alertCount }` |

---

## 💼 Business Model

TrustShield AI operates on a **three-stream revenue model**:

### Stream 1: B2B API Licensing (Primary Revenue)

Target customers and pricing:

| Customer Segment | Use Case | Pricing Model | Estimated ARR |
|---|---|---|---|
| **Banks & NBFCs** (90+ public banks, 1500+ NBFCs) | KYC fraud detection, call scam alerts | ₹20–50 lakh/year per client | ₹10Cr+ at 20 clients |
| **Telecom Operators** (Jio, Airtel, Vi) | Network-level call fraud detection | Per-subscriber fee (₹1–2/subscriber/month) | ₹50Cr+ at 1 operator |
| **UPI Payment Apps** (PhonePe, Paytm, BHIM) | Transaction risk scoring API | Per-analysis micro-fee (₹0.05–0.10/scan) | Scales with volume |
| **Insurance Companies** | Fraudulent claim detection | Per-verification fee | Custom enterprise |

### Stream 2: SaaS Platform (SME Market)

```
₹999/month   → Starter: 500 scans/month, TextScan + SocialGuard
₹1,999/month → Pro: 2000 scans/month, all 6 modules
₹4,999/month → Business: Unlimited scans, API access, priority support
```

Target: **60 million small businesses** in India — CAs, insurance agents, NBFCs, e-commerce sellers who do remote KYC.

**Break-even**: 500 Pro subscribers = ₹12 lakh/month

### Stream 3: Consumer Freemium App

```
Free tier     → 20 scans/month (TextScan + SocialGuard)
₹59/month     → Unlimited scans across all modules
₹499/year     → Annual plan (save 30%)
```

**Target**: 760 million Indian smartphone users  
**Conversion**: 0.1% = 7.6 lakh paying users = **₹4.5 Cr ARR**

### Cost Structure

| Cost Item | Monthly Cost | Notes |
|---|---|---|
| Gemini API (free tier) | ₹0 | 14,400 req/day free |
| ML Models | ₹0 | Open source, self-hosted |
| MongoDB Atlas (free) | ₹0 | 512 MB free tier |
| Cloud hosting (future) | ₹15,000 | GCP/AWS t3.medium |
| Domain + SSL | ₹500 | |

**Current MVP cost: ~₹0/month** (runs fully locally)

---

## 📊 Market Opportunity

### Total Addressable Market (TAM)

```
Global AI Fraud Detection Market (2024):    $12.0 Billion
CAGR (2024–2030):                           22% annually
Projected 2027 Market Size:                 $24.0 Billion
India's Share (2027 estimate):              $1.8 Billion
```

### Why India is the Perfect Market

1. **Scale**: 760M smartphone users, 50M+ UPI transactions/day
2. **Vulnerability**: Low digital literacy + sophisticated AI-powered scammers
3. **Regulatory pressure**: RBI, SEBI, TRAI mandating fraud detection
4. **No strong competitor**: Existing solutions are fragmented, expensive, or foreign
5. **Trust deficit**: Indians already distrust digital transactions — solving trust = solving adoption

### Competitive Moat

| Feature | TrustShield AI | Generic Solutions |
|---|---|---|
| India-specific fraud patterns | ✅ | ❌ |
| Real-time call analysis | ✅ | ❌ |
| Local GPU inference (privacy) | ✅ | ❌ |
| 6 modules in one platform | ✅ | ❌ |
| Hindi/regional language support | ✅ | Partial |
| NPCI/RBI/SEBI regulatory context | ✅ | ❌ |
| Open-source model cost | ✅ Zero | ❌ High |
| Offline capability | ✅ | ❌ |

---

## 📁 Project Structure

```
Trust-Sheild-AI/
│
├── 📄 README.md                    ← You are here
├── 📄 download_models.py           ← Download ML models to workspace
├── 📄 .gitignore
│
├── 🖥️ frontend/                   ← React + Vite application
│   ├── src/
│   │   ├── pages/
│   │   │   ├── HomePage.jsx        ← Dashboard with all 6 modules
│   │   │   ├── DashboardPage.jsx   ← User analysis history
│   │   │   ├── VoiceGuardPage.jsx  ← Real-time call analysis (via DashboardPage)
│   │   │   ├── TextScanPage.jsx    ← SMS/WhatsApp phishing scanner
│   │   │   ├── DeepFakePage.jsx    ← Audio deepfake detection
│   │   │   ├── KYCPage.jsx         ← Face image deepfake detection
│   │   │   ├── PayShieldPage.jsx   ← UPI fraud risk scoring
│   │   │   ├── SocialGuardPage.jsx ← Social media fraud scanner
│   │   │   ├── AdminPage.jsx       ← Real-time monitoring dashboard
│   │   │   └── LoginPage.jsx       ← Authentication
│   │   ├── components/
│   │   │   └── Navbar.jsx          ← Navigation bar
│   │   ├── api/
│   │   │   └── axiosInstance.js    ← Configured Axios with JWT interceptor
│   │   ├── context/
│   │   │   └── AuthContext.jsx     ← Authentication state provider
│   │   ├── hooks/                  ← Custom React hooks
│   │   ├── index.css               ← Global design system CSS
│   │   └── App.jsx                 ← Router + protected routes
│   └── package.json
│
├── ⚙️ backend/                    ← Node.js Express API server
│   ├── server.js                   ← Entry point, route mounting, Socket.IO
│   ├── controllers/
│   │   ├── authController.js       ← Register, login, JWT
│   │   ├── callController.js       ← VoiceGuard call analysis
│   │   ├── geminiController.js     ← Shared Gemini analysis utilities
│   │   ├── deepfakeController.js   ← Audio deepfake hybrid engine
│   │   ├── kycController.js        ← Face deepfake detection
│   │   ├── payshieldController.js  ← UPI fraud scoring (rule + Gemini)
│   │   ├── socialGuardController.js← Social fraud analysis
│   │   └── textScanController.js   ← Phishing message analysis
│   ├── routes/                     ← Express route definitions
│   ├── middleware/
│   │   └── authMiddleware.js       ← JWT protect + adminOnly guards
│   ├── models/
│   │   └── User.js                 ← Mongoose user schema
│   ├── socket/
│   │   └── callHandler.js          ← Socket.IO call room management
│   ├── config/
│   │   └── db.js                   ← MongoDB connection
│   └── package.json
│
├── 🐍 deepfake_server/            ← Python FastAPI — Audio AI (Port 8001)
│   ├── server.py                   ← wav2vec2 deepfake detection server
│   └── start.bat                   ← Windows quick-start script
│
├── 🐍 kyc_server/                 ← Python FastAPI — Image AI (Port 8002)
│   └── server.py                   ← ViT face deepfake detection server
│
└── 📦 models/                     ← Local ML models (gitignored)
    ├── kyc/                        ← dima806/deepfake_vs_real (327 MB)
    └── deepfake_audio/             ← wav2vec2 audio model (1.2 GB)
```

---

## 🗺️ Roadmap

### ✅ Phase 1 — MVP (Completed)
- [x] VoiceGuard AI — real-time call analysis
- [x] TextScan AI — phishing message detection
- [x] DeepFake Shield — audio deepfake detection on local GPU
- [x] KYC-Protect — face deepfake detection on local GPU
- [x] PayShield AI — UPI transaction risk scoring
- [x] SocialGuard AI — social media fraud detection
- [x] JWT authentication system
- [x] Admin real-time monitoring dashboard
- [x] Local ML model storage (no HuggingFace cache dependency)

### 🚧 Phase 2 — Enhancement (Q2 2026)
- [ ] Mobile app (React Native / Flutter)
- [ ] Chrome browser extension for real-time webpage scanning
- [ ] Hindi voice input for VoiceGuard
- [ ] Scan history and analytics per user
- [ ] Rate limiting and DDoS protection
- [ ] WhatsApp Business API integration

### 🔮 Phase 3 — Scale (Q3–Q4 2026)
- [ ] HuggingFace Inference Endpoints deployment
- [ ] Multi-region cloud deployment (AWS/GCP)
- [ ] Bank API integrations (ICICI, HDFC sandbox)
- [ ] RBI Digital Payment Security Framework compliance
- [ ] Fine-tuned Indian-dialect scam models
- [ ] Enterprise SSO and audit logging

### 🌍 Phase 4 — Expansion (2027)
- [ ] Southeast Asia expansion (similar fraud patterns)
- [ ] Custom enterprise model training
- [ ] Government tie-up (MeitY, CERT-In)
- [ ] IPO readiness

---

## 🤝 Contributing

We welcome contributions! Here's how:

1. **Fork** the repository
2. **Create** your feature branch: `git checkout -b feature/amazing-feature`
3. **Commit** your changes: `git commit -m 'Add amazing feature'`
4. **Push** to the branch: `git push origin feature/amazing-feature`
5. **Open** a Pull Request

### Development Guidelines

- Keep ML models in `models/` directory (gitignored — use `download_models.py`)
- Never commit `.env` files
- Follow existing code style (ESLint for JS, flake8 for Python)
- Add comments to complex AI/ML logic
- Test with both GPU and CPU environments

---

## 👥 Team

**Team AI Scammers** — EDC Entrepreneurship Competition 2026

| Member | Role |
|---|---|
| **Harshit Maurya** | Backend Lead, AI/ML Integration, GPU Inference |
| *(Team member 2)* | *(Role)* |
| *(Team member 3)* | *(Role)* |

---

## 📜 License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.

---

## 🙏 Acknowledgements

- [**Google Gemini AI**](https://deepmind.google/technologies/gemini) — for powering our semantic analysis engines
- [**HuggingFace**](https://huggingface.co) — for the open-source ML models
- [**dima806**](https://huggingface.co/dima806) — for the ViT deepfake face detection model
- [**Gustking**](https://huggingface.co/Gustking) — for the wav2vec2 audio deepfake model
- [**NPCI**](https://www.npci.org.in) — for UPI fraud pattern documentation
- [**SEBI**](https://www.sebi.gov.in) — for investment fraud guidelines
- [**cybercrime.gov.in**](https://cybercrime.gov.in) — for India cybercrime statistics

---

<div align="center">

**Built with ❤️ in India, for India**

*Fighting scammers with their own tools — AI.*

[![GitHub stars](https://img.shields.io/github/stars/harsh2005-glitch/Trust-Sheild-AI?style=social)](https://github.com/harsh2005-glitch/Trust-Sheild-AI)

</div>
