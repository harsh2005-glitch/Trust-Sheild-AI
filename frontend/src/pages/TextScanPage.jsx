import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import Navbar from '../components/Navbar';
import ModelSelector from '../components/ModelSelector';
import axiosInstance from '../api/axiosInstance';

// ── Sample messages ────────────────────────────────────────────────
const SAMPLES = [
  {
    label: '🔴 Fake SBI SMS',
    color: '#ef4444',
    text: 'HDFC BANK: Dear Customer, Your A/c XX9834 has been SUSPENDED due to incomplete KYC. Click here to update: http://hdfc-kyc-secure.in/update immediately to avoid permanent block. -HDFCBANK',
  },
  {
    label: '🔴 Fake IT Dept',
    color: '#ef4444',
    text: 'INCOME TAX DEPT NOTICE: Your PAN BXPPM1234C is linked to illegal transactions worth ₹8.5 Lakhs. Call 9876543210 immediately or face arrest within 24 hours. Case No: IT/2024/CBI/8847',
  },
  {
    label: '🟡 Fake Prize',
    color: '#f59e0b',
    text: 'Congratulations! You have won ₹25,00,000 in KBC Lucky Draw. Your number was selected from 5 crore participants. To claim prize send your Name, Aadhaar, Bank Account to kbc.winner2024@gmail.com',
  },
  {
    label: '🟢 Legitimate',
    color: '#22c55e',
    text: 'Your OTP for SBI NetBanking login is 847291. Valid for 10 minutes. Do not share with anyone. SBI never asks for OTP. -SBI',
  },
];

const RISK_CONFIG = {
  critical: { color: '#ef4444', bg: 'rgba(239,68,68,0.08)', label: '🚨 CRITICAL RISK', border: 'rgba(239,68,68,0.3)' },
  high:     { color: '#f97316', bg: 'rgba(249,115,22,0.08)', label: '⚠️  HIGH RISK',     border: 'rgba(249,115,22,0.3)' },
  medium:   { color: '#f59e0b', bg: 'rgba(245,158,11,0.08)', label: '🔶 MEDIUM RISK',    border: 'rgba(245,158,11,0.3)' },
  low:      { color: '#84cc16', bg: 'rgba(132,204,22,0.08)', label: '🟡 LOW RISK',       border: 'rgba(132,204,22,0.3)' },
  safe:     { color: '#22c55e', bg: 'rgba(34,197,94,0.08)',  label: '✅ SAFE',            border: 'rgba(34,197,94,0.3)'  },
};

const FRAUD_TYPE_LABELS = {
  phishing:       '🎣 Phishing',
  otp_harvesting: '🔑 OTP Harvesting',
  fake_prize:     '🎰 Fake Prize/Lottery',
  fake_loan:      '💰 Fake Loan/Insurance',
  impersonation:  '🎭 Impersonation',
  url_fraud:      '🔗 Malicious URL',
  legitimate:     '✅ Legitimate',
  other:          '⚠️ Suspicious',
};

