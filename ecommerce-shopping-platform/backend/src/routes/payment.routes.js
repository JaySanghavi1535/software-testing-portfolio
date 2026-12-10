const router = require('express').Router();
const ctrl = require('../controllers/payment.controller');
const validate = require('../middleware/validate.middleware');
const { protect } = require('../middleware/auth.middleware');
const v = require('../validators/payment.validator');

/**
 * @openapi
 * /payments/test-cards:
 *   get:
 *     tags: [Payments]
 *     summary: List mock test cards and their results
 *     responses:
 *       200: { description: Test card numbers }
 */
router.get('/test-cards', ctrl.testCards);

/**
 * @openapi
 * /payments/pay:
 *   post:
 *     tags: [Payments]
 *     summary: Pay for a pending mock-payment order
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [orderId, card]
 *             properties:
 *               orderId: { type: string }
 *               card:
 *                 type: object
 *                 required: [number, expiry, cvv]
 *                 properties:
 *                   number: { type: string, example: "4111111111111111" }
 *                   expiry: { type: string, example: "12/30" }
 *                   cvv: { type: string, example: "123" }
 *                   name: { type: string, example: John Doe }
 *     responses:
 *       200: { description: Payment successful and order confirmed }
 *       400: { description: Validation failed or order not payable }
 *       402: { description: Payment declined }
 *       404: { description: Order not found }
 */
router.post('/pay', protect, validate(v.pay), ctrl.pay);

/**
 * @openapi
 * /payments/order/{orderId}:
 *   get:
 *     tags: [Payments]
 *     summary: List all payment attempts for an order
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: orderId, required: true, schema: { type: string } }
 *     responses:
 *       200: { description: Payment records }
 *       404: { description: Order not found }
 */
router.get('/order/:orderId', protect, validate(v.orderIdParam, 'params'), ctrl.listForOrder);

/**
 * @openapi
 * /payments/refund/{orderId}:
 *   post:
 *     tags: [Payments]
 *     summary: Refund a paid order
 *     description: Users can refund while the order is pending or confirmed. Admins can refund any paid order.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: orderId, required: true, schema: { type: string } }
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               reason: { type: string, example: Ordered by mistake }
 *     responses:
 *       200: { description: Refund processed }
 *       400: { description: Not paid or already refunded }
 *       403: { description: Contact admin for refund }
 *       404: { description: Order not found }
 */

/**
 * @openapi
 * /payments/methods:
 *   get:
 *     tags: [Payments]
 *     summary: Which payment methods are available
 *     responses:
 *       200: { description: Flags for cod and mock and razorpay plus the public Razorpay key id }
 */
router.get('/methods', ctrl.methods);

/**
 * @openapi
 * /payments/razorpay/order:
 *   post:
 *     tags: [Payments]
 *     summary: Create (or reuse) the Razorpay order for one of my orders
 *     description: The order must use paymentMethod razorpay and be pending. Returns what the Razorpay Checkout popup needs. Requires a verified email.
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [orderId]
 *             properties:
 *               orderId: { type: string }
 *     responses:
 *       200: { description: keyId and razorpayOrderId and amount in paise and prefill }
 *       400: { description: Not a Razorpay order or already paid or not pending }
 *       403: { description: Email not verified }
 *       404: { description: Order not found }
 *       502: { description: Razorpay rejected the request }
 *       503: { description: Razorpay is not enabled }
 */
router.post('/razorpay/order', protect, validate(v.rzpOrder), ctrl.razorpayOrder);

/**
 * @openapi
 * /payments/razorpay/verify:
 *   post:
 *     tags: [Payments]
 *     summary: Verify the Razorpay checkout result and mark the order paid
 *     description: Send the three values Razorpay returns after a successful payment. Safe to call again for the same payment.
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature]
 *             properties:
 *               orderId: { type: string }
 *               razorpay_order_id: { type: string, example: order_Abc123xyz }
 *               razorpay_payment_id: { type: string, example: pay_Abc123xyz }
 *               razorpay_signature: { type: string }
 *     responses:
 *       200: { description: Payment successful or already recorded }
 *       400: { description: Invalid signature or the Razorpay order does not match }
 *       404: { description: Order not found }
 *       409: { description: Order was cancelled so the payment was refunded automatically }
 */
router.post('/razorpay/verify', protect, validate(v.rzpVerify), ctrl.razorpayVerify);
router.post('/refund/:orderId', protect, validate(v.orderIdParam, 'params'), validate(v.refund), ctrl.refund);

module.exports = router;