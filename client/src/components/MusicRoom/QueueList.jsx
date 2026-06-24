import { FiX, FiMusic } from 'react-icons/fi';
import { getInitials, getAvatarColor } from '../../utils/helpers';

export default function QueueList({ queue, currentSong, isHost, onRemove, onAddSong }) {
  const pending = queue.filter(q => q.status === 'pending' || q.status === 'playing' && q._id !== currentSong?._id);

  const formatDuration = (ms) => {
    if (!ms) return '0:00';
    const min = Math.floor(ms / 60000);
    const sec = Math.floor((ms % 60000) / 1000);
    return `${min}:${sec.toString().padStart(2, '0')}`;
  };

  return (
    <div className="music-queue">
      <div className="queue-header">
        <h3>Queue</h3>
        <button className="btn btn-sm btn-primary" onClick={onAddSong}>
          + Add Song
        </button>
      </div>
      {pending.length === 0 ? (
        <div className="empty-state" style={{ padding: 32 }}>
          <FiMusic size={36} style={{ opacity: 0.3 }} />
          <p style={{ fontSize: 13, marginTop: 8, color: 'var(--text-light)' }}>
            Queue is empty. Add some songs!
          </p>
        </div>
      ) : (
        <div className="queue-list">
          {pending.map((item, index) => (
            <div key={item._id} className="queue-item" style={{
              display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0',
              borderBottom: '1px solid var(--border-light)',
            }}>
              <span className="queue-index" style={{
                width: 20, fontSize: 12, color: 'var(--text-light)', textAlign: 'center',
              }}>
                {index + 1}
              </span>
              <img
                src={item.albumArt || ''}
                alt=""
                style={{ width: 36, height: 36, borderRadius: 6, objectFit: 'cover', background: 'var(--border)' }}
                onError={e => { e.target.src = ''; e.target.style.background = 'var(--border)'; }}
              />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 500, fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {item.title}
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                  {item.artist}
                </div>
              </div>
              <span style={{ fontSize: 11, color: 'var(--text-light)', marginRight: 8 }}>
                {item.source === 'youtube' ? 'YT' : 'SP'}
              </span>
              <span style={{ fontSize: 11, color: 'var(--text-secondary)', marginRight: 8 }}>
                {formatDuration(item.duration)}
              </span>
              {item.addedBy && (
                <div style={{ fontSize: 11, color: 'var(--text-light)' }}>
                  <span style={{
                    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                    width: 20, height: 20, borderRadius: '50%', fontSize: 9, fontWeight: 600,
                    background: getAvatarColor(item.addedBy.displayName || item.addedBy.username),
                    color: '#fff',
                  }}>
                    {getInitials(item.addedBy.displayName || item.addedBy.username)}
                  </span>
                </div>
              )}
              {isHost && (
                <button className="icon-btn" style={{ width: 28, height: 28 }}
                  onClick={() => onRemove(item._id)} title="Remove">
                  <FiX size={14} />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
