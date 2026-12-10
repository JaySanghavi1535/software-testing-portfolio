const ApiError = require('./ApiError');
const { requireVerifiedForCheckout } = require('../config/env');

module.exports = (user) => {
  if (requireVerifiedForCheckout && !user.emailVerified) {
    throw new ApiError(403, 'Please verify your email before checkout or payment', ['EMAIL_NOT_VERIFIED']);
  }
};