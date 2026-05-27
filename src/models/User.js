const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    passwordHash: { type: String, required: true },
    city: { type: String, required: true },
    favoriteTeam: { type: String, required: true },
    bio: { type: String, required: true },
    avatar: { type: String, required: true },
    favoriteRarity: { type: String, default: 'alta' },
    isDemo: { type: Boolean, default: false }
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', userSchema);