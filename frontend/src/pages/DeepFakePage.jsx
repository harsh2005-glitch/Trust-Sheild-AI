import { useState, useRef, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import Navbar from '../components/Navbar';
import axiosInstance from '../api/axiosInstance';

// ── Constants ─────────────────────────────────────────────────────
const MAX_RECORD_SEC = 30;
const ACCEPTED_TYPES = ['audio/mp3', 'audio/mpeg', 'audio/wav', 'audio/webm',
                        'audio/ogg', 'audio/m4a', 'audio/x-m4a', 'audio/mp4'];

// ── Browser-side audio → 16kHz mono WAV converter ─────────────────
// Converts any browser audio (WebM/Opus, MP4, etc.) to a raw WAV blob
// that wav2vec2 can read directly — NO ffmpeg required on the server.
async function blobToWav(blob, targetSR = 16000) {
  const arrayBuf = await blob.arrayBuffer();
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const decoded = await ctx.decodeAudioData(arrayBuf);
  ctx.close();

  // Mix down to mono + resample to targetSR
  const srcSR    = decoded.sampleRate;
  const srcLen   = decoded.length;
  const outLen   = Math.ceil(srcLen * targetSR / srcSR);
  const ratio    = srcSR / targetSR;
  const nCh      = decoded.numberOfChannels;
  const outArr   = new Float32Array(outLen);

  for (let i = 0; i < outLen; i++) {
    const srcIdx = Math.min(Math.floor(i * ratio), srcLen - 1);
    let sum = 0;
    for (let c = 0; c < nCh; c++) sum += decoded.getChannelData(c)[srcIdx];
    outArr[i] = sum / nCh;
  }

  // Encode as PCM WAV
  const buf  = new ArrayBuffer(44 + outLen * 2);
  const view = new DataView(buf);
  const ws   = (off, str) => { for (let i = 0; i < str.length; i++) view.setUint8(off + i, str.charCodeAt(i)); };
  ws(0, 'RIFF'); view.setUint32(4, 36 + outLen * 2, true);
  ws(8, 'WAVE'); ws(12, 'fmt ');
  view.setUint32(16, 16, true); view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);  view.setUint32(24, targetSR, true);
  view.setUint32(28, targetSR * 2, true); view.setUint16(32, 2, true);
  view.setUint16(34, 16, true); ws(36, 'data');
  view.setUint32(40, outLen * 2, true);
  let off = 44;
  for (let i = 0; i < outLen; i++, off += 2) {
    const s = Math.max(-1, Math.min(1, outArr[i]));
    view.setInt16(off, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
  }
  return new Blob([buf], { type: 'audio/wav' });
}

const RISK_CFG = {
  critical: { color: '#ef4444', bg: 'rgba(239,68,68,0.08)', border: 'rgba(239,68,68,0.3)',  label: '🚨 CRITICAL — AI Voice Detected' },
  high:     { color: '#f97316', bg: 'rgba(249,115,22,0.08)', border: 'rgba(249,115,22,0.3)', label: '⚠️  HIGH — Likely AI-Generated' },
  medium:   { color: '#f59e0b', bg: 'rgba(245,158,11,0.08)', border: 'rgba(245,158,11,0.3)', label: '🔶 MEDIUM — Uncertain' },
  low:      { color: '#84cc16', bg: 'rgba(132,204,22,0.08)', border: 'rgba(132,204,22,0.3)', label: '🟡 LOW RISK' },
  safe:     { color: '#22c55e', bg: 'rgba(34,197,94,0.08)',  border: 'rgba(34,197,94,0.3)',  label: '✅ AUTHENTIC — Human Voice' },
};

const MODE_BADGE = {
  local_ml_gpu:          { label: '🔥 wav2vec2 ML · RTX 3050 GPU',   color: '#22c55e' },
  huggingface_ml_model:  { label: '🤖 HuggingFace ML Model',          color: '#a855f7' },
  gemini_text_analysis:  { label: '🔵 Gemini Pattern Analysis',        color: '#6366f1' },
  text_metadata_analysis:{ label: '📊 Metadata + Text Analysis',       color: '#f59e0b' },
};

// ── Audio Waveform Bars (animated visual) ─────────────────────────
function WaveformBars({ recording, bars = 28 }) {
  const [heights, setHeights] = useState(Array(bars).fill(4));
  const timerRef = useRef(null);

  useEffect(() => {
    if (recording) {
      timerRef.current = setInterval(() => {
        setHeights(Array.from({ length: bars }, () => 4 + Math.random() * 40));
      }, 80);
    } else {
      clearInterval(timerRef.current);
      setHeights(Array(bars).fill(4));
    }
    return () => clearInterval(timerRef.current);
  }, [recording, bars]);

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 3, height: 48, justifyContent: 'center' }}>
      {heights.map((h, i) => (
        <motion.div
          key={i}
          animate={{ height: h }}
          transition={{ duration: 0.08 }}
          style={{ width: 3, borderRadius: 3,
            background: recording ? '#a855f7' : 'var(--border)',
            minHeight: 4,
          }}
        />
      ))}
    </div>
  );
}

