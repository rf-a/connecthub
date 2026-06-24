import { FiMusic, FiPlay } from 'react-icons/fi';

export default function NowPlayingWidget({ currentRoom, currentSong, isPlaying, onClick }) {
  if (!currentRoom) return null;

  return (
    <div className="now-playing-widget" onClick={onClick} style={{
      display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px',
      background: 'var(--primary)', borderRadius: 'var(--radius)',
      cursor: 'pointer', margin: '0 20px 16px',
    }}>
      <div className="now-playing-icon" style={{
        width: 40, height: 40, borderRadius: 10, background: 'rgba(255,255,255,0.2)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
      }}>
        {isPlaying ? (
          <div className="playing-animation" style={{ display: 'flex', gap: 2, alignItems: 'center' }}>
            <span className="playing-bar" /><span className="playing-bar" /><span className="playing-bar" />
          </div>
        ) : (
          <FiMusic size={20} color="#fff" />
        )}
      </div>
      <div style={{ flex: 1, minWidth: 0, color: '#fff' }}>
        <div style={{ fontSize: 13, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {currentSong ? `${currentSong.title} - ${currentSong.artist}` : currentRoom.name}
        </div>
        <div style={{ fontSize: 11, opacity: 0.8, marginTop: 2 }}>
          {currentSong ? 'Now Playing' : `${currentRoom.participants?.length || 0} participant${(currentRoom.participants?.length || 0) !== 1 ? 's' : ''}`}
        </div>
      </div>
      <FiPlay size={18} color="rgba(255,255,255,0.8)" style={{ flexShrink: 0 }} />
    </div>
  );
}
