import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';

/* ─── Waveform Animation ──────────────────────────────────── */
const Waveform = ({ active }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: 3, height: 28 }}>
    {[0.6, 1, 0.7, 1.3, 0.5, 1.1, 0.8, 1.4, 0.6, 1, 0.7].map((h, i) => (
      <motion.div
        key={i}
        animate={active ? { scaleY: [h * 0.4, h, h * 0.6, h * 1.1, h * 0.4] } : { scaleY: 0.2 }}
        transition={active ? { duration: 0.8 + i * 0.05, repeat: Infinity, ease: 'easeInOut', delay: i * 0.07 } : { duration: 0.3 }}
        style={{
          width: 3, height: '100%', borderRadius: 2,
          background: active ? 'var(--scam)' : 'var(--text-muted)',
          transformOrigin: 'center',
        }}
      />
    ))}
  </div>
);

/* ─── Timer Hook ─────────────────────────────────────────── */
const useCallTimer = (running) => {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (!running) { setSeconds(0); return; }
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [running]);
  const mm = String(Math.floor(seconds / 60)).padStart(2, '0');
  const ss = String(seconds % 60).padStart(2, '0');
  return `${mm}:${ss}`;
};

/* ─── Main Component ─────────────────────────────────────── */
export default function LiveMicPanel({ onAnalyze, isLoading, sessionId }) {
  const [isListening, setIsListening] = useState(false);
  const [finalTranscript, setFinalTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [chunksSent, setChunksSent] = useState(0);
  const [isSupported, setIsSupported] = useState(true);
  const [permissionDenied, setPermissionDenied] = useState(false);

  const recognitionRef = useRef(null);
  const pendingChunkRef = useRef('');
  const autoSendTimerRef = useRef(null);
  const transcriptEndRef = useRef(null);
  const isListeningRef = useRef(false);

  const callTime = useCallTimer(isListening);

  // Check browser support on mount
  useEffect(() => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) setIsSupported(false);
    return () => stopListening();
  }, []);

  // Auto-scroll transcript
  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [finalTranscript, interimTranscript]);

  /* ── Send accumulated chunk to Gemini ──────────────────── */
  const sendPendingChunk = useCallback(async () => {
    const chunk = pendingChunkRef.current.trim();
    if (chunk.length < 10) return;

    pendingChunkRef.current = '';
    setChunksSent((n) => n + 1);
    await onAnalyze(chunk, 'microphone');
  }, [onAnalyze]);

  /* ── Init SpeechRecognition ────────────────────────────── */
  const initRecognition = useCallback(() => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SR();

    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-IN'; // Indian English — best for banking scam detection

    recognition.onstart = () => {
      console.log('🎙️ Mic started');
    };

    recognition.onresult = (event) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const { transcript, confidence } = event.results[i][0];
        if (event.results[i].isFinal) {
          setFinalTranscript((prev) => prev + transcript + ' ');
          pendingChunkRef.current += transcript + ' ';
        } else {
          interim += transcript;
        }
      }
      setInterimTranscript(interim);
    };

    recognition.onerror = (event) => {
      console.error('SpeechRecognition error:', event.error);
      if (event.error === 'not-allowed' || event.error === 'permission-denied') {
        setPermissionDenied(true);
        stopListening();
        toast.error('Microphone access denied. Please allow mic access in your browser.');
      } else if (event.error === 'no-speech') {
        // Silence detected — do nothing, continuous mode handles it
      } else if (event.error !== 'aborted') {
        toast.error(`Speech recognition error: ${event.error}`);
      }
    };

    // Auto-restart on unexpected end (browser sometimes stops continuous recognition)
    recognition.onend = () => {
      if (isListeningRef.current) {
        console.log('🔄 Restarting recognition...');
        try { recognition.start(); } catch (e) { /* already started */ }
      }
    };

    return recognition;
  }, []);

  /* ── Start Call ────────────────────────────────────────── */
  const startCall = useCallback(async () => {
    setPermissionDenied(false);
    setFinalTranscript('');
    setInterimTranscript('');
    setChunksSent(0);
    pendingChunkRef.current = '';

    const recognition = initRecognition();
    recognitionRef.current = recognition;

    try {
      // Pre-request mic permission explicitly for better UX
      await navigator.mediaDevices.getUserMedia({ audio: true });
      recognition.start();
      isListeningRef.current = true;
      setIsListening(true);
      toast.success('🎙️ Microphone active — speak now', {
        style: { background: '#0a1a0e', border: '1px solid var(--safe)', color: '#fff' },
      });

      // Auto-send chunk every 5 seconds
      autoSendTimerRef.current = setInterval(sendPendingChunk, 5000);
    } catch (err) {
      if (err.name === 'NotAllowedError') {
        setPermissionDenied(true);
        toast.error('Microphone access denied. Check browser permissions.');
      } else {
        toast.error('Failed to start microphone: ' + err.message);
      }
    }
  }, [initRecognition, sendPendingChunk]);

  /* ── Stop Call ─────────────────────────────────────────── */
  const stopListening = useCallback(() => {
    isListeningRef.current = false;
    if (recognitionRef.current) {
      recognitionRef.current.onend = null; // prevent auto-restart
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }
    if (autoSendTimerRef.current) {
      clearInterval(autoSendTimerRef.current);
      autoSendTimerRef.current = null;
    }
    setIsListening(false);
    setInterimTranscript('');
  }, []);

  const stopCall = useCallback(async () => {
    stopListening();
    // Send any remaining chunk
    await sendPendingChunk();
    toast('📋 Call ended — final chunk analyzed', { icon: '🔚' });
  }, [stopListening, sendPendingChunk]);

  /* ── Not Supported ─────────────────────────────────────── */
  if (!isSupported) {
    return (
      <div style={{
        padding: 32, textAlign: 'center',
        background: 'rgba(239,68,68,0.08)', borderRadius: 'var(--radius-lg)',
        border: '1px solid rgba(239,68,68,0.2)',
      }}>
        <div style={{ fontSize: 40, marginBottom: 12 }}>⚠️</div>
        <h3 style={{ color: 'var(--scam)', marginBottom: 8 }}>Browser Not Supported</h3>
        <p style={{ fontSize: 14, color: 'var(--text-secondary)' }}>
          Live mic requires <strong>Google Chrome</strong> or <strong>Microsoft Edge</strong>.<br/>
          Please use the Manual Input tab as a fallback.
        </p>
      </div>
    );
  }

  /* ── Render ────────────────────────────────────────────── */
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Status Bar */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '12px 16px',
        background: isListening ? 'rgba(239,68,68,0.08)' : 'var(--bg-surface)',
        borderRadius: 'var(--radius-md)',
        border: `1px solid ${isListening ? 'rgba(239,68,68,0.3)' : 'var(--border)'}`,
        transition: 'all 0.3s',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {isListening && <div className="dot dot-scam" />}
          <Waveform active={isListening} />
          <div>
            <div style={{ fontSize: 13, fontWeight: 600, color: isListening ? 'var(--scam)' : 'var(--text-secondary)' }}>
              {isListening ? 'LIVE — Recording' : 'Mic Standby'}
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 1 }}>
              {isListening ? `Duration: ${callTime} · ${chunksSent} chunk${chunksSent !== 1 ? 's' : ''} analyzed` : 'Press Start Call to begin'}
            </div>
          </div>
        </div>
        {isListening && (
          <div style={{
            fontFamily: 'var(--font-mono)', fontSize: 18, fontWeight: 700,
            color: 'var(--scam)', letterSpacing: '0.05em',
          }}>
            {callTime}
          </div>
        )}
      </div>

      {/* Permission Denied Warning */}
      <AnimatePresence>
        {permissionDenied && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
            style={{ padding: '12px 16px', background: 'rgba(245,158,11,0.1)', borderRadius: 'var(--radius-md)', border: '1px solid rgba(245,158,11,0.3)' }}>
            <p style={{ fontSize: 13, color: 'var(--warning)', margin: 0 }}>
              🔒 Mic access blocked. Click the 🔒 icon in your browser address bar → Allow microphone → Refresh.
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Live Transcript Display */}
      <div style={{
        minHeight: 180, maxHeight: 280,
        background: 'var(--bg-surface)',
        border: `1px solid ${isListening ? 'rgba(239,68,68,0.25)' : 'var(--border)'}`,
        borderRadius: 'var(--radius-md)',
        padding: '16px',
        overflowY: 'auto',
        fontFamily: 'var(--font-mono)',
        fontSize: 13,
        lineHeight: 1.8,
        transition: 'border-color 0.3s',
        position: 'relative',
      }}>
        {/* Empty state */}
        {!finalTranscript && !interimTranscript && (
          <div style={{
            position: 'absolute', inset: 0,
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
            color: 'var(--text-muted)', fontSize: 13, gap: 8,
          }}>
            <div style={{ fontSize: 32 }}>🎙️</div>
            <span>Live transcript will appear here as you speak...</span>
          </div>
        )}

        {/* Final transcript (confirmed words) */}
        <span style={{ color: 'var(--text-primary)' }}>{finalTranscript}</span>

        {/* Interim transcript (currently being spoken) */}
        {interimTranscript && (
          <span style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>
            {interimTranscript}
            <motion.span animate={{ opacity: [1, 0] }} transition={{ duration: 0.6, repeat: Infinity }}>|</motion.span>
          </span>
        )}

        <div ref={transcriptEndRef} />
      </div>

      {/* Chunk info */}
      {isListening && (
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          style={{ fontSize: 12, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 6 }}
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
          </svg>
          Gemini analyzes every ~5 seconds. Scam alert fires instantly on detection.
        </motion.div>
      )}

      {/* Control Buttons */}
      <div style={{ display: 'flex', gap: 12 }}>
        {!isListening ? (
          <motion.button
            id="start-call-btn"
            className="btn btn-lg btn-full"
            onClick={startCall}
            disabled={isLoading}
            whileTap={{ scale: 0.98 }}
            style={{
              background: 'linear-gradient(135deg, #dc2626, #ef4444)',
              color: '#fff',
              boxShadow: '0 4px 20px rgba(239,68,68,0.35)',
              border: 'none',
            }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/>
              <path fill="none" stroke="currentColor" strokeWidth="2" d="M19 10v2a7 7 0 0 1-14 0v-2"/>
              <line stroke="currentColor" strokeWidth="2" x1="12" y1="19" x2="12" y2="23"/>
              <line stroke="currentColor" strokeWidth="2" x1="8" y1="23" x2="16" y2="23"/>
            </svg>
            Start Live Call
          </motion.button>
        ) : (
          <>
            <motion.button
              id="stop-call-btn"
              className="btn btn-ghost btn-lg"
              onClick={stopCall}
              disabled={isLoading}
              whileTap={{ scale: 0.98 }}
              style={{ flex: 1 }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                <rect x="6" y="6" width="12" height="12" rx="2"/>
              </svg>
              End Call
            </motion.button>

            <motion.button
              id="analyze-now-btn"
              className="btn btn-primary btn-lg"
              onClick={sendPendingChunk}
              disabled={isLoading || pendingChunkRef.current.trim().length < 10}
              whileTap={{ scale: 0.98 }}
              style={{ flex: 2 }}
              title="Analyze the current unsent chunk immediately"
            >
              {isLoading ? (
                <><div className="spinner" style={{ borderTopColor: '#fff' }} /> Analyzing...</>
              ) : (
                <>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                    <polyline points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
                  </svg>
                  Analyze Now
                </>
              )}
            </motion.button>
          </>
        )}
      </div>

      {/* Word count */}
      {finalTranscript && (
        <div style={{ fontSize: 12, color: 'var(--text-muted)', textAlign: 'right' }}>
          {finalTranscript.trim().split(/\s+/).length} words captured this session
        </div>
      )}
    </div>
  );
}
