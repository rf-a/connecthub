const MusicRoom = require('../models/MusicRoom');

class MusicRoomManager {
  constructor() {
    this.rooms = new Map();
    this.inactivityTimers = new Map();
    this.INACTIVITY_TIMEOUT = 5 * 60 * 1000;
    this.io = null;
  }

  setIO(io) {
    this.io = io;
  }

  async createRoom(hostId, name) {
    const room = await MusicRoom.create({
      hostId,
      name,
      participants: [hostId],
      isActive: true,
      lastActivityAt: new Date(),
      expiredAt: new Date(Date.now() + this.INACTIVITY_TIMEOUT),
    });

    this.rooms.set(room._id.toString(), room);
    this.resetInactivityTimer(room._id.toString());
    return room;
  }

  async getRoom(roomId) {
    const room = await MusicRoom.findById(roomId)
      .populate('hostId', 'username displayName avatar status')
      .populate('participants', 'username displayName avatar status')
      .populate('queue.addedBy', 'username displayName avatar');
    return room;
  }

  async getActiveRooms() {
    const rooms = await MusicRoom.find({ isActive: true })
      .populate('hostId', 'username displayName avatar')
      .populate('participants', 'username displayName avatar')
      .sort({ lastActivityAt: -1 })
      .limit(50);
    return rooms;
  }

  async getRoomsForUser(userId) {
    const rooms = await MusicRoom.find({
      isActive: true,
      participants: userId,
    })
      .populate('hostId', 'username displayName avatar')
      .populate('participants', 'username displayName avatar')
      .sort({ lastActivityAt: -1 });
    return rooms;
  }

  async joinRoom(roomId, userId) {
    const room = await MusicRoom.findById(roomId);
    if (!room || !room.isActive) throw new Error('Room not found or expired');

    if (!room.participants.some(p => p.toString() === userId)) {
      if (room.participants.length >= 32) throw new Error('Room is full (max 32)');
      room.participants.push(userId);
    }

    room.lastActivityAt = new Date();
    await room.save();
    this.trackActivity(roomId);
    return room;
  }

  async leaveRoom(roomId, userId) {
    const room = await MusicRoom.findById(roomId);
    if (!room) return;

    room.participants = room.participants.filter(p => p.toString() !== userId);
    room.queue = room.queue.filter(q => q.addedBy.toString() !== userId);
    room.lastActivityAt = new Date();
    await room.save();

    if (room.participants.length === 0) {
      await this.terminateRoom(roomId);
    } else if (room.hostId.toString() === userId) {
      room.hostId = room.participants[0];
      await room.save();
    }

    this.trackActivity(roomId);
  }

  async addToQueue(roomId, userId, songData) {
    const room = await MusicRoom.findById(roomId);
    if (!room || !room.isActive) throw new Error('Room not found or expired');

    room.queue.push({
      songId: songData.songId,
      title: songData.title,
      artist: songData.artist,
      albumArt: songData.albumArt,
      duration: songData.duration,
      source: songData.source || 'spotify',
      addedBy: userId,
    });

    room.lastActivityAt = new Date();
    await room.save();

    if (!room.isPlaying && !room.currentSong?.songId && room.queue.length === 1) {
      await this.playNext(roomId);
    }

    this.trackActivity(roomId);
    return room;
  }

  async removeFromQueue(roomId, userId, songId) {
    const room = await MusicRoom.findById(roomId);
    if (!room) throw new Error('Room not found');

    if (room.hostId.toString() !== userId) throw new Error('Only host can remove songs');

    room.queue = room.queue.filter(q => q._id.toString() !== songId);
    room.lastActivityAt = new Date();
    await room.save();
    this.trackActivity(roomId);
    return room;
  }

  async reorderQueue(roomId, userId, songOrder) {
    const room = await MusicRoom.findById(roomId);
    if (!room) throw new Error('Room not found');
    if (room.hostId.toString() !== userId) throw new Error('Only host can reorder queue');

    const reordered = songOrder.map(id => room.queue.find(q => q._id.toString() === id)).filter(Boolean);
    room.queue = reordered;
    room.lastActivityAt = new Date();
    await room.save();
    this.trackActivity(roomId);
    return room;
  }

