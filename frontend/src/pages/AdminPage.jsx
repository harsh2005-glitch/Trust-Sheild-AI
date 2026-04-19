import { useState, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import Navbar from '../components/Navbar';
import LiveAlertFeed from '../components/LiveAlertFeed';
import ScamStats from '../components/ScamStats';
import CallHistoryTable from '../components/CallHistoryTable';
import useSocket from '../hooks/useSocket';
import axiosInstance from '../api/axiosInstance';

/* ─── Stat Card ───────────────────────────────────────────── */
function StatCard({ icon, label, value, color = 'var(--accent)', sublabel, animated }) {
  return (
    <motion.div
      className="card"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 300 }}
      style={{ padding: '20px 24px' }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 }}>
            {label}
          </div>
          <motion.div
            key={value}
            initial={animated ? { scale: 1.2, color } : false}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 400 }}
            style={{ fontSize: 32, fontWeight: 800, color, letterSpacing: '-0.02em', lineHeight: 1 }}
          >
            {value}
          </motion.div>
          {sublabel && <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 6 }}>{sublabel}</div>}
        </div>
        <div style={{
          width: 44, height: 44, borderRadius: 12, flexShrink: 0,
          background: `${color}15`, border: `1px solid ${color}30`,
          display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20,
        }}>
          {icon}
        </div>
      </div>
    </motion.div>
  );
}

/* ─── Connection Badge ────────────────────────────────────── */
function ConnectionBadge({ connected }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 8,
      padding: '6px 14px', borderRadius: 99,
      background: connected ? 'rgba(34,197,94,0.1)' : 'rgba(239,68,68,0.1)',
      border: `1px solid ${connected ? 'rgba(34,197,94,0.3)' : 'rgba(239,68,68,0.3)'}`,
      fontSize: 12, fontWeight: 600,
      color: connected ? 'var(--safe)' : 'var(--scam)',
    }}>
      <motion.div
        animate={connected ? { scale: [1, 1.3, 1] } : {}}
        transition={{ duration: 1.5, repeat: Infinity }}
        style={{
          width: 7, height: 7, borderRadius: '50%',
          background: connected ? 'var(--safe)' : 'var(--scam)',
          boxShadow: connected ? '0 0 6px var(--safe)' : 'none',
        }}
      />
      {connected ? 'LIVE — Connected' : 'Disconnected'}
    </div>
  );
}

