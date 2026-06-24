import { useState } from 'react';
import { FiX, FiMusic } from 'react-icons/fi';

export default function CreateRoomModal({ onClose, onCreate }) {
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return setError('Room name is required');
    setLoading(true);
    setError('');
    try {
      await onCreate(name.trim());
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create room');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Create Music Room</h2>
          <button className="icon-btn" onClick={onClose}><FiX size={20} /></button>
        </div>
        <form onSubmit={handleSubmit} style={{ padding: 20 }}>
          {error && (
            <div style={{ color: 'var(--danger)', fontSize: 13, marginBottom: 12, textAlign: 'center' }}>
              {error}
            </div>
          )}
          <div className="input-group">
            <FiMusic size={18} style={{ color: 'var(--text-light)' }} />
            <input
              className="input"
              type="text"
              placeholder="Room name (e.g. Friday Jam)"
              value={name}
              onChange={e => setName(e.target.value)}
              maxLength={100}
              autoFocus
            />
          </div>
          <p style={{ fontSize: 12, color: 'var(--text-light)', marginTop: 8 }}>
            Rooms auto-expire after 5 minutes of inactivity. Max 32 participants.
          </p>
          <button
            className="btn btn-primary btn-block"
            type="submit"
            disabled={loading || !name.trim()}
            style={{ marginTop: 16 }}
          >
            {loading ? 'Creating...' : 'Create Room'}
          </button>
        </form>
      </div>
    </div>
  );
}
