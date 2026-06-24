const MusicRoom = require('../models/MusicRoom');
const MusicRoomInvite = require('../models/MusicRoomInvite');
const roomManager = require('../services/MusicRoomManager');
const youtube = require('../services/youtube');

const createRoom = async (req, res) => {
  try {
    const { name } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ message: 'Room name is required' });
    }
    const room = await roomManager.createRoom(req.user._id, name.trim());
    const populated = await roomManager.getRoom(room._id);
    return res.status(201).json(populated);
  } catch (error) {
    console.error('Create room error:', error);
    return res.status(500).json({ message: 'Server error' });
  }
};

const getRoom = async (req, res) => {
  try {
    const room = await roomManager.getRoom(req.params.id);
    if (!room || !room.isActive) {
      return res.status(404).json({ message: 'Room not found or expired' });
    }
    return res.json(room);
  } catch (error) {
    console.error('Get room error:', error);
    return res.status(500).json({ message: 'Server error' });
  }
};

const deleteRoom = async (req, res) => {
  try {
    const room = await MusicRoom.findById(req.params.id);
    if (!room) return res.status(404).json({ message: 'Room not found' });
    if (room.hostId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Only host can end the room' });
    }
    await roomManager.terminateRoom(req.params.id);
    return res.json({ message: 'Room ended' });
  } catch (error) {
    console.error('Delete room error:', error);
    return res.status(500).json({ message: 'Server error' });
  }
};

const joinRoom = async (req, res) => {
  try {
    const room = await roomManager.joinRoom(req.params.id, req.user._id);
    const populated = await roomManager.getRoom(room._id);
    return res.json(populated);
  } catch (error) {
    if (error.message.includes('not found') || error.message.includes('expired')) {
      return res.status(404).json({ message: error.message });
    }
    if (error.message.includes('full')) {
      return res.status(400).json({ message: error.message });
    }
    console.error('Join room error:', error);
    return res.status(500).json({ message: 'Server error' });
  }
};

const leaveRoom = async (req, res) => {
  try {
    await roomManager.leaveRoom(req.params.id, req.user._id);
    return res.json({ message: 'Left room' });
  } catch (error) {
    console.error('Leave room error:', error);
    return res.status(500).json({ message: 'Server error' });
  }
};

const getQueue = async (req, res) => {
  try {
    const room = await MusicRoom.findById(req.params.id)
      .populate('queue.addedBy', 'username displayName avatar');
    if (!room || !room.isActive) {
      return res.status(404).json({ message: 'Room not found' });
    }
    return res.json({ queue: room.queue, currentSong: room.currentSong, isPlaying: room.isPlaying });
  } catch (error) {
    console.error('Get queue error:', error);
    return res.status(500).json({ message: 'Server error' });
  }
};

const addToQueue = async (req, res) => {
  try {
    const { songId, title, artist, albumArt, duration, source } = req.body;
    if (!songId || !title) {
      return res.status(400).json({ message: 'songId and title are required' });
    }
    const room = await roomManager.addToQueue(req.params.id, req.user._id, {
      songId, title, artist, albumArt, duration, source,
    });
    const populated = await MusicRoom.findById(room._id)
      .populate('queue.addedBy', 'username displayName avatar');
    roomManager.emitRoomUpdate(req.params.id, 'music:queue:updated', populated.queue);
    if (room.currentSong?.songId) {
      roomManager.emitRoomUpdate(req.params.id, 'music:song:changed', {
        currentSong: room.currentSong,
        queue: populated.queue,
      });
      roomManager.emitRoomUpdate(req.params.id, 'music:playback:state', {
        isPlaying: room.isPlaying,
        currentSong: room.currentSong,
      });
    }
    return res.status(201).json({
      queue: populated.queue,
      currentSong: room.currentSong,
      isPlaying: room.isPlaying,
    });
  } catch (error) {
    if (error.message.includes('not found') || error.message.includes('expired')) {
      return res.status(404).json({ message: error.message });
    }
    console.error('Add to queue error:', error);
    return res.status(500).json({ message: 'Server error' });
  }
};

const removeFromQueue = async (req, res) => {
  try {
    const room = await roomManager.removeFromQueue(req.params.id, req.user._id, req.params.songId);
    const populated = await MusicRoom.findById(room._id)
      .populate('queue.addedBy', 'username displayName avatar');
    roomManager.emitRoomUpdate(req.params.id, 'music:queue:updated', populated.queue);
    return res.json({ queue: populated.queue });
  } catch (error) {
    if (error.message.includes('Only host')) {
      return res.status(403).json({ message: error.message });
    }
    console.error('Remove from queue error:', error);
    return res.status(500).json({ message: 'Server error' });
  }
};