  async playNext(roomId) {
    const room = await MusicRoom.findById(roomId);
    if (!room || !room.isActive) return null;

    const nextSong = room.queue.find(q => q.status === 'pending');
    if (!nextSong) {
      room.isPlaying = false;
      room.currentSong = {};
      await room.save();
      this.emitRoomUpdate(roomId, 'music:playback:state', { isPlaying: false, currentSong: null });
      this.trackActivity(roomId);
      return null;
    }

    if (room.currentSong?.songId) {
      const prevSong = room.queue.find(q => q.songId === room.currentSong.songId);
      if (prevSong) prevSong.status = 'played';
    }

    nextSong.status = 'playing';
    room.currentSong = {
      songId: nextSong.songId,
      title: nextSong.title,
      artist: nextSong.artist,
      albumArt: nextSong.albumArt,
      duration: nextSong.duration,
      source: nextSong.source,
      progress: 0,
      startedAt: new Date(),
    };
    room.isPlaying = true;
    room.lastActivityAt = new Date();
    await room.save();

    this.emitRoomUpdate(roomId, 'music:song:changed', { currentSong: room.currentSong, queue: room.queue });
    this.emitRoomUpdate(roomId, 'music:playback:state', { isPlaying: true, currentSong: room.currentSong });
    this.trackActivity(roomId);
    return room;
  }

  async setPlayback(roomId, userId, action) {
    const room = await MusicRoom.findById(roomId);
    if (!room) throw new Error('Room not found');

    if (action === 'play') {
      if (!room.currentSong?.songId) {
        return this.playNext(roomId);
      }
      room.isPlaying = true;
      if (room.currentSong.pausedAt) {
        const pausedDuration = Date.now() - new Date(room.currentSong.pausedAt).getTime();
        room.currentSong.progress = (room.currentSong.progress || 0) + pausedDuration;
        room.currentSong.pausedAt = null;
      }
    } else if (action === 'pause') {
      room.isPlaying = false;
      room.currentSong.pausedAt = new Date();
    } else if (action === 'next') {
      return this.playNext(roomId);
    } else if (action === 'previous') {
      const played = room.queue.filter(q => q.status === 'played');
      if (played.length > 0) {
        const lastPlayed = played[played.length - 1];
        lastPlayed.status = 'pending';
        room.queue = [lastPlayed, ...room.queue.filter(q => q._id.toString() !== lastPlayed._id.toString())];
      }
      return this.playNext(roomId);
    }

    room.lastActivityAt = new Date();
    await room.save();
    this.emitRoomUpdate(roomId, 'music:playback:state', { isPlaying: room.isPlaying, currentSong: room.currentSong });
    this.trackActivity(roomId);
    return room;
  }

  async terminateRoom(roomId) {
    const room = await MusicRoom.findById(roomId);
    if (!room) return;

    room.isActive = false;
    room.isPlaying = false;
    await room.save();

    this.rooms.delete(roomId);
    this.clearInactivityTimer(roomId);

    if (this.io) {
      this.io.to(`music:${roomId}`).emit('music:room:expired', { roomId });
    }
  }

  trackActivity(roomId) {
    this.resetInactivityTimer(roomId);
  }

  resetInactivityTimer(roomId) {
    this.clearInactivityTimer(roomId);
    const timer = setTimeout(async () => {
      const room = await MusicRoom.findById(roomId);
      if (!room || !room.isActive) return;

      const hasActivity = room.isPlaying || room.participants.length > 0;
      if (!hasActivity) {
        await this.terminateRoom(roomId);
      } else {
        this.resetInactivityTimer(roomId);
      }
    }, this.INACTIVITY_TIMEOUT);
    this.inactivityTimers.set(roomId, timer);
  }

  clearInactivityTimer(roomId) {
    if (this.inactivityTimers.has(roomId)) {
      clearTimeout(this.inactivityTimers.get(roomId));
      this.inactivityTimers.delete(roomId);
    }
  }

  emitRoomUpdate(roomId, event, data) {
    if (this.io) {
      this.io.to(`music:${roomId}`).emit(event, data);
    }
  }
}

module.exports = new MusicRoomManager();
