const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { jwtSecret } = require('../config/env');

exports.protect = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) throw new ApiError(401, 'Not authenticated');

  const decoded = jwt.verify(header.split(' ')[1], jwtSecret);
  const user = await User.findById(decoded.id).select('+tokenVersion');
  if (!user || !user.isActive) throw new ApiError(401, 'User not found or inactive');
  if (decoded.tv !== user.tokenVersion) throw new ApiError(401, 'Session ended. Please log in again');

  req.user = user;
  next();
});

exports.authorize = (...roles) => (req, res, next) =>
  roles.includes(req.user.role)
    ? next()
    : next(new ApiError(403, 'Forbidden: insufficient permissions'));