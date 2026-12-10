const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const RefreshToken = require('../models/RefreshToken');
const ApiError = require('../utils/ApiError');
const env = require('../config/env');

const hash = (t) => crypto.createHash('sha256').update(t).digest('hex');
const DUMMY_HASH = bcrypt.hashSync('dummy-password', 10); // keeps timing similar for unknown emails

// user must be loaded with +tokenVersion
const signAccess = (user) =>
  jwt.sign({ id: user._id, role: user.role, tv: user.tokenVersion }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });

const issueTokens = async (user, meta = {}) => {
  const refreshToken = crypto.randomBytes(40).toString('hex');
  await RefreshToken.create({
    user: user._id,
    tokenHash: hash(refreshToken),
    expiresAt: new Date(Date.now() + env.refreshTokenDays * 24 * 60 * 60 * 1000),
    ip: meta.ip,
    userAgent: meta.userAgent,
  });
  return { accessToken: signAccess(user), refreshToken, accessTokenExpiresIn: env.jwtExpiresIn };
};

const revokeTokens = (userId, reason, exceptHash) =>
  RefreshToken.updateMany(
    { user: userId, revokedAt: null, ...(exceptHash && { tokenHash: { $ne: exceptHash } }) },
    { revokedAt: new Date(), revokedReason: reason }
  );

// Ends every session: refresh tokens are revoked and old access tokens stop working
const killSessions = async (userId, reason) => {
  await User.updateOne({ _id: userId }, { $inc: { tokenVersion: 1 } });
  await revokeTokens(userId, reason);
};

const sanitize = (user) => {
  const obj = user.toObject();
  delete obj.password;
  delete obj.__v;
  return obj;
};

exports.register = async ({ name, email, password, phone }, meta) => {
  if (await User.findOne({ email })) throw new ApiError(409, 'Email already registered');
  const user = await User.create({ name, email, password, phone });
  return { user: user.toJSON(), ...(await issueTokens(user, meta)) };
};


exports.login = async ({ email, password }, meta) => {
  const user = await User.findOne({ email }).select('+password +failedLoginAttempts +lockUntil +tokenVersion');
  if (!user) {
    await bcrypt.compare(password, DUMMY_HASH);
    throw new ApiError(401, 'Invalid email or password');
  }

  if (user.lockUntil && user.lockUntil > new Date()) {
    const mins = Math.ceil((user.lockUntil - Date.now()) / 60000);
    throw new ApiError(429, `Account temporarily locked. Try again in ${mins} minute(s)`);
  }

  if (!(await user.matchPassword(password))) {
    const updated = await User.findByIdAndUpdate(
      user._id,
      { $inc: { failedLoginAttempts: 1 } },
      { new: true }
    ).select('+failedLoginAttempts');
    if (updated.failedLoginAttempts >= env.maxLoginAttempts) {
      await User.updateOne(
        { _id: user._id },
        { $set: { failedLoginAttempts: 0, lockUntil: new Date(Date.now() + env.lockMinutes * 60000) } }
      );
      throw new ApiError(429, `Too many failed attempts. Account locked for ${env.lockMinutes} minutes`);
    }
    throw new ApiError(401, 'Invalid email or password');
  }

  if (!user.isActive) throw new ApiError(403, 'Account is deactivated');

  if (user.failedLoginAttempts || user.lockUntil) {
    await User.updateOne({ _id: user._id }, { $set: { failedLoginAttempts: 0 }, $unset: { lockUntil: 1 } });
  }
  return { user: user.toJSON(), ...(await issueTokens(user, meta)) };
};

exports.refresh = async (token, meta) => {
  const now = new Date();
  const h = hash(token);

  // Atomic: only one request can use a given refresh token
  const record = await RefreshToken.findOneAndUpdate(
    { tokenHash: h, revokedAt: null, expiresAt: { $gt: now } },
    { revokedAt: now, revokedReason: 'rotated' }
  );

  if (!record) {
    const old = await RefreshToken.findOne({ tokenHash: h });
    // A rotated token being used again means it may have been stolen
    if (old && old.revokedReason === 'rotated') await killSessions(old.user, 'reuse_detected');
    throw new ApiError(401, 'Invalid or expired refresh token');
  }

  const user = await User.findById(record.user).select('+tokenVersion');
  if (!user || !user.isActive) throw new ApiError(401, 'User not found or inactive');
  return issueTokens(user, meta);
};

exports.logout = async (token) => {
  await RefreshToken.updateOne(
    { tokenHash: hash(token), revokedAt: null },
    { revokedAt: new Date(), revokedReason: 'logout' }
  );
};

exports.logoutAll = (userId) => killSessions(userId, 'logout_all');


exports.updateProfile = (id, data) =>
  User.findByIdAndUpdate(id, data, { new: true, runValidators: true });

exports.changePassword = async (id, { currentPassword, newPassword, refreshToken }) => {
  const user = await User.findById(id).select('+password +tokenVersion');
  if (!(await user.matchPassword(currentPassword))) {
    throw new ApiError(400, 'Current password is incorrect');
  }
  user.password = newPassword;
  user.tokenVersion += 1; // old access tokens stop working
  await user.save();
  // Every other session ends. The session that sent its refreshToken stays logged in
  await revokeTokens(user._id, 'password_change', refreshToken ? hash(refreshToken) : undefined);
  return { accessToken: signAccess(user), accessTokenExpiresIn: env.jwtExpiresIn };
};

exports.killSessions = killSessions;