import { FiPlay, FiPause, FiSkipForward, FiSkipBack } from 'react-icons/fi';

export default function PlayerControls({ isPlaying, currentSong, onPlay, onPause, onNext, onPrevious }) {
  if (!currentSong) return null;

  const progress = currentSong.duration > 0
    ? Math.min((currentSong.progress / currentSong.duration) * 100, 100)
    : 0;

  const formatTime = (ms) => {
    if (!ms) return '0:00';
    const totalSec = Math.floor(ms / 1000);
    const min = Math.floor(totalSec / 60);
    const sec = totalSec % 60;
    return `${min}:${sec.toString().padStart(2, '0')}`;
  };

  return (
    <div className="music-player">
      <div className="player-artwork">
        <img
          src={currentSong.albumArt || '/default-album.png'}
          alt={currentSong.title}
          className={isPlaying ? 'player-artwork-img spinning' : 'player-artwork-img'}
          onError={e => { e.target.src = ''; e.target.style.background = 'var(--border)'; }}
        />
      </div>
      <div className="player-info">
        <div className="player-song-title">{currentSong.title}</div>
        <div className="player-song-artist">{currentSong.artist}</div>
      </div>
      <div className="player-progress">
        <div className="progress-bar">
          <div className="progress-fill" style={{ width: `${progress}%` }} />
        </div>
        <div className="progress-time">
          <span>{formatTime(currentSong.progress)}</span>
          <span>{formatTime(currentSong.duration)}</span>
        </div>
      </div>
      <div className="player-controls">
        <button className="player-btn" onClick={onPrevious} title="Previous">
          <FiSkipBack size={22} />
        </button>
        <button className="player-btn player-btn-play" onClick={isPlaying ? onPause : onPlay} title={isPlaying ? 'Pause' : 'Play'}>
          {isPlaying ? <FiPause size={28} /> : <FiPlay size={28} />}
        </button>
        <button className="player-btn" onClick={onNext} title="Next">
          <FiSkipForward size={22} />
        </button>
      </div>
    </div>
  );
}