/* ─── Main Component ──────────────────────────────────────── */
export default function AdminPage() {
  const [activeTab, setActiveTab] = useState('live');

  // Live socket state
  const [liveAlerts, setLiveAlerts] = useState([]);
  const [sessionScamCount, setSessionScamCount] = useState(0);
  const [sessionTotalCount, setSessionTotalCount] = useState(0);
  const [lastAlertTime, setLastAlertTime] = useState(null);

  // API state
  const [stats, setStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(false);

  // History state
  const [calls, setCalls] = useState([]);
  const [historyMeta, setHistoryMeta] = useState({ total: 0, page: 1, pages: 1 });
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyFilter, setHistoryFilter] = useState('all');
  const [historyPage, setHistoryPage] = useState(1);
  const [historySearch, setHistorySearch] = useState('');

  /* ── Fetch stats ─────────────────────────────────────────── */
  const fetchStats = useCallback(async () => {
    setStatsLoading(true);
    try {
      const { data } = await axiosInstance.get('/calls/stats');
      setStats(data);
    } catch (err) {
      console.error('Stats fetch failed:', err.message);
    } finally {
      setStatsLoading(false);
    }
  }, []);

  /* ── Fetch history ───────────────────────────────────────── */
  const fetchHistory = useCallback(async (page = 1, filter = 'all', search = '') => {
    setHistoryLoading(true);
    try {
      const { data } = await axiosInstance.get('/calls/history', {
        params: { page, limit: 15, filter, search },
      });
      setCalls(data.calls);
      setHistoryMeta({ total: data.total, page: data.page, pages: data.pages });
    } catch (err) {
      console.error('History fetch failed:', err.message);
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  /* ── On mount — fetch stats ──────────────────────────────── */
  useEffect(() => { fetchStats(); }, [fetchStats]);

  /* ── Re-fetch history when tab/filter/page/search changes ── */
  useEffect(() => {
    if (activeTab === 'history') {
      fetchHistory(historyPage, historyFilter, historySearch);
    }
  }, [activeTab, historyPage, historyFilter, historySearch, fetchHistory]);

  /* ── Re-fetch stats when analytics tab opens ─────────────── */
  useEffect(() => {
    if (activeTab === 'analytics') fetchStats();
  }, [activeTab, fetchStats]);

  /* ── Socket handlers ─────────────────────────────────────── */
  const handleScamAlert = useCallback((data) => {
    setLiveAlerts((prev) => [data, ...prev]);
    setSessionScamCount((n) => n + 1);
    setSessionTotalCount((n) => n + 1);
    setLastAlertTime(new Date());
    // Bump db stats
    setStats((prev) => prev ? {
      ...prev,
      overview: {
        ...prev.overview,
        scamCount: (prev.overview.scamCount || 0) + 1,
        totalCalls: (prev.overview.totalCalls || 0) + 1,
      }
    } : prev);

    toast.error(`🚨 ${data.agentName || 'Agent'} · ${data.reason}`, {
      duration: 8000,
      style: { background: '#1a0a0a', border: '1px solid var(--scam)', color: '#fff', maxWidth: 420 },
    });
  }, []);

  const handleAnalysisResult = useCallback((data) => {
    if (!data.isScam) {
      setSessionTotalCount((n) => n + 1);
      setStats((prev) => prev ? {
        ...prev,
        overview: {
          ...prev.overview,
          legitimateCount: (prev.overview.legitimateCount || 0) + 1,
          totalCalls: (prev.overview.totalCalls || 0) + 1,
        }
      } : prev);
    }
  }, []);

  const handleConnect = useCallback(() => {
    toast.success('Supervisor channel connected', {
      duration: 2000,
      style: { background: '#0a1a0e', border: '1px solid var(--safe)', color: '#fff' },
    });
  }, []);

  const { connected } = useSocket({
    onScamAlert: handleScamAlert,
    onAnalysisResult: handleAnalysisResult,
    onConnect: handleConnect,
  });

  /* ── Computed values ─────────────────────────────────────── */
  const dbTotal = stats?.overview?.totalCalls ?? 0;
  const dbScam  = stats?.overview?.scamCount  ?? 0;
  const dbRate  = dbTotal > 0 ? Math.round((dbScam / dbTotal) * 100) : 0;
  const sessionRate = sessionTotalCount > 0
    ? Math.round((sessionScamCount / sessionTotalCount) * 100) : 0;

  const TABS = [
    { key: 'live',      label: '📡 Live Monitor', badge: liveAlerts.length || null },
    { key: 'analytics', label: '📊 Analytics' },
    { key: 'history',   label: '📋 Call History' },
  ];

  return (
    <div className="page-layout">
      <div className="orb orb-1" style={{ background: 'rgba(239,68,68,0.1)' }} />
      <div className="orb orb-2" />

      <Navbar />

      <main className="page-content" style={{ position: 'relative', zIndex: 1 }}>
        {/* Header */}
        <div className="anim-fadeIn" style={{ marginBottom: 24 }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
            <div>
              <h1 style={{ fontSize: 26, fontWeight: 800, letterSpacing: '-0.03em', marginBottom: 6 }}>
                Supervisor <span style={{ background: 'linear-gradient(135deg,#ef4444,#f97316)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>Command Center</span>
              </h1>
              <p style={{ fontSize: 14, color: 'var(--text-secondary)' }}>
                Real-time monitoring · AI analytics · Full call history
              </p>
            </div>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              <ConnectionBadge connected={connected} />
              <button onClick={fetchStats} className="btn btn-ghost btn-sm" title="Refresh stats">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>
                </svg>
                Refresh
              </button>
            </div>
          </div>
        </div>

        {/* Stats Grid — always visible */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 14, marginBottom: 24 }}>
          <StatCard icon="🚨" label="Scams (DB Total)" value={dbScam}
            color="var(--scam)" sublabel={lastAlertTime ? `Last: ${lastAlertTime.toLocaleTimeString()}` : 'No alerts yet'} animated />
          <StatCard icon="📞" label="Total Calls (DB)" value={dbTotal}
            color="var(--accent)" sublabel="All time" animated />
          <StatCard icon="📊" label="Scam Rate (DB)" value={`${dbRate}%`}
            color={dbRate > 50 ? 'var(--scam)' : dbRate > 20 ? 'var(--warning)' : 'var(--safe)'}
            sublabel="All time" animated />
          <StatCard icon="⚡" label="Session Alerts" value={sessionScamCount}
            color="var(--warning)" sublabel={`${sessionRate}% this session`} animated />
        </div>

        {/* Tab Navigation */}
        <div className="tabs" style={{ marginBottom: 20 }}>
          {TABS.map(({ key, label, badge }) => (
            <button
              key={key}
              className={`tab ${activeTab === key ? 'active' : ''}`}
              onClick={() => setActiveTab(key)}
              id={`admin-tab-${key}`}
              style={{ position: 'relative', gap: 8 }}
            >
              {label}
              {badge ? (
                <span style={{
                  background: 'var(--scam)', color: '#fff', borderRadius: 99,
                  fontSize: 10, fontWeight: 700, padding: '1px 7px', lineHeight: '18px',
                }}>
                  {badge}
                </span>
              ) : null}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <AnimatePresence mode="wait">
          {/* ── LIVE MONITOR ──────────────────────────────────── */}
          {activeTab === 'live' && (
            <motion.div key="live"
              initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 20, alignItems: 'start' }}>
                {/* Feed */}
                <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                  <div style={{
                    padding: '18px 24px', borderBottom: '1px solid var(--border)',
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    background: 'rgba(239,68,68,0.04)',
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <motion.div animate={liveAlerts.length > 0 ? { scale: [1, 1.2, 1] } : {}} transition={{ duration: 1, repeat: Infinity }} style={{ fontSize: 16 }}>🚨</motion.div>
                      <div>
                        <div style={{ fontSize: 15, fontWeight: 700 }}>Live Scam Alert Feed</div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 1 }}>{liveAlerts.length} alert{liveAlerts.length !== 1 ? 's' : ''} this session</div>
                      </div>
                    </div>
                    {liveAlerts.length > 0 && (
                      <button onClick={() => { setLiveAlerts([]); toast('Alert feed cleared', { icon: '🗑️' }); }}
                        className="btn btn-ghost btn-sm">Clear</button>
                    )}
                  </div>
                  <div style={{ padding: '16px 20px', maxHeight: 500, overflowY: 'auto' }}>
                    <LiveAlertFeed alerts={liveAlerts} />
                  </div>
                </div>

                {/* Right info panel */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16, position: 'sticky', top: 88 }}>
                  <div className="card" style={{ padding: 20 }}>
                    <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}><span>⚡</span> Real-Time Pipeline</h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                      {[
                        { step: '1', label: 'Agent speaks / types transcript', icon: '🎙️' },
                        { step: '2', label: 'Backend sends to Gemini AI', icon: '🤖' },
                        { step: '3', label: 'Gemini returns JSON verdict', icon: '📊' },
                        { step: '4', label: 'Scam → Socket.IO emits here', icon: '⚡' },
                        { step: '5', label: 'Alert appears in this feed', icon: '🚨' },
                      ].map(({ step, label, icon }) => (
                        <div key={step} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <div style={{ width: 24, height: 24, borderRadius: '50%', flexShrink: 0, background: 'rgba(99,102,241,0.15)', border: '1px solid rgba(99,102,241,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, color: 'var(--accent)' }}>{step}</div>
                          <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{icon} {label}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                  <AnimatePresence>
                    {liveAlerts[0] && (
                      <motion.div key={liveAlerts[0]._id} className="card" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
                        style={{ padding: 20, border: '1px solid rgba(239,68,68,0.3)', background: 'linear-gradient(135deg,rgba(239,68,68,0.06),rgba(0,0,0,0.2))' }}>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 10, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Latest Threat</div>
                        <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--scam)', marginBottom: 6 }}>{liveAlerts[0].confidenceScore}% Confidence</div>
                        <div style={{ fontSize: 13, color: 'var(--text-secondary)', fontStyle: 'italic', marginBottom: 8 }}>"{liveAlerts[0].reason}"</div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>👤 {liveAlerts[0].agentName} · {new Date(liveAlerts[0].analyzedAt).toLocaleTimeString()}</div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </motion.div>
          )}

          {/* ── ANALYTICS ─────────────────────────────────────── */}
          {activeTab === 'analytics' && (
            <motion.div key="analytics"
              initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              {statsLoading ? (
                <div style={{ display: 'flex', justifyContent: 'center', padding: '80px 0' }}>
                  <div className="spinner" style={{ width: 36, height: 36, borderWidth: 3 }} />
                </div>
              ) : (
                <ScamStats
                  overview={stats?.overview || {}}
                  trend={stats?.trend || []}
                  topAgents={stats?.topAgents || []}
                />
              )}
            </motion.div>
          )}

          {/* ── HISTORY ───────────────────────────────────────── */}
          {activeTab === 'history' && (
            <motion.div key="history"
              initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              <div className="card" style={{ padding: '20px 24px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
                  <div>
                    <h3 style={{ fontSize: 15, fontWeight: 700 }}>Full Call Log</h3>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>Click any row to expand transcript & reason</div>
                  </div>
                  <button onClick={() => fetchHistory(historyPage, historyFilter, historySearch)} className="btn btn-ghost btn-sm">
                    ↻ Refresh
                  </button>
                </div>
                <CallHistoryTable
                  calls={calls}
                  total={historyMeta.total}
                  page={historyMeta.page}
                  pages={historyMeta.pages}
                  loading={historyLoading}
                  filter={historyFilter}
                  onFilterChange={(f) => { setHistoryFilter(f); setHistoryPage(1); }}
                  onPageChange={(p) => setHistoryPage(p)}
                  onSearchChange={(s) => { setHistorySearch(s); setHistoryPage(1); }}
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
