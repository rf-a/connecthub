import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { FiSearch, FiX, FiUserPlus, FiUsers } from 'react-icons/fi';
import { getInitials, getAvatarColor } from '../../utils/helpers';

export default function NewChatModal({ onClose, onConversationCreated }) {
  const [search, setSearch] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const searchRef = useRef(null);

  useEffect(() => {
    searchRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!search.trim()) {
      setResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const { data } = await axios.get('/api/users/search', { params: { query: search } });
        setResults(data);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const startConversation = async (userId) => {
    try {
      const { data } = await axios.post('/api/conversations', { participantId: userId });
      onConversationCreated(data._id);
    } catch (err) {
      console.error('Failed to create conversation:', err);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()} style={{ maxHeight: '80vh' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h2>New Chat</h2>
          <button className="icon-btn" onClick={onClose}><FiX /></button>
        </div>

        <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => navigate('/group/create')}
            style={{ flex: 1, justifyContent: 'center' }}
          >
            <FiUsers /> New Group
          </button>
        </div>

        <div className="search-bar" style={{ margin: '0 0 12px' }}>
          <FiSearch className="search-icon" />
          <input
            ref={searchRef}
            type="text"
            placeholder="Search by username or name..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>

        <div style={{ maxHeight: 300, overflowY: 'auto' }}>
          {loading && <div className="loading" style={{ padding: 20 }}><div className="spinner" /></div>}

          {!loading && results.length === 0 && search && (
            <p style={{ textAlign: 'center', color: 'var(--text-light)', padding: 20, fontSize: 14 }}>No users found</p>
          )}

          {results.map(u => (
            <div
              key={u._id}
              onClick={() => startConversation(u._id)}
              style={{
                display: 'flex', alignItems: 'center', gap: 12, padding: '10px 12px',
                cursor: 'pointer', borderRadius: 'var(--radius)', transition: 'var(--transition)',
              }}
              onMouseEnter={e => e.currentTarget.style.backgroundColor = 'var(--primary-light)'}
              onMouseLeave={e => e.currentTarget.style.backgroundColor = 'transparent'}
            >
              <div className="avatar avatar-sm" style={{ backgroundColor: getAvatarColor(u.displayName) }}>
                {getInitials(u.displayName)}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600, fontSize: 14 }}>{u.displayName}</div>
                <div style={{ fontSize: 12, color: 'var(--text-light)' }}>@{u.username}</div>
              </div>
              <FiUserPlus size={18} style={{ color: 'var(--primary)' }} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
