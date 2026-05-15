import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { authAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError]       = useState('');
  const [loading, setLoading]   = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await authAPI.login({ email, password });
      login(res.data.access_token, res.data.user);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.detail || 'Invalid username or password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.root}>
      {/* Background blobs */}
      <div style={{...styles.blob, ...styles.blob1}} />
      <div style={{...styles.blob, ...styles.blob2}} />

      <div style={styles.card}>
        {/* Left — brand panel */}
        <div style={styles.brandPanel}>
          <div style={styles.brandGrid} />
          <div style={styles.brandInner}>
            <div style={styles.logoMark}>M</div>
            <h1 style={styles.brandName}>MarketPulse</h1>
            <p style={styles.brandTagline}>AI-Powered NSE Stock Advisor</p>

          </div>
        </div>

        {/* Right — form panel */}
        <div style={styles.formPanel}>
          <div style={styles.formInner}>
            <h2 style={styles.formTitle}>Welcome Back</h2>
            <p style={styles.formSubtitle}>Sign in to your trading account</p>

            {error && (
              <div style={styles.errorBanner}>
                ⚠ {error}
              </div>
            )}

            <form onSubmit={handleSubmit} style={styles.form}>
              <Field label="Email" type="email" value={email} onChange={e => setEmail(e.target.value)}
                icon={<UserIcon />} autoFocus />
              <Field label="Password" type="password" value={password} onChange={e => setPassword(e.target.value)}
                icon={<LockIcon />} />

              <button type="submit" disabled={loading} style={styles.submitBtn}
                onMouseOver={e => { if (!loading) e.target.style.transform='translateY(-2px)'; e.target.style.boxShadow='0 8px 28px rgba(0,212,255,0.45)'; }}
                onMouseOut={e => { e.target.style.transform=''; e.target.style.boxShadow='0 4px 20px rgba(0,212,255,0.3)'; }}>
                {loading ? '...' : 'Sign In →'}
              </button>
            </form>

            <p style={styles.switchText}>
              Don't have an account?{' '}
              <Link to="/register" style={styles.switchLink}>Create one →</Link>
            </p>
          </div>
        </div>
      </div>


    </div>
  );
}

// ── Reusable Field ──────────────────────────────────────────────────────────
function Field({ label, type, value, onChange, icon, autoFocus }) {
  const [focused, setFocused] = useState(false);
  const active = focused || value.length > 0;
  return (
    <div style={styles.fieldWrap}>
      <input
        type={type} required value={value} onChange={onChange}
        autoFocus={autoFocus}
        onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
        style={{
          ...styles.input,
          borderColor: active ? '#00d4ff' : 'rgba(255,255,255,0.1)',
          background:  active ? 'rgba(0,212,255,0.05)' : 'rgba(255,255,255,0.04)',
          boxShadow:   active ? '0 0 0 3px rgba(0,212,255,0.1)' : 'none',
        }}
        placeholder=""
      />
      <label style={{
        ...styles.fieldLabel,
        top:      active ? '-9px' : '50%',
        fontSize: active ? '11px' : '14px',
        color:    active ? '#00d4ff' : 'rgba(255,255,255,0.35)',
        background: active ? '#12121f' : 'transparent',
        padding:  active ? '0 4px' : '0',
        transform: active ? 'translateY(0)' : 'translateY(-50%)',
      }}>
        {label}
      </label>
      <span style={{...styles.fieldIcon, color: active ? '#00d4ff' : 'rgba(255,255,255,0.2)'}}>
        {icon}
      </span>
    </div>
  );
}

function UserIcon() {
  return <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>;
}
function LockIcon() {
  return <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>;
}

