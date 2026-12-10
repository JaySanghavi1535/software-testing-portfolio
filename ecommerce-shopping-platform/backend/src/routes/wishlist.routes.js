const router = require('express').Router();
const ctrl = require('../controllers/cart.controller');
const validate = require('../middleware/validate.middleware');
const { protect } = require('../middleware/auth.middleware');
const v = require('../validators/cart.validator');

router.use(protect);

/**
 * @openapi
 * /wishlist:
 *   get:
 *     tags: [Wishlist]
 *     summary: Get my wishlist
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: List of products }
 */
router.get('/', ctrl.getWishlist);

/**
 * @openapi
 * /wishlist/{productId}:
 *   post:
 *     tags: [Wishlist]
 *     summary: Add product to wishlist
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: productId, required: true, schema: { type: string } }
 *     responses:
 *       201: { description: Updated wishlist }
 *       404: { description: Product not found }
 *   delete:
 *     tags: [Wishlist]
 *     summary: Remove product from wishlist
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: productId, required: true, schema: { type: string } }
 *     responses:
 *       200: { description: Updated wishlist }
 */
router.post('/:productId', validate(v.productIdParam, 'params'), ctrl.addWishlist);
router.delete('/:productId', validate(v.productIdParam, 'params'), ctrl.removeWishlist);

/**
 * @openapi
 * /wishlist/{productId}/move-to-cart:
 *   post:
 *     tags: [Wishlist]
 *     summary: Move a wishlist item into the cart
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: productId, required: true, schema: { type: string } }
 *     responses:
 *       200: { description: Updated cart }
 *       404: { description: Product not in wishlist }
 */
router.post('/:productId/move-to-cart', validate(v.productIdParam, 'params'), ctrl.moveToCart);

module.exports = router;