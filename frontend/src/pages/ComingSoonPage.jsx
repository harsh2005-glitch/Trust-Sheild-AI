import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import Navbar from '../components/Navbar';

/**
 * Generic "Coming Soon" page used for DeepFake Shield, KYC-Protect,
 * PayShield-AI, and SocialGuard-AI.
 *
 * Props passed via moduleConfig object defined in App.jsx / routes.
 */
export default function ComingSoonPage({ icon, name, tagline, color, features, module }) {
  const navigate = useNavigate();
  return (
    <div className="page-layout">
      <div className="orb orb-1" /><div className="orb orb-2" />
      <Navbar />

      <main className="page-content" style={{ position: 'relative', zIndex: 1, maxWidth: 800, margin: '0 auto' }}>
        {/* Back */}
        <button onClick={() => navigate('/')} style={{
          background: 'none', border: 'none', color: 'var(--text-muted)',
          cursor: 'pointer', fontSize: 13, padding: 0, fontFamily: 'inherit', marginBottom: 28,
        }}>← Back to Home</button>

        <motion.div
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
          className="card" style={{ padding: '48px 40px', textAlign: 'center',
            border: `1px solid ${color}30`, boxShadow: `0 0 40px ${color}10` }}
        >
          {/* Badge */}
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '5px 16px',
            borderRadius: 99, background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.3)',
            fontSize: 11, fontWeight: 700, color: '#818cf8', letterSpacing: '0.07em', marginBottom: 24 }}>
            MODULE {module} · COMING SOON
          </div>

          {/* Icon */}
          <div style={{ fontSize: 72, marginBottom: 20, filter: `drop-shadow(0 0 20px ${color}60)` }}>
            {icon}
          </div>

          <h1 style={{ fontSize: 36, fontWeight: 900, marginBottom: 10, letterSpacing: '-0.03em' }}>
            <span style={{ color }}>{name}</span>
          </h1>
          <p style={{ fontSize: 16, color: 'var(--text-secondary)', marginBottom: 36, lineHeight: 1.6 }}>
            {tagline}
          </p>

          {/* Progress timeline */}
          <div style={{ maxWidth: 500, margin: '0 auto 40px', textAlign: 'left' }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)',
              letterSpacing: '0.07em', marginBottom: 16 }}>PLANNED FEATURES</div>
            {features.map((f, i) => (
              <motion.div
                key={f}
                initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.1 }}
                style={{ display: 'flex', alignItems: 'center', gap: 12,
                  padding: '10px 14px', marginBottom: 8,
                  background: 'var(--bg-surface)', borderRadius: 10,
                  border: '1px solid var(--border)' }}
              >
                <div style={{ width: 8, height: 8, borderRadius: '50%', background: color, flexShrink: 0 }} />
                <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{f}</span>
              </motion.div>
            ))}
          </div>

          {/* MVP timeline */}
          <div style={{
            padding: '16px 20px', borderRadius: 12,
            background: `${color}10`, border: `1px solid ${color}25`, marginBottom: 28,
          }}>
            <div style={{ fontSize: 13, fontWeight: 600, color }}>
              🚀 Estimated Build Time: 2-3 weeks
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
              This module is in active development. VoiceGuard-AI & TextScan-AI are live now.
            </div>
          </div>

          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
            <button className="btn btn-primary" onClick={() => navigate('/dashboard')} style={{ fontSize: 14, padding: '10px 22px' }}>
              🎙️ Try VoiceGuard-AI (LIVE)
            </button>
            <button className="btn btn-outline" onClick={() => navigate('/textscan')} style={{ fontSize: 14, padding: '10px 22px' }}>
              📱 Try TextScan-AI (LIVE)
            </button>
          </div>
        </motion.div>
      </main>
    </div>
  );
}
