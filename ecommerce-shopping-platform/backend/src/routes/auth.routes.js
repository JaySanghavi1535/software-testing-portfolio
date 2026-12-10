const router = require('express').Router();
const ctrl = require('../controllers/auth.controller');
const validate = require('../middleware/validate.middleware');
const { protect } = require('../middleware/auth.middleware');
const { authLimiter } = require('../middleware/rateLimit.middleware');
const v = require('../validators/auth.validator');

/**
 * @openapi
 * /auth/register:
 *   post:
 *     tags: [Auth]
 *     summary: Register a new user
 *     description: Limited per IP. Returns an access token and a refresh token.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, email, password]
 *             properties:
 *               name: { type: string, example: John Doe }
 *               email: { type: string, example: newuser@example.com }
 *               password: { type: string, example: secret123 }
 *               phone: { type: string, example: "9876543210" }
 *     responses:
 *       201: { description: Registered with user and accessToken and refreshToken }
 *       400: { description: Validation failed }
 *       409: { description: Email already registered }
 *       429: { description: Too many requests from this IP }
 */

router.post('/register', authLimiter, validate(v.register), ctrl.register);

/**
 * @openapi
 * /auth/login:
 *   post:
 *     tags: [Auth]
 *     summary: Login
 *     description: Access token lasts 15 minutes and refresh token lasts 7 days. 5 wrong passwords lock the account for 15 minutes.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email: { type: string, example: john@shop.com }
 *               password: { type: string, example: User@123 }
 *     responses:
 *       200: { description: Returns user and accessToken and refreshToken }
 *       401: { description: Invalid email or password }
 *       403: { description: Account deactivated }
 *       429: { description: Account locked or too many requests from this IP }
 */
router.post('/login', authLimiter, validate(v.login), ctrl.login);

/**
 * @openapi
 * /auth/refresh:
 *   post:
 *     tags: [Auth]
 *     summary: Get a new access token and a new refresh token
 *     description: The old refresh token stops working. Reusing an old one revokes all sessions of that user.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [refreshToken]
 *             properties:
 *               refreshToken: { type: string }
 *     responses:
 *       200: { description: New accessToken and refreshToken }
 *       401: { description: Invalid or expired or already used refresh token }
 *       429: { description: Too many requests from this IP }
 */

router.post('/refresh', authLimiter, validate(v.refresh), ctrl.refresh);

/**
 * @openapi
 * /auth/logout:
 *   post:
 *     tags: [Auth]
 *     summary: Log out this session by revoking its refresh token
 *     description: Always returns 200 even if the token is unknown. The access token keeps working until it expires.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [refreshToken]
 *             properties:
 *               refreshToken: { type: string }
 *     responses:
 *       200: { description: Logged out }
 *       400: { description: refreshToken missing }
 */

router.post('/logout', validate(v.refresh), ctrl.logout);

/**
 * @openapi
 * /auth/logout-all:
 *   post:
 *     tags: [Auth]
 *     summary: Log out from every device
 *     description: Revokes all refresh tokens and invalidates all access tokens immediately.
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: All sessions ended }
 *       401: { description: Not authenticated }
 */
router.post('/logout-all', protect, ctrl.logoutAll);

/**
 * @openapi
 * /auth/me:
 *   get:
 *     tags: [Auth]
 *     summary: Get current user profile
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Current user }
 *       401: { description: Not authenticated or token expired }
 *   put:
 *     tags: [Auth]
 *     summary: Update current user profile
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name: { type: string }
 *               phone: { type: string }
 *     responses:
 *       200: { description: Profile updated }
 */

router.get('/me', protect, ctrl.getMe);
router.put('/me', protect, validate(v.updateProfile), ctrl.updateMe);

/**
 * @openapi
 * /auth/change-password:
 *   put:
 *     tags: [Auth]
 *     summary: Change password and log out other sessions
 *     description: Send your current refreshToken to stay logged in on this device. Without it every refresh token is revoked. Returns a new access token because the old one stops working.
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [currentPassword, newPassword]
 *             properties:
 *               currentPassword: { type: string }
 *               newPassword: { type: string }
 *               refreshToken: { type: string, description: Optional. Keeps this session alive }
 *     responses:
 *       200: { description: Password changed and returns a new accessToken }
 *       400: { description: Current password incorrect or new password same as current }
 */
router.put('/change-password', protect, validate(v.changePassword), ctrl.changePassword);

/**
 * @openapi
 * /auth/verify-email:
 *   post:
 *     tags: [Auth]
 *     summary: Verify an email address with the token from the email
 *     description: Tokens last 24 hours and work once.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [token]
 *             properties:
 *               token: { type: string }
 *     responses:
 *       200: { description: Email verified }
 *       400: { description: Invalid or expired or already used }
 *       429: { description: Too many requests from this IP }
 */
router.post('/verify-email', authLimiter, validate(v.verifyEmail), ctrl.verifyEmail);

/**
 * @openapi
 * /auth/resend-verification:
 *   post:
 *     tags: [Auth]
 *     summary: Send a new verification email
 *     description: Replaces the older link. Wait at least 60 seconds between requests.
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Verification email sent }
 *       400: { description: Already verified }
 *       401: { description: Not authenticated }
 *       429: { description: Asked too soon or too many requests from this IP }
 */
router.post('/resend-verification', authLimiter, protect, ctrl.resendVerification);

/**
 * @openapi
 * /auth/forgot-password:
 *   post:
 *     tags: [Auth]
 *     summary: Send a password reset link
 *     description: Always returns 200 with the same message, whether or not the email exists.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email]
 *             properties:
 *               email: { type: string, example: john@shop.com }
 *     responses:
 *       200: { description: Generic confirmation }
 *       400: { description: Invalid email format }
 *       429: { description: Too many requests from this IP }
 */
router.post('/forgot-password', authLimiter, validate(v.forgotPassword), ctrl.forgotPassword);

/**
 * @openapi
 * /auth/reset-password:
 *   post:
 *     tags: [Auth]
 *     summary: Set a new password using the reset token
 *     description: The token lasts 30 minutes and works once. All sessions are logged out and a locked account is unlocked.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [token, newPassword]
 *             properties:
 *               token: { type: string }
 *               newPassword: { type: string, example: NewPass@123 }
 *     responses:
 *       200: { description: Password reset }
 *       400: { description: Invalid or expired or used token or weak password }
 *       429: { description: Too many requests from this IP }
 */
router.post('/reset-password', authLimiter, validate(v.resetPassword), ctrl.resetPassword);

module.exports = router;