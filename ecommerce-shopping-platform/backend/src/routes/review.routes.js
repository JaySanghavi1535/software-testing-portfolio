const router = require('express').Router();
const ctrl = require('../controllers/review.controller');
const validate = require('../middleware/validate.middleware');
const { protect, authorize } = require('../middleware/auth.middleware');
const { idParam } = require('../validators/catalog.validator');
const v = require('../validators/review.validator');

/**
 * @openapi
 * /products/{id}/reviews:
 *   get:
 *     tags: [Reviews]
 *     summary: List visible reviews of a product with the rating summary
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: string } }
 *       - { in: query, name: rating, schema: { type: integer, minimum: 1, maximum: 5 } }
 *       - { in: query, name: verified, schema: { type: boolean }, description: Verified purchases only }
 *       - { in: query, name: sort, schema: { type: string, enum: [newest, oldest, highest, lowest] } }
 *       - { in: query, name: page, schema: { type: integer, default: 1 } }
 *       - { in: query, name: limit, schema: { type: integer, default: 10 } }
 *     responses:
 *       200: { description: Summary with average and count and distribution plus the reviews }
 *       404: { description: Product not found }
 *   post:
 *     tags: [Reviews]
 *     summary: Add a review (one per product)
 *     description: The verified purchase badge is set automatically when the user has a delivered and not refunded order with this product.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: string } }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [rating]
 *             properties:
 *               rating: { type: integer, example: 5 }
 *               title: { type: string, example: Great product }
 *               comment: { type: string, example: Works exactly as described }
 *     responses:
 *       201: { description: Review added }
 *       400: { description: Validation failed }
 *       404: { description: Product not found }
 *       409: { description: Already reviewed }
 */
router.get('/products/:id/reviews', validate(idParam, 'params'), validate(v.listQuery, 'query'), ctrl.listForProduct);
router.post('/products/:id/reviews', protect, validate(idParam, 'params'), validate(v.create), ctrl.create);

/**
 * @openapi
 * /reviews/me:
 *   get:
 *     tags: [Reviews]
 *     summary: My reviews including hidden ones
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: query, name: page, schema: { type: integer, default: 1 } }
 *       - { in: query, name: limit, schema: { type: integer, default: 10 } }
 *     responses:
 *       200: { description: My reviews with pagination }
 */
router.get('/reviews/me', protect, validate(v.mineQuery, 'query'), ctrl.mine);

/**
 * @openapi
 * /reviews/admin:
 *   get:
 *     tags: [Reviews]
 *     summary: List all reviews for moderation (admin)
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: query, name: status, schema: { type: string, enum: [visible, hidden] } }
 *       - { in: query, name: rating, schema: { type: integer, minimum: 1, maximum: 5 } }
 *       - { in: query, name: product, schema: { type: string }, description: Product ID }
 *       - { in: query, name: page, schema: { type: integer, default: 1 } }
 *       - { in: query, name: limit, schema: { type: integer, default: 10 } }
 *     responses:
 *       200: { description: Reviews with user and product and pagination }
 *       403: { description: Admin only }
 */
router.get('/reviews/admin', protect, authorize('admin'), validate(v.adminQuery, 'query'), ctrl.adminList);

/**
 * @openapi
 * /reviews/{id}:
 *   put:
 *     tags: [Reviews]
 *     summary: Edit my review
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
 *               rating: { type: integer }
 *               title: { type: string }
 *               comment: { type: string }
 *     responses:
 *       200: { description: Review updated }
 *       404: { description: Not found or not yours }
 *   delete:
 *     tags: [Reviews]
 *     summary: Delete a review (owner or admin)
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: string } }
 *     responses:
 *       200: { description: Review deleted }
 *       404: { description: Not found or not yours }
 */
router.put('/reviews/:id', protect, validate(idParam, 'params'), validate(v.update), ctrl.update);
router.delete('/reviews/:id', protect, validate(idParam, 'params'), ctrl.remove);

/**
 * @openapi
 * /reviews/{id}/status:
 *   patch:
 *     tags: [Reviews]
 *     summary: Hide or show a review (admin)
 *     description: Hidden reviews leave the public list and the product rating.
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
 *               status: { type: string, enum: [visible, hidden] }
 *               note: { type: string, example: Contains abusive language }
 *     responses:
 *       200: { description: Status updated }
 *       404: { description: Not found }
 */
router.patch('/reviews/:id/status', protect, authorize('admin'), validate(idParam, 'params'), validate(v.status), ctrl.setStatus);

module.exports = router;