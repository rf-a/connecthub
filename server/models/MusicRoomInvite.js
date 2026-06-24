const mongoose = require('mongoose');

const musicRoomInviteSchema = new mongoose.Schema({
  roomId: { type: mongoose.Schema.Types.ObjectId, ref: 'MusicRoom', required: true },
  fromUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  toUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  status: {
    type: String,
    enum: ['pending', 'accepted', 'declined', 'expired'],
    default: 'pending',
  },
  expiresAt: { type: Date },
}, { timestamps: true });

musicRoomInviteSchema.index({ toUserId: 1, status: 1 });
musicRoomInviteSchema.index({ roomId: 1 });

module.exports = mongoose.model('MusicRoomInvite', musicRoomInviteSchema);
