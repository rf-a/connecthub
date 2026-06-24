const express = require('express');
const router = express.Router();
const {
  createRoom, getRoom, deleteRoom, joinRoom, leaveRoom,
  getQueue, addToQueue, removeFromQueue, reorderQueue, controlPlayback,
  sendInvite, respondToInvite, getActiveRooms, getMyRooms, getMyInvites,
  searchMusic, getRecommendations,
} = require('../controllers/musicController');
const { protect } = require('../middleware/auth');

router.get('/search', protect, searchMusic);
router.get('/recommendations', protect, getRecommendations);
router.get('/active-rooms', protect, getActiveRooms);
router.get('/my-rooms', protect, getMyRooms);
router.get('/my-invites', protect, getMyInvites);

router.post('/rooms', protect, createRoom);
router.get('/rooms/:id', protect, getRoom);
router.delete('/rooms/:id', protect, deleteRoom);
router.post('/rooms/:id/join', protect, joinRoom);
router.post('/rooms/:id/leave', protect, leaveRoom);

router.get('/rooms/:id/queue', protect, getQueue);
router.post('/rooms/:id/queue', protect, addToQueue);
router.delete('/rooms/:id/queue/:songId', protect, removeFromQueue);
router.put('/rooms/:id/queue/reorder', protect, reorderQueue);

router.post('/rooms/:id/playback', protect, controlPlayback);

router.post('/rooms/:id/invite', protect, sendInvite);
router.put('/rooms/:id/invite/:inviteId', protect, respondToInvite);

module.exports = router;
