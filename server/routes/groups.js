const express = require('express');
const router = express.Router();
const {
  createGroup,
  addGroupMembers,
  removeGroupMember,
  updateGroup,
  leaveGroup,
} = require('../controllers/groupController');
const { protect } = require('../middleware/auth');

router.post('/', protect, createGroup);
router.post('/members', protect, addGroupMembers);
router.put('/:conversationId', protect, updateGroup);
router.delete('/:conversationId/members/:userId', protect, removeGroupMember);
router.post('/:conversationId/leave', protect, leaveGroup);

module.exports = router;
