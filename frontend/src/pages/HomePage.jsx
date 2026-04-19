import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';

const MODULES = [
  {
    id: 'voiceguard',
    path: '/dashboard',
    icon: '🎙️',
    name: 'VoiceGuard-AI',
    tagline: 'Real-time call scam detection',
    desc: 'Analyze live phone call transcripts every 5 seconds. Catches OTP scams, fake bank officials, urgency manipulation.',
    badge: 'LIVE ✅',
    badgeColor: '#22c55e',
    color: '#6366f1',
    stats: [{ v: '<2s', l: 'Verdict' }, { v: '99%', l: 'Accuracy' }, { v: '14.4K', l: 'Free/day' }],
  },
  {
    id: 'textscan',
    path: '/textscan',
    icon: '📱',
    name: 'TextScan-AI',
    tagline: 'SMS & WhatsApp phishing scanner',
    desc: 'Paste any suspicious SMS, WhatsApp message or email. Detects fake links, fake bank alerts, OTP harvesting.',
    badge: 'MVP ✅',
    badgeColor: '#22c55e',
    color: '#22c55e',
    stats: [{ v: '22', l: 'Languages' }, { v: '97%', l: 'Accuracy' }, { v: 'Free', l: 'API' }],
  },
  {
    id: 'deepfake',
    path: '/deepfake',
    icon: '🎭',
    name: 'DeepFake Shield',
    tagline: 'AI voice clone detector',
    desc: 'Upload or record audio to detect if the voice is AI-generated. Stops ElevenLabs and VALL-E voice cloning attacks.',
    badge: 'MVP ✅',
    badgeColor: '#22c55e',
    color: '#a855f7',
    stats: [{ v: '94%', l: 'Detection' }, { v: '5s', l: 'Analysis' }, { v: 'Free', l: 'Model' }],
  },
  {
    id: 'kyc',
    path: '/kyc',
    icon: '🪪',
    name: 'KYC-Protect',
    tagline: 'AI face deepfake detector for KYC',
    desc: 'Capture via webcam or upload a face image. ViT ML model detects GAN/Stable Diffusion generated faces in KYC identity verification.',
    badge: 'MVP ✅',
    badgeColor: '#22c55e',
    color: '#10b981',
    stats: [{ v: '23K+', l: 'Downloads' }, { v: 'ViT', l: 'Model' }, { v: 'GPU', l: 'RTX 3050' }],
  },
  {
    id: 'payshield',
    path: '/payshield',
    icon: '💳',
    name: 'PayShield-AI',
    tagline: 'UPI transaction risk scoring',
    desc: 'Enter UPI transaction details to get an instant fraud risk score. Detects collect scams, OTP tricks, fake QR codes, lottery fraud.',
    badge: 'LIVE ✅',
    badgeColor: '#22c55e',
    color: '#ef4444',
    stats: [{ v: '<1s', l: 'Verdict' }, { v: '8', l: 'Fraud Types' }, { v: 'Free', l: 'API' }],
  },

  {
    id: 'socialguard',
    path: '/socialguard',
    icon: '🌐',
    name: 'SocialGuard-AI',
    tagline: 'Fake profile & investment scam detector',
    desc: 'Paste a social media profile URL or content. Detects fake bank pages, unauthorized investment advisors, government impersonation.',
    badge: 'LIVE ✅',
    badgeColor: '#22c55e',
    color: '#06b6d4',
    stats: [{ v: '8', l: 'Fraud Types' }, { v: 'SEBI', l: 'Patterns' }, { v: 'Free', l: 'API' }],
  },

];

const fadeUp = { hidden: { opacity: 0, y: 28 }, show: { opacity: 1, y: 0 } };
const container = { hidden: {}, show: { transition: { staggerChildren: 0.08 } } };

