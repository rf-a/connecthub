import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import MessageBubble from '../components/Chat/MessageBubble';
import ChatInput from '../components/Chat/ChatInput';
import { FiArrowLeft, FiInfo, FiTrash2 } from 'react-icons/fi';
import { getInitials, getAvatarColor, formatMessageTime } from '../utils/helpers';

export default function ChatView() {
  const { conversationId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { socket, onlineUsers } = useSocket();
  const [conversation, setConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [typingUsers, setTypingUsers] = useState({});
  const messagesEndRef = useRef(null);

  useEffect(() => {
    const loadConversation = async () => {
      try {
        const { data } = await axios.get(`/api/conversations/${conversationId}`);
        setConversation(data);
      } catch (err) {
        console.error('Failed to load conversation:', err);
        navigate('/');
      }
    };

    const loadMessages = async () => {
      try {
        const { data } = await axios.get(`/api/messages/${conversationId}`);
        setMessages(data.messages);
      } catch (err) {
        console.error('Failed to load messages:', err);
      } finally {
        setLoading(false);
      }
    };

    loadConversation();
    loadMessages();
  }, [conversationId, navigate]);

  useEffect(() => {
    if (!socket) return;

    socket.emit('conversation:join', conversationId);

    socket.on('message:new', (message) => {
      if (message.conversation === conversationId || message.conversation?._id === conversationId) {
        setMessages(prev => [...prev, message]);
      }
    });

    socket.on('message:typing', ({ conversationId: convId, userId: typingUserId, typing }) => {
      if (convId === conversationId && typingUserId !== user._id) {
        setTypingUsers(prev => ({ ...prev, [typingUserId]: typing }));
      }
    });

    socket.on('message:read-receipt', ({ conversationId: convId, userId: readUserId }) => {
      if (convId === conversationId) {
        setMessages(prev => prev.map(msg => {
          if (msg.sender?._id !== user._id && msg.sender !== user._id) return msg;
          const alreadyRead = msg.readBy?.some(r => r.user?._id === readUserId || r.user === readUserId);
          if (alreadyRead) return msg;
          return {
            ...msg,
            readBy: [...(msg.readBy || []), { user: { _id: readUserId }, readAt: new Date() }],
          };
        }));
      }
    });

    return () => {
      socket.emit('conversation:leave', conversationId);
      socket.off('message:new');
      socket.off('message:typing');
      socket.off('message:read-receipt');
    };
  }, [socket, conversationId, user._id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typingUsers]);

  const markAsRead = useCallback(() => {
    if (socket) {
      socket.emit('message:read', { conversationId });
    }
  }, [socket, conversationId]);

  useEffect(() => {
    markAsRead();
  }, [markAsRead, messages.length]);

  const handleSend = useCallback((content, messageType = 'text') => {
    if (!socket || !content.trim()) return;
    socket.emit('message:send', { conversationId, content, messageType });
  }, [socket, conversationId]);

  const handleTyping = useCallback((isTyping) => {
    if (!socket) return;
    socket.emit('message:typing', { conversationId, isTyping });
  }, [socket, conversationId]);

  const otherUser = conversation && !conversation.isGroup
    ? conversation.participants?.find(p => p._id !== user._id)
    : null;

  const isOnline = otherUser ? onlineUsers.has(otherUser._id) : false;
  const typingList = Object.entries(typingUsers).filter(([_, v]) => v).map(([id]) => id);
  const isTyping = typingList.length > 0;

  const handleDeleteConversation = async () => {
    if (window.confirm('Delete this conversation?')) {
      try {
        await axios.delete(`/api/conversations/${conversationId}`);
        navigate('/');
      } catch (err) {
        console.error('Failed to delete:', err);
      }
    }
  };

  if (loading) {
    return <div className="loading"><div className="spinner"></div></div>;
  }

  const groupInfo = conversation?.isGroup ? conversation : null;

  return (
    <div className="page">
      <div className="page-header" style={{ padding: '12px 16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button className="icon-btn" onClick={() => navigate('/')}><FiArrowLeft /></button>
          <div style={{ position: 'relative' }}>
            <div className="avatar avatar-sm" style={{ backgroundColor: groupInfo ? getAvatarColor(groupInfo.groupName) : getAvatarColor(otherUser?.displayName) }}>
              {groupInfo ? getInitials(groupInfo.groupName || 'G') : (
                otherUser?.avatar ? <img src={otherUser.avatar} alt="" /> : getInitials(otherUser?.displayName)
              )}
            </div>
            {!groupInfo && isOnline && <span className="online-dot" />}
          </div>
          <div>
            <div style={{ fontWeight: 600, fontSize: 15 }}>
              {groupInfo ? groupInfo.groupName : (otherUser?.displayName || 'Unknown')}
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
              {groupInfo ? `${groupInfo.participants?.length || 0} members` : (isOnline ? 'Online' : 'Offline')}
            </div>
          </div>
        </div>
        <div className="page-header-actions">
          {groupInfo && (
            <button className="icon-btn" onClick={() => navigate(`/group/${conversationId}`)}><FiInfo /></button>
          )}
          <button className="icon-btn" onClick={handleDeleteConversation}><FiTrash2 /></button>
        </div>
      </div>

      <div style={{
        flex: 1, overflowY: 'auto', padding: '8px 16px',
        display: 'flex', flexDirection: 'column', gap: 4,
        backgroundColor: 'var(--bg)',
      }}>
        {messages.length === 0 && (
          <div className="empty-state" style={{ flex: 1 }}>
            <p>No messages yet. Say hello!</p>
          </div>
        )}

        {messages.map((msg, idx) => {
          const prevMsg = idx > 0 ? messages[idx - 1] : null;
          const showTime = !prevMsg ||
            new Date(msg.createdAt).getTime() - new Date(prevMsg.createdAt).getTime() > 300000;

          return (
            <div key={msg._id || idx}>
              {showTime && (
                <div style={{ textAlign: 'center', margin: '8px 0' }}>
                  <span style={{
                    fontSize: 11, color: 'var(--text-light)', backgroundColor: 'var(--bg-secondary)',
                    padding: '4px 10px', borderRadius: 10,
                  }}>
                    {formatMessageTime(msg.createdAt)}
                  </span>
                </div>
              )}
              <MessageBubble
                message={msg}
                isOwn={msg.sender?._id === user._id || msg.sender === user._id}
                showAvatar={!!groupInfo && msg.messageType !== 'system'}
              />
            </div>
          );
        })}

        {isTyping && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '4px 0' }}>
            <div className="avatar avatar-sm" style={{ backgroundColor: getAvatarColor(otherUser?.displayName), width: 28, height: 28, fontSize: 10 }}>
              {getInitials(otherUser?.displayName)}
            </div>
            <div style={{
              backgroundColor: 'var(--bg-secondary)', borderRadius: 'var(--radius)',
              padding: '8px 14px', fontSize: 13, color: 'var(--text-secondary)',
            }}>
              typing...
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      <ChatInput onSend={handleSend} onTyping={handleTyping} />
    </div>
  );
}
