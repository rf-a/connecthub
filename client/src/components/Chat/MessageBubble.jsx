import { formatMessageTime } from '../../utils/helpers';
import { FiCheck, FiCheckCircle } from 'react-icons/fi';

export default function MessageBubble({ message, isOwn, showAvatar }) {
  if (message.messageType === 'system') {
    return (
      <div style={{ textAlign: 'center', margin: '12px 0' }}>
        <span style={{
          fontSize: 12, color: 'var(--text-light)',
          backgroundColor: 'var(--bg-secondary)', padding: '6px 16px',
          borderRadius: 20,
        }}>
          {message.content}
        </span>
      </div>
    );
  }

  const readCount = message.readBy?.length || 0;
  const hasRead = readCount > 0;

  return (
    <div style={{
      display: 'flex',
      flexDirection: isOwn ? 'row-reverse' : 'row',
      alignItems: 'flex-end',
      gap: 6,
      marginBottom: 2,
    }}>
      {showAvatar && !isOwn && (
        <div style={{ width: 28, height: 28, borderRadius: '50%', backgroundColor: 'var(--primary-light)', flexShrink: 0 }} />
      )}

      <div style={{
        maxWidth: '75%',
        backgroundColor: isOwn ? 'var(--primary)' : 'var(--bg-secondary)',
        color: isOwn ? 'white' : 'var(--text-primary)',
        borderRadius: 16,
        padding: '10px 14px',
        borderTopLeftRadius: isOwn ? 16 : 4,
        borderTopRightRadius: isOwn ? 4 : 16,
        boxShadow: 'var(--shadow-sm)',
        border: isOwn ? 'none' : '1px solid var(--border)',
      }}>
        {message.messageType === 'image' ? (
          <div>
            <img
              src={message.fileUrl}
              alt="Shared image"
              style={{ maxWidth: 200, maxHeight: 200, borderRadius: 8, cursor: 'pointer' }}
              onClick={() => window.open(message.fileUrl, '_blank')}
            />
          </div>
        ) : (
          <div style={{ fontSize: 14, lineHeight: 1.5, wordBreak: 'break-word', whiteSpace: 'pre-wrap' }}>
            {message.content}
          </div>
        )}

        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'flex-end',
          gap: 4,
          marginTop: 4,
        }}>
          <span style={{
            fontSize: 11,
            color: isOwn ? 'rgba(255,255,255,0.7)' : 'var(--text-light)',
          }}>
            {formatMessageTime(message.createdAt)}
          </span>
          {isOwn && (
            hasRead ? (
              <FiCheckCircle size={14} style={{ color: isOwn ? 'rgba(255,255,255,0.7)' : 'var(--success)' }} />
            ) : (
              <FiCheck size={14} style={{ color: isOwn ? 'rgba(255,255,255,0.5)' : 'var(--text-light)' }} />
            )
          )}
        </div>
      </div>
    </div>
  );
}
