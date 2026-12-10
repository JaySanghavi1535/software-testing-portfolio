
const router = require('express').Router();
const ctrl = require('../controllers/cart.controller');
const validate = require('../middleware/validate.middleware');
const { protect } = require('../middleware/auth.middleware');
const v = require('../validators/cart.validator');

router.use(protect);

/**
 * @openapi
 * /cart:
 *   get:
 *     tags: [Cart]
 *     summary: Get my cart with totals
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Cart items with totalItems and subtotal }
 *       401: { description: Not authenticated }
 *   delete:
 *     tags: [Cart]
 *     summary: Clear my cart
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Cart cleared }
 */
router.get('/', ctrl.getCart);
router.delete('/', ctrl.clearCart);

/**
 * @openapi
 * /cart/items:
 *   post:
 *     tags: [Cart]
 *     summary: Add a product to the cart
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [productId]
 *             properties:
 *               productId: { type: string, description: Product ID }
 *               variantId: { type: string, description: Required for variant products }
 *               quantity: { type: integer, example: 1 }
 *     responses:
 *       201: { description: Updated cart }
 *       400: { description: Not enough stock }
 *       404: { description: Product not found }
 */
router.post('/items', validate(v.addItem), ctrl.addItem);

/**
 * @openapi
 * /cart/items/{productId}:
 *   put:
 *     tags: [Cart]
 *     summary: Set item quantity
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: productId, required: true, schema: { type: string } }
 *       - { in: query, name: variantId, schema: { type: string }, description: Required for variant products }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [quantity]
 *             properties:
 *               quantity: { type: integer, example: 3 }
 *     responses:
 *       200: { description: Updated cart }
 *       404: { description: Item not in cart }
 *   delete:
 *     tags: [Cart]
 *     summary: Remove item from cart
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: productId, required: true, schema: { type: string } }
 *       - { in: query, name: variantId, schema: { type: string }, description: Required for variant products }
 *     responses:
 *       200: { description: Updated cart }
 */
router.put('/items/:productId', validate(v.productIdParam, 'params'), validate(v.variantQuery, 'query'), validate(v.updateItem), ctrl.updateItem);
router.delete('/items/:productId', validate(v.productIdParam, 'params'), validate(v.variantQuery, 'query'), ctrl.removeItem);

module.exports = router;
