import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { v4 as uuidv4 } from 'uuid';
import toast from 'react-hot-toast';
import Navbar from '../components/Navbar';
import AlertBanner from '../components/AlertBanner';
import ConfidenceMeter from '../components/ConfidenceMeter';
import ManualInput from '../components/ManualInput';
import LiveMicPanel from '../components/LiveMicPanel';
import ModelSelector from '../components/ModelSelector';
import axiosInstance from '../api/axiosInstance';
import useSocket from '../hooks/useSocket';

const HistoryItem = ({ call, index }) => {
  const isScam = call.isScam;
  return (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.05 }}
      style={{
        display: 'flex', alignItems: 'center', gap: 12,
        padding: '10px 14px',
        background: 'var(--bg-surface)',
        borderRadius: 'var(--radius-md)',
        border: `1px solid ${isScam ? 'rgba(239,68,68,0.2)' : 'rgba(34,197,94,0.15)'}`,
      }}
    >
      <div className={`dot ${isScam ? 'dot-scam' : 'dot-safe'}`} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {call.reason}
        </div>
        <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
          {new Date(call.analyzedAt).toLocaleTimeString()} · {call.inputSource}
        </div>
      </div>
      <div style={{ fontSize: 14, fontWeight: 700, color: isScam ? 'var(--scam)' : 'var(--safe)', flexShrink: 0 }}>
        {call.confidenceScore}%
      </div>
    </motion.div>
  );
};

