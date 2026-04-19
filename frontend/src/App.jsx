import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import LoginPage        from './pages/LoginPage';
import HomePage         from './pages/HomePage';
import DashboardPage    from './pages/DashboardPage';
import AdminPage        from './pages/AdminPage';
import TextScanPage     from './pages/TextScanPage';
import DeepFakePage     from './pages/DeepFakePage';
import KYCPage          from './pages/KYCPage';
import PayShieldPage    from './pages/PayShieldPage';
import SocialGuardPage  from './pages/SocialGuardPage';
import ComingSoonPage   from './pages/ComingSoonPage';



// ── Coming-soon module configs ────────────────────────────────────
const DEEPFAKE = {
  module: 3, icon: '🎭', color: '#a855f7',
  name: 'DeepFake Shield',
  tagline: 'Detect AI-generated voice clones in real-time calls — stop ElevenLabs & VALL-E voice fraud.',
  features: [
    'Upload or record audio sample (5-10 sec)',
    'HuggingFace deepfake detection model (aastha-ai/deepfake-audio)',
    'Confidence score + waveform visualization',
    'Real-time WebRTC stream analysis',
    'Alert supervisors on AI voice detection',
  ],
};

const KYC = {
  module: 4, icon: '👤', color: '#f59e0b',
  name: 'KYC-Protect',
  tagline: 'Detect AI-generated faces in KYC videos — prevents fraudulent bank account opening.',
  features: [
    'Upload a KYC image or video frame',
    'FaceForensics++ model for deepfake face detection',
    'Blink detection & liveness check',
    'RBI V-CIP compliance validation',
    'Flag suspicious applications before approval',
  ],
};

const PAYSHIELD = {
  module: 5, icon: '💳', color: '#ef4444',
  name: 'PayShield-AI',
  tagline: 'Instant UPI & payment fraud risk scoring — detects collect scams, fake QR codes, screen-share fraud.',
  features: [
    'Enter UPI ID, amount, merchant name',
    'Risk score: Collect Request fraud detection',
    'Fake QR code pattern matching',
    'Screen-share & remote-access fraud signals',
    'Block high-risk transactions with one click',
  ],
};

const SOCIALGUARD = {
  module: 6, icon: '🌐', color: '#06b6d4',
  name: 'SocialGuard-AI',
  tagline: 'Detect fake bank pages, investment fraud accounts, and impersonation on social media.',
  features: [
    'Paste a social media profile URL or screenshot',
    'Fake bank page detection (logo + URL analysis)',
    'SEBI-unauthorized investment advisor detection',
    'Impersonation of govt officials flagging',
    'Report fake accounts to CERT-In with one click',
  ],
};

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: 'var(--bg-elevated)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border)',
              fontSize: '14px',
            },
            duration: 4000,
          }}
        />
        <Routes>
          {/* Public routes */}
          <Route path="/login" element={<LoginPage />} />

          {/* Home — public landing page (shows all modules) */}
          <Route path="/" element={
            <ProtectedRoute>
              <HomePage />
            </ProtectedRoute>
          } />

          {/* Module 1 — VoiceGuard-AI */}
          <Route path="/dashboard" element={
            <ProtectedRoute>
              <DashboardPage />
            </ProtectedRoute>
          } />

          {/* Module 2 — TextScan-AI */}
          <Route path="/textscan" element={
            <ProtectedRoute>
              <TextScanPage />
            </ProtectedRoute>
          } />

          {/* Module 3 — DeepFake Shield (LIVE) */}
          <Route path="/deepfake" element={
            <ProtectedRoute>
              <DeepFakePage />
            </ProtectedRoute>
          } />

          {/* Module 4 — KYC-Protect (LIVE) */}
          <Route path="/kyc" element={
            <ProtectedRoute>
              <KYCPage />
            </ProtectedRoute>
          } />


          {/* Module 5 — PayShield-AI (LIVE) */}
          <Route path="/payshield" element={
            <ProtectedRoute>
              <PayShieldPage />
            </ProtectedRoute>
          } />


          {/* Module 6 — SocialGuard-AI (LIVE) */}
          <Route path="/socialguard" element={
            <ProtectedRoute>
              <SocialGuardPage />
            </ProtectedRoute>
          } />


          {/* Admin */}
          <Route path="/admin" element={
            <ProtectedRoute adminOnly>
              <AdminPage />
            </ProtectedRoute>
          } />

          {/* 404 → Home */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
