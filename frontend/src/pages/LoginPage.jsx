import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';

const ShieldIcon = () => (
  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
    <polyline points="9 12 11 14 15 10"/>
  </svg>
);

export default function LoginPage() {
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'agent' });
  const [loading, setLoading] = useState(false);
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      let userData;
      if (mode === 'login') {
        userData = await login(form.email, form.password);
      } else {
        if (!form.name.trim()) { toast.error('Name is required'); setLoading(false); return; }
        userData = await register(form.name, form.email, form.password, form.role);
      }
      toast.success(`Welcome, ${userData.name}! 👋`);
      navigate(userData.role === 'admin' ? '/admin' : '/dashboard');
    } catch (err) {
      const msg = err.response?.data?.message || 'Something went wrong. Try again.';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: 24, position: 'relative', overflow: 'hidden',
    }}>
      {/* Ambient bg */}
      <div className="orb orb-1" style={{ opacity: 0.6 }} />
      <div className="orb orb-2" style={{ opacity: 0.4 }} />
      <div style={{
        position: 'fixed', inset: 0,
        background: 'radial-gradient(ellipse at 50% 0%, rgba(99,102,241,0.08) 0%, transparent 70%)',
        pointerEvents: 'none',
      }} />

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        style={{ width: '100%', maxWidth: 440, position: 'relative', zIndex: 1 }}
      >
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: 36 }}>
          <div style={{
            width: 72, height: 72, borderRadius: 20, margin: '0 auto 16px',
            background: 'linear-gradient(135deg, #4f46e5, #818cf8)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 8px 32px rgba(99,102,241,0.5)',
          }}>
            <ShieldIcon />
          </div>
          <h1 style={{ fontSize: 28, fontWeight: 800, letterSpacing: '-0.03em', marginBottom: 6 }}>
            Scam<span className="gradient-text">Detect</span>
          </h1>
          <p style={{ fontSize: 14, color: 'var(--text-secondary)' }}>
            AI-powered banking fraud detection
          </p>
        </div>

        {/* Card */}
        <div className="glass" style={{ padding: 36 }}>
          {/* Mode Toggle */}
          <div className="tabs" style={{ marginBottom: 28 }}>
            {['login', 'register'].map((m) => (
              <button key={m} className={`tab ${mode === m ? 'active' : ''}`} onClick={() => setMode(m)}
                id={`auth-tab-${m}`} style={{ textTransform: 'capitalize' }}>
                {m === 'login' ? 'Sign In' : 'Create Account'}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <AnimatePresence mode="wait">
              {mode === 'register' && (
                <motion.div
                  key="name-field"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2 }}
                  className="input-group"
                >
                  <label className="input-label">Full Name</label>
                  <input id="register-name" name="name" className="input-field" type="text"
                    placeholder="Harshit Maurya" value={form.name} onChange={handleChange} required />
                </motion.div>
              )}
            </AnimatePresence>

            <div className="input-group">
              <label className="input-label">Email Address</label>
              <input id="auth-email" name="email" className="input-field" type="email"
                placeholder="agent@bank.com" value={form.email} onChange={handleChange} required />
            </div>

            <div className="input-group">
              <label className="input-label">Password</label>
              <input id="auth-password" name="password" className="input-field" type="password"
                placeholder="••••••••" value={form.password} onChange={handleChange} required minLength={6} />
            </div>

            <AnimatePresence mode="wait">
              {mode === 'register' && (
                <motion.div
                  key="role-field"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2 }}
                  className="input-group"
                >
                  <label className="input-label">Role</label>
                  <select id="register-role" name="role" className="input-field"
                    value={form.role} onChange={handleChange}
                    style={{ appearance: 'none', cursor: 'pointer' }}>
                    <option value="agent">Call Agent</option>
                    <option value="admin">Supervisor / Admin</option>
                  </select>
                </motion.div>
              )}
            </AnimatePresence>

            <motion.button
              id="auth-submit-btn"
              type="submit"
              className="btn btn-primary btn-lg btn-full"
              disabled={loading}
              whileTap={{ scale: 0.98 }}
              style={{ marginTop: 8 }}
            >
              {loading ? (
                <><div className="spinner" style={{ borderTopColor: '#fff' }} /> Processing...</>
              ) : mode === 'login' ? (
                'Sign In to Dashboard →'
              ) : (
                'Create Account →'
              )}
            </motion.button>
          </form>

          {/* Demo hint */}
          <div style={{
            marginTop: 24, padding: '12px 16px',
            background: 'rgba(99,102,241,0.08)', borderRadius: 'var(--radius-md)',
            border: '1px solid rgba(99,102,241,0.2)',
          }}>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 4, fontWeight: 600, letterSpacing: '0.05em', textTransform: 'uppercase' }}>
              Demo Credentials
            </div>
            <div style={{ fontSize: 13, color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>
              agent@scamdetect.com / Test@1234
            </div>
          </div>
        </div>

        <p style={{ textAlign: 'center', marginTop: 20, fontSize: 12, color: 'var(--text-muted)' }}>
          Powered by Google Gemini AI · Banking Cybersecurity Platform
        </p>
      </motion.div>
    </div>
  );
}
