import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { FiArrowLeft, FiSave } from 'react-icons/fi';

export default function EditProfilePage() {
  const { user, updateUser } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    displayName: user.displayName || '',
    bio: user.bio || '',
  });
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await axios.put('/api/users/profile', form);
      updateUser(data);
      navigate('/profile');
    } catch (err) {
      console.error('Failed to update profile:', err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="page">
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button className="icon-btn" onClick={() => navigate('/profile')}><FiArrowLeft /></button>
          <h1 style={{ fontSize: 18 }}>Edit Profile</h1>
        </div>
        <button className="btn btn-primary btn-sm" onClick={handleSubmit} disabled={saving}>
          <FiSave /> {saving ? 'Saving...' : 'Save'}
        </button>
      </div>

      <div className="page-content" style={{ padding: 24 }}>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>
              Display Name
            </label>
            <input
              className="input"
              value={form.displayName}
              onChange={e => setForm(prev => ({ ...prev, displayName: e.target.value }))}
              placeholder="Your display name"
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>
              Bio
            </label>
            <textarea
              className="input"
              style={{ resize: 'none', minHeight: 100 }}
              value={form.bio}
              onChange={e => setForm(prev => ({ ...prev, bio: e.target.value }))}
              placeholder="Tell something about yourself..."
              maxLength={150}
            />
            <div style={{ textAlign: 'right', fontSize: 12, color: 'var(--text-light)', marginTop: 4 }}>
              {form.bio.length}/150
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
