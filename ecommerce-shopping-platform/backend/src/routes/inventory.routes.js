
const router = require('express').Router();
const ctrl = require('../controllers/inventory.controller');
const validate = require('../middleware/validate.middleware');
const { protect, authorize } = require('../middleware/auth.middleware');
const v = require('../validators/inventory.validator');

router.use(protect, authorize('admin'));

/**
 * @openapi
 * /inventory/low-stock:
 *   get:
 *     tags: [Inventory]
 *     summary: Products at or below a stock threshold (admin)
 *     security: [{ bearerAuth: [] }]
 *     parameters:
  *       - { in: query, name: threshold, schema: { type: integer }, description: Defaults to the low stock threshold in settings }
 *     responses:
 *       200: { description: Low stock products }
 */
router.get('/low-stock', validate(v.lowStockQuery, 'query'), ctrl.lowStock);

/**
 * @openapi
 * /inventory/{productId}:
 *   patch:
 *     tags: [Inventory]
 *     summary: Restock or adjust stock (admin)
 *     description: Positive change adds stock and negative change removes it.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: productId, required: true, schema: { type: string } }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [change]
 *             properties:
 *               change: { type: integer, example: 50 }
 *               variantId: { type: string, description: Required for variant products }
 *               reason: { type: string, enum: [restock, adjustment] }
 *               note: { type: string, example: Supplier delivery }
 *     responses:
 *       200: { description: New stock level }
 *       400: { description: Insufficient stock }
 *       404: { description: Product not found }
 */
router.patch('/:productId', validate(v.productIdParam, 'params'), validate(v.adjust), ctrl.adjust);

/**
 * @openapi
 * /inventory/{productId}/logs:
 *   get:
 *     tags: [Inventory]
 *     summary: Last 50 stock movements for a product (admin)
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: productId, required: true, schema: { type: string } }
 *     responses:
 *       200: { description: Inventory log entries }
 */
router.get('/:productId/logs', validate(v.productIdParam, 'params'), ctrl.logs);

module.exports = router;
