const router = require('express').Router();
const ctrl = require('../controllers/order.controller');
const validate = require('../middleware/validate.middleware');
const { protect } = require('../middleware/auth.middleware');
const v = require('../validators/order.validator');

router.use(protect);

/**
 * @openapi
 * /orders/checkout:
 *   post:
 *     tags: [Orders]
 *     summary: Place an order from my cart
 *     description: Deducts stock and applies the coupon and clears the cart. Shipping is 5 and free from 100.
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [shippingAddress]
 *             properties:
 *               shippingAddress:
 *                 type: object
 *                 required: [fullName, phone, line1, city, state, postalCode, country]
 *                 properties:
 *                   fullName: { type: string, example: John Doe }
 *                   phone: { type: string, example: "9876543210" }
 *                   line1: { type: string, example: 12 Main Street }
 *                   line2: { type: string }
 *                   city: { type: string, example: Mumbai }
 *                   state: { type: string, example: Maharashtra }
 *                   postalCode: { type: string, example: "400001" }
 *                   country: { type: string, example: India }
 *                   paymentMethod: { type: string, enum: [mock, cod, razorpay], example: razorpay }
 *               couponCode: { type: string, example: SAVE10 }
 *     responses:
 *       201: { description: Order placed }
 *       400: { description: Empty cart or out of stock or bad coupon }
 */
router.post('/checkout', validate(v.checkout), ctrl.checkout);

/**
 * @openapi
 * /orders:
 *   get:
 *     tags: [Orders]
 *     summary: List my orders
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: query, name: status, schema: { type: string, enum: [pending, confirmed, shipped, delivered, cancelled] } }
 *       - { in: query, name: page, schema: { type: integer, default: 1 } }
 *       - { in: query, name: limit, schema: { type: integer, default: 10 } }
 *     responses:
 *       200: { description: Orders with pagination }
 */
router.get('/', validate(v.listQuery, 'query'), ctrl.list);

/**
 * @openapi
 * /orders/{id}:
 *   get:
 *     tags: [Orders]
 *     summary: Get an order with its status history
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: string } }
 *     responses:
 *       200: { description: Order }
 *       404: { description: Not found }
 */
router.get('/:id', validate(v.idParam, 'params'), ctrl.getById);

/**
 * @openapi
 * /orders/{id}/tracking:
 *   get:
 *     tags: [Orders]
 *     summary: Get the tracking timeline of an order
 *     description: Shows the placed and confirmed and shipped and delivered steps with the shipment details. A normal user can see only their own orders.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: string } }
 *     responses:
 *       200: { description: Tracking timeline }
 *       400: { description: Invalid order id }
 *       401: { description: Not authenticated }
 *       404: { description: Order not found }
 */
router.get('/:id/tracking', validate(v.idParam, 'params'), ctrl.getTracking);

/**
 * @openapi
 * /orders/{id}/cancel:
 *   post:
 *     tags: [Orders]
 *     summary: Cancel an order
 *     description: Allowed while pending or confirmed and unpaid. Restores stock and releases the coupon.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: string } }
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               reason: { type: string, example: Changed my mind }
 *     responses:
 *       200: { description: Cancelled }
 *       400: { description: Cannot be cancelled }
 *       404: { description: Not found }
 */
router.post('/:id/cancel', validate(v.idParam, 'params'), validate(v.cancel), ctrl.cancel);

module.exports = router;