// ── Styles ──────────────────────────────────────────────────────────────────
const styles = {
  root: {
    minHeight: '100vh', display: 'flex', flexDirection: 'column',
    alignItems: 'center', justifyContent: 'center',
    background: '#0d0d1a', padding: '20px',
    fontFamily: "'Poppins', sans-serif", position: 'relative', overflow: 'hidden',
  },
  blob: { position: 'fixed', borderRadius: '50%', filter: 'blur(80px)', opacity: 0.12, pointerEvents: 'none' },
  blob1: { width: 450, height: 450, background: '#00d4ff', top: -120, right: -120 },
  blob2: { width: 350, height: 350, background: '#00d09c', bottom: -100, left: -100 },
  card: {
    position: 'relative', zIndex: 1,
    width: '100%', maxWidth: 860,
    display: 'flex', borderRadius: 24, overflow: 'hidden',
    border: '1px solid rgba(0,212,255,0.2)',
    boxShadow: '0 0 60px rgba(0,212,255,0.1), 0 40px 80px rgba(0,0,0,0.5)',
  },
  brandPanel: {
    width: '42%', minWidth: 220,
    background: 'linear-gradient(135deg, #0a1628 0%, #0d1f3c 50%, #091420 100%)',
    padding: '50px 40px', display: 'flex', alignItems: 'center', justifyContent: 'center',
    position: 'relative', overflow: 'hidden',
    borderRight: '1px solid rgba(0,212,255,0.12)',
  },
  brandGrid: {
    position: 'absolute', inset: 0,
    backgroundImage: 'linear-gradient(rgba(0,212,255,0.04) 1px,transparent 1px),linear-gradient(90deg,rgba(0,212,255,0.04) 1px,transparent 1px)',
    backgroundSize: '32px 32px',
  },
  brandInner: { position: 'relative', zIndex: 1, textAlign: 'center', color: '#fff' },
  logoMark: {
    width: 72, height: 72, borderRadius: 20,
    background: 'linear-gradient(135deg, #00d4ff, #00d09c)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    margin: '0 auto 20px',
    fontSize: 32, fontWeight: 700, color: '#0d0d1a',
    fontFamily: 'monospace',
    boxShadow: '0 0 30px rgba(0,212,255,0.4)',
  },
  brandName: {
    fontSize: 24, fontWeight: 800, margin: '0 0 8px',
    background: 'linear-gradient(135deg,#fff,#00d4ff)',
    WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
    backgroundClip: 'text', letterSpacing: -0.5,
  },
  brandTagline: { fontSize: 11, color: 'rgba(255,255,255,0.4)', letterSpacing: 1, textTransform: 'uppercase', marginBottom: 32 },
  statsRow: {
    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 14,
    background: 'rgba(0,212,255,0.06)', border: '1px solid rgba(0,212,255,0.15)',
    borderRadius: 14, padding: '14px 18px',
  },
  stat: { textAlign: 'center' },
  statVal: { display: 'block', fontSize: 17, fontWeight: 700, color: '#00d4ff', fontFamily: 'monospace' },
  statLabel: { display: 'block', fontSize: 10, color: 'rgba(255,255,255,0.35)', textTransform: 'uppercase', letterSpacing: 0.5, marginTop: 2 },
  statDiv: { width: 1, height: 30, background: 'rgba(0,212,255,0.2)' },
  formPanel: {
    flex: 1, background: '#12121f',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    padding: '50px 48px',
  },
  formInner: { width: '100%', maxWidth: 320 },
  formTitle: { fontSize: 28, fontWeight: 700, color: '#fff', margin: '0 0 6px', letterSpacing: -0.5 },
  formSubtitle: { fontSize: 13, color: 'rgba(255,255,255,0.35)', margin: '0 0 28px' },
  errorBanner: {
    background: 'rgba(235,91,60,0.1)', border: '1px solid rgba(235,91,60,0.3)',
    borderRadius: 10, padding: '10px 14px', fontSize: 13, color: '#eb5b3c', marginBottom: 20,
  },
  form: { display: 'flex', flexDirection: 'column', gap: 22 },
  fieldWrap: { position: 'relative' },
  input: {
    width: '100%', height: 52,
    border: '1.5px solid', borderRadius: 12,
    padding: '0 44px 0 16px',
    fontSize: 15, fontWeight: 500, color: '#fff',
    fontFamily: "'Poppins', sans-serif",
    outline: 'none', transition: 'all 0.3s ease',
    boxSizing: 'border-box',
  },
  fieldLabel: {
    position: 'absolute', left: 16, transition: 'all 0.25s ease',
    pointerEvents: 'none', fontFamily: "'Poppins', sans-serif",
    fontWeight: 500, letterSpacing: 0.3,
  },
  fieldIcon: {
    position: 'absolute', right: 14, top: '50%',
    transform: 'translateY(-50%)', transition: 'color 0.3s',
    display: 'flex', alignItems: 'center',
  },
  submitBtn: {
    width: '100%', height: 52,
    background: 'linear-gradient(135deg,#00d4ff,#00b8d4)',
    border: 'none', borderRadius: 12,
    fontSize: 15, fontWeight: 700, color: '#0d0d1a',
    cursor: 'pointer', fontFamily: "'Poppins', sans-serif",
    transition: 'all 0.3s ease', marginTop: 4,
    boxShadow: '0 4px 20px rgba(0,212,255,0.3)',
  },
  switchText: { textAlign: 'center', marginTop: 22, fontSize: 13, color: 'rgba(255,255,255,0.35)' },
  switchLink: { color: '#00d4ff', fontWeight: 600, textDecoration: 'none' },
  footer: { position: 'relative', zIndex: 1, marginTop: 24, fontSize: 13, color: 'rgba(255,255,255,0.25)', fontFamily: "'Poppins',sans-serif" },
};