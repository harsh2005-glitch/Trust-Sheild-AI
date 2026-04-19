import { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';

export default function ConfidenceMeter({ score = 0, isScam = null }) {
  const prevScore = useRef(0);

  const size = 180;
  const strokeWidth = 14;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clampedScore = Math.max(0, Math.min(100, score));
  const progress = (clampedScore / 100) * circumference;
  const dashOffset = circumference - progress;

  // Color based on scam status and score
  const getColor = () => {
    if (isScam === null) return 'var(--accent)';
    if (isScam) return 'var(--scam)';
    return 'var(--safe)';
  };

  const getGlow = () => {
    if (isScam === null) return 'rgba(99,102,241,0.5)';
    if (isScam) return 'rgba(239,68,68,0.6)';
    return 'rgba(34,197,94,0.5)';
  };

  const getLabel = () => {
    if (isScam === null) return 'Awaiting Analysis';
    if (clampedScore >= 80) return isScam ? 'High Risk' : 'Very Safe';
    if (clampedScore >= 50) return isScam ? 'Medium Risk' : 'Likely Safe';
    return isScam ? 'Low Risk' : 'Uncertain';
  };

  const color = getColor();
  const glowColor = getGlow();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
      <div style={{ position: 'relative', width: size, height: size }}>
        <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
          {/* Background track */}
          <circle
            cx={size / 2} cy={size / 2} r={radius}
            fill="none"
            stroke="rgba(255,255,255,0.06)"
            strokeWidth={strokeWidth}
          />
          {/* Animated progress arc */}
          <motion.circle
            cx={size / 2} cy={size / 2} r={radius}
            fill="none"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: dashOffset }}
            transition={{ duration: 1.2, ease: 'easeOut' }}
            style={{ filter: `drop-shadow(0 0 8px ${glowColor})` }}
          />
        </svg>

        {/* Center content */}
        <div style={{
          position: 'absolute', inset: 0,
          display: 'flex', flexDirection: 'column',
          alignItems: 'center', justifyContent: 'center',
        }}>
          <motion.div
            key={clampedScore}
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 400 }}
            style={{
              fontSize: 40, fontWeight: 800, lineHeight: 1,
              color, textShadow: `0 0 20px ${glowColor}`,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {clampedScore}
          </motion.div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4, letterSpacing: '0.1em', textTransform: 'uppercase' }}>
            / 100
          </div>
        </div>
      </div>

      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: 13, fontWeight: 600, color }}>{getLabel()}</div>
        <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>AI Confidence Score</div>
      </div>
    </div>
  );
}
