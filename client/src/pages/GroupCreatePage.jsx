import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { FiArrowLeft, FiCheck } from 'react-icons/fi';
import { getInitials, getAvatarColor } from '../utils/helpers';

export default function GroupCreatePage() {
  const navigate = useNavigate();
  const [friends, setFriends] = useState([]);
  const [selected, setSelected] = useState([]);
  const [groupName, setGroupName] = useState('');
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    const loadFriends = async () => {
      try {
        const { data } = await axios.get('/api/friends');
        setFriends(data);
      } catch (err) {
        console.error('Failed to load friends:', err);
      }
    };
    loadFriends();
  }, []);

  const toggleSelect = (friendId) => {
    setSelected(prev =>
      prev.includes(friendId) ? prev.filter(id => id !== friendId) : [...prev, friendId]
    );
  };

  const handleCreate = async () => {
    if (!groupName.trim() || selected.length < 2) return;
    setCreating(true);
    try {
      const { data } = await axios.post('/api/groups', {
        name: groupName,
        participants: selected,
      });
      navigate(`/chat/${data._id}`);
    } catch (err) {
      console.error('Failed to create group:', err);
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="page">
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button className="icon-btn" onClick={() => navigate(-1)}><FiArrowLeft /></button>
          <h1 style={{ fontSize: 18 }}>New Group</h1>
        </div>
        <button
          className="btn btn-primary btn-sm"
          onClick={handleCreate}
          disabled={creating || selected.length < 2 || !groupName.trim()}
        >
          <FiCheck /> {creating ? 'Creating...' : 'Create'}
        </button>
      </div>

      <div className="page-content" style={{ padding: 16 }}>
        <input
          className="input"
          placeholder="Group name"
          value={groupName}
          onChange={e => setGroupName(e.target.value)}
          style={{ marginBottom: 16 }}
        />

        <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 12 }}>
          Select friends to add ({selected.length} selected, minimum 2)
        </p>

        {friends.length === 0 ? (
          <div className="empty-state">
            <p>Add some friends first to create a group</p>
          </div>
        ) : (
          friends.map(friend => (
            <div
              key={friend._id}
              onClick={() => toggleSelect(friend._id)}
              style={{
                display: 'flex', alignItems: 'center', gap: 12, padding: '10px 12px',
                cursor: 'pointer', borderRadius: 'var(--radius)', marginBottom: 4,
                backgroundColor: selected.includes(friend._id) ? 'var(--primary-light)' : 'transparent',
                transition: 'var(--transition)',
              }}
            >
              <div className="avatar avatar-sm" style={{ backgroundColor: getAvatarColor(friend.displayName) }}>
                {getInitials(friend.displayName)}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600, fontSize: 14 }}>{friend.displayName}</div>
                <div style={{ fontSize: 12, color: 'var(--text-light)' }}>@{friend.username}</div>
              </div>
              <div style={{
                width: 22, height: 22, borderRadius: '50%',
                border: `2px solid ${selected.includes(friend._id) ? 'var(--primary)' : 'var(--border)'}`,
                backgroundColor: selected.includes(friend._id) ? 'var(--primary)' : 'transparent',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                transition: 'var(--transition)',
              }}>
                {selected.includes(friend._id) && <FiCheck size={14} color="white" />}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
