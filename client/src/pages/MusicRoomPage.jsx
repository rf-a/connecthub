import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { FiArrowLeft, FiUsers, FiLogOut, FiTrash2, FiSend } from 'react-icons/fi';
import PlayerControls from '../components/MusicRoom/PlayerControls';
import QueueList from '../components/MusicRoom/QueueList';
import SearchSongModal from '../components/MusicRoom/SearchSongModal';
import { useAuth } from '../context/AuthContext';
import { useMusic } from '../context/MusicContext';
import { getInitials, getAvatarColor } from '../utils/helpers';

export default function MusicRoomPage() {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const {
    fetchRoom, leaveRoom, deleteRoom,
    addToQueue, removeFromQueue, controlPlayback,
    searchMusic, currentRoom, queue, currentSong, isPlaying,
  } = useMusic();
  const [showSearch, setShowSearch] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      const room = await fetchRoom(roomId);
      if (!room) {
        navigate('/discover');
        return;
      }
      setLoading(false);
    };
    load();
  }, [roomId]);

  const handleLeave = async () => {
    await leaveRoom(roomId);
    navigate('/discover');
  };

  const handleEnd = async () => {
    await deleteRoom(roomId);
    navigate('/discover');
  };

  const handleAddSong = async (song) => {
    await addToQueue(roomId, song);
    setShowSearch(false);
  };

  const handleRemoveSong = async (songId) => {
    await removeFromQueue(roomId, songId);
  };

  const isHost = currentRoom?.hostId?._id === user?._id;

  if (loading) {
    return (
      <div className="page">
        <div className="loading" style={{ height: '100vh' }}>
          <div className="spinner" />
          <p>Loading room...</p>
        </div>
      </div>
    );
  }

  if (!currentRoom) {
    return (
      <div className="page">
        <div className="empty-state" style={{ height: '100vh' }}>
          <p>Room not found</p>
          <button className="btn btn-primary" onClick={() => navigate('/discover')}>
            Back to Discover
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="page-header">
        <button className="icon-btn" onClick={() => navigate('/discover')}>
          <FiArrowLeft size={20} />
        </button>
        <div style={{ flex: 1, marginLeft: 12, minWidth: 0 }}>
          <div style={{ fontWeight: 600, fontSize: 15, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {currentRoom.name}
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 4 }}>
            <FiUsers size={12} /> {currentRoom.participants?.length || 0} participant{(currentRoom.participants?.length || 0) !== 1 ? 's' : ''}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 4 }}>
          <button className="icon-btn" onClick={handleLeave} title="Leave room">
            <FiLogOut size={18} />
          </button>
          {isHost && (
            <button className="icon-btn" onClick={handleEnd} title="End room" style={{ color: 'var(--danger)' }}>
              <FiTrash2 size={18} />
            </button>
          )}
        </div>
      </div>

      <div style={{ padding: '0 20px' }}>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 16 }}>
          {currentRoom.participants?.map(p => (
            <div key={p._id} style={{ textAlign: 'center', minWidth: 48 }}>
              <div style={{
                width: 40, height: 40, borderRadius: '50%', display: 'flex',
                alignItems: 'center', justifyContent: 'center', margin: '0 auto',
                background: getAvatarColor(p.displayName || p.username),
                color: '#fff', fontWeight: 600, fontSize: 14, position: 'relative',
              }}>
                {getInitials(p.displayName || p.username)}
                {p._id === currentRoom.hostId?._id && (
                  <span style={{
                    position: 'absolute', bottom: -2, right: -2,
                    fontSize: 8, background: 'var(--warning)', color: '#fff',
                    borderRadius: 8, padding: '1px 4px', lineHeight: 1.2,
                  }}>H</span>
                )}
              </div>
              <div style={{ fontSize: 10, marginTop: 4, color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {p.displayName || p.username}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div style={{ flex: 1, overflow: 'auto' }}>
        <div style={{ padding: '0 20px' }}>
          <PlayerControls
            isPlaying={isPlaying}
            currentSong={currentSong}
            onPlay={() => controlPlayback(roomId, 'play')}
            onPause={() => controlPlayback(roomId, 'pause')}
            onNext={() => controlPlayback(roomId, 'next')}
            onPrevious={() => controlPlayback(roomId, 'previous')}
          />
        </div>

        <div style={{ padding: '0 20px 80px' }}>
          <QueueList
            queue={queue}
            currentSong={currentSong}
            isHost={isHost}
            onRemove={handleRemoveSong}
            onAddSong={() => setShowSearch(true)}
          />
        </div>
      </div>

      {showSearch && (
        <SearchSongModal
          onClose={() => setShowSearch(false)}
          onAdd={handleAddSong}
          searchMusic={searchMusic}
        />
      )}
    </div>
  );
}
