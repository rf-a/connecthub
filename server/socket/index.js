const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Message = require('../models/Message');
const Conversation = require('../models/Conversation');
const MusicRoom = require('../models/MusicRoom');
const MusicRoomInvite = require('../models/MusicRoomInvite');
const roomManager = require('../services/MusicRoomManager');

const onlineUsers = new Map(); // userId -> Set of socket IDs

const setupSocket = (io) => {
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      if (!token) {
        return next(new Error('Authentication required'));
      }
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select('-password -otp');
      if (!user) {
        return next(new Error('User not found'));
      }
      socket.user = user;
      next();
    } catch (error) {
      next(new Error('Authentication failed'));
    }
  });

  io.on('connection', async (socket) => {
    const user = socket.user;
    const userId = user._id.toString();

    socket.join(userId);
    if (!onlineUsers.has(userId)) {
      onlineUsers.set(userId, new Set());
    }
    onlineUsers.get(userId).add(socket.id);
    user.status = 'online';
    await user.save();

    io.emit('user:status', { userId, status: 'online' });

    socket.on('conversation:join', (conversationId) => {
      socket.join(conversationId);
    });

    socket.on('conversation:leave', (conversationId) => {
      socket.leave(conversationId);
    });

    socket.on('message:send', async (data) => {
      try {
        const { conversationId, content, messageType = 'text', replyTo } = data;

        const conversation = await Conversation.findById(conversationId);
        if (!conversation) return;

        if (!conversation.participants.some(p => p.toString() === userId)) return;

        const message = await Message.create({
          conversation: conversationId,
          sender: userId,
          content,
          messageType,
          replyTo: replyTo || null,
        });

        conversation.lastMessage = message._id;
        conversation.lastMessageAt = new Date();
        await conversation.save();

        const populatedMessage = await Message.findById(message._id)
          .populate('sender', 'username displayName avatar');

        conversation.participants.forEach((participantId) => {
          const pid = participantId.toString();
          if (pid !== userId) {
            const recipientSockets = onlineUsers.get(pid);
            if (recipientSockets && recipientSockets.size > 0) {
              recipientSockets.forEach((sid) => {
                io.to(sid).emit('message:typing', {
                  conversationId,
                  userId,
                  typing: false,
                });
              });
            }
          }
        });

        io.to(conversationId).emit('message:new', populatedMessage);

        conversation.participants.forEach((participantId) => {
          const pid = participantId.toString();
          if (pid !== userId) {
            io.to(pid).emit('conversation:update', {
              conversationId,
              lastMessage: populatedMessage,
            });
          }
        });
      } catch (error) {
        console.error('Socket message error:', error);
        socket.emit('error', { message: 'Failed to send message' });
      }
    });

    socket.on('message:typing', (data) => {
      const { conversationId, isTyping } = data;
      socket.to(conversationId).emit('message:typing', {
        conversationId,
        userId,
        typing: isTyping,
      });
    });

    socket.on('message:read', async (data) => {
      try {
        const { conversationId } = data;

        const result = await Message.updateMany(
          {
            conversation: conversationId,
            'readBy.user': { $ne: userId },
            sender: { $ne: userId },
          },
          {
            $push: { readBy: { user: userId, readAt: new Date() } },
          }
        );

        io.to(conversationId).emit('message:read-receipt', {
          conversationId,
          userId,
          readAt: new Date(),
        });
      } catch (error) {
        console.error('Read receipt error:', error);
      }
    });

    socket.on('friend:request', async (data) => {
      try {
        const { recipientId } = data;
        const recipientSockets = onlineUsers.get(recipientId);
        if (recipientSockets && recipientSockets.size > 0) {
          recipientSockets.forEach((sid) => {
            io.to(sid).emit('friend:request-received', {
              from: { _id: userId, username: user.username, displayName: user.displayName, avatar: user.avatar },
            });
          });
        }
      } catch (error) {
        console.error('Friend request socket error:', error);
      }
    });

    socket.on('friend:request-accepted', async (data) => {
      try {
        const { senderId } = data;
        const senderSockets = onlineUsers.get(senderId);
        if (senderSockets && senderSockets.size > 0) {
          senderSockets.forEach((sid) => {
            io.to(sid).emit('friend:request-accepted', {
              by: { _id: userId, username: user.username, displayName: user.displayName, avatar: user.avatar },
            });
          });
        }
      } catch (error) {
        console.error('Friend accept socket error:', error);
      }
    });

    socket.on('music:room:create', async (data) => {
      try {
        const room = await roomManager.createRoom(userId, data.name);
        socket.join(`music:${room._id}`);
        const populated = await roomManager.getRoom(room._id);
        socket.emit('music:room:created', populated);
        io.emit('music:room:updated', { roomId: room._id, name: room.name, participantCount: 1 });
      } catch (error) {
        socket.emit('error', { message: 'Failed to create room' });
      }
    });

    socket.on('music:room:join', async ({ roomId }) => {
      try {
        const room = await roomManager.joinRoom(roomId, userId);
        socket.join(`music:${roomId}`);
        const populated = await roomManager.getRoom(roomId);
        io.to(`music:${roomId}`).emit('music:participant:joined', {
          roomId, user: { _id: userId, username: user.username, displayName: user.displayName, avatar: user.avatar },
        });
        socket.emit('music:room:created', populated);
      } catch (error) {
        socket.emit('error', { message: error.message });
      }
    });

    socket.on('music:room:leave', async ({ roomId }) => {
      try {
        await roomManager.leaveRoom(roomId, userId);
        socket.leave(`music:${roomId}`);
        io.to(`music:${roomId}`).emit('music:participant:left', { roomId, userId });
      } catch (error) {
        socket.emit('error', { message: 'Failed to leave room' });
      }
    });

    socket.on('music:invite:send', async ({ roomId, userId: targetUserId }) => {
      try {
        const invite = await MusicRoomInvite.create({
          roomId,
          fromUserId: userId,
          toUserId: targetUserId,
          expiresAt: new Date(Date.now() + 5 * 60 * 1000),
        });
        const populated = await MusicRoomInvite.findById(invite._id)
          .populate('fromUserId', 'username displayName avatar')
          .populate('roomId', 'name');
        io.to(targetUserId).emit('music:invite:received', populated);
      } catch (error) {
        socket.emit('error', { message: 'Failed to send invite' });
      }
    });

    socket.on('music:queue:add', async ({ roomId, song }) => {
      try {
        const room = await roomManager.addToQueue(roomId, userId, song);
        const populated = await MusicRoom.findById(roomId)
          .populate('queue.addedBy', 'username displayName avatar');
        io.to(`music:${roomId}`).emit('music:queue:updated', populated.queue);
        if (room.currentSong) {
          io.to(`music:${roomId}`).emit('music:song:changed', {
            currentSong: room.currentSong,
            queue: populated.queue,
          });
        }
      } catch (error) {
        socket.emit('error', { message: 'Failed to add to queue' });
      }
    });

    socket.on('music:queue:remove', async ({ roomId, songId }) => {
      try {
        const room = await roomManager.removeFromQueue(roomId, userId, songId);
        const populated = await MusicRoom.findById(roomId)
          .populate('queue.addedBy', 'username displayName avatar');
        io.to(`music:${roomId}`).emit('music:queue:updated', populated.queue);
      } catch (error) {
        socket.emit('error', { message: error.message });
      }
    });

    socket.on('music:playback:play', async ({ roomId }) => {
      try {
        await roomManager.setPlayback(roomId, userId, 'play');
      } catch (error) {
        socket.emit('error', { message: 'Playback failed' });
      }
    });

    socket.on('music:playback:pause', async ({ roomId }) => {
      try {
        await roomManager.setPlayback(roomId, userId, 'pause');
      } catch (error) {
        socket.emit('error', { message: 'Pause failed' });
      }
    });

    socket.on('music:playback:next', async ({ roomId }) => {
      try {
        await roomManager.setPlayback(roomId, userId, 'next');
      } catch (error) {
        socket.emit('error', { message: 'Skip failed' });
      }
    });

    socket.on('disconnect', async () => {
      const sockets = onlineUsers.get(userId);
      if (sockets) {
        sockets.delete(socket.id);
        if (sockets.size === 0) {
          onlineUsers.delete(userId);
          user.status = 'offline';
          await user.save();
          io.emit('user:status', { userId, status: 'offline' });
        }
      }
    });
  });
};

module.exports = { setupSocket, onlineUsers };
