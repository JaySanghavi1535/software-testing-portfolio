const rateLimit = require('express-rate-limit');
const { authRateLimitMax } = require('../config/env');

exports.authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: authRateLimitMax,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) =>
    res.status(429).json({ success: false, message: 'Too many requests from this IP. Please try again later' }),
});