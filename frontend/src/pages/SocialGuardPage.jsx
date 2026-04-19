import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import Navbar from '../components/Navbar';
import axiosInstance from '../api/axiosInstance';

// ── Risk config ────────────────────────────────────────────────────────────────
const RISK_CFG = {
  critical: { color: '#ef4444', bg: 'rgba(239,68,68,0.08)', border: 'rgba(239,68,68,0.3)', label: '🚨 CRITICAL — Confirmed Fraud' },
  high:     { color: '#f97316', bg: 'rgba(249,115,22,0.08)', border: 'rgba(249,115,22,0.3)', label: '⚠️  HIGH — Very Likely Fraud' },
  medium:   { color: '#f59e0b', bg: 'rgba(245,158,11,0.08)', border: 'rgba(245,158,11,0.3)', label: '🔶 MEDIUM — Suspicious' },
  low:      { color: '#84cc16', bg: 'rgba(132,204,22,0.08)', border: 'rgba(132,204,22,0.3)', label: '🟡 LOW RISK' },
  safe:     { color: '#22c55e', bg: 'rgba(34,197,94,0.08)',  border: 'rgba(34,197,94,0.3)',  label: '✅ APPEARS LEGITIMATE' },
};

// ── Sample presets ────────────────────────────────────────────────────────────
const SAMPLES = [
  {
    label: '🚨 Fake Investment', platform: 'Telegram',
    profileUrl: '',
    profileText: 'Join our SEBI registered channel. We give daily guaranteed stock tips. ₹5,000 investment → ₹25,000 in 7 days. 100% profit guarantee. DM for registration. Limited seats. Rs 999 joining fee. WhatsApp: +91-9876543210',
  },
  {
    label: '🚨 Fake Bank Page', platform: 'Facebook',
    profileUrl: 'https://facebook.com/SBI-Bank-Official-Help-Center-2024',
    profileText: 'SBI Bank Official Help Center. Need help? Contact our support. Send your account number and OTP to verify. We will fix your issue within 2 hours.',
  },
  {
    label: '🚨 Govt Impersonation', platform: 'WhatsApp',
    profileUrl: '',
    profileText: 'I am Inspector Rajesh Kumar from CBI. Your Aadhaar has been linked to 12 fraud cases. You must pay ₹50,000 as security deposit to avoid arrest. This is a digital arrest warrant. Call immediately.',
  },
  {
    label: '✅ Real Business', platform: 'Instagram',
    profileUrl: 'https://instagram.com/zomato',
    profileText: 'Zomato — Food delivery from your favourite restaurants. Order now and get 20% off. #Zomato #FoodDelivery',
  },
];

const PLATFORMS = ['Facebook', 'Instagram', 'Telegram', 'WhatsApp', 'Twitter/X', 'YouTube', 'LinkedIn', 'Other'];

// ── Score ring ────────────────────────────────────────────────────────────────
function ScoreRing({ score, color }) {
  const r = 38, c = 2 * Math.PI * r, dash = (score / 100) * c;
  return (
    <svg width="100" height="100" viewBox="0 0 100 100">
      <circle cx="50" cy="50" r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="8" />
      <motion.circle cx="50" cy="50" r={r} fill="none" stroke={color} strokeWidth="8"
        strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c - dash}
        initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c - dash }}
        transition={{ duration: 1.2, ease: 'easeOut' }}
        style={{ transform: 'rotate(-90deg)', transformOrigin: '50px 50px' }} />
      <text x="50" y="50" textAnchor="middle" dominantBaseline="central"
        fill={color} fontSize="18" fontWeight="800" fontFamily="Inter,sans-serif">{score}</text>
      <text x="50" y="64" textAnchor="middle" dominantBaseline="central"
        fill="rgba(255,255,255,0.4)" fontSize="9" fontFamily="Inter,sans-serif">/ 100</text>
    </svg>
  );
}

