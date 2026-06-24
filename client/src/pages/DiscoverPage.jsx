import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiMusic, FiUsers, FiPlus, FiUser } from 'react-icons/fi';
import BottomNav from '../components/Common/BottomNav';
import CreateRoomModal from '../components/MusicRoom/CreateRoomModal';
import NowPlayingWidget from '../components/MusicRoom/NowPlayingWidget';
import { useAuth } from '../context/AuthContext';
import { useMusic } from '../context/MusicContext';
import { useSocket } from '../context/SocketContext';
import { getInitials, getAvatarColor } from '../utils/helpers';

export default function DiscoverPage() {
  const { user } = useAuth();
  const { socket } = useSocket();
  const navigate = useNavigate();
  const {
    activeRooms, myRooms, invites, currentRoom, currentSong, isPlaying,
    createRoom, joinRoom, respondToInvite, fetchActiveRooms, fetchMyRooms, fetchInvites,
  } = useMusic();
  const [showCreateModal, setShowCreateModal] = useState(false);

  useEffect(() => {
    fetchActiveRooms();
    fetchMyRooms();
    fetchInvites();
  }, []);

  const handleCreateRoom = async (name) => {
    const room = await createRoom(name);
    navigate(`/music/${room._id}`);
  };

  const handleJoinRoom = async (roomId) => {
    try {
      const room = await joinRoom(roomId);
      navigate(`/music/${room._id}`);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to join room');
    }
  };

  const handleRespondInvite = (inviteId, roomId, status) => {
    respondToInvite(inviteId, roomId, status);
  };

  const isParticipant = (roomId) => {
    return myRooms.some(r => r._id === roomId);
  };

  return (
    <div className="page">
      <div className="page-header">
        <h1>Discover</h1>
      </div>

      <div className="page-content" style={{ paddingBottom: 80 }}>
        {currentRoom && (
          <NowPlayingWidget
            currentRoom={currentRoom}
            currentSong={currentSong}
            isPlaying={isPlaying}
            onClick={() => navigate(`/music/${currentRoom._id}`)}
          />
        )}

        {invites.length > 0 && (
          <div style={{ margin: '0 20px 16px' }}>
            <h3 style={{ fontSize: 14, color: 'var(--text-secondary)', marginBottom: 8 }}>
              Room Invitations
            </h3>
            {invites.map(invite => (
              <div key={invite._id} style={{
                background: 'var(--bg-secondary)', borderRadius: 'var(--radius)',
                padding: 12, marginBottom: 8, border: '1px solid var(--border)',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                  <div style={{
                    width: 36, height: 36, borderRadius: '50%', display: 'flex',
                    alignItems: 'center', justifyContent: 'center',
                    background: getAvatarColor(invite.fromUserId?.displayName || invite.fromUserId?.username),
                    color: '#fff', fontWeight: 600, fontSize: 13,
                  }}>
                    {getInitials(invite.fromUserId?.displayName || invite.fromUserId?.username)}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 500, fontSize: 13 }}>
                      {invite.fromUserId?.displayName || invite.fromUserId?.username}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                      invited you to <strong>{invite.roomId?.name}</strong>
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button className="btn btn-sm btn-primary" style={{ flex: 1 }}
                    onClick={() => handleRespondInvite(invite._id, invite.roomId?._id, 'accepted')}>
                    Join
                  </button>
                  <button className="btn btn-sm btn-secondary" style={{ flex: 1 }}
                    onClick={() => handleRespondInvite(invite._id, invite.roomId?._id, 'declined')}>
                    Decline
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <div style={{ margin: '0 20px 16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <h3 style={{ fontSize: 14, color: 'var(--text-secondary)' }}>
              Music Rooms
            </h3>
            <button className="btn btn-sm btn-primary" onClick={() => setShowCreateModal(true)}>
              <FiPlus size={14} style={{ marginRight: 4 }} /> Create Room
            </button>
          </div>

          {activeRooms.length === 0 ? (
            <div className="empty-state" style={{ padding: '40px 20px' }}>
              <FiMusic size={48} style={{ opacity: 0.3 }} />
              <h3>No Active Rooms</h3>
              <p style={{ fontSize: 13, color: 'var(--text-secondary)', textAlign: 'center', marginTop: 4 }}>
                Create a music room and invite friends to listen together!
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {activeRooms.map(room => (
                <div key={room._id} className="chat-item" style={{
                  display: 'flex', alignItems: 'center', gap: 12, padding: 12,
                  background: 'var(--bg-secondary)', borderRadius: 'var(--radius)',
                  border: '1px solid var(--border)', cursor: 'pointer',
                }} onClick={() => isParticipant(room._id) ? navigate(`/music/${room._id}`) : handleJoinRoom(room._id)}>
                  <div style={{
                    width: 44, height: 44, borderRadius: 12,
                    background: 'var(--primary-light)', display: 'flex',
                    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                  }}>
                    <FiMusic size={20} color="var(--primary)" />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: 14, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {room.name}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2, display: 'flex', alignItems: 'center', gap: 4 }}>
                      <FiUser size={11} /> {room.participants?.length || 0}
                      <span style={{ margin: '0 4' }}>·</span>
                      Host: {room.hostId?.displayName || room.hostId?.username}
                    </div>
                  </div>
                  <button className="btn btn-sm" style={{
                    background: isParticipant(room._id) ? 'var(--primary)' : 'var(--primary-light)',
                    color: isParticipant(room._id) ? '#fff' : 'var(--primary)',
                  }}>
                    {isParticipant(room._id) ? 'Open' : 'Join'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {showCreateModal && (
        <CreateRoomModal
          onClose={() => setShowCreateModal(false)}
          onCreate={handleCreateRoom}
        />
      )}

      <BottomNav />
    </div>
  );
}
