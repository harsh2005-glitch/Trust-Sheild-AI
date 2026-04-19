import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import Navbar from '../components/Navbar';
import axiosInstance from '../api/axiosInstance';

// ── Risk config ────────────────────────────────────────────────────────────────
const RISK_CFG = {
  critical: { color: '#ef4444', bg: 'rgba(239,68,68,0.08)', border: 'rgba(239,68,68,0.3)', label: '🚨 CRITICAL — Block This Payment' },
  high:     { color: '#f97316', bg: 'rgba(249,115,22,0.08)', border: 'rgba(249,115,22,0.3)', label: '⚠️  HIGH — Very Suspicious' },
  medium:   { color: '#f59e0b', bg: 'rgba(245,158,11,0.08)', border: 'rgba(245,158,11,0.3)', label: '🔶 MEDIUM — Proceed with Caution' },
  low:      { color: '#84cc16', bg: 'rgba(132,204,22,0.08)', border: 'rgba(132,204,22,0.3)', label: '🟡 LOW RISK' },
  safe:     { color: '#22c55e', bg: 'rgba(34,197,94,0.08)',  border: 'rgba(34,197,94,0.3)',  label: '✅ SAFE — Appears Legitimate' },
};

// ── Risk Meter ────────────────────────────────────────────────────────────────
function RiskMeter({ score, color }) {
  return (
    <div style={{ width: '100%' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
        <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Risk Score</span>
        <span style={{ fontSize: 20, fontWeight: 900, color }}>{score}<span style={{ fontSize: 12, color: 'var(--text-muted)' }}>/100</span></span>
      </div>
      <div style={{ height: 10, borderRadius: 99, background: 'var(--bg-surface)', overflow: 'hidden' }}>
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${score}%` }}
          transition={{ duration: 1, ease: 'easeOut' }}
          style={{
            height: '100%', borderRadius: 99,
            background: score >= 75 ? 'linear-gradient(90deg,#f97316,#ef4444)'
                      : score >= 55 ? 'linear-gradient(90deg,#f59e0b,#f97316)'
                      : score >= 35 ? 'linear-gradient(90deg,#84cc16,#f59e0b)'
                      : 'linear-gradient(90deg,#22c55e,#84cc16)',
          }}
        />
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4 }}>
        <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>Safe</span>
        <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>Critical</span>
      </div>
    </div>
  );
}

// ── Quick sample presets ──────────────────────────────────────────────────────
const SAMPLES = [
  { label: '🚨 Collect Request', upiId: 'prize.winner2024@paytm', amount: '9999', merchantName: 'Lucky Draw India', transactionType: 'COLLECT', note: 'You have won ₹10,000 in Lucky Draw. Pay ₹9999 to claim your prize immediately' },
  { label: '🚨 OTP Scam', upiId: 'sbihelp001@ybl', amount: '1', merchantName: 'SBI Customer Care', transactionType: 'SEND', note: 'Pay ₹1 to verify your account OTP. Account will be unblocked after verification' },
  { label: '⚠️ Large Unknown', upiId: 'ravi.kumar9382@okicici', amount: '75000', merchantName: 'Ravi Kumar', transactionType: 'SEND', note: '' },
  { label: '✅ Safe — Swiggy', upiId: 'swiggy@icici', amount: '349', merchantName: 'Swiggy', transactionType: 'SEND', note: 'Order #SW928374' },
];

// ═════════════════════════════════════════════════════════════════════════════
export default function PayShieldPage() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    upiId: '', amount: '', merchantName: '', transactionType: 'SEND', note: '',
  });
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult]       = useState(null);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const loadSample = (s) => {
    setForm({ upiId: s.upiId, amount: s.amount, merchantName: s.merchantName, transactionType: s.transactionType, note: s.note });
    setResult(null);
  };

  const handleAnalyze = async () => {
    if (!form.upiId && !form.merchantName) {
      toast.error('Enter a UPI ID or recipient name');
      return;
    }
    setAnalyzing(true);
    setResult(null);
    try {
      const { data } = await axiosInstance.post('/payshield/analyze', form);
      setResult(data);
      if (data.should_block) {
        toast.error(`🚨 FRAUD DETECTED — ${data.verdict}`, { duration: 5000 });
      } else if (data.risk_level === 'medium') {
        toast(`⚠️ Suspicious — ${data.verdict}`, { icon: '⚠️', duration: 4000 });
      } else {
        toast.success(`✅ ${data.verdict}`);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Analysis failed. Try again.');
    } finally {
      setAnalyzing(false);
    }
  };

  const reset = () => {
    setForm({ upiId: '', amount: '', merchantName: '', transactionType: 'SEND', note: '' });
    setResult(null);
  };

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
              background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.25)',
              color: '#ef4444' }}>💳 MODULE 5</span>
          </div>
          <h1 style={{ fontSize: 26, fontWeight: 800, letterSpacing: '-0.03em', marginBottom: 6 }}>
            PayShield-<span style={{
              background: 'linear-gradient(135deg,#ef4444,#f97316)',
              WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent'
            }}>AI</span>
          </h1>
          <p style={{ fontSize: 14, color: 'var(--text-secondary)' }}>
            Instant UPI fraud risk scoring. Detects collect request scams, OTP tricks, fake customer care, lottery fraud.
          </p>
        </div>

        <div className="grid-dashboard">

          {/* ── LEFT: Input ── */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

            {/* Quick Samples */}
            <div className="card" style={{ padding: '14px 16px' }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '0.07em', marginBottom: 10 }}>
                ⚡ QUICK TEST — SAMPLE TRANSACTIONS
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {SAMPLES.map(s => (
                  <button key={s.label} onClick={() => loadSample(s)} style={{
                    fontSize: 12, padding: '5px 12px', borderRadius: 99,
                    border: '1px solid var(--border)', background: 'var(--bg-surface)',
                    color: 'var(--text-secondary)', cursor: 'pointer', fontFamily: 'inherit',
                    transition: 'all 0.15s',
                  }}
                  onMouseEnter={e => { e.target.style.borderColor = '#ef4444'; e.target.style.color = '#ef4444'; }}
                  onMouseLeave={e => { e.target.style.borderColor = 'var(--border)'; e.target.style.color = 'var(--text-secondary)'; }}>
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Form */}
            <div className="card" style={{ padding: '20px 18px', display: 'flex', flexDirection: 'column', gap: 14 }}>

              {/* Transaction Type */}
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: 6 }}>
                  TRANSACTION TYPE
                </label>
                <div style={{ display: 'flex', gap: 8 }}>
                  {['SEND', 'COLLECT', 'QR_PAY'].map(t => (
                    <button key={t} onClick={() => set('transactionType', t)} style={{
                      flex: 1, padding: '8px', borderRadius: 8, cursor: 'pointer', fontFamily: 'inherit',
                      fontSize: 12, fontWeight: 600,
                      border: `1px solid ${form.transactionType === t ? '#ef4444' : 'var(--border)'}`,
                      background: form.transactionType === t ? 'rgba(239,68,68,0.1)' : 'var(--bg-surface)',
                      color: form.transactionType === t ? '#ef4444' : 'var(--text-muted)',
                      transition: 'all 0.15s',
                    }}>
                      {t === 'SEND' ? '↗ Send' : t === 'COLLECT' ? '↙ Collect' : '📷 QR Pay'}
                    </button>
                  ))}
                </div>
                {form.transactionType === 'COLLECT' && (
                  <div style={{ marginTop: 8, padding: '8px 12px', borderRadius: 8,
                    background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)',
                    fontSize: 12, color: '#ef4444', fontWeight: 600 }}>
                    ⚠️ COLLECT requests are the #1 UPI fraud — someone is asking YOU to approve a payment to THEM
                  </div>
                )}
              </div>

              {/* UPI ID */}
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: 6 }}>
                  RECIPIENT UPI ID
                </label>
                <input
                  id="payshield-upi-input"
                  value={form.upiId}
                  onChange={e => set('upiId', e.target.value)}
                  placeholder="e.g. merchant@okaxis or 9876543210@paytm"
                  style={{
                    width: '100%', padding: '10px 12px', borderRadius: 8, boxSizing: 'border-box',
                    background: 'var(--bg-surface)', border: '1px solid var(--border)',
                    color: 'var(--text-primary)', fontSize: 13, fontFamily: 'inherit', outline: 'none',
                  }}
                />
              </div>

              {/* Amount + Name row */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: 6 }}>
                    AMOUNT (₹)
                  </label>
                  <input
                    id="payshield-amount-input"
                    type="number" min="0"
                    value={form.amount}
                    onChange={e => set('amount', e.target.value)}
                    placeholder="e.g. 5000"
                    style={{
                      width: '100%', padding: '10px 12px', borderRadius: 8, boxSizing: 'border-box',
                      background: 'var(--bg-surface)', border: '1px solid var(--border)',
                      color: 'var(--text-primary)', fontSize: 13, fontFamily: 'inherit', outline: 'none',
                    }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: 6 }}>
                    MERCHANT / RECIPIENT NAME
                  </label>
                  <input
                    value={form.merchantName}
                    onChange={e => set('merchantName', e.target.value)}
                    placeholder="e.g. Swiggy, Ravi Kumar"
                    style={{
                      width: '100%', padding: '10px 12px', borderRadius: 8, boxSizing: 'border-box',
                      background: 'var(--bg-surface)', border: '1px solid var(--border)',
                      color: 'var(--text-primary)', fontSize: 13, fontFamily: 'inherit', outline: 'none',
                    }}
                  />
                </div>
              </div>

              {/* Note */}
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: 6 }}>
                  PAYMENT NOTE / REMARKS
                </label>
                <textarea
                  id="payshield-note-input"
                  value={form.note}
                  onChange={e => set('note', e.target.value)}
                  placeholder="Paste the payment reason or note shown in the request..."
                  rows={3}
                  style={{
                    width: '100%', padding: '10px 12px', borderRadius: 8, resize: 'vertical', boxSizing: 'border-box',
                    background: 'var(--bg-surface)', border: '1px solid var(--border)',
                    color: 'var(--text-primary)', fontSize: 13, fontFamily: 'inherit', outline: 'none',
                  }}
                />
              </div>
            </div>

            {/* Analyze Button */}
            <motion.button id="payshield-analyze-btn"
              whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
              onClick={handleAnalyze}
              disabled={analyzing || (!form.upiId && !form.merchantName)}
              className="btn btn-primary"
              style={{
                width: '100%', padding: '13px', fontSize: 15, fontWeight: 700,
                background: (form.upiId || form.merchantName) && !analyzing
                  ? 'linear-gradient(135deg,#ef4444,#f97316)' : undefined,
                boxShadow: (form.upiId || form.merchantName) && !analyzing ? '0 4px 20px rgba(239,68,68,0.35)' : 'none',
              }}>
              {analyzing ? (
                <span style={{ display: 'flex', alignItems: 'center', gap: 10, justifyContent: 'center' }}>
                  <motion.span animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}>⟳</motion.span>
                  Scoring Risk…
                </span>
              ) : '🛡️ Check Payment Risk'}
            </motion.button>

            {/* How it works */}
            <div className="card" style={{ padding: '16px 18px' }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '0.07em', marginBottom: 12 }}>
                HOW PAYSHIELD-AI WORKS
              </div>
              {[
                ['⚡', 'Instant Rule Engine', 'Pattern-matches 8 India-specific UPI fraud types in milliseconds — collect requests, lottery, OTP tricks'],
                ['🤖', 'Gemini AI Analysis', 'Deep semantic analysis of payment notes, merchant names, amounts, and UPI ID patterns'],
                ['📊', 'Risk Score 0-100', 'Combined score from both engines. Above 55 = Block recommended. Above 75 = Critical threat'],
                ['🚨', 'India-Specific Patterns', 'Trained on NPCI, RBI, and cybercrime.gov.in fraud databases'],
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

              {/* Idle */}
              {!result && !analyzing && (
                <motion.div key="idle"
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                  className="card" style={{ padding: '40px 24px', textAlign: 'center', minHeight: 260,
                    display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 14 }}>
                  <motion.div animate={{ y: [0, -8, 0] }} transition={{ duration: 2.5, repeat: Infinity }}>
                    <span style={{ fontSize: 60 }}>💳</span>
                  </motion.div>
                  <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-secondary)' }}>
                    Awaiting Transaction Details
                  </div>
                  <div style={{ fontSize: 13, color: 'var(--text-muted)', maxWidth: 260, lineHeight: 1.55 }}>
                    Enter UPI transaction details or use a sample above to instantly check fraud risk.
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
                    animate={{ rotate: 360 }} transition={{ duration: 1.5, repeat: Infinity, ease: 'linear' }}
                    style={{ fontSize: 50 }}>💳</motion.div>
                  <div style={{ fontSize: 16, fontWeight: 700, color: '#ef4444' }}>Scoring Risk…</div>
                  {['⚡ Running instant rule engine', '🤖 Gemini deep pattern analysis', '📊 Computing combined risk score', '🛡️ Checking India fraud database'].map((s, i) => (
                    <motion.div key={s} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.3 }} style={{ fontSize: 12, color: 'var(--text-muted)' }}>{s}</motion.div>
                  ))}
                </motion.div>
              )}

              {/* Result */}
              {result && !analyzing && (
                <motion.div key="result" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>

                  {/* Main Verdict */}
                  <div className="card" style={{
                    padding: '24px 22px', marginBottom: 14,
                    background: riskCfg.bg, border: `1px solid ${riskCfg.border}`,
                    boxShadow: `0 0 40px ${riskCfg.color}10`,
                  }}>
                    <div style={{ fontSize: 20, fontWeight: 800, color: riskCfg.color, marginBottom: 6 }}>
                      {riskCfg.label}
                    </div>
                    <div style={{ fontSize: 22, fontWeight: 900, color: 'var(--text-primary)', marginBottom: 4 }}>
                      {result.verdict}
                    </div>
                    {result.fraud_type && result.fraud_type !== 'None' && (
                      <div style={{ fontSize: 13, fontWeight: 600, color: riskCfg.color, marginBottom: 10,
                        padding: '2px 10px', borderRadius: 99, background: `${riskCfg.color}15`,
                        display: 'inline-block' }}>
                        🏷 {result.fraud_type}
                      </div>
                    )}
                    <div style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.55, marginBottom: 16 }}>
                      {result.reason}
                    </div>
                    <RiskMeter score={result.risk_score} color={riskCfg.color} />
                    {/* Block badge */}
                    {result.should_block && (
                      <div style={{ marginTop: 14, padding: '10px 14px', borderRadius: 10,
                        background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.3)',
                        fontSize: 13, fontWeight: 700, color: '#ef4444', textAlign: 'center' }}>
                        🛑 PAYMENT BLOCKED — DO NOT PROCEED
                      </div>
                    )}
                  </div>

                  {/* Red Flags */}
                  {result.red_flags?.length > 0 && (
                    <div className="card" style={{ padding: '18px 20px', marginBottom: 14 }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '0.07em', marginBottom: 12 }}>
                        🚩 RED FLAGS DETECTED ({result.red_flags.length})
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
                      <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '0.07em', marginBottom: 12 }}>
                        ✅ SAFE SIGNALS
                      </div>
                      {result.safe_signals.map((s, i) => (
                        <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, marginBottom: 8 }}>
                          <div style={{ width: 6, height: 6, borderRadius: '50%', marginTop: 6, flexShrink: 0, background: '#22c55e' }} />
                          <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{s}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Recommendation */}
                  {result.recommendation && (
                    <div className="card" style={{ padding: '14px 18px', marginBottom: 14,
                      background: result.should_block ? 'rgba(239,68,68,0.06)' : 'rgba(34,197,94,0.06)',
                      border: result.should_block ? '1px solid rgba(239,68,68,0.2)' : '1px solid rgba(34,197,94,0.2)' }}>
                      <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.07em', marginBottom: 5,
                        color: result.should_block ? '#ef4444' : '#22c55e' }}>
                        🛡️ RECOMMENDED ACTION
                      </div>
                      <div style={{ fontSize: 14, color: 'var(--text-primary)', fontWeight: 500 }}>
                        {result.recommendation}
                      </div>
                    </div>
                  )}

                  <button onClick={reset} className="btn btn-outline" style={{ width: '100%', fontSize: 13 }}>
                    Check Another Payment
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Stats */}
            {!result && (
              <div className="card" style={{ padding: '16px 20px' }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '0.07em', marginBottom: 14 }}>
                  📊 UPI FRAUD — INDIA 2024
                </div>
                {[
                  ['95,000', 'UPI fraud cases every month', '#ef4444'],
                  ['₹485 Cr', 'UPI fraud loss in FY2023-24', '#f59e0b'],
                  ['#1 Type', 'Collect Request Scam', '#ef4444'],
                  ['3 seconds', 'Time to detect fraud with AI', '#22c55e'],
                ].map(([v, l, c]) => (
                  <div key={l} style={{ display: 'flex', justifyContent: 'space-between', padding: '9px 0', borderBottom: '1px solid var(--border)' }}>
                    <span style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>{l}</span>
                    <span style={{ fontSize: 12.5, fontWeight: 700, color: c, flexShrink: 0, marginLeft: 8 }}>{v}</span>
                  </div>
                ))}
                <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 8, fontStyle: 'italic' }}>
                  Source: NPCI 2024 · RBI Annual Report · cybercrime.gov.in
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
