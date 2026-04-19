import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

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
const ChevronLeft = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="15 18 9 12 15 6"/>
  </svg>
);
const ChevronRight = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="9 18 15 12 9 6"/>
  </svg>
);

export default function CallHistoryTable({
  calls = [],
  total = 0,
  page = 1,
  pages = 1,
  loading = false,
  filter,
  onFilterChange,
  onPageChange,
  onSearchChange,
}) {
  const [expandedId, setExpandedId] = useState(null);
  const [localSearch, setLocalSearch] = useState('');

  const handleSearch = (e) => {
    const val = e.target.value;
    setLocalSearch(val);
    // Debounce: 400ms
    clearTimeout(window._searchTimer);
    window._searchTimer = setTimeout(() => onSearchChange?.(val), 400);
  };

  const FILTERS = [
    { key: 'all', label: 'All Calls' },
    { key: 'scam', label: '🔴 Scam Only' },
    { key: 'legitimate', label: '🟢 Legitimate' },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Toolbar */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        {/* Search */}
        <div style={{ flex: 1, minWidth: 220, position: 'relative' }}>
          <svg
            width="14" height="14" viewBox="0 0 24 24" fill="none"
            stroke="var(--text-muted)" strokeWidth="2" strokeLinecap="round"
            style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}
          >
            <circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/>
          </svg>
          <input
            className="input-field"
            value={localSearch}
            onChange={handleSearch}
            placeholder="Search transcript, reason, agent..."
            style={{ paddingLeft: 36, height: 38, fontSize: 13 }}
          />
        </div>

        {/* Filter tabs */}
        <div className="tabs" style={{ padding: 3, gap: 3 }}>
          {FILTERS.map(({ key, label }) => (
            <button
              key={key}
              className={`tab ${filter === key ? 'active' : ''}`}
              onClick={() => onFilterChange?.(key)}
              style={{ padding: '5px 14px', fontSize: 12 }}
            >
              {label}
            </button>
          ))}
        </div>

        <div style={{ fontSize: 12, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
          {total} total
        </div>
      </div>

      {/* Table */}
      <div style={{ overflowX: 'auto', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
          <thead>
            <tr style={{ background: 'var(--bg-elevated)', borderBottom: '1px solid var(--border)' }}>
              {['Time', 'Agent', 'Src', 'Transcript Snippet', 'Verdict', 'Conf.'].map((h) => (
                <th key={h} style={{
                  padding: '12px 16px', textAlign: 'left',
                  fontWeight: 600, fontSize: 11, letterSpacing: '0.06em',
                  color: 'var(--text-muted)', textTransform: 'uppercase', whiteSpace: 'nowrap',
                }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', padding: '48px 0', color: 'var(--text-muted)' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
                    <div className="spinner" style={{ width: 28, height: 28, borderWidth: 3 }} />
                    Loading call history...
                  </div>
                </td>
              </tr>
            ) : calls.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', padding: '48px 0', color: 'var(--text-muted)' }}>
                  <div style={{ fontSize: 32, marginBottom: 8 }}>📋</div>
                  No calls match your filter
                </td>
              </tr>
            ) : (
              calls.map((call, i) => {
                const isScam = call.isScam;
                const isExpanded = expandedId === call._id;
                return (
                  <AnimatePresence key={call._id}>
                    <motion.tr
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: i * 0.03 }}
                      onClick={() => setExpandedId(isExpanded ? null : call._id)}
                      style={{
                        borderBottom: '1px solid var(--border)',
                        cursor: 'pointer',
                        background: isExpanded ? 'rgba(99,102,241,0.04)' : 'transparent',
                        borderLeft: `3px solid ${isScam ? 'var(--scam)' : 'var(--safe)'}`,
                        transition: 'background 0.15s',
                      }}
                      onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(255,255,255,0.02)'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.background = isExpanded ? 'rgba(99,102,241,0.04)' : 'transparent'; }}
                    >
                      {/* Time */}
                      <td style={{ padding: '12px 16px', color: 'var(--text-muted)', whiteSpace: 'nowrap', fontFamily: 'var(--font-mono)', fontSize: 12 }}>
                        {new Date(call.analyzedAt).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </td>
                      {/* Agent */}
                      <td style={{ padding: '12px 16px', color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>
                        {call.agentName || call.agentId?.name || '—'}
                      </td>
                      {/* Source */}
                      <td style={{ padding: '12px 16px' }}>
                        <div style={{ color: 'var(--text-muted)' }}>
                          {call.inputSource === 'microphone' ? <MicIcon /> : <PenIcon />}
                        </div>
                      </td>
                      {/* Transcript snippet */}
                      <td style={{ padding: '12px 16px', maxWidth: 260 }}>
                        <div style={{ color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: isExpanded ? 'normal' : 'nowrap' }}>
                          {call.analyzedChunk || '—'}
                        </div>
                        {isExpanded && call.reason && (
                          <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            style={{ marginTop: 6, fontSize: 12, color: isScam ? 'var(--scam)' : 'var(--safe)', fontStyle: 'italic' }}
                          >
                            Reason: "{call.reason}"
                          </motion.div>
                        )}
                      </td>
                      {/* Verdict */}
                      <td style={{ padding: '12px 16px', whiteSpace: 'nowrap' }}>
                        <span className={`badge ${isScam ? 'badge-scam' : 'badge-safe'}`}>
                          {isScam ? '🚨 Scam' : '✅ Safe'}
                        </span>
                      </td>
                      {/* Confidence */}
                      <td style={{ padding: '12px 16px', fontWeight: 700, color: isScam ? 'var(--scam)' : 'var(--safe)', whiteSpace: 'nowrap' }}>
                        {call.confidenceScore}%
                      </td>
                    </motion.tr>
                  </AnimatePresence>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {pages > 1 && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => onPageChange?.(page - 1)}
            disabled={page <= 1}
            style={{ display: 'flex', alignItems: 'center', gap: 4 }}
          >
            <ChevronLeft /> Prev
          </button>
          <div style={{ fontSize: 13, color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>
            {page} / {pages}
          </div>
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => onPageChange?.(page + 1)}
            disabled={page >= pages}
            style={{ display: 'flex', alignItems: 'center', gap: 4 }}
          >
            Next <ChevronRight />
          </button>
        </div>
      )}
    </div>
  );
}
