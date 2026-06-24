const express = require('express');
const router = express.Router();
const {
  getConversations,
  getConversation,
  createOrGetConversation,
  deleteConversation,
} = require('../controllers/conversationController');
const { protect } = require('../middleware/auth');

router.get('/', protect, getConversations);
router.get('/:id', protect, getConversation);
router.post('/', protect, createOrGetConversation);
router.delete('/:id', protect, deleteConversation);

module.exports = router;
