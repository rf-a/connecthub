import { getInitials, getAvatarColor, formatTime } from '../../utils/helpers';
import { FiMessageCircle } from 'react-icons/fi';

export default function ChatList({ conversations, onlineUsers, currentUserId, onSelect }) {
  if (!conversations || conversations.length === 0) {
    return (
      <div className="empty-state">
        <FiMessageCircle size={48} style={{ opacity: 0.4 }} />
        <h3>No conversations yet</h3>
        <p>Tap the + button to start a new chat</p>
      </div>
    );
  }

  return (
    <div>
      {conversations.map(conv => {
        const otherUser = conv.isGroup ? null : conv.participants?.find(p => p._id !== currentUserId);
        const isOnline = otherUser ? onlineUsers.has(otherUser._id) : false;

        return (
          <div
            key={conv._id}
            onClick={() => onSelect(conv._id)}
            style={{
              display: 'flex',
              alignItems: 'center',
              padding: '12px 20px',
              gap: 12,
              cursor: 'pointer',
              transition: 'var(--transition)',
              borderBottom: '1px solid var(--border-light)',
            }}
            onMouseEnter={e => e.currentTarget.style.backgroundColor = 'var(--primary-light)'}
            onMouseLeave={e => e.currentTarget.style.backgroundColor = 'transparent'}
          >
            <div style={{ position: 'relative' }}>
              {conv.isGroup ? (
                <div className="avatar" style={{ backgroundColor: getAvatarColor(conv.groupName) }}>
                  {getInitials(conv.groupName || 'G')}
                </div>
              ) : (
                <>
                  <div className="avatar" style={{ backgroundColor: getAvatarColor(otherUser?.displayName) }}>
                    {otherUser?.avatar ? (
                      <img src={otherUser.avatar} alt={otherUser.displayName} />
                    ) : (
                      getInitials(otherUser?.displayName)
                    )}
                  </div>
                  {isOnline && <span className="online-dot" />}
                </>
              )}
            </div>

            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                <span style={{ fontWeight: 600, fontSize: 15, color: 'var(--text-primary)' }}>
                  {conv.isGroup ? conv.groupName : (otherUser?.displayName || 'Unknown')}
                </span>
                {conv.lastMessage && (
                  <span style={{ fontSize: 12, color: 'var(--text-light)', flexShrink: 0 }}>
                    {formatTime(conv.lastMessage.createdAt)}
                  </span>
                )}
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{
                  fontSize: 13,
                  color: 'var(--text-secondary)',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                  maxWidth: '200px',
                }}>
                  {conv.lastMessage?.content || (conv.isGroup ? 'Group created' : 'Start chatting')}
                </span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
