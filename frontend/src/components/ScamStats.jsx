import {
  PieChart, Pie, Cell,
  LineChart, Line,
  BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip,
  Legend, ResponsiveContainer,
} from 'recharts';

/* ── Custom dark tooltip ──────────────────────────────────── */
const DarkTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: '#1a2234', border: '1px solid rgba(255,255,255,0.1)',
      borderRadius: 10, padding: '10px 14px', fontSize: 13,
    }}>
      {label && <div style={{ color: 'var(--text-muted)', marginBottom: 6, fontSize: 12 }}>{label}</div>}
      {payload.map((p, i) => (
        <div key={i} style={{ color: p.color || 'var(--text-primary)', fontWeight: 600 }}>
          {p.name}: {p.value}
        </div>
      ))}
    </div>
  );
};

/* ── Custom Pie Label ─────────────────────────────────────── */
const renderPieLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent, name }) => {
  if (percent < 0.05) return null;
  const RADIAN = Math.PI / 180;
  const r = innerRadius + (outerRadius - innerRadius) * 0.5;
  const x = cx + r * Math.cos(-midAngle * RADIAN);
  const y = cy + r * Math.sin(-midAngle * RADIAN);
  return (
    <text x={x} y={y} fill="#fff" textAnchor="middle" dominantBaseline="central"
      fontSize={12} fontWeight={700}>
      {`${(percent * 100).toFixed(0)}%`}
    </text>
  );
};

const PIE_COLORS = ['#ef4444', '#22c55e'];
const TICK_STYLE = { fill: '#4b5770', fontSize: 11 };

/* ── Section wrapper ──────────────────────────────────────── */
function ChartCard({ title, subtitle, children, minHeight = 260 }) {
  return (
    <div className="card" style={{ padding: '20px 24px' }}>
      <div style={{ marginBottom: 20 }}>
        <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 3 }}>{title}</div>
        {subtitle && <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{subtitle}</div>}
      </div>
      <div style={{ minHeight }}>{children}</div>
    </div>
  );
}

/* ── MAIN COMPONENT ───────────────────────────────────────── */
export default function ScamStats({ overview = {}, trend = [], topAgents = [] }) {
  const { scamCount = 0, legitimateCount = 0, totalCalls = 0, avgScamConfidence = 0 } = overview;

  // Pie data
  const pieData = [
    { name: 'Scam', value: scamCount },
    { name: 'Legitimate', value: legitimateCount },
  ].filter((d) => d.value > 0);

  // If no data yet, show placeholder slices
  const effectivePieData = pieData.length > 0
    ? pieData
    : [{ name: 'No data', value: 1 }];
  const effectivePieColors = pieData.length > 0 ? PIE_COLORS : ['#1e2a3a'];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Top row: Pie + Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        {/* Donut Chart */}
        <ChartCard title="Scam Ratio" subtitle="All analyses this session" minHeight={220}>
          {totalCalls === 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: 220, color: 'var(--text-muted)', fontSize: 13 }}>
              <div style={{ fontSize: 32, marginBottom: 8 }}>📊</div>
              No data yet
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie
                  data={effectivePieData}
                  cx="50%" cy="50%"
                  innerRadius={62} outerRadius={88}
                  dataKey="value"
                  labelLine={false}
                  label={renderPieLabel}
                  strokeWidth={2}
                  stroke="rgba(0,0,0,0.4)"
                >
                  {effectivePieData.map((_, i) => (
                    <Cell key={i} fill={effectivePieColors[i % effectivePieColors.length]} />
                  ))}
                </Pie>
                <Tooltip content={<DarkTooltip />} />
                <Legend
                  iconType="circle" iconSize={8}
                  formatter={(v) => <span style={{ color: 'var(--text-secondary)', fontSize: 12 }}>{v}</span>}
                />
              </PieChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* Summary Stats */}
        <ChartCard title="Overview Stats" subtitle="Cumulative figures from database" minHeight={220}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, height: '100%', alignContent: 'center' }}>
            {[
              { label: 'Total Calls', value: totalCalls, color: 'var(--accent)', icon: '📞' },
              { label: 'Scams Found', value: scamCount, color: 'var(--scam)', icon: '🚨' },
              { label: 'Legitimate', value: legitimateCount, color: 'var(--safe)', icon: '✅' },
              { label: 'Avg Scam Confidence', value: `${avgScamConfidence}%`, color: 'var(--warning)', icon: '🎯' },
            ].map(({ label, value, color, icon }) => (
              <div key={label} style={{
                background: 'var(--bg-surface)', borderRadius: 'var(--radius-md)',
                padding: '14px 16px', border: '1px solid var(--border)',
              }}>
                <div style={{ fontSize: 20, marginBottom: 6 }}>{icon}</div>
                <div style={{ fontSize: 22, fontWeight: 800, color, lineHeight: 1 }}>{value}</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>{label}</div>
              </div>
            ))}
          </div>
        </ChartCard>
      </div>

      {/* 7-day Trend Line Chart */}
      <ChartCard title="7-Day Scam Trend" subtitle="Scam vs Legitimate call analyses per day" minHeight={240}>
        {trend.length === 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: 240, color: 'var(--text-muted)', fontSize: 13 }}>
            <div style={{ fontSize: 32, marginBottom: 8 }}>📈</div>
            No trend data yet
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={trend} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="date" tick={TICK_STYLE} tickFormatter={(v) => v.slice(5)} />
              <YAxis tick={TICK_STYLE} allowDecimals={false} />
              <Tooltip content={<DarkTooltip />} />
              <Legend iconType="circle" iconSize={8}
                formatter={(v) => <span style={{ color: 'var(--text-secondary)', fontSize: 12 }}>{v}</span>} />
              <Line type="monotone" dataKey="scam" name="Scam" stroke="#ef4444"
                strokeWidth={2.5} dot={{ r: 4, fill: '#ef4444' }} activeDot={{ r: 6 }} />
              <Line type="monotone" dataKey="legitimate" name="Legitimate" stroke="#22c55e"
                strokeWidth={2.5} dot={{ r: 4, fill: '#22c55e' }} activeDot={{ r: 6 }} />
            </LineChart>
          </ResponsiveContainer>
        )}
      </ChartCard>

      {/* Top Agents Bar Chart */}
      {topAgents.length > 0 && (
        <ChartCard title="Top Agents — Scam Detections" subtitle="Agents with highest number of detected scam calls" minHeight={200}>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={topAgents} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="_id" tick={TICK_STYLE} />
              <YAxis tick={TICK_STYLE} allowDecimals={false} />
              <Tooltip content={<DarkTooltip />} />
              <Bar dataKey="scamDetected" name="Scams Detected" fill="#ef4444" radius={[4, 4, 0, 0]}
                maxBarSize={52} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      )}
    </div>
  );
}