// ── Confidence Ring ───────────────────────────────────────────────
function ConfidenceRing({ score, color }) {
  const r = 38; const c = 2 * Math.PI * r;
  const dash = (score / 100) * c;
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

// ═════════════════════════════════════════════════════════════════
export default function DeepFakePage() {
  const navigate = useNavigate();

  // ── State ────────────────────────────────────────────────────────
  const [mode, setMode]           = useState('record'); // 'record' | 'upload'
  const [recording, setRecording] = useState(false);
  const [recSeconds, setRecSeconds] = useState(0);
  const [audioBlob, setAudioBlob] = useState(null);
  const [audioURL,  setAudioURL]  = useState(null);
  const [transcript, setTranscript] = useState('');
  const [uploading, setUploading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [result,    setResult]    = useState(null);

  // ── Refs ─────────────────────────────────────────────────────────
  const mediaRecorderRef = useRef(null);
  const chunksRef        = useRef([]);
  const timerRef         = useRef(null);
  const speechRef        = useRef(null);
  const fileInputRef     = useRef(null);

  // ── Start Recording ──────────────────────────────────────────────
  const startRecording = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      chunksRef.current = [];
      const mr = new MediaRecorder(stream, { mimeType: 'audio/webm;codecs=opus' });
      mediaRecorderRef.current = mr;

      mr.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      mr.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        setAudioBlob(blob);
        setAudioURL(URL.createObjectURL(blob));
        stream.getTracks().forEach(t => t.stop());
      };

      mr.start(200);
      setRecording(true);
      setRecSeconds(0);
      setResult(null);
      setTranscript('');

      // Timer
      timerRef.current = setInterval(() => {
        setRecSeconds(s => {
          if (s + 1 >= MAX_RECORD_SEC) { stopRecording(); return MAX_RECORD_SEC; }
          return s + 1;
        });
      }, 1000);

      // Web Speech API for transcript
      if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
        const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
        const sr = new SR();
        sr.continuous = true; sr.interimResults = true; sr.lang = 'en-IN';
        sr.onresult = (e) => {
          let full = '';
          for (let i = 0; i < e.results.length; i++) full += e.results[i][0].transcript + ' ';
          setTranscript(full.trim());
        };
        sr.start();
        speechRef.current = sr;
      }
    } catch (err) {
      toast.error('Microphone access denied. Please allow mic permission.');
    }
  }, []);

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    clearInterval(timerRef.current);
    setRecording(false);
    speechRef.current?.stop();
  }, []);

  // ── File Upload ──────────────────────────────────────────────────
  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) { toast.error('File too large. Max 10MB.'); return; }
    setAudioBlob(file);
    setAudioURL(URL.createObjectURL(file));
    setResult(null);
    setTranscript('');
    toast.success(`Loaded: ${file.name}`);
  };

  // ── Analyze ──────────────────────────────────────────────────────
  const handleAnalyze = async () => {
    if (!audioBlob) { toast.error('Please record or upload audio first'); return; }
    setAnalyzing(true);
    setResult(null);

    try {
      // ── Step 1: Convert any audio format → 16kHz mono WAV ──────────
      // This means the Python ML server needs NO ffmpeg — WAV works natively.
      let wavBlob = audioBlob;
      try {
        wavBlob = await blobToWav(audioBlob, 16000);
      } catch (convErr) {
        console.warn('WAV conversion failed, sending raw:', convErr.message);
        wavBlob = audioBlob; // fallback: send as-is (Gemini will handle it)
      }

      // ── Step 2: Encode as base64 ─────────────────────────────────
      const base64 = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(wavBlob);
        reader.onloadend = () => resolve(reader.result.split(',')[1]);
        reader.onerror   = reject;
      });

      const fileSizeKB  = Math.round(audioBlob.size / 1024); // original size for metadata
      const durationSec = recSeconds > 0 ? recSeconds : Math.round(wavBlob.size / (16000 * 2)); // 16kHz 16bit

      // ── Step 3: Send to backend ──────────────────────────────────
      const { data } = await axiosInstance.post('/deepfake/analyze', {
        audioBase64: base64,
        transcript,
        durationSec,
        fileSizeKB,
        mimeType: 'audio/wav',   // always WAV after conversion
      });

      setResult(data);

      if (data.is_deepfake) {
        toast.error(`🚨 AI VOICE DETECTED — ${data.verdict}`, { duration: 5000 });
      } else {
        toast.success(`✅ Voice appears authentic — ${data.verdict}`);
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Analysis failed. Please try again.';
      toast.error(msg);
    } finally {
      setAnalyzing(false);
    }
  };

  const reset = () => {
    setAudioBlob(null);
    setAudioURL(null);
    setTranscript('');
    setResult(null);
    setRecSeconds(0);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const riskCfg  = result ? (RISK_CFG[result.risk_level] || RISK_CFG.medium) : null;
  const modeBadge = result ? (MODE_BADGE[result.analysisMode] || MODE_BADGE['gemini_text_analysis']) : null;
  const progress  = (recSeconds / MAX_RECORD_SEC) * 100;

  return (
    <div className="page-layout">
      <div className="orb orb-1" /><div className="orb orb-2" />
      <Navbar />

      <main className="page-content" style={{ position: 'relative', zIndex: 1 }}>

        {/* ── Header ──────────────────────────────────────────────── */}
        <div style={{ marginBottom: 28 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
            <button onClick={() => navigate('/')} style={{
              background: 'none', border: 'none', color: 'var(--text-muted)',
              cursor: 'pointer', fontSize: 13, padding: 0, fontFamily: 'inherit',
            }}>← Home</button>
            <span style={{ color: 'var(--border)' }}>·</span>
            <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 10px', borderRadius: 99,
              background: 'rgba(168,85,247,0.1)', border: '1px solid rgba(168,85,247,0.25)',
              color: '#a855f7' }}>🎭 MODULE 3</span>
          </div>
          <h1 style={{ fontSize: 26, fontWeight: 800, letterSpacing: '-0.03em', marginBottom: 6 }}>
            DeepFake <span style={{
              background: 'linear-gradient(135deg,#a855f7,#6366f1)',
              WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent'
            }}>Shield</span>
          </h1>
          <p style={{ fontSize: 14, color: 'var(--text-secondary)' }}>
            Record or upload audio to detect AI-generated voice clones — ElevenLabs, VALL-E, Tortoise-TTS.
          </p>
        </div>

        <div className="grid-dashboard">

          {/* ── LEFT PANEL ─────────────────────────────────────────── */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

            {/* Mode Tabs */}
            <div className="tabs">
              <button className={`tab ${mode === 'record' ? 'active' : ''}`}
                onClick={() => { setMode('record'); reset(); }}>
                🎙️ Record Audio
              </button>
              <button className={`tab ${mode === 'upload' ? 'active' : ''}`}
                onClick={() => { setMode('upload'); reset(); }}>
                📁 Upload File
              </button>
            </div>

            {/* Record Panel */}
            {mode === 'record' && (
              <div className="card" style={{ padding: '24px 22px' }}>
                <div style={{ textAlign: 'center', marginBottom: 20 }}>
                  <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 16 }}>
                    Record a voice sample (5–30 seconds). For best results, record the suspicious voice or use your own to test.
                  </p>

                  {/* Waveform */}
                  <div style={{
                    background: 'var(--bg-surface)', borderRadius: 12, padding: '16px 12px',
                    border: `1px solid ${recording ? 'rgba(168,85,247,0.3)' : 'var(--border)'}`,
                    transition: 'border-color 0.3s', marginBottom: 16,
                  }}>
                    <WaveformBars recording={recording} />
                    {recording && (
                      <div style={{ marginTop: 10 }}>
                        <div style={{ height: 3, borderRadius: 3, background: 'var(--bg-elevated)', overflow: 'hidden' }}>
                          <motion.div
                            animate={{ width: `${progress}%` }}
                            style={{ height: '100%', background: '#a855f7', transition: 'width 1s linear' }}
                          />
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 5 }}>
                          {recSeconds}s / {MAX_RECORD_SEC}s
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Record Button */}
                  <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
                    {!recording ? (
                      <motion.button
                        whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}
                        onClick={startRecording}
                        disabled={!!audioBlob}
                        style={{
                          padding: '12px 28px', borderRadius: 50, border: 'none', cursor: 'pointer',
                          background: audioBlob ? 'rgba(168,85,247,0.15)' : 'linear-gradient(135deg,#a855f7,#7c3aed)',
                          color: audioBlob ? '#a855f7' : 'white',
                          fontSize: 14, fontWeight: 700, fontFamily: 'inherit',
                          boxShadow: audioBlob ? 'none' : '0 4px 20px rgba(168,85,247,0.4)',
                        }}
                      >
                        {audioBlob ? '✅ Recorded' : '⏺ Start Recording'}
                      </motion.button>
                    ) : (
                      <motion.button
                        whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}
                        onClick={stopRecording}
                        style={{
                          padding: '12px 28px', borderRadius: 50, border: 'none', cursor: 'pointer',
                          background: '#ef4444', color: 'white',
                          fontSize: 14, fontWeight: 700, fontFamily: 'inherit',
                          boxShadow: '0 4px 20px rgba(239,68,68,0.4)',
                          animation: 'pulse 1.2s infinite',
                        }}
                      >
                        ⏹ Stop Recording
                      </motion.button>
                    )}
                    {audioBlob && !recording && (
                      <button onClick={reset} style={{
                        padding: '12px 18px', borderRadius: 50, border: '1px solid var(--border)',
                        background: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: 13,
                        fontFamily: 'inherit',
                      }}>↺ Re-record</button>
                    )}
                  </div>
                </div>

                {/* Transcript box */}
                {transcript && (
                  <div style={{ marginTop: 12, padding: '12px 14px', background: 'var(--bg-surface)',
                    borderRadius: 10, border: '1px solid var(--border)' }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)',
                      letterSpacing: '0.07em', marginBottom: 6 }}>LIVE TRANSCRIPT (for pattern analysis)</div>
                    <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6, margin: 0 }}>
                      {transcript}
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Upload Panel */}
            {mode === 'upload' && (
              <div className="card" style={{ padding: '24px 22px' }}>
                <div
                  onClick={() => fileInputRef.current?.click()}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    const f = e.dataTransfer.files?.[0];
                    if (f) { const ev = { target: { files: [f] } }; handleFileUpload(ev); }
                  }}
                  style={{
                    border: `2px dashed ${audioBlob ? '#a855f7' : 'rgba(168,85,247,0.3)'}`,
                    borderRadius: 14, padding: '32px 20px', textAlign: 'center', cursor: 'pointer',
                    background: audioBlob ? 'rgba(168,85,247,0.05)' : 'transparent',
                    transition: 'all 0.2s',
                  }}
                >
                  <div style={{ fontSize: 40, marginBottom: 12 }}>{audioBlob ? '✅' : '🎵'}</div>
                  <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 6 }}>
                    {audioBlob ? audioBlob.name || 'Audio loaded' : 'Click or drag audio file here'}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    Supports: MP3, WAV, WebM, M4A, OGG · Max 10MB
                  </div>
                </div>
                <input ref={fileInputRef} type="file" accept="audio/*"
                  onChange={handleFileUpload} style={{ display: 'none' }} />
                {audioBlob && (
                  <button onClick={reset} style={{ marginTop: 10, width: '100%', padding: '8px',
                    background: 'none', border: '1px solid var(--border)', borderRadius: 8,
                    color: 'var(--text-muted)', cursor: 'pointer', fontSize: 13, fontFamily: 'inherit' }}>
                    Remove file
                  </button>
                )}
              </div>
            )}

            {/* Audio Player */}
            {audioURL && (
              <div className="card" style={{ padding: '16px 18px' }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)',
                  letterSpacing: '0.07em', marginBottom: 10 }}>🔊 PREVIEW AUDIO</div>
                <audio controls src={audioURL} style={{ width: '100%', height: 36 }} />
              </div>
            )}

            {/* Analyze Button */}
            <motion.button
              id="deepfake-analyze-btn"
              whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
              onClick={handleAnalyze}
              disabled={!audioBlob || analyzing || recording}
              className="btn btn-primary"
              style={{
                width: '100%', padding: '13px', fontSize: 15, fontWeight: 700,
                background: audioBlob && !analyzing
                  ? 'linear-gradient(135deg,#a855f7,#7c3aed)' : undefined,
                boxShadow: audioBlob && !analyzing ? '0 4px 20px rgba(168,85,247,0.35)' : 'none',
              }}
            >
              {analyzing ? (
                <span style={{ display: 'flex', alignItems: 'center', gap: 10, justifyContent: 'center' }}>
                  <motion.span animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}>⟳</motion.span>
                  Analyzing Voice Patterns…
                </span>
              ) : '🔬 Analyze for Deepfake'}
            </motion.button>

            {/* How it works */}
            <div className="card" style={{ padding: '16px 18px' }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)',
                letterSpacing: '0.07em', marginBottom: 12 }}>HOW DEEPFAKE SHIELD WORKS</div>
              {[
                ['🤖', 'HuggingFace ML Model', 'MelodyMachine/Deepfake-audio-detection-V2 — trained on real vs synthetic speech (requires HF_TOKEN)'],
                ['🔵', 'Gemini Fallback', 'If ML model unavailable, Gemini analyzes transcript for AI speech patterns — unnaturally perfect grammar, no hesitations'],
                ['📊', 'Audio Metadata', 'File size/duration ratio, bitrate, encoding anomalies — TTS tools produce characteristic file profiles'],
                ['🔊', 'Voice Indicators', 'Missing breath sounds, too-consistent pitch, absence of natural disfluencies (um, uh, er)'],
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

          {/* ── RIGHT PANEL (Results) ────────────────────────────── */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <AnimatePresence mode="wait">

              {/* Idle */}
              {!result && !analyzing && (
                <motion.div key="idle"
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                  className="card" style={{ padding: '40px 24px', textAlign: 'center', minHeight: 260,
                    display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 14 }}>
                  <motion.div animate={{ y: [0, -8, 0] }} transition={{ duration: 2.5, repeat: Infinity }}>
                    <span style={{ fontSize: 60 }}>🎭</span>
                  </motion.div>
                  <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-secondary)' }}>
                    Awaiting Audio Sample
                  </div>
                  <div style={{ fontSize: 13, color: 'var(--text-muted)', maxWidth: 260, lineHeight: 1.55 }}>
                    Record or upload a voice clip, then click <strong>Analyze</strong> to detect AI voice cloning.
                  </div>
                </motion.div>
              )}

              {/* Loading */}
              {analyzing && (
                <motion.div key="analyzing"
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                  className="card" style={{ padding: '40px 24px', textAlign: 'center', minHeight: 260,
                    display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16 }}>
                  <motion.div
                    animate={{ rotate: 360, scale: [1, 1.1, 1] }}
                    transition={{ rotate: { duration: 2, repeat: Infinity, ease: 'linear' },
                                  scale:  { duration: 1, repeat: Infinity } }}
                    style={{ fontSize: 50 }}>🔬</motion.div>
                  <div style={{ fontSize: 16, fontWeight: 700, color: '#a855f7' }}>Analyzing Voice Patterns…</div>
                  {[
                    '🔥 Converting audio to 16kHz mono WAV',
                    '🤖 Sending to wav2vec2 on RTX 3050',
                    '🔵 Gemini fallback if server offline',
                    '🔊 Detecting synthetic voice artifacts',
                  ].map((step, i) => (
                    <motion.div
                      key={step}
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

                  {/* Main Verdict Card */}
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
                      {result.audioMeta?.durationSec > 0 && (
                        <span style={{ fontSize: 11, fontWeight: 600, padding: '3px 10px', borderRadius: 99,
                          background: 'var(--bg-surface)', border: '1px solid var(--border)', color: 'var(--text-muted)' }}>
                          ⏱ {result.audioMeta.durationSec}s audio
                        </span>
                      )}
                      {result.audioMeta?.fileSizeKB > 0 && (
                        <span style={{ fontSize: 11, fontWeight: 600, padding: '3px 10px', borderRadius: 99,
                          background: 'var(--bg-surface)', border: '1px solid var(--border)', color: 'var(--text-muted)' }}>
                          💾 {result.audioMeta.fileSizeKB}KB
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Indicators */}
                  {result.indicators?.length > 0 && (
                    <div className="card" style={{ padding: '18px 20px', marginBottom: 14 }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)',
                        letterSpacing: '0.07em', marginBottom: 12 }}>
                        {result.is_deepfake ? '🚩 DEEPFAKE INDICATORS FOUND' : '✅ AUTHENTICITY SIGNALS'}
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

                  {/* HuggingFace raw scores */}
                  {result.hf_scores && (
                    <div className="card" style={{ padding: '16px 20px', marginBottom: 14 }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)',
                        letterSpacing: '0.07em', marginBottom: 12 }}>📊 ML MODEL RAW SCORES</div>
                      <div style={{ display: 'flex', gap: 16 }}>
                        <div style={{ flex: 1, textAlign: 'center', padding: '10px', background: 'rgba(239,68,68,0.08)',
                          borderRadius: 10, border: '1px solid rgba(239,68,68,0.2)' }}>
                          <div style={{ fontSize: 22, fontWeight: 800, color: '#ef4444' }}>{result.hf_scores.fake}%</div>
                          <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>AI / Fake Score</div>
                        </div>
                        <div style={{ flex: 1, textAlign: 'center', padding: '10px', background: 'rgba(34,197,94,0.08)',
                          borderRadius: 10, border: '1px solid rgba(34,197,94,0.2)' }}>
                          <div style={{ fontSize: 22, fontWeight: 800, color: '#22c55e' }}>{result.hf_scores.real}%</div>
                          <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>Human / Real Score</div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Recommendation */}
                  {result.recommendation && (
                    <div className="card" style={{ padding: '14px 18px', marginBottom: 14,
                      background: result.is_deepfake ? 'rgba(239,68,68,0.06)' : 'rgba(34,197,94,0.06)',
                      border: result.is_deepfake ? '1px solid rgba(239,68,68,0.2)' : '1px solid rgba(34,197,94,0.2)' }}>
                      <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.07em', marginBottom: 5,
                        color: result.is_deepfake ? '#ef4444' : '#22c55e' }}>
                        {result.is_deepfake ? '🛡️ RECOMMENDED ACTION' : '✅ VERDICT'}
                      </div>
                      <div style={{ fontSize: 14, color: 'var(--text-primary)', fontWeight: 500 }}>
                        {result.recommendation}
                      </div>
                    </div>
                  )}

                  <button onClick={reset} className="btn btn-outline"
                    style={{ width: '100%', fontSize: 13 }}>
                    Analyze Another Audio
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Stats sidebar */}
            {!result && (
              <div className="card" style={{ padding: '16px 20px' }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)',
                  letterSpacing: '0.07em', marginBottom: 14 }}>📊 AI VOICE FRAUD — INDIA 2024</div>
                {[
                  ['1 in 4', 'Fraud calls now use AI voice cloning', '#ef4444'],
                  ['₹9,400 Cr', 'CEO voice fraud losses globally', '#f59e0b'],
                  ['ElevenLabs', 'Most-misused TTS tool in India scams', '#a855f7'],
                  ['<₹1000', 'Cost to clone a voice for 1 hour', '#ef4444'],
                ].map(([v, l, c]) => (
                  <div key={l} style={{ display: 'flex', justifyContent: 'space-between',
                    padding: '9px 0', borderBottom: '1px solid var(--border)' }}>
                    <span style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>{l}</span>
                    <span style={{ fontSize: 12.5, fontWeight: 700, color: c, flexShrink: 0, marginLeft: 8 }}>{v}</span>
                  </div>
                ))}
                <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 8, fontStyle: 'italic' }}>
                  Source: Deloitte 2024 · McAfee AI Voice Report · NCRB 2023
                </div>
              </div>
            )}

            {/* Local ML server tip */}
            {!result && (
              <div className="card" style={{ padding: '14px 18px',
                background: 'rgba(34,197,94,0.06)', border: '1px solid rgba(34,197,94,0.2)' }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#22c55e', marginBottom: 5 }}>
                  🔥 Enable Real ML on Your RTX 3050
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.6 }}>
                  Double-click{' '}
                  <code style={{ background: 'var(--bg-surface)', padding: '1px 5px', borderRadius: 4, fontSize: 11 }}>
                    deepfake_server/start.bat
                  </code>{' '}
                  to load <strong style={{ color: '#22c55e' }}>wav2vec2 (1.26GB)</strong> on your GPU.
                  Backend auto-detects it at <code style={{ background: 'var(--bg-surface)', padding: '1px 5px', borderRadius: 4, fontSize: 11 }}>localhost:8001</code>.
                  Without it, Gemini pattern analysis runs automatically.
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
