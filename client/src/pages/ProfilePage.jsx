import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import BottomNav from '../components/Common/BottomNav';
import { FiEdit2, FiLogOut, FiSun, FiMoon, FiChevronRight, FiShield, FiHelpCircle, FiInfo } from 'react-icons/fi';
import { getInitials, getAvatarColor } from '../utils/helpers';

export default function ProfilePage() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const menuItems = [
    { icon: theme === 'dark' ? FiSun : FiMoon, label: `${theme === 'dark' ? 'Light' : 'Dark'} Mode`, action: toggleTheme },
    { icon: FiShield, label: 'Privacy', action: () => {} },
    { icon: FiHelpCircle, label: 'Help', action: () => {} },
    { icon: FiInfo, label: 'About', action: () => {} },
  ];

  return (
    <div className="page">
      <div className="page-header">
        <h1>Profile</h1>
        <div className="page-header-actions">
          <button className="icon-btn" onClick={() => navigate('/profile/edit')}><FiEdit2 /></button>
        </div>
      </div>

      <div className="page-content">
        <div style={{
          display: 'flex', flexDirection: 'column', alignItems: 'center',
          padding: '32px 20px 24px', borderBottom: '1px solid var(--border-light)',
        }}>
          <div className="avatar avatar-lg" style={{ backgroundColor: getAvatarColor(user.displayName), marginBottom: 12 }}>
            {user?.avatar ? <img src={user.avatar} alt="" /> : getInitials(user.displayName)}
          </div>
          <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 4 }}>{user.displayName}</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: 13 }}>@{user.username}</p>
          {user.bio && (
            <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginTop: 8, textAlign: 'center' }}>
              {user.bio}
            </p>
          )}
        </div>

        <div style={{ padding: '8px 0' }}>
          {menuItems.map((item, idx) => (
            <div
              key={idx}
              onClick={item.action}
              style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                padding: '14px 20px', cursor: 'pointer', transition: 'var(--transition)',
              }}
              onMouseEnter={e => e.currentTarget.style.backgroundColor = 'var(--primary-light)'}
              onMouseLeave={e => e.currentTarget.style.backgroundColor = 'transparent'}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <item.icon size={20} style={{ color: 'var(--text-secondary)' }} />
                <span style={{ fontSize: 14, fontWeight: 500 }}>{item.label}</span>
              </div>
              <FiChevronRight size={16} style={{ color: 'var(--text-light)' }} />
            </div>
          ))}
        </div>

        <div style={{ padding: '16px 20px' }}>
          <button
            className="btn btn-danger btn-block"
            onClick={handleLogout}
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
          >
            <FiLogOut /> Sign Out
          </button>
        </div>
      </div>

      <BottomNav />
    </div>
  );
}