export default function DashboardPage() {
  const [activeTab, setActiveTab]     = useState('manual');
  const [isLoading, setIsLoading]     = useState(false);
  const [result, setResult]           = useState(null);
  const [showAlert, setShowAlert]     = useState(false);
  const [sessionId]                   = useState(() => uuidv4());
  const [history, setHistory]         = useState([]);
  const [selectedModel, setSelectedModel] = useState('gemma-3-27b'); // 👈 model selector state

  // Socket.IO — receive real-time confirmation from server (analysis_result)
  const { connected } = useSocket({
    onAnalysisResult: useCallback((data) => {
      // Server echoes back the result via socket — useful when REST times out
      console.log('📡 Socket analysis_result received:', data.isScam ? '🔴 SCAM' : '🟢 SAFE');
    }, []),
  });

  const handleAnalyze = useCallback(async (transcript, source = 'manual') => {
    setIsLoading(true);
    setShowAlert(false);

    try {
      const { data } = await axiosInstance.post('/calls/analyze', {
        transcript,
        sessionId,
        inputSource: source,
        preferredModel: selectedModel,   // 👈 send chosen model to backend
      });

      setResult(data);
      setHistory((prev) => [data, ...prev].slice(0, 10));
      setShowAlert(true);

      if (data.isScam) {
        toast.error(`🚨 SCAM DETECTED — ${data.reason}`, {
          duration: 6000,
          style: {
            background: '#1a0a0a',
            border: '1px solid var(--scam)',
            color: '#fff',
          },
        });
      } else {
        toast.success(`✓ Call appears legitimate — ${data.reason}`, {
          duration: 4000,
          style: {
            background: '#0a1a0e',
            border: '1px solid var(--safe)',
            color: '#fff',
          },
        });
      }
    } catch (err) {
      const status = err.response?.status;
      const serverMsg = err.response?.data?.message;

      if (status === 429) {
        // Gemini free-tier rate limit
        const retryAfter = err.response?.data?.retryAfter ?? 15;
        toast('⏳ Gemini quota hit — wait ~' + retryAfter + 's and retry', {
          icon: '🔄',
          duration: 8000,
          style: {
            background: '#1a140a',
            border: '1px solid var(--warning)',
            color: 'var(--warning)',
            maxWidth: 420,
          },
        });
      } else if (status === 503) {
        toast.error('⚙️ Gemini API key issue — check your .env file.', { duration: 8000 });
      } else {
        toast.error(serverMsg || 'Analysis failed. Check server connection.', { duration: 6000 });
      }
      console.error('Analyze error:', err);
    } finally {
      setIsLoading(false);
    }
  }, [sessionId]);

  // Mic-specific handler — always passes 'microphone' as source
  const handleMicAnalyze = useCallback(
    (transcript) => handleAnalyze(transcript, 'microphone'),
    [handleAnalyze]
  );

  return (
    <div className="page-layout">
      {/* Ambient orbs */}
      <div className="orb orb-1" />
      <div className="orb orb-2" />

      <Navbar />

      <main className="page-content" style={{ position: 'relative', zIndex: 1 }}>
        {/* Page Header */}
        <div className="anim-fadeIn" style={{ marginBottom: 28 }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
            <div>
              <h1 style={{ fontSize: 26, fontWeight: 800, letterSpacing: '-0.03em', marginBottom: 6 }}>
                Agent <span className="gradient-text">Live Analysis</span>
              </h1>
              <p style={{ fontSize: 14, color: 'var(--text-secondary)' }}>
                Analyze call transcripts in real-time. Choose your AI engine below — Google Gemma or Groq Llama.
              </p>
            </div>
            {/* Socket indicator + Model Selector */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <div style={{
                display: 'flex', alignItems: 'center', gap: 6,
                padding: '5px 12px', borderRadius: 99, fontSize: 12, fontWeight: 500,
                background: connected ? 'rgba(34,197,94,0.08)' : 'rgba(99,102,241,0.08)',
                border: `1px solid ${connected ? 'rgba(34,197,94,0.25)' : 'rgba(99,102,241,0.2)'}`,
                color: connected ? 'var(--safe)' : 'var(--text-muted)',
              }}>
                <motion.div
                  animate={connected ? { scale: [1, 1.4, 1] } : {}}
                  transition={{ duration: 1.5, repeat: Infinity }}
                  style={{ width: 7, height: 7, borderRadius: '50%', background: connected ? 'var(--safe)' : 'var(--text-muted)' }}
                />
                {connected ? 'Live' : 'Connecting…'}
              </div>
              {/* 🤖 Model Selector */}
              <ModelSelector
                selectedModel={selectedModel}
                onSelect={setSelectedModel}
              />
            </div>
          </div>
        </div>

        <div className="grid-dashboard">
          {/* LEFT — Input Panel */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            {/* Tab Selector */}
            <div className="tabs anim-fadeIn">
              <button
                className={`tab ${activeTab === 'manual' ? 'active' : ''}`}
                onClick={() => setActiveTab('manual')}
                id="tab-manual"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>
                </svg>
                Manual Input
              </button>
              <button
                className={`tab ${activeTab === 'mic' ? 'active' : ''}`}
                onClick={() => setActiveTab('mic')}
                id="tab-mic"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/>
                  <path d="M19 10v2a7 7 0 0 1-14 0v-2"/>
                  <line x1="12" y1="19" x2="12" y2="23"/>
                  <line x1="8" y1="23" x2="16" y2="23"/>
                </svg>
                🎙️ Live Mic
              </button>
            </div>

            {/* Input Panel */}
            <div className="card anim-slideIn">
              {activeTab === 'manual' ? (
                <>
                  <h3 style={{ fontSize: 15, fontWeight: 600, marginBottom: 20, display: 'flex', alignItems: 'center', gap: 8 }}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>
                    </svg>
                    Transcript Input
                  </h3>
                  <ManualInput onAnalyze={handleAnalyze} isLoading={isLoading} />
                </>
              ) : (
                <>
                  <h3 style={{ fontSize: 15, fontWeight: 600, marginBottom: 20, display: 'flex', alignItems: 'center', gap: 8 }}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--scam)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/>
                      <path d="M19 10v2a7 7 0 0 1-14 0v-2"/>
                      <line x1="12" y1="19" x2="12" y2="23"/>
                    </svg>
                    Live Call Monitor
                    <span style={{ fontSize: 11, padding: '2px 8px', background: 'rgba(239,68,68,0.1)', color: 'var(--scam)', borderRadius: 99, border: '1px solid rgba(239,68,68,0.2)' }}>
                      LIVE
                    </span>
                  </h3>
                  <LiveMicPanel
                    onAnalyze={handleMicAnalyze}
                    isLoading={isLoading}
                    sessionId={sessionId}
                  />
                </>
              )}
            </div>

            {/* Alert Banner */}
            <div style={{ minHeight: showAlert ? 0 : 0 }}>
              <AlertBanner result={result} visible={showAlert} />
            </div>
          </div>

          {/* RIGHT — Results Panel */}
          <div className="sticky-sidebar">
            {/* Confidence Meter */}
            <div className="card anim-fadeIn" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, padding: '32px 24px' }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 16, textAlign: 'center', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
                AI Confidence
              </div>
              <ConfidenceMeter
                score={result?.confidenceScore ?? 0}
                isScam={result?.isScam ?? null}
              />

              <AnimatePresence>
                {result && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    style={{
                      marginTop: 16, padding: '12px 16px', width: '100%',
                      background: 'var(--bg-surface)',
                      borderRadius: 'var(--radius-md)',
                      border: `1px solid ${result.isScam ? 'rgba(239,68,68,0.2)' : 'rgba(34,197,94,0.2)'}`,
                    }}
                  >
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Verdict</div>
                    <div style={{
                      fontSize: 15, fontWeight: 700,
                      color: result.isScam ? 'var(--scam)' : 'var(--safe)',
                    }}>
                      {result.isScam ? '🚨 SCAM' : '✅ LEGITIMATE'}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4, fontStyle: 'italic' }}>
                      {result.reason}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Session History */}
            <div className="card" style={{ padding: 20 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
                <h3 style={{ fontSize: 14, fontWeight: 600 }}>Session Log</h3>
                <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{history.length} analyses</span>
              </div>

              {history.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '24px 0', color: 'var(--text-muted)', fontSize: 13 }}>
                  <div style={{ fontSize: 28, marginBottom: 8 }}>🔍</div>
                  No analyses yet this session
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {history.map((call, i) => (
                    <HistoryItem key={call._id || i} call={call} index={i} />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
