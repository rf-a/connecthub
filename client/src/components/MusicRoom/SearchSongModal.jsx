import { useState, useEffect, useRef } from 'react';
import { FiX, FiSearch, FiMusic } from 'react-icons/fi';

export default function SearchSongModal({ onClose, onAdd, searchMusic }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const debounceRef = useRef(null);

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      return;
    }
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      setLoading(true);
      setError('');
      try {
        const data = await searchMusic(query.trim());
        setResults(data);
      } catch (err) {
        setError('Search failed. Check API configuration.');
      } finally {
        setLoading(false);
      }
    }, 400);
    return () => clearTimeout(debounceRef.current);
  }, [query]);

  const handleAdd = (song) => {
    onAdd({
      songId: song.id,
      title: song.title,
      artist: song.artist,
      albumArt: song.albumArt,
      duration: song.duration,
      source: song.source,
    });
  };

  const formatDuration = (ms) => {
    if (!ms) return '0:00';
    const min = Math.floor(ms / 60000);
    const sec = Math.floor((ms % 60000) / 1000);
    return `${min}:${sec.toString().padStart(2, '0')}`;
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()} style={{ maxHeight: '80vh', display: 'flex', flexDirection: 'column' }}>
        <div className="modal-header">
          <h2>Add Song</h2>
          <button className="icon-btn" onClick={onClose}><FiX size={20} /></button>
        </div>
        <div style={{ padding: '0 20px 12px' }}>
          <div className="search-bar">
            <FiSearch size={18} />
            <input
              className="input"
              type="text"
              placeholder="Search songs..."
              value={query}
              onChange={e => setQuery(e.target.value)}
              autoFocus
            />
          </div>
        </div>
        <div style={{ flex: 1, overflow: 'auto', padding: '0 20px 20px' }}>
          {loading && (
            <div className="loading" style={{ padding: 40 }}>
              <div className="spinner" />
              <p>Searching...</p>
            </div>
          )}
          {error && (
            <p style={{ color: 'var(--danger)', textAlign: 'center', padding: 20, fontSize: 13 }}>
              {error}
            </p>
          )}
          {!loading && !error && results.length === 0 && query.trim() && (
            <div className="empty-state" style={{ padding: 40 }}>
              <FiMusic size={48} style={{ opacity: 0.3 }} />
              <p style={{ fontSize: 13, marginTop: 8 }}>No results found</p>
            </div>
          )}
          {results.map((song) => (
            <div
              key={song.id}
              className="search-result-item"
              onClick={() => handleAdd(song)}
              style={{
                display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0',
                cursor: 'pointer', borderBottom: '1px solid var(--border-light)',
              }}
            >
              <img
                src={song.albumArt || '/default-album.png'}
                alt=""
                style={{ width: 44, height: 44, borderRadius: 8, objectFit: 'cover', background: 'var(--border)' }}
                onError={e => { e.target.src = ''; e.target.style.background = 'var(--border)'; }}
              />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 500, fontSize: 14, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {song.title}
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                  {song.artist}
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 11, color: 'var(--text-light)' }}>
                  {song.source === 'youtube' ? 'YT' : 'SP'}
                </span>
                <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                  {formatDuration(song.duration)}
                </span>
                <button
                  className="btn btn-sm btn-primary"
                  onClick={(e) => { e.stopPropagation(); handleAdd(song); }}
                >
                  Add
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