export default function TextScanPage() {
  const navigate  = useNavigate();
  const [text, setText]         = useState('');
  const [result, setResult]     = useState(null);
  const [loading, setLoading]   = useState(false);
  const [selectedModel, setSelectedModel] = useState('gemma-3-27b');

  const handleScan = async () => {
    if (!text.trim() || text.trim().length < 5) {
      toast.error('Please enter a message to analyze');
      return;
    }
    setLoading(true);
    setResult(null);
    try {
      const { data } = await axiosInstance.post('/text/scan', {
        text: text.trim(),
        preferredModel: selectedModel,
      });
      setResult(data);
      if (data.is_fraud) {
        toast.error(`🚨 FRAUD DETECTED — ${data.fraud_type?.replace(/_/g, ' ').toUpperCase()}`, { duration: 5000 });
      } else {
        toast.success('✅ Message appears legitimate', { duration: 3000 });
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Analysis failed. Please try again.';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const riskCfg = result ? (RISK_CONFIG[result.risk_level] || RISK_CONFIG.medium) : null;

  return (
    <div className="page-layout">
      <div className="orb orb-1" /><div className="orb orb-2" />
      <Navbar />

      <main className="page-content" style={{ position: 'relative', zIndex: 1 }}>

        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between',
          flexWrap: 'wrap', gap: 12, marginBottom: 28 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
              <button onClick={() => navigate('/')} style={{
                background: 'none', border: 'none', color: 'var(--text-muted)',
                cursor: 'pointer', fontSize: 13, padding: 0, fontFamily: 'inherit',
              }}>← Home</button>
              <span style={{ color: 'var(--border)' }}>·</span>
              <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 10px', borderRadius: 99,
                background: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.25)',
                color: '#22c55e' }}>📱 MODULE 2</span>
            </div>
            <h1 style={{ fontSize: 26, fontWeight: 800, letterSpacing: '-0.03em', marginBottom: 6 }}>
              TextScan <span className="gradient-text" style={{ color: '#22c55e' }}>AI</span>
            </h1>
            <p style={{ fontSize: 14, color: 'var(--text-secondary)' }}>
              Paste any SMS, WhatsApp or email message to instantly detect phishing, fake bank alerts & scam links.
            </p>
          </div>
          <ModelSelector selectedModel={selectedModel} onSelect={setSelectedModel} />
        </div>

        <div className="grid-dashboard">

          {/* LEFT — Input */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

            {/* Sample loader */}
            <div className="card" style={{ padding: '16px 18px' }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)',
                letterSpacing: '0.07em', marginBottom: 10 }}>LOAD SAMPLE MESSAGE</div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {SAMPLES.map((s) => (
                  <button
                    key={s.label}
                    onClick={() => { setText(s.text); setResult(null); }}
                    style={{
                      padding: '5px 12px', borderRadius: 99, fontSize: 12, fontWeight: 600,
                      background: `${s.color}15`, border: `1px solid ${s.color}40`,
                      color: s.color, cursor: 'pointer', fontFamily: 'inherit',
                      transition: 'all 0.15s',
                    }}
                  >{s.label}</button>
                ))}
              </div>
            </div>

            {/* Textarea */}
            <div className="card" style={{ padding: '18px 18px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <label style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '0.07em' }}>
                  MESSAGE TO SCAN
                </label>
                {text && (
                  <button onClick={() => { setText(''); setResult(null); }}
                    style={{ background: 'none', border: 'none', color: 'var(--text-muted)',
                      cursor: 'pointer', fontSize: 12, fontFamily: 'inherit' }}>
                    Clear
                  </button>
                )}
              </div>
              <textarea
                id="text-scan-input"
                value={text}
                onChange={(e) => { setText(e.target.value); setResult(null); }}
                placeholder={'Paste the suspicious SMS, WhatsApp message, or email here...\n\nExample: "Dear Customer, Your account will be blocked. Click: sbi-kyc.in"'}
                style={{
                  width: '100%', minHeight: 200, padding: '14px', resize: 'vertical',
                  background: 'var(--bg-surface)', border: '1px solid var(--border)',
                  borderRadius: 10, color: 'var(--text-primary)', fontSize: 13.5,
                  fontFamily: 'Inter, sans-serif', lineHeight: 1.65,
                  outline: 'none', boxSizing: 'border-box',
                  transition: 'border-color 0.2s',
                }}
                onFocus={e => e.target.style.borderColor = 'rgba(99,102,241,0.5)'}
                onBlur={e  => e.target.style.borderColor = 'var(--border)'}
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 }}>
                <span style={{ fontSize: 12, color: text.length > 4500 ? '#ef4444' : 'var(--text-muted)' }}>
                  {text.length}/5000 characters
                </span>
                <motion.button
                  id="textscan-analyze-btn"
                  whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                  onClick={handleScan}
                  disabled={loading || text.trim().length < 5}
                  className="btn btn-primary"
                  style={{ padding: '10px 24px', fontSize: 14, minWidth: 160 }}
                >
                  {loading ? (
                    <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <motion.span
                        animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                        style={{ display: 'inline-block' }}>⟳</motion.span>
                      Scanning…
                    </span>
                  ) : '🔍 Scan Message'}
                </motion.button>
              </div>
            </div>

            {/* How it works */}
            <div className="card" style={{ padding: '16px 18px' }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '0.07em', marginBottom: 12 }}>
                HOW TEXTSCAN-AI WORKS
              </div>
              {[
                ['🔍', 'Deep Pattern Analysis', 'Detects phishing URLs, urgency language, threatening tone'],
                ['🏦', 'Bank Name Verification', 'Checks if sender matches claimed bank domain'],
                ['🌐', 'Link Risk Analysis', 'Flags suspicious TLDs, URL shorteners, misspelled domains'],
                ['🗣️', 'Multi-Language', 'Supports Hindi, Tamil, Telugu, Hinglish + 20 more Indian languages'],
              ].map(([ico, ttl, desc]) => (
                <div key={ttl} style={{ display: 'flex', gap: 12, marginBottom: 12 }}>
                  <span style={{ fontSize: 18, flexShrink: 0 }}>{ico}</span>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>{ttl}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>{desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* RIGHT — Result */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <AnimatePresence mode="wait">
              {!result && !loading && (
                <motion.div key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                  className="card" style={{ padding: '32px 24px', textAlign: 'center', minHeight: 280,
                    display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
                  <div style={{ fontSize: 52 }}>📱</div>
                  <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-secondary)' }}>
                    Awaiting Message
                  </div>
                  <div style={{ fontSize: 13, color: 'var(--text-muted)', maxWidth: 240 }}>
                    Paste a message on the left and click Scan Message
                  </div>
                </motion.div>
              )}

              {loading && (
                <motion.div key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                  className="card" style={{ padding: '32px 24px', textAlign: 'center', minHeight: 280,
                    display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16 }}>
                  <motion.div
                    animate={{ rotate: 360 }} transition={{ duration: 1.5, repeat: Infinity, ease: 'linear' }}
                    style={{ fontSize: 40 }}>🔍</motion.div>
                  <div style={{ fontSize: 15, fontWeight: 700, color: '#22c55e' }}>Scanning Message…</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    Analyzing patterns, links and language for fraud signals
                  </div>
                </motion.div>
              )}

              {result && !loading && (
                <motion.div key="result" initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>

                  {/* Main verdict */}
                  <div className="card" style={{
                    padding: '22px 22px', marginBottom: 14,
                    background: riskCfg.bg,
                    border: `1px solid ${riskCfg.border}`,
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10 }}>
                      <div>
                        <div style={{ fontSize: 20, fontWeight: 800, color: riskCfg.color, marginBottom: 4 }}>
                          {riskCfg.label}
                        </div>
                        <div style={{ fontSize: 13, color: 'var(--text-secondary)', maxWidth: 360 }}>
                          {result.reason}
                        </div>
                      </div>
                      {/* Confidence arc */}
                      <div style={{ textAlign: 'center', minWidth: 64 }}>
                        <div style={{ fontSize: 28, fontWeight: 900, color: riskCfg.color }}>
                          {result.confidence_score}
                        </div>
                        <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>/ 100</div>
                        <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 2 }}>confidence</div>
                      </div>
                    </div>

                    {/* Fraud type */}
                    <div style={{ display: 'flex', gap: 8, marginTop: 14, flexWrap: 'wrap' }}>
                      <span style={{ fontSize: 12, fontWeight: 700, padding: '3px 12px', borderRadius: 99,
                        background: `${riskCfg.color}18`, border: `1px solid ${riskCfg.border}`, color: riskCfg.color }}>
                        {FRAUD_TYPE_LABELS[result.fraud_type] || result.fraud_type}
                      </span>
                      {result.modelUsed && (
                        <span className="model-used-badge">🤖 {result.modelUsed}</span>
                      )}
                    </div>
                  </div>

                  {/* Red flags */}
                  {result.red_flags?.length > 0 && (
                    <div className="card" style={{ padding: '18px 20px', marginBottom: 14 }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)',
                        letterSpacing: '0.07em', marginBottom: 12 }}>🚩 RED FLAGS DETECTED</div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        {result.red_flags.map((flag, i) => (
                          <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                            <div style={{ width: 6, height: 6, borderRadius: '50%',
                              background: '#ef4444', marginTop: 6, flexShrink: 0 }} />
                            <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{flag}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Safe action */}
                  {result.safe_action && (
                    <div className="card" style={{
                      padding: '16px 20px',
                      background: 'rgba(34,197,94,0.06)', border: '1px solid rgba(34,197,94,0.2)'
                    }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: '#22c55e',
                        letterSpacing: '0.07em', marginBottom: 6 }}>✅ RECOMMENDED ACTION</div>
                      <div style={{ fontSize: 14, color: 'var(--text-primary)', fontWeight: 500 }}>
                        {result.safe_action}
                      </div>
                    </div>
                  )}

                  {/* Scan another */}
                  <button
                    onClick={() => { setResult(null); setText(''); }}
                    className="btn btn-outline"
                    style={{ width: '100%', marginTop: 12, fontSize: 13 }}
                  >
                    Scan Another Message
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Stats card */}
            <div className="card" style={{ padding: '16px 20px' }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)',
                letterSpacing: '0.07em', marginBottom: 14 }}>📊 FRAUD IN INDIA — 2024</div>
              {[
                ['3.2 Crore', 'Phishing SMS sent daily', '#ef4444'],
                ['₹40,000 Cr', 'Annual SMS fraud loss', '#f59e0b'],
                ['127%', 'WhatsApp fraud increase (2022-23)', '#a855f7'],
                ['8 hrs', 'For new scam template to bypass DLT', '#06b6d4'],
              ].map(([v, l, c]) => (
                <div key={l} style={{ display: 'flex', justifyContent: 'space-between',
                  padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                  <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{l}</span>
                  <span style={{ fontSize: 13, fontWeight: 700, color: c }}>{v}</span>
                </div>
              ))}
              <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 8, fontStyle: 'italic' }}>
                Source: TRAI 2023 · MHA Cybercrime Portal · RBI Annual Report
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
