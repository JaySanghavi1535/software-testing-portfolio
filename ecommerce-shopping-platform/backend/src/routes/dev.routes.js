const router = require('express').Router();
const Joi = require('joi');
const User = require('../models/User');
const validate = require('../middleware/validate.middleware');
const { authLimiter } = require('../middleware/rateLimit.middleware');
const mailer = require('../utils/mailer');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const path = require('path');
const crypto = require('crypto');
const Order = require('../models/Order');
const paymentService = require('../services/payment.service');
const rzp = require('../utils/razorpay');
const objectId = Joi.string().hex().length(24);


// Mounted only when NODE_ENV is not production (see routes/index.js)

/**
 * @openapi
 * /dev/reset-auth:
 *   post:
 *     tags: [Dev]
 *     summary: DEV ONLY - unlock an account and clear the IP rate limit
 *     description: Not available when NODE_ENV is production. Meant for testing and automation.
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               email: { type: string, example: john@shop.com }
 *     responses:
 *       200: { description: Reset done }
 *       404: { description: User not found }
 */
router.post(
  '/reset-auth',
  validate(Joi.object({ email: Joi.string().email().lowercase() })),
  asyncHandler(async (req, res) => {
    if (req.body.email) {
      const r = await User.updateOne(
        { email: req.body.email },
        { $set: { failedLoginAttempts: 0 }, $unset: { lockUntil: 1 } }
      );
      if (!r.matchedCount) throw new ApiError(404, 'User not found');
    }
    await authLimiter.resetKey(req.ip);
    res.json({ success: true, message: 'Login lock and IP rate limit reset' });
  })
);

// Mounted only when NODE_ENV is not production (see routes/index.js)
const emailRequired = Joi.object({ email: Joi.string().email().lowercase().required() });

/**
 * @openapi
 * /dev/reset-auth:
 *   post:
 *     tags: [Dev]
 *     summary: DEV ONLY - unlock an account and clear the IP rate limit
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               email: { type: string, example: john@shop.com }
 *     responses:
 *       200: { description: Reset done }
 *       404: { description: User not found }
 */
router.post(
  '/reset-auth',
  validate(Joi.object({ email: Joi.string().email().lowercase() })),
  asyncHandler(async (req, res) => {
    if (req.body.email) {
      const r = await User.updateOne(
        { email: req.body.email },
        { $set: { failedLoginAttempts: 0 }, $unset: { lockUntil: 1 } }
      );
      if (!r.matchedCount) throw new ApiError(404, 'User not found');
    }
    await authLimiter.resetKey(req.ip);
    res.json({ success: true, message: 'Login lock and IP rate limit reset' });
  })
);

/**
 * @openapi
 * /dev/outbox:
 *   get:
 *     tags: [Dev]
 *     summary: DEV ONLY - read the last emails sent to an address
 *     description: Newest first. Verification and reset emails include meta.token and meta.link. Kept in memory and cleared on server restart.
 *     parameters:
 *       - { in: query, name: email, required: true, schema: { type: string }, example: john@shop.com }
 *     responses:
 *       200: { description: Up to 10 emails }
 */
router.get('/outbox', validate(emailRequired, 'query'), (req, res) => {
  res.json({ success: true, data: mailer.getOutbox(req.query.email) });
});

/**
 * @openapi
 * /dev/verify-email:
 *   post:
 *     tags: [Dev]
 *     summary: DEV ONLY - mark an account as verified
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email]
 *             properties:
 *               email: { type: string, example: unverified@shop.com }
 *     responses:
 *       200: { description: Verified }
 *       404: { description: User not found }
 */
router.post(
  '/verify-email',
  validate(emailRequired),
  asyncHandler(async (req, res) => {
    const r = await User.updateOne({ email: req.body.email }, { emailVerified: true });
    if (!r.matchedCount) throw new ApiError(404, 'User not found');
    res.json({ success: true, message: 'Email marked as verified' });
  })
);

/**
 * @openapi
 * /dev/razorpay-test:
 *   get:
 *     tags: [Dev]
 *     summary: DEV ONLY - HTML page that opens the real Razorpay popup in test mode
 *     description: Open it in the browser. Paste the access token and an order id created with paymentMethod razorpay.
 *     responses:
 *       200: { description: HTML page }
 */
router.get('/razorpay-test', (req, res) =>
  res.sendFile(path.join(__dirname, '../dev/razorpay-test.html'))
);

