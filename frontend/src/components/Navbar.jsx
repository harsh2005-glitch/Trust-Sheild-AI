import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

const ShieldIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
    <polyline points="9 12 11 14 15 10"/>
  </svg>
);

const HamburgerIcon = ({ open }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    {open ? (
      <>
        <line x1="18" y1="6"  x2="6"  y2="18"/>
        <line x1="6"  y1="6"  x2="18" y2="18"/>
      </>
    ) : (
      <>
        <line x1="3" y1="6"  x2="21" y2="6"/>
        <line x1="3" y1="12" x2="21" y2="12"/>
        <line x1="3" y1="18" x2="21" y2="18"/>
      </>
    )}
  </svg>
);

const LogoutIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
    <polyline points="16 17 21 12 16 7"/>
    <line x1="21" y1="12" x2="9" y2="12"/>
  </svg>
);

const NavLink = ({ label, path, active, onClick }) => (
  <button
    onClick={onClick}
    style={{
      background: active ? 'rgba(99,102,241,0.15)' : 'transparent',
      color: active ? 'var(--accent-hover)' : 'var(--text-secondary)',
      border: active ? '1px solid rgba(99,102,241,0.3)' : '1px solid transparent',
      borderRadius: 8, padding: '6px 14px',
      fontSize: 14, fontWeight: 500, cursor: 'pointer',
      fontFamily: 'Inter, sans-serif',
      transition: 'all 0.2s',
      whiteSpace: 'nowrap',
    }}
  >
    {label}
  </button>
);

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    toast.success('Logged out successfully');
    navigate('/login');
    setMenuOpen(false);
  };

  const navItems = [
    { label: '🏠 Home',        path: '/' },
    { label: '🎙️ VoiceGuard', path: '/dashboard' },
    { label: '📱 TextScan',   path: '/textscan' },
    { label: '🎭 DeepFake',   path: '/deepfake' },
    { label: '👤 KYC',        path: '/kyc' },
    { label: '💳 PayShield',  path: '/payshield' },
    { label: '🌐 SocialGuard',path: '/socialguard' },
    ...(user?.role === 'admin' ? [{ label: '⚙️ Admin', path: '/admin' }] : []),
  ];

  return (
    <>
      <nav style={{
        background: 'rgba(13, 17, 23, 0.92)',
        backdropFilter: 'blur(20px)',
        borderBottom: '1px solid rgba(255,255,255,0.07)',
        position: 'sticky', top: 0, zIndex: 100,
        padding: '0 24px',
      }}>
        <div style={{
          maxWidth: 1280, margin: '0 auto', height: 64,
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        }}>

          {/* Logo → Home */}
          <div
            style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}
            onClick={() => { navigate('/'); setMenuOpen(false); }}
          >
            <div style={{
              width: 36, height: 36, borderRadius: 10,
              background: 'linear-gradient(135deg, #6366f1, #818cf8)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: '0 4px 12px rgba(99,102,241,0.4)',
              flexShrink: 0,
            }}>
              <ShieldIcon />
            </div>
            <div>
              <div style={{ fontSize: 16, fontWeight: 700, letterSpacing: '-0.02em', lineHeight: 1.2 }}>ScamDetect</div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 500, letterSpacing: '0.05em' }}>AI GUARD</div>
            </div>
          </div>

          {/* Desktop Nav Links */}
          <div className="nav-links-desktop">
            {navItems.map(({ label, path }) => (
              <NavLink
                key={path} label={label} path={path}
                active={location.pathname === path}
                onClick={() => navigate(path)}
              />
            ))}
          </div>

          {/* Desktop User + Logout */}
          {user && (
            <div className="nav-user-desktop">
              {/* Name + role (hide on very small desktop) */}
              <div style={{ textAlign: 'right' }} className="nav-links-desktop">
                <div style={{ fontSize: 14, fontWeight: 600 }}>{user.name}</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{user.role}</div>
              </div>
              {/* Avatar */}
              <div style={{
                width: 36, height: 36, borderRadius: '50%', flexShrink: 0,
                background: 'linear-gradient(135deg, #6366f1, #a78bfa)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontWeight: 700, fontSize: 14,
              }}>
                {user.name?.charAt(0).toUpperCase()}
              </div>
              {/* Logout — desktop only */}
              <button onClick={handleLogout} className="btn btn-ghost btn-sm nav-links-desktop" style={{ gap: 6, display: 'inline-flex' }}>
                <LogoutIcon /> Logout
              </button>
              {/* Hamburger — mobile only */}
              <button
                className="hamburger-btn btn btn-ghost btn-sm"
                onClick={() => setMenuOpen((o) => !o)}
                style={{ gap: 0, padding: '6px 8px', display: 'none' }}
                aria-label="Toggle menu"
              >
                <HamburgerIcon open={menuOpen} />
              </button>
            </div>
          )}
        </div>
      </nav>

      {/* Mobile Dropdown Menu */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.18 }}
            className="mobile-menu open"
          >
            {navItems.map(({ label, path }) => (
              <button
                key={path}
                onClick={() => { navigate(path); setMenuOpen(false); }}
                style={{
                  width: '100%', textAlign: 'left', padding: '12px 16px',
                  background: location.pathname === path ? 'rgba(99,102,241,0.1)' : 'transparent',
                  color: location.pathname === path ? 'var(--accent-hover)' : 'var(--text-secondary)',
                  border: 'none', borderRadius: 'var(--radius-md)',
                  fontSize: 15, fontWeight: 500, cursor: 'pointer',
                  fontFamily: 'Inter, sans-serif',
                }}
              >
                {label}
              </button>
            ))}
            <div style={{ height: 1, background: 'var(--border)', margin: '4px 0' }} />
            <button
              onClick={handleLogout}
              style={{
                width: '100%', textAlign: 'left', padding: '12px 16px',
                background: 'transparent', border: 'none', borderRadius: 'var(--radius-md)',
                color: 'var(--scam)', fontSize: 15, fontWeight: 500,
                cursor: 'pointer', fontFamily: 'Inter, sans-serif',
                display: 'flex', alignItems: 'center', gap: 8,
              }}
            >
              <LogoutIcon /> Logout
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
