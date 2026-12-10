const mongoose = require('mongoose');

const refreshTokenSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    tokenHash: { type: String, required: true, unique: true },
    expiresAt: { type: Date, required: true },
    revokedAt: Date,
    revokedReason: {
      type: String,
      enum: ['rotated', 'logout', 'logout_all', 'password_change', 'reuse_detected'],
    },
    ip: String,
    userAgent: String,
  },
  { timestamps: true }
);

// MongoDB removes expired records automatically
refreshTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model('RefreshToken', refreshTokenSchema);