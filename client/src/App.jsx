import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import HomePage from './pages/HomePage';
import ChatView from './pages/ChatView';
import ProfilePage from './pages/ProfilePage';
import EditProfilePage from './pages/EditProfilePage';
import ContactsPage from './pages/ContactsPage';
import DiscoverPage from './pages/DiscoverPage';
import MusicRoomPage from './pages/MusicRoomPage';
import GroupCreatePage from './pages/GroupCreatePage';
import GroupInfoPage from './pages/GroupInfoPage';
import LoadingScreen from './components/Common/LoadingScreen';
import { MusicProvider } from './context/MusicContext';

const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <LoadingScreen />;
  if (!user) return <Navigate to="/login" />;
  return (
    <SocketProvider>
      <MusicProvider>
        {children}
      </MusicProvider>
    </SocketProvider>
  );
};

const PublicRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <LoadingScreen />;
  if (user) return <Navigate to="/" />;
  return children;
};

export default function App() {
  return (
    <div className="app-container">
      <Routes>
        <Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />
        <Route path="/register" element={<PublicRoute><RegisterPage /></PublicRoute>} />
        <Route path="/" element={<ProtectedRoute><HomePage /></ProtectedRoute>} />
        <Route path="/chat/:conversationId" element={<ProtectedRoute><ChatView /></ProtectedRoute>} />
        <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
        <Route path="/profile/edit" element={<ProtectedRoute><EditProfilePage /></ProtectedRoute>} />
        <Route path="/contacts" element={<ProtectedRoute><ContactsPage /></ProtectedRoute>} />
        <Route path="/discover" element={<ProtectedRoute><DiscoverPage /></ProtectedRoute>} />
        <Route path="/music/:roomId" element={<ProtectedRoute><MusicRoomPage /></ProtectedRoute>} />
        <Route path="/group/create" element={<ProtectedRoute><GroupCreatePage /></ProtectedRoute>} />
        <Route path="/group/:conversationId" element={<ProtectedRoute><GroupInfoPage /></ProtectedRoute>} />
      </Routes>
    </div>
  );
}
