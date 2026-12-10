require('dotenv').config();

const num = (v, d) => (v !== undefined && v !== '' && !Number.isNaN(Number(v)) ? Number(v) : d);
const simulated = process.env.RAZORPAY_MODE === 'simulated';

// JWT secret: required in production. In development a missing secret falls back to an insecure
// default and prints a warning (the secret value itself is never printed).
const resolveJwtSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (secret) return secret;
  if ((process.env.NODE_ENV || 'development') === 'production') {
    throw new Error('JWT_SECRET is required when NODE_ENV=production. Set it in the environment.');
  }
  console.warn('[CONFIG] JWT_SECRET is not set. Using an insecure development default. Set JWT_SECRET in .env.');
  return 'dev_secret';
};

module.exports = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: process.env.PORT || 5000,
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/your_database_name',
  jwtSecret: resolveJwtSecret(),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '15m',
  refreshTokenDays: num(process.env.REFRESH_TOKEN_DAYS, 7),
  maxLoginAttempts: num(process.env.MAX_LOGIN_ATTEMPTS, 5),
  lockMinutes: num(process.env.LOCK_MINUTES, 15),
  authRateLimitMax: num(process.env.AUTH_RATE_LIMIT_MAX, 30),

  appUrl: (process.env.APP_URL || 'http://localhost:3000').replace(/\/$/, ''),
  emailMode: process.env.EMAIL_MODE || 'console', // console | ethereal | smtp
  emailFrom: process.env.EMAIL_FROM || 'Shop <no-reply@shop.test>',
  smtp: {
    host: process.env.SMTP_HOST,
    port: num(process.env.SMTP_PORT, 587),
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
  verifyTokenHours: num(process.env.VERIFY_TOKEN_HOURS, 24),
  resetTokenMinutes: num(process.env.RESET_TOKEN_MINUTES, 30),
  requireVerifiedForCheckout: process.env.REQUIRE_VERIFIED_FOR_CHECKOUT !== 'false',

  // In simulated mode the built-in fake keys always win, so a leftover placeholder in .env cannot interfere
  razorpay: {
    simulated,
    keyId: simulated ? 'rzp_test_simulated' : process.env.RAZORPAY_KEY_ID || '',
    keySecret: simulated ? 'simulated_secret' : process.env.RAZORPAY_KEY_SECRET || '',
    webhookSecret: simulated ? 'simulated_webhook_secret' : process.env.RAZORPAY_WEBHOOK_SECRET || '',
  },
};