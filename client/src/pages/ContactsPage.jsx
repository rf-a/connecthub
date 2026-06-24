import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import BottomNav from '../components/Common/BottomNav';
import { FiUserPlus, FiUsers, FiClock, FiX, FiCheck, FiSearch } from 'react-icons/fi';
import { getInitials, getAvatarColor } from '../utils/helpers';

export default function ContactsPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { socket, onlineUsers } = useSocket();
  const [tab, setTab] = useState('friends');
  const [friends, setFriends] = useState([]);
  const [requests, setRequests] = useState({ sent: [], received: [] });
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddFriend, setShowAddFriend] = useState(false);
  const [addUsername, setAddUsername] = useState('');
  const [addError, setAddError] = useState('');

  const loadFriends = useCallback(async () => {
    try {
      const { data } = await axios.get('/api/friends');
      setFriends(data);
    } catch (err) {
      console.error('Failed to load friends:', err);
    }
  }, []);

  const loadRequests = useCallback(async () => {
    try {
      const { data } = await axios.get('/api/friends/requests');
      setRequests(data);
    } catch (err) {
      console.error('Failed to load requests:', err);
    }
  }, []);

  useEffect(() => {
    loadFriends();
    loadRequests();
  }, [loadFriends, loadRequests]);

  useEffect(() => {
    if (!socket) return;

    socket.on('friend:request-received', () => { loadRequests(); });
    socket.on('friend:request-accepted', () => { loadFriends(); loadRequests(); });

    return () => {
      socket.off('friend:request-received');
      socket.off('friend:request-accepted');
    };
  }, [socket, loadFriends, loadRequests]);

  const handleAddFriend = async () => {
    setAddError('');
    if (!addUsername.trim()) return;
    try {
      await axios.post('/api/friends/request', { username: addUsername });
      setShowAddFriend(false);
      setAddUsername('');
      loadRequests();
    } catch (err) {
      setAddError(err.response?.data?.message || 'Failed to send request');
    }
  };

  const handleRespondRequest = async (requestId, action) => {
    try {
      await axios.put('/api/friends/request', { requestId, action });
      loadRequests();
      loadFriends();
    } catch (err) {
      console.error('Failed to respond:', err);
    }
  };

  const handleRemoveFriend = async (friendId) => {
    if (window.confirm('Remove this friend?')) {
      try {
        await axios.delete(`/api/friends/${friendId}`);
        loadFriends();
      } catch (err) {
        console.error('Failed to remove:', err);
      }
    }
  };

  const startChat = async (friendId) => {
    try {
      const { data } = await axios.post('/api/conversations', { participantId: friendId });
      navigate(`/chat/${data._id}`);
    } catch (err) {
      console.error('Failed to start chat:', err);
    }
  };

  const filteredFriends = friends.filter(f =>
    f.displayName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    f.username?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="page">
      <div className="page-header">
        <h1>Contacts</h1>
        <div className="page-header-actions">
          <button className="icon-btn" onClick={() => setShowAddFriend(true)}><FiUserPlus /></button>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 0, borderBottom: '1px solid var(--border)' }}>
        {['friends', 'requests'].map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            style={{
              flex: 1, padding: '12px', border: 'none', background: 'none',
              fontWeight: 600, fontSize: 14, cursor: 'pointer',
              color: tab === t ? 'var(--primary)' : 'var(--text-light)',
              borderBottom: tab === t ? '2px solid var(--primary)' : '2px solid transparent',
              transition: 'var(--transition)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
            }}
          >
            {t === 'friends' ? <FiUsers /> : <FiClock />}
            {t === 'friends' ? 'Friends' : `Requests (${requests.received.length})`}
          </button>
        ))}
      </div>

      <div className="page-content">
        {tab === 'friends' && (
          <>
            <div className="search-bar" style={{ margin: '12px 16px' }}>
              <FiSearch className="search-icon" />
              <input
                type="text"
                placeholder="Search friends..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
              />
            </div>

            {filteredFriends.length === 0 ? (
              <div className="empty-state">
                <FiUsers size={48} style={{ opacity: 0.4 }} />
                <h3>No friends yet</h3>
                <p>Add friends by their username</p>
              </div>
            ) : (
              filteredFriends.map(friend => (
                <div
                  key={friend._id}
                  style={{
                    display: 'flex', alignItems: 'center', padding: '12px 20px', gap: 12,
                    cursor: 'pointer', transition: 'var(--transition)',
                    borderBottom: '1px solid var(--border-light)',
                  }}
                  onMouseEnter={e => e.currentTarget.style.backgroundColor = 'var(--primary-light)'}
                  onMouseLeave={e => e.currentTarget.style.backgroundColor = 'transparent'}
                >
                  <div style={{ position: 'relative' }}>
                    <div className="avatar avatar-sm" style={{ backgroundColor: getAvatarColor(friend.displayName) }}>
                      {getInitials(friend.displayName)}
                    </div>
                    {onlineUsers.has(friend._id) && <span className="online-dot" />}
                  </div>
                  <div style={{ flex: 1, cursor: 'pointer' }} onClick={() => startChat(friend._id)}>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>{friend.displayName}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-light)' }}>
                      {onlineUsers.has(friend._id) ? 'Online' : 'Offline'}
                    </div>
                  </div>
                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={() => handleRemoveFriend(friend._id)}
                    style={{ color: 'var(--danger)' }}
                  >
                    Remove
                  </button>
                </div>
              ))
            )}
          </>
        )}

        {tab === 'requests' && (
          <div style={{ padding: 16 }}>
            {requests.received.length === 0 && requests.sent.length === 0 ? (
              <div className="empty-state">
                <FiClock size={48} style={{ opacity: 0.4 }} />
                <h3>No pending requests</h3>
              </div>
            ) : (
              <>
                {requests.received.length > 0 && (
                  <div>
                    <h3 style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 8, padding: '0 4px' }}>
                      Received ({requests.received.length})
                    </h3>
                    {requests.received.map(req => (
                      <div key={req._id} style={{
                        display: 'flex', alignItems: 'center', gap: 12, padding: '10px 12px',
                        backgroundColor: 'var(--bg)', borderRadius: 'var(--radius)', marginBottom: 8,
                      }}>
                        <div className="avatar avatar-sm" style={{ backgroundColor: getAvatarColor(req.sender?.displayName) }}>
                          {getInitials(req.sender?.displayName)}
                        </div>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontWeight: 600, fontSize: 14 }}>{req.sender?.displayName}</div>
                          <div style={{ fontSize: 12, color: 'var(--text-light)' }}>@{req.sender?.username}</div>
                        </div>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button className="icon-btn" style={{ backgroundColor: 'var(--primary)', color: 'white', width: 36, height: 36 }}
                            onClick={() => handleRespondRequest(req._id, 'accept')}>
                            <FiCheck />
                          </button>
                          <button className="icon-btn" style={{ backgroundColor: 'var(--border)', color: 'var(--text-secondary)', width: 36, height: 36 }}
                            onClick={() => handleRespondRequest(req._id, 'reject')}>
                            <FiX />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {requests.sent.length > 0 && (
                  <div style={{ marginTop: requests.received.length > 0 ? 20 : 0 }}>
                    <h3 style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 8, padding: '0 4px' }}>
                      Sent ({requests.sent.length})
                    </h3>
                    {requests.sent.map(req => (
                      <div key={req._id} style={{
                        display: 'flex', alignItems: 'center', gap: 12, padding: '10px 12px',
                        backgroundColor: 'var(--bg)', borderRadius: 'var(--radius)', marginBottom: 8,
                      }}>
                        <div className="avatar avatar-sm" style={{ backgroundColor: getAvatarColor(req.recipient?.displayName) }}>
                          {getInitials(req.recipient?.displayName)}
                        </div>
                        <div>
                          <div style={{ fontWeight: 600, fontSize: 14 }}>{req.recipient?.displayName}</div>
                          <div style={{ fontSize: 12, color: 'var(--text-light)' }}>Pending...</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>

      <BottomNav />

      {showAddFriend && (
        <div className="modal-overlay" onClick={() => setShowAddFriend(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>Add Friend</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginBottom: 12 }}>
              Enter the username of the person you want to add
            </p>
            {addError && (
              <div style={{ color: 'var(--danger)', fontSize: 13, marginBottom: 8 }}>{addError}</div>
            )}
            <input
              className="input"
              placeholder="Username"
              value={addUsername}
              onChange={e => setAddUsername(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleAddFriend()}
              autoFocus
            />
            <div className="modal-actions">
              <button className="btn btn-ghost" onClick={() => setShowAddFriend(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleAddFriend}>Send Request</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
