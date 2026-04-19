import { useState } from 'react';
import { motion } from 'framer-motion';

const SAMPLES = [
  {
    label: '🔴 Classic OTP Scam',
    text: 'Sir this is RBI calling. Your credit card is showing illegal transactions. Quickly verify the 6-digit OTP sent to your phone so I can block it or you will go to jail.',
  },
  {
    label: '🔴 Account Block Threat',
    text: 'Your account has been flagged for suspicious activity. To avoid permanent blocking, share your PIN and password immediately. This is your last warning.',
  },
  {
    label: '🟢 Legitimate Inquiry',
    text: 'Hello, I would like to know my account balance and the last three transactions on my savings account please.',
  },
  {
    label: '🔴 Link Clicking Urgency',
    text: 'We have detected a login from an unknown device. Please click the link we have sent to verify your identity within 5 minutes or your account will be suspended.',
  },
];

export default function ManualInput({ onAnalyze, isLoading }) {
  const [transcript, setTranscript] = useState('');

  const handleSample = (sampleText) => {
    setTranscript(sampleText);
  };

  const handleSubmit = () => {
    if (transcript.trim().length >= 10) {
      onAnalyze(transcript.trim());
    }
  };

  const charCount = transcript.trim().length;
  const isValid = charCount >= 10;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Sample Buttons */}
      <div>
        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 8, fontWeight: 500, letterSpacing: '0.05em', textTransform: 'uppercase' }}>
          Load Sample
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {SAMPLES.map((s) => (
            <button
              key={s.label}
              onClick={() => handleSample(s.text)}
              className="btn btn-ghost btn-sm"
              style={{ fontSize: 12 }}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* Textarea */}
      <div className="input-group">
        <label className="input-label">Call Transcript</label>
        <textarea
          className="input-field"
          value={transcript}
          onChange={(e) => setTranscript(e.target.value)}
          placeholder="Paste or type the call transcript here...&#10;&#10;Example: &quot;Sir this is RBI calling. Verify your OTP immediately...&quot;"
          style={{ minHeight: 160 }}
          id="manual-transcript-input"
        />
        <div style={{
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          fontSize: 12, color: charCount < 10 ? 'var(--warning)' : 'var(--text-muted)',
        }}>
          <span>{charCount < 10 ? `${10 - charCount} more characters needed` : `${charCount} characters`}</span>
          {transcript && (
            <button
              onClick={() => setTranscript('')}
              style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: 12, fontFamily: 'Inter' }}
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Analyze Button */}
      <motion.button
        className="btn btn-primary btn-lg btn-full"
        onClick={handleSubmit}
        disabled={!isValid || isLoading}
        whileTap={{ scale: 0.98 }}
        id="analyze-btn"
      >
        {isLoading ? (
          <>
            <div className="spinner" style={{ borderTopColor: '#fff' }} />
            Analyzing with Gemini AI...
          </>
        ) : (
          <>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8"/>
              <path d="M21 21l-4.35-4.35"/>
            </svg>
            Analyze Transcript
          </>
        )}
      </motion.button>
    </div>
  );
}
