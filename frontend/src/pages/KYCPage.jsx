import { useState, useRef, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import Navbar from '../components/Navbar';
import axiosInstance from '../api/axiosInstance';

// ── Risk config ────────────────────────────────────────────────────────────────
const RISK_CFG = {
  critical: { color: '#ef4444', bg: 'rgba(239,68,68,0.08)', border: 'rgba(239,68,68,0.3)', label: '🚨 CRITICAL — AI-Generated Face' },
  high:     { color: '#f97316', bg: 'rgba(249,115,22,0.08)', border: 'rgba(249,115,22,0.3)', label: '⚠️  HIGH — Likely Deepfake' },
  medium:   { color: '#f59e0b', bg: 'rgba(245,158,11,0.08)', border: 'rgba(245,158,11,0.3)', label: '🔶 MEDIUM — Uncertain' },
  low:      { color: '#84cc16', bg: 'rgba(132,204,22,0.08)', border: 'rgba(132,204,22,0.3)', label: '🟡 LOW RISK' },
  safe:     { color: '#22c55e', bg: 'rgba(34,197,94,0.08)',  border: 'rgba(34,197,94,0.3)',  label: '✅ AUTHENTIC — Real Human Face' },
};

const MODE_BADGE = {
  local_ml_gpu:          { label: '🔥 ViT ML · RTX 3050 GPU',      color: '#22c55e' },
  gemini_vision_analysis:{ label: '🔵 Gemini Vision Analysis',      color: '#6366f1' },
  gemini_text_analysis:  { label: '🔵 Gemini Pattern Analysis',     color: '#6366f1' },
};

// ── Confidence Ring ───────────────────────────────────────────────────────────
function ConfidenceRing({ score, color }) {
  const r = 38, c = 2 * Math.PI * r, dash = (score / 100) * c;
  return (
    <svg width="100" height="100" viewBox="0 0 100 100">
      <circle cx="50" cy="50" r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="8" />
      <motion.circle
        cx="50" cy="50" r={r} fill="none" stroke={color} strokeWidth="8"
        strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c - dash}
        initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c - dash }}
        transition={{ duration: 1.2, ease: 'easeOut' }}
        style={{ transform: 'rotate(-90deg)', transformOrigin: '50px 50px' }}
      />
      <text x="50" y="50" textAnchor="middle" dominantBaseline="central"
        fill={color} fontSize="18" fontWeight="800" fontFamily="Inter,sans-serif">
        {score}
      </text>
      <text x="50" y="64" textAnchor="middle" dominantBaseline="central"
        fill="rgba(255,255,255,0.4)" fontSize="9" fontFamily="Inter,sans-serif">
        / 100
      </text>
    </svg>
  );
}

