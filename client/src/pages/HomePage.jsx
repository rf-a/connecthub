import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { useTheme } from '../context/ThemeContext';
import BottomNav from '../components/Common/BottomNav';
import ChatList from '../components/ChatList/ChatList';
import NewChatModal from '../components/ChatList/NewChatModal';
import { FiSearch, FiSun, FiMoon, FiEdit3 } from 'react-icons/fi';

export default function HomePage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { socket, onlineUsers } = useSocket();
  const { theme, toggleTheme } = useTheme();
  const [conversations, setConversations] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [showNewChat, setShowNewChat] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadConversations = useCallback(async () => {
    try {
      const { data } = await axios.get('/api/conversations');
      setConversations(data);
    } catch (err) {
      console.error('Failed to load conversations:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  useEffect(() => {
    if (!socket) return;

    const handleUpdate = () => loadConversations();
    socket.on('conversation:update', handleUpdate);
    socket.on('message:new', handleUpdate);

    return () => {
      socket.off('conversation:update', handleUpdate);
      socket.off('message:new', handleUpdate);
    };
  }, [socket, loadConversations]);

  const filteredConversations = conversations.filter(c => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    if (c.isGroup) return c.groupName?.toLowerCase().includes(q);
    const other = c.participants?.find(p => p._id !== user._id);
    return other?.displayName?.toLowerCase().includes(q) || other?.username?.toLowerCase().includes(q);
  });

  return (
    <div className="page">
      <div className="page-header">
        <h1>ConnectHub</h1>
        <div className="page-header-actions">
          <button className="icon-btn" onClick={toggleTheme} title="Toggle theme">
            {theme === 'dark' ? <FiSun /> : <FiMoon />}
          </button>
        </div>
      </div>

      <div className="page-content">
        <div className="search-bar">
          <FiSearch className="search-icon" />
          <input
            type="text"
            placeholder="Search conversations..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
          />
        </div>

        {loading ? (
          <div className="loading"><div className="spinner"></div></div>
        ) : (
          <ChatList
            conversations={filteredConversations}
            onlineUsers={onlineUsers}
            currentUserId={user._id}
            onSelect={(convId) => navigate(`/chat/${convId}`)}
          />
        )}
      </div>

      <button className="fab" onClick={() => setShowNewChat(true)} title="New chat">
        <FiEdit3 />
      </button>

      <BottomNav />

      {showNewChat && (
        <NewChatModal
          onClose={() => setShowNewChat(false)}
          onConversationCreated={(convId) => {
            setShowNewChat(false);
            navigate(`/chat/${convId}`);
          }}
        />
      )}
    </div>
  );
}
