import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { FiUser, FiMail, FiLock, FiAlertCircle } from 'react-icons/fi';

export default function RegisterPage() {
  const [form, setForm] = useState({ username: '', displayName: '', email: '', password: '', confirmPassword: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();

  const handleChange = (field) => (e) => setForm(prev => ({ ...prev, [field]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.username || !form.password || !form.displayName) {
      setError('Username, display name, and password are required');
      return;
    }
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setLoading(true);
    try {
      await register({
        username: form.username,
        displayName: form.displayName,
        email: form.email || undefined,
        password: form.password,
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: '24px', justifyContent: 'center' }}>
      <div style={{ textAlign: 'center', marginBottom: 32 }}>
        <div style={{
          width: 72, height: 72, borderRadius: 20,
          background: 'linear-gradient(135deg, #5B7FFF, #7B93FF)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          margin: '0 auto 16px', fontSize: 32, color: 'white', fontWeight: 700,
        }}>
          C
        </div>
        <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 4 }}>Create Account</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>Join ConnectHub today</p>
      </div>

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {error && (
          <div style={{
            padding: '10px 14px', backgroundColor: '#FEF2F2', color: '#DC2626',
            borderRadius: 'var(--radius)', fontSize: 13, display: 'flex', alignItems: 'center', gap: 8,
          }}>
            <FiAlertCircle size={16} />
            {error}
          </div>
        )}

        <div style={{ position: 'relative' }}>
          <FiUser style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-light)' }} />
          <input className="input" style={{ paddingLeft: 42 }} type="text" placeholder="Username" value={form.username} onChange={handleChange('username')} />
        </div>

        <div style={{ position: 'relative' }}>
          <FiUser style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-light)' }} />
          <input className="input" style={{ paddingLeft: 42 }} type="text" placeholder="Display Name" value={form.displayName} onChange={handleChange('displayName')} />
        </div>

        <div style={{ position: 'relative' }}>
          <FiMail style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-light)' }} />
          <input className="input" style={{ paddingLeft: 42 }} type="email" placeholder="Email (optional)" value={form.email} onChange={handleChange('email')} />
        </div>

        <div style={{ position: 'relative' }}>
          <FiLock style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-light)' }} />
          <input className="input" style={{ paddingLeft: 42 }} type="password" placeholder="Password" value={form.password} onChange={handleChange('password')} />
        </div>

        <div style={{ position: 'relative' }}>
          <FiLock style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-light)' }} />
          <input className="input" style={{ paddingLeft: 42 }} type="password" placeholder="Confirm Password" value={form.confirmPassword} onChange={handleChange('confirmPassword')} />
        </div>

        <button className="btn btn-primary btn-block" type="submit" disabled={loading} style={{ padding: 14, fontSize: 15 }}>
          {loading ? 'Creating account...' : 'Create Account'}
        </button>
      </form>

      <p style={{ textAlign: 'center', marginTop: 24, color: 'var(--text-secondary)', fontSize: 14 }}>
        Already have an account?{' '}
        <Link to="/login" style={{ color: 'var(--primary)', fontWeight: 600 }}>Sign In</Link>
      </p>
    </div>
  );
}
