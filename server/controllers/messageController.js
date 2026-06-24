const Message = require('../models/Message');
const Conversation = require('../models/Conversation');

const getMessages = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;
    const skip = (page - 1) * limit;

    const conversation = await Conversation.findById(conversationId);
    if (!conversation) {
      return res.status(404).json({ message: 'Conversation not found' });
    }

    if (!conversation.participants.some(p => p.toString() === req.user._id.toString())) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    const messages = await Message.find({ conversation: conversationId })
      .populate('sender', 'username displayName avatar')
      .populate('readBy.user', 'username displayName')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Message.countDocuments({ conversation: conversationId });

    return res.json({
      messages: messages.reverse(),
      page,
      pages: Math.ceil(total / limit),
      total,
    });
  } catch (error) {
    console.error('Get messages error:', error);
    return res.status(500).json({ message: 'Server error' });
  }
};

const sendMessage = async (req, res) => {
  try {
    const { conversationId, content, messageType = 'text', replyTo } = req.body;

    const conversation = await Conversation.findById(conversationId);
    if (!conversation) {
      return res.status(404).json({ message: 'Conversation not found' });
    }

    if (!conversation.participants.some(p => p.toString() === req.user._id.toString())) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    const message = await Message.create({
      conversation: conversationId,
      sender: req.user._id,
      content,
      messageType,
      replyTo: replyTo || null,
    });

    conversation.lastMessage = message._id;
    conversation.lastMessageAt = new Date();
    await conversation.save();

    const populatedMessage = await Message.findById(message._id)
      .populate('sender', 'username displayName avatar');

    return res.status(201).json(populatedMessage);
  } catch (error) {
    console.error('Send message error:', error);
    return res.status(500).json({ message: 'Server error' });
  }
};

const markAsRead = async (req, res) => {
  try {
    const { conversationId } = req.body;

    const result = await Message.updateMany(
      {
        conversation: conversationId,
        'readBy.user': { $ne: req.user._id },
        sender: { $ne: req.user._id },
      },
      {
        $push: { readBy: { user: req.user._id, readAt: new Date() } },
      }
    );

    return res.json({ modifiedCount: result.modifiedCount });
  } catch (error) {
    return res.status(500).json({ message: 'Server error' });
  }
};

const searchMessages = async (req, res) => {
  try {
    const { query } = req.query;

    if (!query) {
      return res.status(400).json({ message: 'Search query required' });
    }

    const conversations = await Conversation.find({
      participants: req.user._id,
    });

    const conversationIds = conversations.map(c => c._id);

    const messages = await Message.find({
      conversation: { $in: conversationIds },
      content: { $regex: query, $options: 'i' },
      messageType: 'text',
    })
      .populate('sender', 'username displayName avatar')
      .populate('conversation', 'isGroup groupName participants')
      .sort({ createdAt: -1 })
      .limit(50);

    return res.json(messages);
  } catch (error) {
    return res.status(500).json({ message: 'Server error' });
  }
};

module.exports = { getMessages, sendMessage, markAsRead, searchMessages };
