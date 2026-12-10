const crypto = require('crypto');
const User = require('../models/User');
const EmailToken = require('../models/EmailToken');
const authService = require('./auth.service');
const mailer = require('../utils/mailer');
const templates = require('../utils/emailTemplates');
const ApiError = require('../utils/ApiError');
const env = require('../config/env');

const hash = (t) => crypto.createHash('sha256').update(t).digest('hex');
const COOLDOWN_MS = 60 * 1000;

const recentlySent = (userId, type) =>
  EmailToken.exists({
    user: userId,
    type,
    usedAt: null,
    createdAt: { $gt: new Date(Date.now() - COOLDOWN_MS) },
  });

// A new token replaces any unused older one
const createToken = async (userId, type, ttlMs) => {
  await EmailToken.deleteMany({ user: userId, type, usedAt: null });
  const token = crypto.randomBytes(32).toString('hex');
  await EmailToken.create({
    user: userId,
    type,
    tokenHash: hash(token),
    expiresAt: new Date(Date.now() + ttlMs),
  });
  return token;
};

// user = { _id, email, name }
exports.sendVerification = async (user, { cooldown = false } = {}) => {
  if (cooldown && (await recentlySent(user._id, 'verify'))) {
    throw new ApiError(429, 'A verification email was just sent. Please wait a minute before asking again');
  }
  const token = await createToken(user._id, 'verify', env.verifyTokenHours * 3600000);
  const link = `${env.appUrl}/verify-email?token=${token}`;
  await mailer.send({
    to: user.email,
    ...templates.verify(user.name, link),
    type: 'verify',
    meta: { token, link },
  });
};

exports.resendVerification = (user) => {
  if (user.emailVerified) throw new ApiError(400, 'Email is already verified');
  return exports.sendVerification(user, { cooldown: true });
};

exports.verifyEmail = async (token) => {
  const now = new Date();
  const rec = await EmailToken.findOneAndUpdate(
    { tokenHash: hash(token), type: 'verify', usedAt: null, expiresAt: { $gt: now } },
    { usedAt: now }
  );
  if (!rec) throw new ApiError(400, 'Invalid or expired verification link');
  await User.updateOne({ _id: rec.user }, { emailVerified: true });
};

// Same outcome whether or not the email exists, so accounts cannot be discovered
exports.forgotPassword = async (email) => {
  const user = await User.findOne({ email });
  if (!user || !user.isActive) return;
  if (await recentlySent(user._id, 'reset')) return;

  const token = await createToken(user._id, 'reset', env.resetTokenMinutes * 60000);
  const link = `${env.appUrl}/reset-password?token=${token}`;
  await mailer.send({
    to: user.email,
    ...templates.reset(user.name, link),
    type: 'reset',
    meta: { token, link },
  });
};

exports.resetPassword = async (token, newPassword) => {
  const now = new Date();
  const rec = await EmailToken.findOneAndUpdate(
    { tokenHash: hash(token), type: 'reset', usedAt: null, expiresAt: { $gt: now } },
    { usedAt: now }
  );
  if (!rec) throw new ApiError(400, 'Invalid or expired reset link');

  const user = await User.findById(rec.user).select('+password');
  if (!user || !user.isActive) throw new ApiError(400, 'Invalid or expired reset link');

  user.password = newPassword;
  user.emailVerified = true; // the user proved they own this email
  await user.save();
  await User.updateOne({ _id: user._id }, { $set: { failedLoginAttempts: 0 }, $unset: { lockUntil: 1 } });
  await EmailToken.deleteMany({ user: user._id, type: 'reset', usedAt: null });
  await authService.killSessions(user._id, 'password_change');

  await mailer.send({
    to: user.email,
    ...templates.passwordChanged(user.name),
    type: 'password_changed',
  });
};