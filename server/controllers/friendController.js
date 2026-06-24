const User = require('../models/User');
const FriendRequest = require('../models/FriendRequest');
const Conversation = require('../models/Conversation');

const sendFriendRequest = async (req, res) => {
  try {
    const { username } = req.body;

    const recipient = await User.findOne({ username });
    if (!recipient) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (recipient._id.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: 'Cannot send request to yourself' });
    }

    if (req.user.friends.includes(recipient._id)) {
      return res.status(400).json({ message: 'Already friends' });
    }

    if (req.user.blockedUsers.includes(recipient._id)) {
      return res.status(400).json({ message: 'Cannot send request to this user' });
    }

    const existingRequest = await FriendRequest.findOne({
      sender: req.user._id,
      recipient: recipient._id,
      status: 'pending',
    });

    if (existingRequest) {
      return res.status(400).json({ message: 'Friend request already sent' });
    }

    const reverseRequest = await FriendRequest.findOne({
      sender: recipient._id,
      recipient: req.user._id,
      status: 'pending',
    });

    if (reverseRequest) {
      reverseRequest.status = 'accepted';
      await reverseRequest.save();

      req.user.friends.push(recipient._id);
      await req.user.save();

      recipient.friends.push(req.user._id);
      await recipient.save();

      let conversation = await Conversation.findOne({
        isGroup: false,
        participants: { $all: [req.user._id, recipient._id], $size: 2 },
      });

      if (!conversation) {
        conversation = await Conversation.create({
          participants: [req.user._id, recipient._id],
        });
      }

      return res.json({ message: 'Friend request accepted (mutual)', conversation });
    }

    const request = await FriendRequest.create({
      sender: req.user._id,
      recipient: recipient._id,
    });

    return res.status(201).json(request);
  } catch (error) {
    console.error('Send friend request error:', error);
    return res.status(500).json({ message: 'Server error' });
  }
};

const respondToFriendRequest = async (req, res) => {
  try {
    const { requestId, action } = req.body;

    const request = await FriendRequest.findById(requestId);
    if (!request) {
      return res.status(404).json({ message: 'Request not found' });
    }

    if (request.recipient.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    if (request.status !== 'pending') {
      return res.status(400).json({ message: 'Request already processed' });
    }

    if (action === 'accept') {
      request.status = 'accepted';
      await request.save();

      const sender = await User.findById(request.sender);
      const recipient = await User.findById(request.recipient);

      sender.friends.push(request.recipient);
      await sender.save();

      recipient.friends.push(request.sender);
      await recipient.save();

      let conversation = await Conversation.findOne({
        isGroup: false,
        participants: { $all: [request.sender, request.recipient], $size: 2 },
      });

      if (!conversation) {
        conversation = await Conversation.create({
          participants: [request.sender, request.recipient],
        });
      }

      return res.json({ message: 'Friend request accepted', conversation });
    } else if (action === 'reject') {
      request.status = 'rejected';
      await request.save();
      return res.json({ message: 'Friend request rejected' });
    }
  } catch (error) {
    console.error('Respond to request error:', error);
    return res.status(500).json({ message: 'Server error' });
  }
};

const getFriendRequests = async (req, res) => {
  try {
    const sentRequests = await FriendRequest.find({
      sender: req.user._id,
      status: 'pending',
    }).populate('recipient', 'username displayName avatar');

    const receivedRequests = await FriendRequest.find({
      recipient: req.user._id,
      status: 'pending',
    }).populate('sender', 'username displayName avatar');

    return res.json({ sent: sentRequests, received: receivedRequests });
  } catch (error) {
    return res.status(500).json({ message: 'Server error' });
  }
};

const getFriends = async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .populate('friends', 'username displayName avatar status bio');

    return res.json(user.friends);
  } catch (error) {
    return res.status(500).json({ message: 'Server error' });
  }
};

const removeFriend = async (req, res) => {
  try {
    const { friendId } = req.params;

    await User.findByIdAndUpdate(req.user._id, {
      $pull: { friends: friendId },
    });

    await User.findByIdAndUpdate(friendId, {
      $pull: { friends: req.user._id },
    });

    await FriendRequest.deleteOne({
      $or: [
        { sender: req.user._id, recipient: friendId },
        { sender: friendId, recipient: req.user._id },
      ],
    });

    return res.json({ message: 'Friend removed' });
  } catch (error) {
    return res.status(500).json({ message: 'Server error' });
  }
};

const blockUser = async (req, res) => {
  try {
    const { userId } = req.params;

    if (req.user.blockedUsers.includes(userId)) {
      return res.status(400).json({ message: 'User already blocked' });
    }

    req.user.blockedUsers.push(userId);
    req.user.friends = req.user.friends.filter(
      f => f.toString() !== userId
    );
    await req.user.save();

    await User.findByIdAndUpdate(userId, {
      $pull: { friends: req.user._id },
    });

    return res.json({ message: 'User blocked' });
  } catch (error) {
    return res.status(500).json({ message: 'Server error' });
  }
};

const unblockUser = async (req, res) => {
  try {
    const { userId } = req.params;

    req.user.blockedUsers = req.user.blockedUsers.filter(
      b => b.toString() !== userId
    );
    await req.user.save();

    return res.json({ message: 'User unblocked' });
  } catch (error) {
    return res.status(500).json({ message: 'Server error' });
  }
};

const getBlockedUsers = async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .populate('blockedUsers', 'username displayName avatar');

    return res.json(user.blockedUsers);
  } catch (error) {
    return res.status(500).json({ message: 'Server error' });
  }
};

module.exports = {
  sendFriendRequest,
  respondToFriendRequest,
  getFriendRequests,
  getFriends,
  removeFriend,
  blockUser,
  unblockUser,
  getBlockedUsers,
};
