const express = require('express');
const router = express.Router();
const { searchUsers, getUserProfile, updateProfile, updateStatus } = require('../controllers/userController');
const { protect } = require('../middleware/auth');

router.get('/search', protect, searchUsers);
router.get('/:userId', protect, getUserProfile);
router.put('/profile', protect, updateProfile);
router.put('/status', protect, updateStatus);

module.exports = router;