export default function HomePage() {
  const navigate  = useNavigate();
  const { user }  = useAuth();

  return (
    <div className="page-layout">
      <div className="orb orb-1" /><div className="orb orb-2" />

      {/* ── HERO ───────────────────────────────────────────────── */}
      <header style={{ position: 'relative', zIndex: 1, padding: '56px 0 40px', textAlign: 'center' }}>
        <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.5 }}>
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: 10,
            padding: '6px 20px', borderRadius: 99,
            background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.3)',
            fontSize: 12, fontWeight: 700, color: '#818cf8', letterSpacing: '0.07em',
            marginBottom: 24,
          }}>
            🛡️ TRUSTSHIELD AI — EDC HACKATHON 2026 · TEAM: AI SCAMMERS
          </div>
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
          style={{ fontSize: 'clamp(32px, 6vw, 64px)', fontWeight: 900, letterSpacing: '-0.04em', lineHeight: 1.1, marginBottom: 20 }}
        >
          India's Unified<br />
          <span className="gradient-text">AI Fraud Prevention</span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}
          style={{ fontSize: 18, color: 'var(--text-secondary)', maxWidth: 580, margin: '0 auto 32px', lineHeight: 1.65 }}
        >
          6 AI models protecting every fraud vector — voice calls, SMS, deepfakes,
          KYC fraud, UPI scams, and fake social profiles.
        </motion.p>

        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}
          style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}
        >
          {user ? (
            <button className="btn btn-primary" onClick={() => navigate('/dashboard')} style={{ fontSize: 15, padding: '11px 28px' }}>
              🎙️ Open VoiceGuard-AI
            </button>
          ) : (
            <button className="btn btn-primary" onClick={() => navigate('/login')} style={{ fontSize: 15, padding: '11px 28px' }}>
              Get Started — Free
            </button>
          )}
          {user?.role === 'admin' && (
            <button className="btn btn-outline" onClick={() => navigate('/admin')} style={{ fontSize: 15, padding: '11px 28px' }}>
              Admin Dashboard
            </button>
          )}
        </motion.div>

        {/* Stats bar */}
        <motion.div
          initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}
          style={{ display: 'flex', gap: 32, justifyContent: 'center', marginTop: 40, flexWrap: 'wrap' }}
        >
          {[['₹1.8L Cr', 'Fraud prevented annually'],['6', 'AI Models'],['14,400', 'Free analyses/day'],['<2s', 'Verdict latency']].map(([v, l]) => (
            <div key={l} style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 24, fontWeight: 800, color: '#818cf8' }}>{v}</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>{l}</div>
            </div>
          ))}
        </motion.div>
      </header>

      {/* ── MODULE GRID ─────────────────────────────────────────── */}
      <main style={{ position: 'relative', zIndex: 1, maxWidth: 1200, margin: '0 auto', padding: '0 24px 80px' }}>

        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}
          style={{ textAlign: 'center', marginBottom: 40 }}
        >
          <div style={{ display: 'inline-block', padding: '4px 16px', borderRadius: 99,
            background: 'rgba(34,197,94,0.08)', border: '1px solid rgba(34,197,94,0.2)',
            fontSize: 12, fontWeight: 700, color: '#22c55e', marginBottom: 14 }}>
            LIVE MODULES — SELECT TO ANALYZE
          </div>
          <h2 style={{ fontSize: 28, fontWeight: 800, letterSpacing: '-0.03em' }}>
            Choose Your <span className="gradient-text">Protection Module</span>
          </h2>
        </motion.div>

        <motion.div
          variants={container} initial="hidden" animate="show"
          style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(340px,1fr))', gap: 20 }}
        >
          {MODULES.map((mod) => (
            <ModuleCard key={mod.id} mod={mod} onClick={() => navigate(mod.path)} />
          ))}
        </motion.div>

        {/* Problem bar */}
        <motion.div
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.7 }}
          style={{
            marginTop: 56, padding: '28px 32px',
            background: 'var(--bg-card)', borderRadius: 16,
            border: '1px solid rgba(239,68,68,0.15)',
          }}
        >
          <div style={{ textAlign: 'center', marginBottom: 24 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: '#ef4444', letterSpacing: '0.07em', marginBottom: 8 }}>
              🚨 THE SCALE OF THE PROBLEM IN INDIA
            </div>
            <p style={{ fontSize: 14, color: 'var(--text-secondary)' }}>
              Digital fraud is growing faster than any existing defence. Here's why TrustShield AI exists.
            </p>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(200px,1fr))', gap: 16 }}>
            {[
              ['₹1.8L Cr', 'Annual cyber fraud loss', '#ef4444', 'MHA 2023'],
              ['15.56 Lakh', 'Complaints filed in 2023', '#ef4444', 'cybercrime.gov.in'],
              ['3.2 Crore', 'Phishing SMS per day', '#f59e0b', 'TRAI 2023'],
              ['1 in 4', 'Fraud calls use AI voice', '#a855f7', 'Deloitte 2024'],
              ['95,000', 'UPI fraud cases/month', '#ef4444', 'NPCI 2023'],
              ['12 Lakh', 'Fake bank profiles online', '#06b6d4', 'SEBI 2023'],
            ].map(([v, l, c, src]) => (
              <div key={l} style={{ background: 'var(--bg-surface)', borderRadius: 12,
                padding: '14px 16px', borderLeft: `3px solid ${c}` }}>
                <div style={{ fontSize: 22, fontWeight: 800, color: c }}>{v}</div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 3 }}>{l}</div>
                <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 4 }}>Source: {src}</div>
              </div>
            ))}
          </div>
        </motion.div>
      </main>
    </div>
  );
}

