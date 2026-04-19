import { motion, AnimatePresence } from 'framer-motion';

const ScamIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
    <line x1="12" y1="9" x2="12" y2="13"/>
    <line x1="12" y1="17" x2="12.01" y2="17"/>
  </svg>
);

const AgentIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
    <circle cx="12" cy="7" r="4"/>
  </svg>
);

const MicIcon = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/>
    <path d="M19 10v2a7 7 0 0 1-14 0v-2"/>
  </svg>
);

const PenIcon = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>
  </svg>
);

function AlertCard({ alert, index }) {
  const timeString = new Date(alert.analyzedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: 60, scale: 0.95 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      exit={{ opacity: 0, x: -30, scale: 0.9 }}
      transition={{ type: 'spring', stiffness: 380, damping: 28, delay: index === 0 ? 0 : 0 }}
      style={{
        background: 'linear-gradient(135deg, rgba(239,68,68,0.12), rgba(0,0,0,0.2))',
        border: '1px solid rgba(239,68,68,0.35)',
        borderRadius: 'var(--radius-md)',
        padding: '14px 16px',
        display: 'flex',
        gap: 14,
        alignItems: 'flex-start',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Scam pulse glow */}
      <motion.div
        animate={{ opacity: [0.15, 0.05, 0.15] }}
        transition={{ duration: 2, repeat: Infinity }}
        style={{
          position: 'absolute', inset: 0, pointerEvents: 'none',
          background: 'radial-gradient(circle at 0% 50%, rgba(239,68,68,0.2), transparent 60%)',
        }}
      />

      {/* Icon */}
      <div style={{
        flexShrink: 0, width: 36, height: 36, borderRadius: 'var(--radius-sm)',
        background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.3)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        color: 'var(--scam)', filter: 'drop-shadow(0 0 4px var(--scam))',
      }}>
        <ScamIcon />
      </div>

      {/* Content */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
          <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--scam)', letterSpacing: '-0.01em' }}>
            🚨 SCAM DETECTED
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
            {timeString}
          </div>
        </div>

        <div style={{ fontSize: 13, color: 'var(--text-primary)', marginBottom: 8, fontStyle: 'italic' }}>
          "{alert.reason}"
        </div>

        {/* Meta row */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          {/* Agent */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color: 'var(--text-secondary)' }}>
            <AgentIcon />
            {alert.agentName || 'Unknown Agent'}
          </div>

          {/* Source */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color: 'var(--text-muted)' }}>
            {alert.inputSource === 'microphone' ? <MicIcon /> : <PenIcon />}
            {alert.inputSource === 'microphone' ? 'Live Mic' : 'Manual'}
          </div>

          {/* Confidence */}
          <div style={{
            marginLeft: 'auto',
            fontSize: 18, fontWeight: 800,
            color: 'var(--scam)', fontVariantNumeric: 'tabular-nums',
            textShadow: '0 0 12px rgba(239,68,68,0.6)',
          }}>
            {alert.confidenceScore}%
          </div>
        </div>
      </div>
    </motion.div>
  );
}

export default function LiveAlertFeed({ alerts = [], maxVisible = 20 }) {
  const visible = alerts.slice(0, maxVisible);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <AnimatePresence mode="popLayout">
        {visible.length === 0 ? (
          <motion.div
            key="empty"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={{
              textAlign: 'center', padding: '48px 0',
              color: 'var(--text-muted)', fontSize: 14,
            }}
          >
            <div style={{ fontSize: 40, marginBottom: 12 }}>🛡️</div>
            <div style={{ fontWeight: 600, marginBottom: 4, color: 'var(--safe)' }}>All Clear</div>
            <div>No scam alerts detected this session</div>
          </motion.div>
        ) : (
          visible.map((alert, i) => (
            <AlertCard key={alert._id || `${alert.agentId}-${alert.analyzedAt}`} alert={alert} index={i} />
          ))
        )}
      </AnimatePresence>
    </div>
  );
}
