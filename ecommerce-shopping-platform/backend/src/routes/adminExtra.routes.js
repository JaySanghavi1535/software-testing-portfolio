const router = require('express').Router();
const ctrl = require('../controllers/adminExtra.controller');
const validate = require('../middleware/validate.middleware');
const { protect, authorize } = require('../middleware/auth.middleware');
const { idParam } = require('../validators/catalog.validator');
const v = require('../validators/adminExtra.validator');

router.use(protect, authorize('admin'));

/**
 * @openapi
 * /admin/products:
 *   get:
 *     tags: [Admin]
 *     summary: List all products including inactive ones (admin)
 *     description: The stock filter works like this. out means 0 and low means 1 up to the low stock threshold in settings and ok means above it.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: query, name: q, schema: { type: string }, description: Search name or brand or SKU }
 *       - { in: query, name: category, schema: { type: string }, description: Category ID }
 *       - { in: query, name: status, schema: { type: string, enum: [active, inactive, all], default: all } }
 *       - { in: query, name: stock, schema: { type: string, enum: [out, low, ok] } }
 *       - { in: query, name: featured, schema: { type: boolean } }
 *       - { in: query, name: sort, schema: { type: string, enum: [newest, name, price_asc, price_desc, stock_asc, stock_desc] } }
 *       - { in: query, name: page, schema: { type: integer, default: 1 } }
 *       - { in: query, name: limit, schema: { type: integer, default: 20 } }
 *     responses:
 *       200: { description: Products with pagination }
 *       403: { description: Admin only }
 */
router.get('/products', validate(v.productQuery, 'query'), ctrl.listProducts);

/**
 * @openapi
 * /admin/products/bulk-update:
 *   post:
 *     tags: [Admin]
 *     summary: Activate or deactivate or feature many products at once (admin)
 *     description: Up to 100 ids. Duplicate ids are ignored and unknown ids are listed in notFound.
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [ids]
 *             properties:
 *               ids: { type: array, items: { type: string } }
 *               isActive: { type: boolean }
 *               isFeatured: { type: boolean }
 *     responses:
 *       200: { description: Counts for requested and matched and modified and notFound }
 *       400: { description: Validation failed }
 */
router.post('/products/bulk-update', validate(v.bulkUpdate), ctrl.bulkUpdate);

/**
 * @openapi
 * /admin/products/{id}:
 *   get:
 *     tags: [Admin]
 *     summary: Get any product including an inactive one (admin)
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: string } }
 *     responses:
 *       200: { description: Product }
 *       404: { description: Not found }
 */
router.get('/products/:id', validate(idParam, 'params'), ctrl.getProduct);

/**
 * @openapi
 * /admin/categories:
 *   get:
 *     tags: [Admin]
 *     summary: List all categories with product counts (admin)
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: query, name: q, schema: { type: string } }
 *       - { in: query, name: status, schema: { type: string, enum: [active, inactive, all], default: all } }
 *     responses:
 *       200: { description: Categories with productCount and activeProductCount }
 */
router.get('/categories', validate(v.categoryQuery, 'query'), ctrl.listCategories);

/**
 * @openapi
 * /admin/inventory/movements:
 *   get:
 *     tags: [Admin]
 *     summary: Global stock movement list (admin)
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: query, name: product, schema: { type: string }, description: Product ID }
 *       - { in: query, name: sku, schema: { type: string } }
 *       - { in: query, name: reason, schema: { type: string, enum: [restock, adjustment, order, cancellation, refund] } }
 *       - { in: query, name: type, schema: { type: string, enum: [in, out] } }
 *       - { in: query, name: from, schema: { type: string, format: date } }
 *       - { in: query, name: to, schema: { type: string, format: date }, description: Includes the whole day }
 *       - { in: query, name: page, schema: { type: integer, default: 1 } }
 *       - { in: query, name: limit, schema: { type: integer, default: 20 } }
 *     responses:
 *       200: { description: Movements newest first with pagination }
 */
router.get('/inventory/movements', validate(v.movementsQuery, 'query'), ctrl.movements);

/**
 * @openapi
 * /admin/payments:
 *   get:
 *     tags: [Admin]
 *     summary: List all payments and refunds with totals (admin)
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: query, name: status, schema: { type: string, enum: [success, failed, refunded] } }
 *       - { in: query, name: provider, schema: { type: string, enum: [mock, razorpay] } }
 *       - { in: query, name: q, schema: { type: string }, description: Search transaction or payment or refund id }
 *       - { in: query, name: from, schema: { type: string, format: date } }
 *       - { in: query, name: to, schema: { type: string, format: date } }
 *       - { in: query, name: page, schema: { type: integer, default: 1 } }
 *       - { in: query, name: limit, schema: { type: integer, default: 20 } }
 *     responses:
 *       200: { description: Payments and totals by status and pagination }
 */
