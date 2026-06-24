import { useState, useRef } from 'react';
import { FiSend, FiSmile } from 'react-icons/fi';

const EMOJIS = ['😀','😃','😄','😁','😅','😂','🤣','😊','😇','🙂','😉','😌','😍','🥰','😘','😗','😋','😛','😜','🤪','😝','🤑','🤗','🤭','🫣','🤫','🤔','😐','😑','😶','🫠','😏','😒','🙄','😬','😮‍💨','🤤','😴','😪','😵','🥴','😎','🤓','🧐','😕','😟','🙁','😮','😯','😲','😳','🥺','😦','😧','😨','😰','😥','😢','😭','😱','😖','😣','😞','😓','😩','😤','😡','😠','🤬','👋','✋','🖐️','✌️','🤞','👍','👎','👊','✊','🤛','🤜','👏','🙌','🤲','🤝','🙏','💪','❤️','🧡','💛','💚','💙','💜','🖤','🤍','🤎','💔','❣️','💕','💞','💓','💗','💖','💘','💝','💟','✨','🌟','⭐','🔥','💯','🎉','🎊','🎈','🎁','💡','📱','💻','⌚','📷','🎵','🎶','🎤','🎧','🎮','🕹️','🎯','🎲','♟️','🏆','🏅','🥇','🥈','🥉','⚽','🏀','🏈','⚾','🎾','🏐','🏉','🎱','🏓','🏸','🥊','🥋','⛳','🎣','🤿','🎿','⛷️','🏂','🪂','🚀','✈️','🚁','🚂','🚗','🚕','🚙','🚌','🏎️','🚓','🚑','🚒','🚲','🛴','🛵','🏍️','⛵','🚤','🛸','🪐','🌍','🌎','🌏','🌋','🌈','☀️','🌤️','⛅','🌧️','⛈️','🌨️','❄️','☃️','🔥','💧','🌊'];

export default function ChatInput({ onSend, onTyping }) {
  const [message, setMessage] = useState('');
  const [showEmoji, setShowEmoji] = useState(false);
  const inputRef = useRef(null);
  const typingTimer = useRef(null);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!message.trim()) return;
    onSend(message);
    setMessage('');
    setShowEmoji(false);
    if (typingTimer.current) clearTimeout(typingTimer.current);
    onTyping(false);
  };

  const handleChange = (e) => {
    setMessage(e.target.value);
    onTyping(true);
    if (typingTimer.current) clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => onTyping(false), 2000);
  };

  const addEmoji = (emoji) => {
    setMessage(prev => prev + emoji);
    inputRef.current?.focus();
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  return (
    <div style={{
      borderTop: '1px solid var(--border)',
      backgroundColor: 'var(--bg-secondary)',
      padding: '8px 12px',
      paddingBottom: 'max(8px, env(safe-area-inset-bottom))',
    }}>
      {showEmoji && (
        <div style={{
          display: 'flex', flexWrap: 'wrap', gap: 4, padding: '8px 4px',
          maxHeight: 160, overflowY: 'auto', borderBottom: '1px solid var(--border-light)',
        }}>
          {EMOJIS.map((emoji, i) => (
            <button
              key={i}
              onClick={() => addEmoji(emoji)}
              style={{
                background: 'none', border: 'none', fontSize: 22, cursor: 'pointer',
                padding: 2, borderRadius: 4, transition: 'var(--transition)',
                lineHeight: 1,
              }}
              onMouseEnter={e => e.currentTarget.style.backgroundColor = 'var(--primary-light)'}
              onMouseLeave={e => e.currentTarget.style.backgroundColor = 'transparent'}
            >
              {emoji}
            </button>
          ))}
        </div>
      )}

      <form onSubmit={handleSubmit} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <button
          type="button"
          className="icon-btn"
          onClick={() => setShowEmoji(!showEmoji)}
          style={{ color: showEmoji ? 'var(--primary)' : 'var(--text-secondary)' }}
        >
          <FiSmile />
        </button>

        <input
          ref={inputRef}
          className="input"
          style={{ borderRadius: 24, padding: '10px 16px', flex: 1 }}
          type="text"
          placeholder="Type a message..."
          value={message}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
        />

        <button
          type="submit"
          className="icon-btn"
          style={{
            backgroundColor: message.trim() ? 'var(--primary)' : 'var(--border)',
            color: message.trim() ? 'white' : 'var(--text-light)',
            width: 44, height: 44,
          }}
          disabled={!message.trim()}
        >
          <FiSend />
        </button>
      </form>
    </div>
  );
}