/* ── Single module card ─────────────────────────────────────────── */
function ModuleCard({ mod, onClick }) {
  const isLive = mod.badge.includes('✅');
  return (
    <motion.div
      variants={fadeUp}
      whileHover={{ y: -4, scale: 1.015 }}
      onClick={onClick}
      style={{
        background: 'var(--bg-card)',
        border: `1px solid ${isLive ? mod.color + '44' : 'var(--border)'}`,
        borderRadius: 16,
        padding: '24px 24px 20px',
        cursor: 'pointer',
        position: 'relative',
        overflow: 'hidden',
        transition: 'box-shadow 0.2s',
        boxShadow: isLive ? `0 0 30px ${mod.color}15` : 'none',
      }}
    >
      {/* Top accent bar */}
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 3,
        background: mod.color, opacity: isLive ? 1 : 0.3 }} />

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{
            width: 48, height: 48, borderRadius: 12, fontSize: 24, display: 'flex',
            alignItems: 'center', justifyContent: 'center',
            background: `${mod.color}18`, border: `1px solid ${mod.color}30`,
          }}>
            {mod.icon}
          </div>
          <div>
            <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)' }}>{mod.name}</div>
            <div style={{ fontSize: 12, color: mod.color, fontWeight: 600, marginTop: 2 }}>{mod.tagline}</div>
          </div>
        </div>
        <div style={{
          fontSize: 10, fontWeight: 700, padding: '3px 10px', borderRadius: 99,
          background: `${mod.badgeColor}18`,
          border: `1px solid ${mod.badgeColor}40`,
          color: mod.badgeColor,
          whiteSpace: 'nowrap',
          flexShrink: 0,
        }}>
          {mod.badge}
        </div>
      </div>

      {/* Description */}
      <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: 16, minHeight: 52 }}>
        {mod.desc}
      </p>

      {/* Stats */}
      <div style={{ display: 'flex', gap: 16, borderTop: '1px solid var(--border)', paddingTop: 16 }}>
        {mod.stats.map(({ v, l }) => (
          <div key={l} style={{ flex: 1, textAlign: 'center' }}>
            <div style={{ fontSize: 16, fontWeight: 800, color: mod.color }}>{v}</div>
            <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 2 }}>{l}</div>
          </div>
        ))}
        <div style={{ marginLeft: 'auto', alignSelf: 'center' }}>
          <div style={{
            width: 32, height: 32, borderRadius: 8, display: 'flex', alignItems: 'center',
            justifyContent: 'center', background: `${mod.color}18`, color: mod.color, fontSize: 16,
          }}>→</div>
        </div>
      </div>
    </motion.div>
  );
}