router.get('/payments', validate(v.paymentsQuery, 'query'), ctrl.payments);

/**
 * @openapi
 * /admin/users/{id}/orders:
 *   get:
 *     tags: [Admin]
 *     summary: List one user's orders with a spending summary (admin)
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: string } }
 *       - { in: query, name: status, schema: { type: string, enum: [pending, confirmed, shipped, delivered, cancelled] } }
 *       - { in: query, name: page, schema: { type: integer, default: 1 } }
 *       - { in: query, name: limit, schema: { type: integer, default: 20 } }
 *     responses:
 *       200: { description: User and summary and orders and pagination }
 *       404: { description: User not found }
 */
router.get('/users/:id/orders', validate(idParam, 'params'), validate(v.userOrdersQuery, 'query'), ctrl.userOrders);

/**
 * @openapi
 * /admin/reports/sales:
 *   get:
 *     tags: [Admin]
 *     summary: Sales report for a date range (admin)
 *     description: Revenue is counted when payment is received. COD orders count when delivered. Net revenue is revenue minus refunds in the range. Dates are UTC and a date without a time includes the whole day. The range is at most 366 days and defaults to the last 30 days.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: query, name: from, schema: { type: string, format: date } }
 *       - { in: query, name: to, schema: { type: string, format: date } }
 *       - { in: query, name: groupBy, schema: { type: string, enum: [day, month], default: day } }
 *     responses:
 *       200: { description: Summary and ordersByStatus and byPaymentMethod and series and topProducts }
 *       400: { description: Invalid or too long range }
 */
router.get('/reports/sales', validate(v.salesQuery, 'query'), ctrl.sales);

/**
 * @openapi
 * /admin/orders/export:
 *   get:
 *     tags: [Admin]
 *     summary: Download orders as a CSV file (admin)
 *     description: Same filters as the order list. At most 10000 rows and the header X-Export-Truncated is true when there were more.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: query, name: status, schema: { type: string, enum: [pending, confirmed, shipped, delivered, cancelled] } }
 *       - { in: query, name: paymentStatus, schema: { type: string, enum: [pending, paid, failed, refunded] } }
 *       - { in: query, name: q, schema: { type: string }, description: Order number }
 *       - { in: query, name: from, schema: { type: string, format: date } }
 *       - { in: query, name: to, schema: { type: string, format: date } }
 *     responses:
 *       200: { description: CSV file }
 */
router.get('/orders/export', validate(v.ordersExportQuery, 'query'), ctrl.exportOrders);

/**
 * @openapi
 * /admin/audit-logs:
 *   get:
 *     tags: [Admin]
 *     summary: Audit log of admin actions (admin)
 *     description: Records successful admin changes and exports. Passwords and tokens and card details are redacted.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: query, name: admin, schema: { type: string }, description: Admin user ID }
 *       - { in: query, name: entity, schema: { type: string }, description: For example products or orders or users or coupons }
 *       - { in: query, name: method, schema: { type: string, enum: [POST, PUT, PATCH, DELETE, GET] } }
 *       - { in: query, name: q, schema: { type: string }, description: Search path or message or admin email }
 *       - { in: query, name: from, schema: { type: string, format: date } }
 *       - { in: query, name: to, schema: { type: string, format: date } }
 *       - { in: query, name: page, schema: { type: integer, default: 1 } }
 *       - { in: query, name: limit, schema: { type: integer, default: 20 } }
 *     responses:
 *       200: { description: Log entries newest first with pagination }
 */
router.get('/audit-logs', validate(v.auditQuery, 'query'), ctrl.auditLogs);

/**
 * @openapi
 * /admin/settings:
 *   get:
 *     tags: [Settings]
 *     summary: Get store settings (admin)
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: shippingFee and freeShippingThreshold and lowStockThreshold }
 *   put:
 *     tags: [Settings]
 *     summary: Update store settings (admin)
 *     description: Applies to new checkouts straight away. Existing orders keep the fee they were placed with.
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               shippingFee: { type: number, example: 10 }
 *               freeShippingThreshold: { type: number, example: 50 }
 *               lowStockThreshold: { type: integer, example: 20 }
 *     responses:
 *       200: { description: Settings updated }
 *       400: { description: Validation failed }
 */
router.get('/settings', ctrl.getSettings);
router.put('/settings', validate(v.updateSettings), ctrl.updateSettings);

module.exports = router;