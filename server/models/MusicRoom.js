const mongoose = require('mongoose');

const queueItemSchema = new mongoose.Schema({
  songId: { type: String, required: true },
  title: { type: String, required: true },
  artist: { type: String, default: '' },
  albumArt: { type: String, default: '' },
  duration: { type: Number, default: 0 },
  source: { type: String, enum: ['spotify', 'youtube'], default: 'spotify' },
  addedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  addedAt: { type: Date, default: Date.now },
  status: { type: String, enum: ['pending', 'playing', 'played'], default: 'pending' },
});

const musicRoomSchema = new mongoose.Schema({
  hostId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name: { type: String, required: true, trim: true, maxlength: 100 },
  participants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  queue: [queueItemSchema],
  currentSong: {
    songId: { type: String },
    title: { type: String },
    artist: { type: String },
    albumArt: { type: String },
    duration: { type: Number },
    source: { type: String },
    progress: { type: Number, default: 0 },
    startedAt: { type: Date },
    pausedAt: { type: Date },
  },
  isPlaying: { type: Boolean, default: false },
  isActive: { type: Boolean, default: true },
  lastActivityAt: { type: Date, default: Date.now },
  expiredAt: { type: Date },
}, { timestamps: true });

musicRoomSchema.index({ isActive: 1, lastActivityAt: -1 });
musicRoomSchema.index({ participants: 1 });

module.exports = mongoose.model('MusicRoom', musicRoomSchema);