/**
 * @openapi
 * /dev/razorpay/sign-checkout:
 *   post:
 *     tags: [Dev]
 *     summary: DEV ONLY - create a valid checkout signature for fake ids
 *     description: Use the result with POST /payments/razorpay/verify. Payments made this way do not exist at Razorpay so refunding them at the gateway fails.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [razorpay_order_id, razorpay_payment_id]
 *             properties:
 *               razorpay_order_id: { type: string, example: order_Abc123xyz }
 *               razorpay_payment_id: { type: string, example: pay_TEST1234567890 }
 *     responses:
 *       200: { description: The razorpay_signature }
 */
router.post(
  '/razorpay/sign-checkout',
  validate(
    Joi.object({
      razorpay_order_id: Joi.string().pattern(/^order_[A-Za-z0-9]+$/).required(),
      razorpay_payment_id: Joi.string().pattern(/^pay_[A-Za-z0-9]+$/).required(),
    })
  ),
  (req, res) => {
    const { razorpay_order_id: o, razorpay_payment_id: p } = req.body;
    res.json({ success: true, data: { razorpay_signature: rzp.signCheckout(o, p) } });
  }
);

/**
 * @openapi
 * /dev/razorpay/simulate-webhook:
 *   post:
 *     tags: [Dev]
 *     summary: DEV ONLY - send a correctly signed fake webhook event through the real webhook logic
 *     description: The order needs a Razorpay order id first (call POST /payments/razorpay/order). Send the same eventId twice to test duplicates. badSignature sends a wrong signature.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [event, orderId]
 *             properties:
 *               event: { type: string, enum: [payment.captured, payment.failed, order.paid, refund.processed] }
 *               orderId: { type: string }
 *               paymentId: { type: string, example: pay_TEST1234567890 }
 *               amount: { type: integer, description: Amount in paise. Defaults to the order total }
 *               eventId: { type: string }
 *               badSignature: { type: boolean }
 *               errorDescription: { type: string }
 *     responses:
 *       200: { description: Processed with the order state afterwards }
 *       400: { description: Invalid signature or order not ready }
 *       404: { description: Order not found }
 */
router.post(
  '/razorpay/simulate-webhook',
  validate(
    Joi.object({
      event: Joi.string().valid('payment.captured', 'payment.failed', 'order.paid', 'refund.processed').required(),
      orderId: objectId.required(),
      paymentId: Joi.string().pattern(/^pay_[A-Za-z0-9]+$/),
      amount: Joi.number().integer().min(1),
      eventId: Joi.string().max(60),
      badSignature: Joi.boolean().default(false),
      errorDescription: Joi.string().max(200),
    })
  ),
  asyncHandler(async (req, res) => {
    const b = req.body;
    const order = await Order.findById(b.orderId);
    if (!order) throw new ApiError(404, 'Order not found');
    if (!order.razorpay || !order.razorpay.orderId) {
      throw new ApiError(400, 'Order has no Razorpay order yet. Call POST /payments/razorpay/order first');
    }

    const rand = () => crypto.randomBytes(7).toString('hex');
    const paymentId =
      b.paymentId || (b.event === 'refund.processed' ? order.razorpay.paymentId : null) || `pay_${rand()}`;
    const amount = b.amount || rzp.toPaise(order.total);
    const failed = b.event === 'payment.failed';

    const payload = {
      entity: 'event',
      event: b.event,
      payload: {
        payment: {
          entity: {
            id: paymentId,
            entity: 'payment',
            amount,
            currency: 'INR',
            status: failed ? 'failed' : 'captured',
            order_id: order.razorpay.orderId,
            method: 'card',
            ...(failed && { error_description: b.errorDescription || 'Payment failed (simulated)' }),
          },
        },
      },
    };
    if (b.event === 'order.paid') {
      payload.payload.order = { entity: { id: order.razorpay.orderId, amount_paid: amount, status: 'paid' } };
    }
    if (b.event === 'refund.processed') {
      payload.payload.refund = {
        entity: { id: `rfnd_${rand()}`, entity: 'refund', payment_id: paymentId, amount, status: 'processed' },
      };
    }

    const raw = Buffer.from(JSON.stringify(payload));
    const signature = b.badSignature ? 'bad-signature' : rzp.signWebhook(raw);
    const result = await paymentService.handleWebhook(raw, signature, b.eventId || `evt_${rand()}`);

    const fresh = await Order.findById(order._id).select('status paymentStatus razorpay');
    res.json({
      success: true,
      data: { duplicate: result.duplicate, sentEvent: b.event, paymentId, order: fresh },
    });
  })
);


module.exports = router;