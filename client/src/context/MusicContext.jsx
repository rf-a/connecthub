import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { useSocket } from './SocketContext';
import { useAuth } from './AuthContext';

const MusicContext = createContext();
export const useMusic = () => useContext(MusicContext);

export const MusicProvider = ({ children }) => {
  const { socket } = useSocket();
  const { user } = useAuth();
  const [currentRoom, setCurrentRoom] = useState(null);
  const [activeRooms, setActiveRooms] = useState([]);
  const [myRooms, setMyRooms] = useState([]);
  const [invites, setInvites] = useState([]);
  const [queue, setQueue] = useState([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentSong, setCurrentSong] = useState(null);

  const fetchActiveRooms = useCallback(async () => {
    try {
      const res = await axios.get('/api/music/active-rooms');
      setActiveRooms(res.data);
    } catch (err) {
      console.warn('Failed to fetch active rooms');
    }
  }, []);

  const fetchMyRooms = useCallback(async () => {
    try {
      const res = await axios.get('/api/music/my-rooms');
      setMyRooms(res.data);
    } catch (err) {
      console.warn('Failed to fetch my rooms');
    }
  }, []);

  const fetchInvites = useCallback(async () => {
    try {
      const res = await axios.get('/api/music/my-invites');
      setInvites(res.data);
    } catch (err) {
      console.warn('Failed to fetch invites');
    }
  }, []);

  useEffect(() => {
    if (!socket || !user) return;

    socket.on('music:room:expired', ({ roomId }) => {
      if (currentRoom?._id === roomId) {
        setCurrentRoom(null);
        setQueue([]);
        setCurrentSong(null);
        setIsPlaying(false);
      }
      fetchActiveRooms();
      fetchMyRooms();
    });

    socket.on('music:room:updated', () => {
      fetchActiveRooms();
    });

    socket.on('music:participant:joined', ({ roomId }) => {
      if (currentRoom?._id === roomId) fetchRoom(roomId);
    });

    socket.on('music:participant:left', ({ roomId }) => {
      if (currentRoom?._id === roomId) fetchRoom(roomId);
    });

    socket.on('music:invite:received', () => {
      fetchInvites();
    });

    socket.on('music:queue:updated', (updatedQueue) => {
      setQueue(updatedQueue || []);
    });

    socket.on('music:playback:state', (state) => {
      setIsPlaying(state.isPlaying);
      if (state.currentSong) setCurrentSong(state.currentSong);
    });

    socket.on('music:song:changed', ({ currentSong: cs, queue: q }) => {
      if (cs) setCurrentSong(cs);
      if (q) setQueue(q);
    });

    fetchActiveRooms();
    fetchMyRooms();
    fetchInvites();

    return () => {
      socket.off('music:room:expired');
      socket.off('music:room:updated');
      socket.off('music:participant:joined');
      socket.off('music:participant:left');
      socket.off('music:invite:received');
      socket.off('music:queue:updated');
      socket.off('music:playback:state');
      socket.off('music:song:changed');
    };
  }, [socket, user]);

  const fetchRoom = async (roomId) => {
    try {
      const res = await axios.get(`/api/music/rooms/${roomId}`);
      setCurrentRoom(res.data);
      setQueue(res.data.queue || []);
      setCurrentSong(res.data.currentSong || null);
      setIsPlaying(res.data.isPlaying || false);
      return res.data;
    } catch (err) {
      return null;
    }
  };

  const createRoom = async (name) => {
    const res = await axios.post('/api/music/rooms', { name });
    const room = res.data;
    setCurrentRoom(room);
    setQueue(room.queue || []);
    setCurrentSong(room.currentSong || null);
    setIsPlaying(room.isPlaying || false);
    if (socket) {
      socket.emit('music:room:create', { name });
    }
    fetchActiveRooms();
    fetchMyRooms();
    return room;
  };

  const joinRoom = async (roomId) => {
    const res = await axios.post(`/api/music/rooms/${roomId}/join`);
    const room = res.data;
    setCurrentRoom(room);
    setQueue(room.queue || []);
    setCurrentSong(room.currentSong || null);
    setIsPlaying(room.isPlaying || false);
    if (socket) {
      socket.emit('music:room:join', { roomId });
      socket.emit('conversation:join', `music:${roomId}`);
    }
    fetchActiveRooms();
    fetchMyRooms();
    return room;
  };

  const leaveRoom = async (roomId) => {
    await axios.post(`/api/music/rooms/${roomId}/leave`);
    setCurrentRoom(null);
    setQueue([]);
    setCurrentSong(null);
    setIsPlaying(false);
    if (socket) {
      socket.emit('music:room:leave', { roomId });
    }
    fetchActiveRooms();
    fetchMyRooms();
  };

  const deleteRoom = async (roomId) => {
    await axios.delete(`/api/music/rooms/${roomId}`);
    setCurrentRoom(null);
    setQueue([]);
    setCurrentSong(null);
    setIsPlaying(false);
    fetchActiveRooms();
    fetchMyRooms();
  };

  const addToQueue = async (roomId, song) => {
    await axios.post(`/api/music/rooms/${roomId}/queue`, song);
    if (socket) {
      socket.emit('music:queue:add', { roomId, song });
    }
  };

  const removeFromQueue = async (roomId, songId) => {
    await axios.delete(`/api/music/rooms/${roomId}/queue/${songId}`);
    if (socket) {
      socket.emit('music:queue:remove', { roomId, songId });
    }
  };

  const reorderQueue = async (roomId, songOrder) => {
    await axios.put(`/api/music/rooms/${roomId}/queue/reorder`, { songOrder });
    const res = await axios.get(`/api/music/rooms/${roomId}/queue`);
    setQueue(res.data.queue);
  };

  const controlPlayback = async (roomId, action) => {
    await axios.post(`/api/music/rooms/${roomId}/playback`, { action });
    if (socket) {
      if (action === 'play') socket.emit('music:playback:play', { roomId });
      else if (action === 'pause') socket.emit('music:playback:pause', { roomId });
      else if (action === 'next') socket.emit('music:playback:next', { roomId });
    }
  };

  const sendInvite = async (roomId, targetUserId) => {
    await axios.post(`/api/music/rooms/${roomId}/invite`, { userId: targetUserId });
  };

  const respondToInvite = async (inviteId, roomId, status) => {
    await axios.put(`/api/music/rooms/${roomId}/invite/${inviteId}`, { status });
    if (status === 'accepted') {
      await joinRoom(roomId);
    }
    fetchInvites();
  };

  const searchMusic = async (query, source) => {
    const res = await axios.get('/api/music/search', { params: { q: query, source } });
    return res.data;
  };

  return (
    <MusicContext.Provider value={{
      currentRoom, activeRooms, myRooms, invites, queue, isPlaying, currentSong,
      createRoom, joinRoom, leaveRoom, deleteRoom, fetchRoom,
      addToQueue, removeFromQueue, reorderQueue, controlPlayback,
      sendInvite, respondToInvite, searchMusic,
      fetchActiveRooms, fetchMyRooms, fetchInvites,
    }}>
      {children}
    </MusicContext.Provider>
  );
};