const reorderQueue = async (req, res) => {
  try {
    const { songOrder } = req.body;
    const room = await roomManager.reorderQueue(req.params.id, req.user._id, songOrder);
    return res.json({ queue: room.queue });
  } catch (error) {
    if (error.message.includes('Only host')) {
      return res.status(403).json({ message: error.message });
    }
    console.error('Reorder queue error:', error);
    return res.status(500).json({ message: 'Server error' });
  }
};

const controlPlayback = async (req, res) => {
  try {
    const { action } = req.body;
    if (!['play', 'pause', 'next', 'previous'].includes(action)) {
      return res.status(400).json({ message: 'Invalid action' });
    }
    const room = await roomManager.setPlayback(req.params.id, req.user._id, action);
    if (!room) {
      return res.json({ isPlaying: false, currentSong: null });
    }
    return res.json({ isPlaying: room.isPlaying, currentSong: room.currentSong });
  } catch (error) {
    console.error('Playback control error:', error);
    return res.status(500).json({ message: 'Server error' });
  }
};

const sendInvite = async (req, res) => {
  try {
    const { userId } = req.body;
    const room = await MusicRoom.findById(req.params.id);
    if (!room || !room.isActive) return res.status(404).json({ message: 'Room not found' });
    if (!room.participants.some(p => p.toString() === req.user._id.toString())) {
      return res.status(403).json({ message: 'You must be in the room to invite' });
    }

    const existing = await MusicRoomInvite.findOne({
      roomId: req.params.id,
      toUserId: userId,
      status: 'pending',
    });
    if (existing) return res.status(400).json({ message: 'Invite already sent' });

    const invite = await MusicRoomInvite.create({
      roomId: req.params.id,
      fromUserId: req.user._id,
      toUserId: userId,
      expiresAt: new Date(Date.now() + 5 * 60 * 1000),
    });

    const populatedInvite = await MusicRoomInvite.findById(invite._id)
      .populate('fromUserId', 'username displayName avatar')
      .populate('roomId', 'name');

    if (roomManager.io) {
      roomManager.io.to(userId.toString()).emit('music:invite:received', populatedInvite);
    }

    return res.status(201).json(populatedInvite);
  } catch (error) {
    console.error('Send invite error:', error);
    return res.status(500).json({ message: 'Server error' });
  }
};

const respondToInvite = async (req, res) => {
  try {
    const { status } = req.body;
    if (!['accepted', 'declined'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }

    const invite = await MusicRoomInvite.findById(req.params.inviteId);
    if (!invite) return res.status(404).json({ message: 'Invite not found' });
    if (invite.toUserId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not your invite' });
    }
    if (invite.status !== 'pending') {
      return res.status(400).json({ message: 'Invite already responded' });
    }

    invite.status = status;
    await invite.save();

    if (status === 'accepted') {
      await roomManager.joinRoom(invite.roomId.toString(), req.user._id);
    }

    const populatedInvite = await MusicRoomInvite.findById(invite._id)
      .populate('fromUserId', 'username displayName avatar')
      .populate('roomId', 'name');

    return res.json(populatedInvite);
  } catch (error) {
    console.error('Respond to invite error:', error);
    return res.status(500).json({ message: 'Server error' });
  }
};

const getActiveRooms = async (req, res) => {
  try {
    const rooms = await roomManager.getActiveRooms();
    return res.json(rooms);
  } catch (error) {
    console.error('Get active rooms error:', error);
    return res.status(500).json({ message: 'Server error' });
  }
};

const getMyRooms = async (req, res) => {
  try {
    const rooms = await roomManager.getRoomsForUser(req.user._id);
    return res.json(rooms);
  } catch (error) {
    console.error('Get my rooms error:', error);
    return res.status(500).json({ message: 'Server error' });
  }
};

const getMyInvites = async (req, res) => {
  try {
    const invites = await MusicRoomInvite.find({
      toUserId: req.user._id,
      status: 'pending',
    })
      .populate('fromUserId', 'username displayName avatar')
      .populate('roomId', 'name')
      .sort({ createdAt: -1 });
    return res.json(invites);
  } catch (error) {
    console.error('Get invites error:', error);
    return res.status(500).json({ message: 'Server error' });
  }
};

const searchMusic = async (req, res) => {
  try {
    const { q: query } = req.query;
    if (!query) return res.status(400).json({ message: 'Query is required' });

    const results = await youtube.searchVideos(query);
    return res.json(results);
  } catch (error) {
    console.error('Search music error:', error.message);
    return res.status(500).json({ message: 'Search failed. Check API configuration.' });
  }
};

const getRecommendations = async (req, res) => {
  return res.json([]);
};

module.exports = {
  createRoom,
  getRoom,
  deleteRoom,
  joinRoom,
  leaveRoom,
  getQueue,
  addToQueue,
  removeFromQueue,
  reorderQueue,
  controlPlayback,
  sendInvite,
  respondToInvite,
  getActiveRooms,
  getMyRooms,
  getMyInvites,
  searchMusic,
  getRecommendations,
};