// ═════════════════════════════════════════════════════════════════════════════
export default function KYCPage() {
  const navigate = useNavigate();

  // ── State ─────────────────────────────────────────────────────────────────
  const [mode, setMode]           = useState('webcam'); // 'webcam' | 'upload'
  const [cameraOn, setCameraOn]   = useState(false);
  const [captured, setCaptured]   = useState(null);   // { url, blob }
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult]       = useState(null);

  // ── Refs ──────────────────────────────────────────────────────────────────
  const videoRef    = useRef(null);
  const streamRef   = useRef(null);
  const fileInputRef = useRef(null);

  // ── Camera ────────────────────────────────────────────────────────────────
  const startCamera = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: 640, height: 480 } });
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
      setCameraOn(true);
    } catch {
      toast.error('Camera access denied. Please allow camera permission.');
    }
  }, []);

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach(t => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setCameraOn(false);
  }, []);

  useEffect(() => () => stopCamera(), []);

  // Capture a frame from webcam → JPEG blob
  const captureFrame = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement('canvas');
    canvas.width  = video.videoWidth  || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(blob => {
      if (!blob) return toast.error('Failed to capture frame');
      setCaptured({ url: URL.createObjectURL(blob), blob, source: 'webcam', mime: 'image/jpeg' });
      setResult(null);
      stopCamera();
      toast.success('Photo captured!');
    }, 'image/jpeg', 0.92);
  }, [stopCamera]);

  // ── File Upload ───────────────────────────────────────────────────────────
  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) { toast.error('Please upload an image file'); return; }
    if (file.size > 8 * 1024 * 1024) { toast.error('Image too large. Max 8MB.'); return; }
    setCaptured({ url: URL.createObjectURL(file), blob: file, source: 'upload', mime: file.type });
    setResult(null);
    toast.success(`Loaded: ${file.name}`);
  };

  // ── Reset ─────────────────────────────────────────────────────────────────
  const reset = () => {
    setCaptured(null);
    setResult(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (mode === 'webcam' && !cameraOn) startCamera();
  };

  // ── Analyze ───────────────────────────────────────────────────────────────
  const handleAnalyze = async () => {
    if (!captured) { toast.error('Please capture or upload an image first'); return; }
    setAnalyzing(true);
    setResult(null);

    try {
      // Encode blob → base64
      const base64 = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(captured.blob);
        reader.onloadend = () => resolve(reader.result.split(',')[1]);
        reader.onerror   = reject;
      });

      const { data } = await axiosInstance.post('/kyc/analyze', {
        imageBase64: base64,
        mimeType:    captured.mime  || 'image/jpeg',
        source:      captured.source || 'upload',
      });

      setResult(data);
      if (data.is_deepfake) {
        toast.error(`🚨 AI FACE DETECTED — ${data.verdict}`, { duration: 5000 });
      } else {
        toast.success(`✅ Face appears authentic — ${data.verdict}`);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Analysis failed. Please try again.');
    } finally {
      setAnalyzing(false);
    }
  };

  const riskCfg  = result ? (RISK_CFG[result.risk_level] || RISK_CFG.medium) : null;
  const modeBadge = result ? (MODE_BADGE[result.analysisMode] || MODE_BADGE['gemini_vision_analysis']) : null;

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="page-layout">
      <div className="orb orb-1" /><div className="orb orb-2" />
      <Navbar />

      <main className="page-content" style={{ position: 'relative', zIndex: 1 }}>

        {/* ── Header ── */}
        <div style={{ marginBottom: 28 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
            <button onClick={() => navigate('/')} style={{
              background: 'none', border: 'none', color: 'var(--text-muted)',
              cursor: 'pointer', fontSize: 13, padding: 0, fontFamily: 'inherit',
            }}>← Home</button>
            <span style={{ color: 'var(--border)' }}>·</span>
            <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 10px', borderRadius: 99,
              background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.25)',
              color: '#10b981' }}>🪪 MODULE 4</span>
          </div>
          <h1 style={{ fontSize: 26, fontWeight: 800, letterSpacing: '-0.03em', marginBottom: 6 }}>
            KYC-<span style={{
              background: 'linear-gradient(135deg,#10b981,#0ea5e9)',
              WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent'
            }}>Protect</span>
          </h1>
          <p style={{ fontSize: 14, color: 'var(--text-secondary)' }}>
            Detect AI-generated or deepfake faces in KYC identity photos. Stop GAN, Stable Diffusion, and Midjourney identity fraud.
          </p>
        </div>

        <div className="grid-dashboard">

          {/* ── LEFT: Input Panel ── */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

            {/* Tabs */}
            <div className="tabs">
              <button className={`tab ${mode === 'webcam'  ? 'active' : ''}`}
                onClick={() => { setMode('webcam'); reset(); }}>
                📷 Live Webcam
              </button>
              <button className={`tab ${mode === 'upload' ? 'active' : ''}`}
                onClick={() => { setMode('upload'); stopCamera(); setCaptured(null); setResult(null); }}>
                🖼️ Upload Image
              </button>
            </div>

            {/* Webcam Panel */}
            {mode === 'webcam' && (
              <div className="card" style={{ padding: '20px 18px' }}>
                {/* Video / Preview */}
                <div style={{
                  position: 'relative', borderRadius: 12, overflow: 'hidden',
                  background: 'var(--bg-surface)',
                  border: `2px solid ${cameraOn ? 'rgba(16,185,129,0.4)' : captured ? 'rgba(16,185,129,0.3)' : 'var(--border)'}`,
                  aspectRatio: '4/3', maxHeight: 320,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  {/* Live video */}
                  <video
                    ref={videoRef} autoPlay playsInline muted
                    style={{
                      width: '100%', height: '100%', objectFit: 'cover',
                      display: cameraOn ? 'block' : 'none',
                    }}
                  />
                  {/* Captured photo */}
                  {captured && !cameraOn && (
                    <img src={captured.url} alt="Captured"
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  )}
                  {/* Idle state */}
                  {!cameraOn && !captured && (
                    <div style={{ textAlign: 'center', padding: 20 }}>
                      <div style={{ fontSize: 48, marginBottom: 12, opacity: 0.4 }}>📷</div>
                      <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>Camera is off</div>
                    </div>
                  )}
                  {/* Live indicator */}
                  {cameraOn && (
                    <div style={{
                      position: 'absolute', top: 10, left: 10, display: 'flex', alignItems: 'center', gap: 6,
                      background: 'rgba(0,0,0,0.6)', padding: '4px 10px', borderRadius: 99, backdropFilter: 'blur(4px)',
                    }}>
                      <motion.div animate={{ scale: [1, 1.3, 1] }} transition={{ duration: 1, repeat: Infinity }}
                        style={{ width: 8, height: 8, borderRadius: '50%', background: '#ef4444' }} />
                      <span style={{ fontSize: 11, color: 'white', fontWeight: 600 }}>LIVE</span>
                    </div>
                  )}
                  {/* Face frame guide */}
                  {cameraOn && (
                    <div style={{
                      position: 'absolute', top: '50%', left: '50%',
                      transform: 'translate(-50%, -50%)',
                      width: 160, height: 200, borderRadius: '50%',
                      border: '2px dashed rgba(16,185,129,0.5)',
                      pointerEvents: 'none',
                    }} />
                  )}
                </div>

                {/* Camera controls */}
                <div style={{ display: 'flex', gap: 10, marginTop: 14, justifyContent: 'center', flexWrap: 'wrap' }}>
                  {!cameraOn && !captured && (
                    <motion.button whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}
                      onClick={startCamera}
                      style={{
                        padding: '11px 28px', borderRadius: 50, border: 'none', cursor: 'pointer',
                        background: 'linear-gradient(135deg,#10b981,#0ea5e9)',
                        color: 'white', fontSize: 14, fontWeight: 700, fontFamily: 'inherit',
                        boxShadow: '0 4px 20px rgba(16,185,129,0.4)',
                      }}>
                      📷 Start Camera
                    </motion.button>
                  )}
                  {cameraOn && (
                    <>
                      <motion.button whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}
                        onClick={captureFrame}
                        style={{
                          padding: '11px 28px', borderRadius: 50, border: 'none', cursor: 'pointer',
                          background: 'linear-gradient(135deg,#10b981,#0ea5e9)',
                          color: 'white', fontSize: 14, fontWeight: 700, fontFamily: 'inherit',
                          boxShadow: '0 4px 20px rgba(16,185,129,0.4)',
                        }}>
                        📸 Capture Photo
                      </motion.button>
                      <button onClick={stopCamera} style={{
                        padding: '11px 18px', borderRadius: 50, border: '1px solid var(--border)',
                        background: 'none', color: 'var(--text-muted)', cursor: 'pointer',
                        fontSize: 13, fontFamily: 'inherit',
                      }}>✕ Cancel</button>
                    </>
                  )}
                  {captured && !cameraOn && (
                    <button onClick={reset} style={{
                      padding: '11px 22px', borderRadius: 50, border: '1px solid var(--border)',
                      background: 'none', color: 'var(--text-muted)', cursor: 'pointer',
                      fontSize: 13, fontFamily: 'inherit',
                    }}>↺ Retake</button>
                  )}
                </div>

                {captured && !cameraOn && (
                  <div style={{ marginTop: 10, fontSize: 12, color: 'var(--text-muted)', textAlign: 'center' }}>
                    ✅ Photo ready for analysis
                  </div>
                )}
              </div>
            )}

            {/* Upload Panel */}
            {mode === 'upload' && (
              <div className="card" style={{ padding: '20px 18px' }}>
                <div
                  onClick={() => fileInputRef.current?.click()}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    const f = e.dataTransfer.files?.[0];
                    if (f) handleFileUpload({ target: { files: [f] } });
                  }}
                  style={{
                    border: `2px dashed ${captured ? '#10b981' : 'rgba(16,185,129,0.3)'}`,
                    borderRadius: 14, cursor: 'pointer', overflow: 'hidden',
                    background: captured ? 'rgba(16,185,129,0.04)' : 'transparent',
                    transition: 'all 0.2s', minHeight: 200,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    flexDirection: 'column',
                  }}>
                  {captured ? (
                    <img src={captured.url} alt="Uploaded"
                      style={{ width: '100%', maxHeight: 300, objectFit: 'contain' }} />
                  ) : (
                    <div style={{ textAlign: 'center', padding: '32px 20px' }}>
                      <div style={{ fontSize: 48, marginBottom: 12 }}>🖼️</div>
                      <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 6 }}>
                        Click or drag face image here
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                        JPG, PNG, WebP · Max 8MB
                      </div>
                    </div>
                  )}
                </div>
                <input ref={fileInputRef} type="file" accept="image/*"
                  onChange={handleFileUpload} style={{ display: 'none' }} />
                {captured && (
                  <button onClick={() => { setCaptured(null); setResult(null); fileInputRef.current && (fileInputRef.current.value = ''); }}
                    style={{ marginTop: 10, width: '100%', padding: '8px', background: 'none',
                      border: '1px solid var(--border)', borderRadius: 8,
                      color: 'var(--text-muted)', cursor: 'pointer', fontSize: 13, fontFamily: 'inherit' }}>
                    Remove image
                  </button>
                )}
              </div>
            )}

            {/* Analyze Button */}
            <motion.button id="kyc-analyze-btn"
              whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
              onClick={handleAnalyze}
              disabled={!captured || analyzing}
              className="btn btn-primary"
              style={{
                width: '100%', padding: '13px', fontSize: 15, fontWeight: 700,
                background: captured && !analyzing
                  ? 'linear-gradient(135deg,#10b981,#0ea5e9)' : undefined,
                boxShadow: captured && !analyzing ? '0 4px 20px rgba(16,185,129,0.35)' : 'none',
              }}>
              {analyzing ? (
                <span style={{ display: 'flex', alignItems: 'center', gap: 10, justifyContent: 'center' }}>
                  <motion.span animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}>⟳</motion.span>
                  Analyzing Face…
                </span>
              ) : '🔍 Analyze for AI/Deepfake'}
            </motion.button>

            {/* How it works */}
            <div className="card" style={{ padding: '16px 18px' }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)',
                letterSpacing: '0.07em', marginBottom: 12 }}>HOW KYC-PROTECT WORKS</div>
              {[
                ['🔥', 'ViT ML Model (Local GPU)', 'Vision Transformer fine-tuned on 70K+ real vs deepfake faces — runs on your RTX 3050'],
                ['🔵', 'Gemini Vision Fallback', 'Google Gemini analyzes facial artifacts, skin texture, lighting inconsistencies directly from pixels'],
                ['👁️', 'GAN Artifact Detection', 'Catches StyleGAN, DALL-E, Stable Diffusion, Midjourney face generations used in ID fraud'],
                ['🪪', 'KYC Fraud Prevention', 'Blocks fake identity photos in account opening, loan applications, and onboarding flows'],
              ].map(([ico, ttl, desc]) => (
                <div key={ttl} style={{ display: 'flex', gap: 12, marginBottom: 12 }}>
                  <span style={{ fontSize: 18, flexShrink: 0 }}>{ico}</span>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>{ttl}</div>
                    <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 2, lineHeight: 1.5 }}>{desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* ── RIGHT: Results Panel ── */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <AnimatePresence mode="wait">

              {/* Idle */}
              {!result && !analyzing && (
                <motion.div key="idle"
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                  className="card" style={{
                    padding: '40px 24px', textAlign: 'center', minHeight: 260,
                    display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 14,
                  }}>
                  <motion.div animate={{ y: [0, -8, 0] }} transition={{ duration: 2.5, repeat: Infinity }}>
                    <span style={{ fontSize: 60 }}>🪪</span>
                  </motion.div>
                  <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-secondary)' }}>
                    Awaiting Face Image
                  </div>
                  <div style={{ fontSize: 13, color: 'var(--text-muted)', maxWidth: 260, lineHeight: 1.55 }}>
                    Capture a photo with your webcam or upload a face image to detect AI generation.
                  </div>
                </motion.div>
              )}

              {/* Loading */}
              {analyzing && (
                <motion.div key="analyzing"
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                  className="card" style={{
                    padding: '40px 24px', textAlign: 'center', minHeight: 260,
                    display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16,
                  }}>
                  <motion.div
                    animate={{ rotate: 360, scale: [1, 1.1, 1] }}
                    transition={{ rotate: { duration: 2, repeat: Infinity, ease: 'linear' },
                                  scale: { duration: 1, repeat: Infinity } }}
                    style={{ fontSize: 50 }}>🔍</motion.div>
                  <div style={{ fontSize: 16, fontWeight: 700, color: '#10b981' }}>Analyzing Face…</div>
                  {[
                    '🔥 Sending to ViT model on RTX 3050',
                    '👁️ Scanning facial GAN artifacts',
                    '🔵 Gemini Vision fallback ready',
                    '📊 Computing authenticity score',
                  ].map((step, i) => (
                    <motion.div key={step}
                      initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.4 }}
                      style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                      {step}
                    </motion.div>
                  ))}
                </motion.div>
              )}

              {/* Result */}
              {result && !analyzing && (
                <motion.div key="result"
                  initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>

                  {/* Verdict Card */}
                  <div className="card" style={{
                    padding: '24px 22px', marginBottom: 14,
                    background: riskCfg.bg, border: `1px solid ${riskCfg.border}`,
                    boxShadow: `0 0 40px ${riskCfg.color}10`,
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16 }}>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 20, fontWeight: 800, color: riskCfg.color, marginBottom: 6 }}>
                          {riskCfg.label}
                        </div>
                        <div style={{ fontSize: 22, fontWeight: 900, color: 'var(--text-primary)', marginBottom: 8 }}>
                          {result.verdict}
                        </div>
                        <div style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                          {result.reason}
                        </div>
                      </div>
                      <ConfidenceRing score={result.confidence_score} color={riskCfg.color} />
                    </div>

                    {/* Badges */}
                    <div style={{ display: 'flex', gap: 8, marginTop: 14, flexWrap: 'wrap' }}>
                      {modeBadge && (
                        <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 99,
                          background: `${modeBadge.color}18`, border: `1px solid ${modeBadge.color}30`,
                          color: modeBadge.color }}>
                          {modeBadge.label}
                        </span>
                      )}
                      {result.imageMeta?.source && (
                        <span style={{ fontSize: 11, fontWeight: 600, padding: '3px 10px', borderRadius: 99,
                          background: 'var(--bg-surface)', border: '1px solid var(--border)', color: 'var(--text-muted)' }}>
                          {result.imageMeta.source === 'webcam' ? '📷 Webcam capture' : '🖼️ Uploaded file'}
                        </span>
                      )}
                      {result.imageMeta?.sizeKB > 0 && (
                        <span style={{ fontSize: 11, fontWeight: 600, padding: '3px 10px', borderRadius: 99,
                          background: 'var(--bg-surface)', border: '1px solid var(--border)', color: 'var(--text-muted)' }}>
                          💾 {result.imageMeta.sizeKB} KB
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Indicators */}
                  {result.indicators?.length > 0 && (
                    <div className="card" style={{ padding: '18px 20px', marginBottom: 14 }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)',
                        letterSpacing: '0.07em', marginBottom: 12 }}>
                        {result.is_deepfake ? '🚩 DEEPFAKE INDICATORS' : '✅ AUTHENTICITY SIGNALS'}
                      </div>
                      {result.indicators.map((ind, i) => (
                        <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, marginBottom: 9 }}>
                          <div style={{ width: 6, height: 6, borderRadius: '50%', marginTop: 6, flexShrink: 0,
                            background: result.is_deepfake ? '#ef4444' : '#22c55e' }} />
                          <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{ind}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* ML Scores */}
                  {result.ml_scores && (
                    <div className="card" style={{ padding: '16px 20px', marginBottom: 14 }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)',
                        letterSpacing: '0.07em', marginBottom: 12 }}>📊 ML MODEL RAW SCORES</div>
                      <div style={{ display: 'flex', gap: 12 }}>
                        <div style={{ flex: 1, textAlign: 'center', padding: '10px',
                          background: 'rgba(239,68,68,0.08)', borderRadius: 10, border: '1px solid rgba(239,68,68,0.2)' }}>
                          <div style={{ fontSize: 22, fontWeight: 800, color: '#ef4444' }}>{result.ml_scores.fake}%</div>
                          <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>AI / Fake Score</div>
                        </div>
                        <div style={{ flex: 1, textAlign: 'center', padding: '10px',
                          background: 'rgba(34,197,94,0.08)', borderRadius: 10, border: '1px solid rgba(34,197,94,0.2)' }}>
                          <div style={{ fontSize: 22, fontWeight: 800, color: '#22c55e' }}>{result.ml_scores.real}%</div>
                          <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>Human / Real Score</div>
                        </div>
                      </div>
                      {result.model_used && (
                        <div style={{ fontSize: 10.5, color: 'var(--text-muted)', marginTop: 10, fontStyle: 'italic' }}>
                          Model: {result.model_used}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Recommendation */}
                  {result.recommendation && (
                    <div className="card" style={{ padding: '14px 18px', marginBottom: 14,
                      background: result.is_deepfake ? 'rgba(239,68,68,0.06)' : 'rgba(34,197,94,0.06)',
                      border: result.is_deepfake ? '1px solid rgba(239,68,68,0.2)' : '1px solid rgba(34,197,94,0.2)' }}>
                      <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.07em', marginBottom: 5,
                        color: result.is_deepfake ? '#ef4444' : '#22c55e' }}>
                        🛡️ KYC RECOMMENDATION
                      </div>
                      <div style={{ fontSize: 14, color: 'var(--text-primary)', fontWeight: 500 }}>
                        {result.recommendation}
                      </div>
                    </div>
                  )}

                  <button onClick={reset} className="btn btn-outline" style={{ width: '100%', fontSize: 13 }}>
                    Analyze Another Image
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Stats sidebar */}
            {!result && (
              <div className="card" style={{ padding: '16px 20px' }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)',
                  letterSpacing: '0.07em', marginBottom: 14 }}>📊 KYC FRAUD — INDIA 2024</div>
                {[
                  ['34%', 'of KYC rejections are AI-generated photos', '#ef4444'],
                  ['₹12,000 Cr', 'Annual KYC fraud losses in India', '#f59e0b'],
                  ['2 seconds', 'Time to generate a fake face with AI', '#a855f7'],
                  ['StyleGAN', 'Most common tool for KYC photo fraud', '#ef4444'],
                ].map(([v, l, c]) => (
                  <div key={l} style={{ display: 'flex', justifyContent: 'space-between',
                    padding: '9px 0', borderBottom: '1px solid var(--border)' }}>
                    <span style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>{l}</span>
                    <span style={{ fontSize: 12.5, fontWeight: 700, color: c, flexShrink: 0, marginLeft: 8 }}>{v}</span>
                  </div>
                ))}
              </div>
            )}

            {/* GPU tip */}
            {!result && (
              <div className="card" style={{ padding: '14px 18px',
                background: 'rgba(16,185,129,0.06)', border: '1px solid rgba(16,185,129,0.2)' }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#10b981', marginBottom: 5 }}>
                  🔥 Enable Real ML on Your RTX 3050
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.6 }}>
                  Run{' '}
                  <code style={{ background: 'var(--bg-surface)', padding: '1px 5px', borderRadius: 4, fontSize: 11 }}>
                    kyc_server/start.bat
                  </code>{' '}
                  to load{' '}
                  <strong style={{ color: '#10b981' }}>ViT deepfake detector</strong> on GPU at{' '}
                  <code style={{ background: 'var(--bg-surface)', padding: '1px 5px', borderRadius: 4, fontSize: 11 }}>
                    localhost:8002
                  </code>.
                  Without it, Gemini Vision analyzes the image directly.
                </div>
              </div>
            )}
          </div>

        </div>
      </main>
    </div>
  );
}