// ═════════════════════════════════════════════════════════════════════════════
export default function SocialGuardPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState('url'); // 'url' | 'text'
  const [profileUrl, setProfileUrl]   = useState('');
  const [profileText, setProfileText] = useState('');
  const [platform, setPlatform]       = useState('Facebook');
  const [analyzing, setAnalyzing]     = useState(false);
  const [result, setResult]           = useState(null);

  const loadSample = (s) => {
    setPlatform(s.platform);
    setProfileUrl(s.profileUrl);
    setProfileText(s.profileText);
    setMode(s.profileUrl ? 'url' : 'text');
    setResult(null);
  };

  const handleAnalyze = async () => {
    if (!profileUrl && !profileText.trim()) {
      toast.error('Enter a profile URL or paste profile content');
      return;
    }
    setAnalyzing(true);
    setResult(null);
    try {
      const { data } = await axiosInstance.post('/socialguard/analyze', {
        profileUrl: profileUrl.trim(),
        profileText: profileText.trim(),
        platform,
      });
      setResult(data);
      if (data.is_fraudulent) {
        toast.error(`🚨 FRAUD DETECTED — ${data.verdict}`, { duration: 5000 });
      } else {
        toast.success(`✅ ${data.verdict}`);
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Analysis failed. Try again.';
      const is429 = err.response?.status === 429 || msg.includes('quota') || msg.includes('rate-limited');
      if (is429) {
        toast.error('⏳ AI quota reached. Please wait 30–60 seconds and try again.', { duration: 8000, icon: '⏳' });
      } else {
        toast.error(msg, { duration: 5000 });
      }
    } finally {
      setAnalyzing(false);
    }
  };

  const reset = () => { setProfileUrl(''); setProfileText(''); setResult(null); };
  const riskCfg = result ? (RISK_CFG[result.risk_level] || RISK_CFG.medium) : null;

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
              background: 'rgba(6,182,212,0.1)', border: '1px solid rgba(6,182,212,0.25)',
              color: '#06b6d4' }}>🌐 MODULE 6</span>
          </div>
          <h1 style={{ fontSize: 26, fontWeight: 800, letterSpacing: '-0.03em', marginBottom: 6 }}>
            SocialGuard-<span style={{
              background: 'linear-gradient(135deg,#06b6d4,#6366f1)',
              WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent'
            }}>AI</span>
          </h1>
          <p style={{ fontSize: 14, color: 'var(--text-secondary)' }}>
            Detect fake bank pages, investment fraud, government/celebrity impersonation and crypto scams across social media.
          </p>
        </div>

        <div className="grid-dashboard">

          {/* ── LEFT: Input ── */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

            {/* Samples */}
            <div className="card" style={{ padding: '14px 16px' }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '0.07em', marginBottom: 10 }}>
                ⚡ QUICK TEST — SAMPLE PROFILES
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {SAMPLES.map(s => (
                  <button key={s.label} onClick={() => loadSample(s)} style={{
                    fontSize: 12, padding: '5px 12px', borderRadius: 99,
                    border: '1px solid var(--border)', background: 'var(--bg-surface)',
                    color: 'var(--text-secondary)', cursor: 'pointer', fontFamily: 'inherit',
                    transition: 'all 0.15s',
                  }}
                  onMouseEnter={e => { e.target.style.borderColor = '#06b6d4'; e.target.style.color = '#06b6d4'; }}
                  onMouseLeave={e => { e.target.style.borderColor = 'var(--border)'; e.target.style.color = 'var(--text-secondary)'; }}>
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Platform selector + mode tabs */}
            <div className="card" style={{ padding: '18px 18px', display: 'flex', flexDirection: 'column', gap: 14 }}>

              {/* Platform */}
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: 8 }}>
                  PLATFORM
                </label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {PLATFORMS.map(p => (
                    <button key={p} onClick={() => setPlatform(p)} style={{
                      fontSize: 11, padding: '4px 10px', borderRadius: 99, cursor: 'pointer', fontFamily: 'inherit',
                      border: `1px solid ${platform === p ? '#06b6d4' : 'var(--border)'}`,
                      background: platform === p ? 'rgba(6,182,212,0.1)' : 'var(--bg-surface)',
                      color: platform === p ? '#06b6d4' : 'var(--text-muted)',
                      transition: 'all 0.15s',
                    }}>{p}</button>
                  ))}
                </div>
              </div>

              {/* Mode tabs */}
              <div className="tabs">
                <button className={`tab ${mode === 'url' ? 'active' : ''}`} onClick={() => setMode('url')}>
                  🔗 Profile URL
                </button>
                <button className={`tab ${mode === 'text' ? 'active' : ''}`} onClick={() => setMode('text')}>
                  📝 Paste Content
                </button>
              </div>

              {/* URL input */}
              {mode === 'url' && (
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: 6 }}>
                    PROFILE / PAGE URL
                  </label>
                  <input
                    id="socialguard-url-input"
                    value={profileUrl}
                    onChange={e => setProfileUrl(e.target.value)}
                    placeholder="https://facebook.com/SBI-Bank-Official-Help-2024"
                    style={{
                      width: '100%', padding: '10px 12px', borderRadius: 8, boxSizing: 'border-box',
                      background: 'var(--bg-surface)', border: '1px solid var(--border)',
                      color: 'var(--text-primary)', fontSize: 13, fontFamily: 'inherit', outline: 'none',
                    }}
                  />
                  <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 5 }}>
                    Paste the suspicious profile or page URL. You can also add profile content below.
                  </p>
                </div>
              )}

              {/* Text input */}
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: 6 }}>
                  {mode === 'text' ? 'PASTE PROFILE BIO / POSTS / MESSAGE' : 'ADDITIONAL CONTENT (optional)'}
                </label>
                <textarea
                  id="socialguard-text-input"
                  value={profileText}
                  onChange={e => setProfileText(e.target.value)}
                  placeholder={`Paste the profile bio, a suspicious post, or message content from ${platform}...`}
                  rows={5}
                  style={{
                    width: '100%', padding: '10px 12px', borderRadius: 8, resize: 'vertical', boxSizing: 'border-box',
                    background: 'var(--bg-surface)', border: '1px solid var(--border)',
                    color: 'var(--text-primary)', fontSize: 13, fontFamily: 'inherit', outline: 'none',
                  }}
                />
                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 4 }}>
                  <span style={{ fontSize: 10, color: profileText.length > 4500 ? '#f59e0b' : 'var(--text-muted)' }}>
                    {profileText.length}/5000
                  </span>
                </div>
              </div>
            </div>

            {/* Analyze */}
            <motion.button id="socialguard-analyze-btn"
              whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
              onClick={handleAnalyze}
              disabled={analyzing || (!profileUrl && !profileText.trim())}
              className="btn btn-primary"
              style={{
                width: '100%', padding: '13px', fontSize: 15, fontWeight: 700,
                background: (profileUrl || profileText) && !analyzing
                  ? 'linear-gradient(135deg,#06b6d4,#6366f1)' : undefined,
                boxShadow: (profileUrl || profileText) && !analyzing ? '0 4px 20px rgba(6,182,212,0.35)' : 'none',
              }}>
              {analyzing ? (
                <span style={{ display: 'flex', alignItems: 'center', gap: 10, justifyContent: 'center' }}>
                  <motion.span animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}>⟳</motion.span>
                  Analyzing Profile…
                </span>
              ) : '🔍 Scan for Social Fraud'}
            </motion.button>

            {/* How it works */}
            <div className="card" style={{ padding: '16px 18px' }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '0.07em', marginBottom: 12 }}>
                HOW SOCIALGUARD-AI WORKS
              </div>
              {[
                ['🤖', 'Gemini AI Analysis', 'Reads profile content, URLs, and bios to detect 8 India-specific social fraud patterns'],
                ['🏦', 'Fake Bank Detection', 'Identifies fake SBI, HDFC, RBI, SEBI impersonation pages with altered handles'],
                ['📈', 'Investment Scam Radar', 'Catches SEBI-unauthorized "guaranteed returns" advisors and Ponzi schemes'],
                ['🚨', 'Government Impersonation', 'Detects fake PM/minister/police/CBI accounts used for "digital arrest" scams'],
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

          {/* ── RIGHT: Results ── */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <AnimatePresence mode="wait">

              {!result && !analyzing && (
                <motion.div key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                  className="card" style={{ padding: '40px 24px', textAlign: 'center', minHeight: 260,
                    display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 14 }}>
                  <motion.div animate={{ y: [0, -8, 0] }} transition={{ duration: 2.5, repeat: Infinity }}>
                    <span style={{ fontSize: 60 }}>🌐</span>
                  </motion.div>
                  <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-secondary)' }}>
                    Awaiting Profile Input
                  </div>
                  <div style={{ fontSize: 13, color: 'var(--text-muted)', maxWidth: 260, lineHeight: 1.55 }}>
                    Paste a suspicious profile URL or copied text to detect social media fraud.
                  </div>
                </motion.div>
              )}

              {analyzing && (
                <motion.div key="analyzing" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                  className="card" style={{ padding: '40px 24px', textAlign: 'center', minHeight: 260,
                    display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16 }}>
                  <motion.div animate={{ rotate: 360 }} transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
                    style={{ fontSize: 50 }}>🌐</motion.div>
                  <div style={{ fontSize: 16, fontWeight: 700, color: '#06b6d4' }}>Scanning Profile…</div>
                  {['🤖 Gemini AI reading profile content', '🏦 Checking fake bank patterns', '📈 Scanning investment scam signals', '🚨 Validating against fraud database'].map((s, i) => (
                    <motion.div key={s} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.35 }} style={{ fontSize: 12, color: 'var(--text-muted)' }}>{s}</motion.div>
                  ))}
                </motion.div>
              )}

              {result && !analyzing && (
                <motion.div key="result" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>

                  {/* Verdict Card */}
                  <div className="card" style={{
                    padding: '24px 22px', marginBottom: 14,
                    background: riskCfg.bg, border: `1px solid ${riskCfg.border}`,
                    boxShadow: `0 0 40px ${riskCfg.color}10`,
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16 }}>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 20, fontWeight: 800, color: riskCfg.color, marginBottom: 6 }}>{riskCfg.label}</div>
                        <div style={{ fontSize: 22, fontWeight: 900, color: 'var(--text-primary)', marginBottom: 6 }}>{result.verdict}</div>
                        {result.fraud_type && result.fraud_type !== 'None' && (
                          <div style={{ fontSize: 12, fontWeight: 700, color: riskCfg.color, padding: '2px 10px', borderRadius: 99,
                            background: `${riskCfg.color}15`, display: 'inline-block', marginBottom: 10 }}>
                            🏷 {result.fraud_type}
                          </div>
                        )}
                        <div style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.55 }}>{result.reason}</div>
                      </div>
                      <ScoreRing score={result.risk_score} color={riskCfg.color} />
                    </div>
                    {/* Platform badge */}
                    <div style={{ display: 'flex', gap: 8, marginTop: 14, flexWrap: 'wrap' }}>
                      <span style={{ fontSize: 11, fontWeight: 600, padding: '3px 10px', borderRadius: 99,
                        background: 'var(--bg-surface)', border: '1px solid var(--border)', color: 'var(--text-muted)' }}>
                        🌐 {result.inputMeta?.platform || platform}
                      </span>
                      <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 99,
                        background: 'rgba(6,182,212,0.1)', border: '1px solid rgba(6,182,212,0.2)', color: '#06b6d4' }}>
                        🤖 Gemini AI Analysis
                      </span>
                    </div>
                  </div>

                  {/* Red Flags */}
                  {result.red_flags?.length > 0 && (
                    <div className="card" style={{ padding: '18px 20px', marginBottom: 14 }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '0.07em', marginBottom: 12 }}>
                        🚩 RED FLAGS ({result.red_flags.length})
                      </div>
                      {result.red_flags.map((f, i) => (
                        <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, marginBottom: 9 }}>
                          <div style={{ width: 6, height: 6, borderRadius: '50%', marginTop: 6, flexShrink: 0, background: '#ef4444' }} />
                          <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{f}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Safe signals */}
                  {result.safe_signals?.length > 0 && (
                    <div className="card" style={{ padding: '18px 20px', marginBottom: 14 }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '0.07em', marginBottom: 12 }}>✅ SAFE SIGNALS</div>
                      {result.safe_signals.map((s, i) => (
                        <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, marginBottom: 8 }}>
                          <div style={{ width: 6, height: 6, borderRadius: '50%', marginTop: 6, flexShrink: 0, background: '#22c55e' }} />
                          <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{s}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Recommendation + Report To */}
                  {(result.recommendation || result.report_to) && (
                    <div className="card" style={{ padding: '14px 18px', marginBottom: 14,
                      background: result.is_fraudulent ? 'rgba(239,68,68,0.06)' : 'rgba(34,197,94,0.06)',
                      border: result.is_fraudulent ? '1px solid rgba(239,68,68,0.2)' : '1px solid rgba(34,197,94,0.2)' }}>
                      <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.07em', marginBottom: 5,
                        color: result.is_fraudulent ? '#ef4444' : '#22c55e' }}>🛡️ RECOMMENDED ACTION</div>
                      <div style={{ fontSize: 14, color: 'var(--text-primary)', fontWeight: 500, marginBottom: result.report_to ? 8 : 0 }}>
                        {result.recommendation}
                      </div>
                      {result.report_to && (
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                          📧 Report to: <strong style={{ color: '#06b6d4' }}>{result.report_to}</strong>
                        </div>
                      )}
                    </div>
                  )}

                  <button onClick={reset} className="btn btn-outline" style={{ width: '100%', fontSize: 13 }}>
                    Scan Another Profile
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Stats */}
            {!result && (
              <div className="card" style={{ padding: '16px 20px' }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '0.07em', marginBottom: 14 }}>
                  📊 SOCIAL MEDIA FRAUD — INDIA 2024
                </div>
                {[
                  ['12 Lakh', 'Fake bank profiles on social media', '#ef4444'],
                  ['₹7,061 Cr', 'Social media fraud losses 2023', '#f59e0b'],
                  ['200%+', 'Guaranteed returns — classic scam', '#ef4444'],
                  ['2.4 Lakh', 'Investment fraud complaints 2023', '#a855f7'],
                ].map(([v, l, c]) => (
                  <div key={l} style={{ display: 'flex', justifyContent: 'space-between', padding: '9px 0', borderBottom: '1px solid var(--border)' }}>
                    <span style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>{l}</span>
                    <span style={{ fontSize: 12.5, fontWeight: 700, color: c, flexShrink: 0, marginLeft: 8 }}>{v}</span>
                  </div>
                ))}
                <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 8, fontStyle: 'italic' }}>
                  Source: SEBI 2023 · NCRB 2023 · cybercrime.gov.in
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
