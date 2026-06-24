const express = require('express');
const router = express.Router();
const {
  sendFriendRequest,
  respondToFriendRequest,
  getFriendRequests,
  getFriends,
  removeFriend,
  blockUser,
  unblockUser,
  getBlockedUsers,
} = require('../controllers/friendController');
const { protect } = require('../middleware/auth');

router.get('/', protect, getFriends);
router.get('/requests', protect, getFriendRequests);
router.post('/request', protect, sendFriendRequest);
router.put('/request', protect, respondToFriendRequest);
router.delete('/:friendId', protect, removeFriend);
router.post('/block/:userId', protect, blockUser);
router.post('/unblock/:userId', protect, unblockUser);
router.get('/blocked', protect, getBlockedUsers);

module.exports = router;
