const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const User = require('../models/User');

const createGroup = async (req, res) => {
  try {
    const { name, participants } = req.body;

    if (!name || !participants || participants.length < 2) {
      return res.status(400).json({ message: 'Group name and at least 2 participants required' });
    }

    const allParticipants = [...new Set([req.user._id.toString(), ...participants])];

    if (allParticipants.length < 3) {
      return res.status(400).json({ message: 'Group must have at least 3 members total' });
    }

    const conversation = await Conversation.create({
      participants: allParticipants,
      isGroup: true,
      groupName: name,
      groupAdmin: req.user._id,
    });

    const populated = await Conversation.findById(conversation._id)
      .populate('participants', 'username displayName avatar status');

    const systemMessage = await Message.create({
      conversation: conversation._id,
      sender: req.user._id,
      content: `Group "${name}" created`,
      messageType: 'system',
    });

    conversation.lastMessage = systemMessage._id;
    conversation.lastMessageAt = new Date();
    await conversation.save();

    return res.status(201).json(populated);
  } catch (error) {
    console.error('Create group error:', error);
    return res.status(500).json({ message: 'Server error' });
  }
};

const addGroupMembers = async (req, res) => {
  try {
    const { conversationId, members } = req.body;

    const conversation = await Conversation.findById(conversationId);
    if (!conversation || !conversation.isGroup) {
      return res.status(404).json({ message: 'Group not found' });
    }

    if (conversation.groupAdmin.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Only admin can add members' });
    }

    const newMembers = members.filter(
      m => !conversation.participants.some(p => p.toString() === m)
    );

    conversation.participants.push(...newMembers);
    await conversation.save();

    const systemMsg = await Message.create({
      conversation: conversationId,
      sender: req.user._id,
      content: `${newMembers.length} member(s) added to the group`,
      messageType: 'system',
    });

    return res.json(conversation);
  } catch (error) {
    return res.status(500).json({ message: 'Server error' });
  }
};

const removeGroupMember = async (req, res) => {
  try {
    const { conversationId, userId } = req.params;

    const conversation = await Conversation.findById(conversationId);
    if (!conversation || !conversation.isGroup) {
      return res.status(404).json({ message: 'Group not found' });
    }

    if (conversation.groupAdmin.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Only admin can remove members' });
    }

    if (userId === conversation.groupAdmin.toString()) {
      return res.status(400).json({ message: 'Cannot remove admin' });
    }

    conversation.participants = conversation.participants.filter(
      p => p.toString() !== userId
    );
    await conversation.save();

    return res.json({ message: 'Member removed' });
  } catch (error) {
    return res.status(500).json({ message: 'Server error' });
  }
};

const updateGroup = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const { groupName, groupAvatar } = req.body;

    const conversation = await Conversation.findById(conversationId);
    if (!conversation || !conversation.isGroup) {
      return res.status(404).json({ message: 'Group not found' });
    }

    if (conversation.groupAdmin.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Only admin can update group' });
    }

    if (groupName) conversation.groupName = groupName;
    if (groupAvatar !== undefined) conversation.groupAvatar = groupAvatar;

    await conversation.save();
    return res.json(conversation);
  } catch (error) {
    return res.status(500).json({ message: 'Server error' });
  }
};

const leaveGroup = async (req, res) => {
  try {
    const { conversationId } = req.params;

    const conversation = await Conversation.findById(conversationId);
    if (!conversation || !conversation.isGroup) {
      return res.status(404).json({ message: 'Group not found' });
    }

    conversation.participants = conversation.participants.filter(
      p => p.toString() !== req.user._id.toString()
    );

    if (conversation.groupAdmin.toString() === req.user._id.toString()) {
      if (conversation.participants.length > 0) {
        conversation.groupAdmin = conversation.participants[0];
      }
    }

    await conversation.save();
    return res.json({ message: 'Left group' });
  } catch (error) {
    return res.status(500).json({ message: 'Server error' });
  }
};

module.exports = { createGroup, addGroupMembers, removeGroupMember, updateGroup, leaveGroup };
