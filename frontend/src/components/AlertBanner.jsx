import { motion, AnimatePresence } from 'framer-motion';

const ScamIcon = () => (
  <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
    <line x1="12" y1="9" x2="12" y2="13"/>
    <line x1="12" y1="17" x2="12.01" y2="17"/>
  </svg>
);

const SafeIcon = () => (
  <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
    <polyline points="9 12 11 14 15 10"/>
  </svg>
);

export default function AlertBanner({ result, visible }) {
  if (!result) return null;

  const isScam = result.isScam;
  const color = isScam ? 'var(--scam)' : 'var(--safe)';
  const dimColor = isScam ? 'var(--scam-dim)' : 'var(--safe-dim)';
  const glowColor = isScam ? 'var(--scam-glow)' : 'var(--safe-glow)';
  const label = isScam ? '⚠ SCAM DETECTED' : '✓ CALL LEGITIMATE';

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key={result._id || 'alert'}
          initial={{ opacity: 0, scale: 0.95, y: -10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: -10 }}
          transition={{ type: 'spring', stiffness: 400, damping: 28 }}
          style={{
            background: `linear-gradient(135deg, ${dimColor}, rgba(0,0,0,0.3))`,
            border: `1.5px solid ${color}`,
            borderRadius: 'var(--radius-xl)',
            padding: '28px 32px',
            display: 'flex',
            alignItems: 'center',
            gap: 28,
            boxShadow: `0 0 40px ${glowColor}, 0 8px 32px rgba(0,0,0,0.4)`,
            position: 'relative',
            overflow: 'hidden',
            animation: isScam ? 'alertFlash 2s ease-in-out 3' : 'none',
          }}
        >
          {/* Animated background pulse */}
          <motion.div
            animate={{ scale: [1, 1.4, 1], opacity: [0.15, 0.05, 0.15] }}
            transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
            style={{
              position: 'absolute',
              inset: 0,
              background: `radial-gradient(circle at 50% 50%, ${color}, transparent 70%)`,
              pointerEvents: 'none',
            }}
          />

          {/* Icon */}
          <motion.div
            animate={isScam ? { rotate: [-3, 3, -3] } : { scale: [1, 1.05, 1] }}
            transition={{ duration: 0.5, repeat: isScam ? 6 : 3, ease: 'easeInOut' }}
            style={{ color, flexShrink: 0, filter: `drop-shadow(0 0 8px ${color})` }}
          >
            {isScam ? <ScamIcon /> : <SafeIcon />}
          </motion.div>

          {/* Content */}
          <div style={{ flex: 1, zIndex: 1 }}>
            <div style={{
              fontSize: 22, fontWeight: 800,
              color, letterSpacing: '-0.01em',
              textShadow: `0 0 20px ${color}`,
              marginBottom: 6,
            }}>
              {label}
            </div>
            <div style={{
              fontSize: 15, color: 'var(--text-secondary)', lineHeight: 1.5,
              fontStyle: 'italic',
            }}>
              "{result.reason}"
            </div>
            <div style={{ marginTop: 8, fontSize: 12, color: 'var(--text-muted)' }}>
              Analyzed at {new Date(result.analyzedAt).toLocaleTimeString()} · Source: {result.inputSource}
            </div>
          </div>

          {/* Confidence Badge */}
          <div style={{
            flexShrink: 0, zIndex: 1, textAlign: 'center',
            background: 'rgba(0,0,0,0.3)', borderRadius: 'var(--radius-md)',
            padding: '12px 20px', border: `1px solid ${color}30`,
          }}>
            <div style={{
              fontSize: 36, fontWeight: 800,
              color, fontVariantNumeric: 'tabular-nums',
              lineHeight: 1, textShadow: `0 0 16px ${color}`,
            }}>
              {result.confidenceScore}
            </div>
            <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 4, letterSpacing: '0.1em', textTransform: 'uppercase' }}>
              Confidence
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
