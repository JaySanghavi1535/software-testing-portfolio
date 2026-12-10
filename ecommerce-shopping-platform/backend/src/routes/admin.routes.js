const router = require('express').Router();
const ctrl = require('../controllers/admin.controller');
const validate = require('../middleware/validate.middleware');
const { protect, authorize } = require('../middleware/auth.middleware');
const v = require('../validators/admin.validator');
const { idParam } = require('../validators/catalog.validator');

router.use(protect, authorize('admin'));

/**
 * @openapi
 * /admin/dashboard:
 *   get:
 *     tags: [Admin]
 *     summary: Dashboard statistics
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Totals and orders by status and top products and 7-day sales and recent orders }
 *       403: { description: Admin only }
 */
router.get('/dashboard', ctrl.dashboard);

/**
 * @openapi
 * /admin/users:
 *   get:
 *     tags: [Admin]
 *     summary: List users
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: query, name: q, schema: { type: string }, description: Search name or email }
 *       - { in: query, name: role, schema: { type: string, enum: [user, admin] } }
 *       - { in: query, name: isActive, schema: { type: boolean } }
 *       - { in: query, name: page, schema: { type: integer, default: 1 } }
 *       - { in: query, name: limit, schema: { type: integer, default: 10 } }
 *     responses:
 *       200: { description: Users with pagination }
 */
router.get('/users', validate(v.userQuery, 'query'), ctrl.listUsers);

/**
 * @openapi
 * /admin/users/{id}:
 *   get:
 *     tags: [Admin]
 *     summary: Get a user with order count
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: string } }
 *     responses:
 *       200: { description: User }
 *       404: { description: Not found }
 *   patch:
 *     tags: [Admin]
 *     summary: Change a user role or active status
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: string } }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               role: { type: string, enum: [user, admin] }
 *               isActive: { type: boolean }
 *     responses:
 *       200: { description: User updated }
 *       400: { description: Cannot change your own account }
 *       404: { description: Not found }
 */
router.get('/users/:id', validate(idParam, 'params'), ctrl.getUser);
router.patch('/users/:id', validate(idParam, 'params'), validate(v.updateUser), ctrl.updateUser);

/**
 * @openapi
 * /admin/orders:
 *   get:
 *     tags: [Admin]
 *     summary: List all orders
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: query, name: status, schema: { type: string, enum: [pending, confirmed, shipped, delivered, cancelled] } }
 *       - { in: query, name: paymentStatus, schema: { type: string, enum: [pending, paid, failed, refunded] } }
 *       - { in: query, name: q, schema: { type: string }, description: Search by order number }
 *       - { in: query, name: from, schema: { type: string, format: date } }
 *       - { in: query, name: to, schema: { type: string, format: date } }
 *       - { in: query, name: page, schema: { type: integer, default: 1 } }
 *       - { in: query, name: limit, schema: { type: integer, default: 10 } }
 *     responses:
 *       200: { description: Orders with pagination }
 */
router.get('/orders', validate(v.orderQuery, 'query'), ctrl.listOrders);

/**
 * @openapi
 * /admin/orders/{id}/status:
 *   patch:
 *     tags: [Admin]
 *     summary: Update order status
 *     description: Flow is confirmed then shipped then delivered. Use cancelled to cancel an unpaid order. When shipping the carrier and trackingNumber are optional but must be sent together. The estimatedDelivery defaults to 5 days ahead.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: string } }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [status]
 *             properties:
 *               status: { type: string, enum: [shipped, delivered, cancelled] }
 *               note: { type: string, example: Handed to courier }
 *               carrier: { type: string, example: BlueDart }
 *               trackingNumber: { type: string, example: BD123456789 }
 *               estimatedDelivery: { type: string, format: date-time }
 *     responses:
 *       200: { description: Status updated }
 *       400: { description: Invalid status change }
 *       404: { description: Order not found }
 *       409: { description: Order changed at the same time }
 */
router.patch('/orders/:id/status', validate(idParam, 'params'), validate(v.updateOrderStatus), ctrl.updateOrderStatus);

/**
 * @openapi
 * /admin/orders/{id}/tracking:
 *   patch:
 *     tags: [Admin]
 *     summary: Update the shipment details of a shipped order
 *     description: Allowed only while the order is shipped. Send carrier and trackingNumber together. At least one field is required.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: string } }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               carrier: { type: string, example: BlueDart }
 *               trackingNumber: { type: string, example: BD123456789 }
 *               estimatedDelivery: { type: string, format: date-time }
 *               note: { type: string, example: Courier changed }
 *     responses:
 *       200: { description: Tracking updated }
 *       400: { description: Invalid data or the order is not shipped }
 *       401: { description: Not authenticated }
 *       403: { description: Admin only }
 *       404: { description: Order not found }
 *       409: { description: Order changed at the same time }
 */
router.patch('/orders/:id/tracking', validate(idParam, 'params'), validate(v.updateOrderTracking), ctrl.updateOrderTracking);

module.exports = router;