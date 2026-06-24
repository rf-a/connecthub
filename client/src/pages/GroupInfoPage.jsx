import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { FiArrowLeft, FiUserMinus, FiLogOut } from 'react-icons/fi';
import { getInitials, getAvatarColor } from '../utils/helpers';

export default function GroupInfoPage() {
  const { conversationId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [conversation, setConversation] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await axios.get(`/api/conversations/${conversationId}`);
        setConversation(data);
      } catch (err) {
        console.error('Failed to load group:', err);
        navigate('/');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [conversationId, navigate]);

  const handleRemoveMember = async (userId) => {
    if (!window.confirm('Remove this member?')) return;
    try {
      await axios.delete(`/api/groups/${conversationId}/members/${userId}`);
      const { data } = await axios.get(`/api/conversations/${conversationId}`);
      setConversation(data);
    } catch (err) {
      console.error('Failed to remove member:', err);
    }
  };

  const handleLeaveGroup = async () => {
    if (!window.confirm('Leave this group?')) return;
    try {
      await axios.post(`/api/groups/${conversationId}/leave`);
      navigate('/');
    } catch (err) {
      console.error('Failed to leave group:', err);
    }
  };

  if (loading) return <div className="loading"><div className="spinner" /></div>;
  if (!conversation) return null;

  const isAdmin = conversation.groupAdmin === user._id || conversation.groupAdmin?._id === user._id;

  return (
    <div className="page">
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button className="icon-btn" onClick={() => navigate(`/chat/${conversationId}`)}><FiArrowLeft /></button>
          <h1 style={{ fontSize: 18 }}>Group Info</h1>
        </div>
      </div>

      <div className="page-content">
        <div style={{
          display: 'flex', flexDirection: 'column', alignItems: 'center',
          padding: '32px 20px 24px', borderBottom: '1px solid var(--border-light)',
        }}>
          <div className="avatar avatar-lg" style={{ backgroundColor: getAvatarColor(conversation.groupName), marginBottom: 12 }}>
            {getInitials(conversation.groupName || 'G')}
          </div>
          <h2 style={{ fontSize: 20, fontWeight: 700 }}>{conversation.groupName}</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginTop: 4 }}>
            {conversation.participants?.length || 0} members
          </p>
          {isAdmin && <span style={{ fontSize: 12, color: 'var(--primary)', fontWeight: 600, marginTop: 4 }}>Admin</span>}
        </div>

        <div style={{ padding: '16px 20px' }}>
          <h3 style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 12 }}>
            Members
          </h3>
          {conversation.participants?.map(p => {
            const isMemberAdmin = p._id === conversation.groupAdmin || p._id === conversation.groupAdmin?._id;
            return (
              <div key={p._id} style={{
                display: 'flex', alignItems: 'center', gap: 12, padding: '8px 0',
              }}>
                <div className="avatar avatar-sm" style={{ backgroundColor: getAvatarColor(p.displayName) }}>
                  {getInitials(p.displayName)}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: 14 }}>
                    {p.displayName}
                    {isMemberAdmin && <span style={{ fontSize: 11, color: 'var(--primary)', marginLeft: 6 }}>(Admin)</span>}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-light)' }}>@{p.username}</div>
                </div>
                {isAdmin && !isMemberAdmin && (
                  <button className="icon-btn" onClick={() => handleRemoveMember(p._id)} style={{ color: 'var(--danger)' }}>
                    <FiUserMinus />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        <div style={{ padding: '16px 20px' }}>
          <button
            className="btn btn-danger btn-block"
            onClick={handleLeaveGroup}
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
          >
            <FiLogOut /> Leave Group
          </button>
        </div>
      </div>
    </div>
  );
}
