const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Message = require('../models/Message');
const Conversation = require('../models/Conversation');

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
