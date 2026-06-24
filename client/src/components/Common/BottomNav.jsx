import { useNavigate, useLocation } from 'react-router-dom';
import { FiMessageSquare, FiUsers, FiCompass, FiUser } from 'react-icons/fi';

export default function BottomNav() {
  const navigate = useNavigate();
  const location = useLocation();

  const isActive = (path) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  const items = [
    { path: '/', icon: FiMessageSquare, label: 'Chats' },
    { path: '/contacts', icon: FiUsers, label: 'Contacts' },
    { path: '/discover', icon: FiCompass, label: 'Discover' },
    { path: '/profile', icon: FiUser, label: 'Profile' },
  ];

  return (
    <nav className="bottom-nav">
      {items.map(item => (
        <button
          key={item.path}
          className={`nav-item ${isActive(item.path) ? 'active' : ''}`}
          onClick={() => navigate(item.path)}
        >
          <item.icon className="nav-icon" />
          <span className="nav-label">{item.label}</span>
        </button>
      ))}
    </nav>
  );
}
