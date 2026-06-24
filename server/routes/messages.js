const express = require('express');
const router = express.Router();
const { getMessages, sendMessage, markAsRead, searchMessages } = require('../controllers/messageController');
const { protect } = require('../middleware/auth');

router.get('/search', protect, searchMessages);
router.get('/:conversationId', protect, getMessages);
router.post('/', protect, sendMessage);
router.put('/read', protect, markAsRead);

module.exports = router;
