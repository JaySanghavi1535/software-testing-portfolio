const router = require('express').Router();
const ctrl = require('../controllers/coupon.controller');
const validate = require('../middleware/validate.middleware');
const { protect, authorize } = require('../middleware/auth.middleware');
const v = require('../validators/coupon.validator');
const { idParam } = require('../validators/catalog.validator');

const admin = [protect, authorize('admin')];

/**
 * @openapi
 * /coupons/validate:
 *   post:
 *     tags: [Coupons]
 *     summary: Check a coupon against my current cart
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [code]
 *             properties:
 *               code: { type: string, example: SAVE10 }
 *     responses:
 *       200: { description: Subtotal and discount and total }
 *       400: { description: Invalid or expired or not applicable }
 */
router.post('/validate', protect, validate(v.validateCode), ctrl.validate);

/**
 * @openapi
 * /coupons:
 *   get:
 *     tags: [Coupons]
 *     summary: List all coupons (admin)
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: List of coupons }
 *   post:
 *     tags: [Coupons]
 *     summary: Create coupon (admin)
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [code, type, value]
 *             properties:
 *               code: { type: string, example: SAVE10 }
 *               description: { type: string }
 *               type: { type: string, enum: [percentage, fixed] }
 *               value: { type: number, example: 10 }
 *               minOrderAmount: { type: number, example: 50 }
 *               maxDiscount: { type: number, example: 20 }
 *               startsAt: { type: string, format: date-time }
 *               expiresAt: { type: string, format: date-time }
 *               usageLimit: { type: integer, example: 100 }
 *               oncePerUser: { type: boolean, example: true }
 *     responses:
 *       201: { description: Created }
 *       409: { description: Code already exists }
 */
router.get('/', admin, ctrl.list);
router.post('/', admin, validate(v.create), ctrl.create);

/**
 * @openapi
 * /coupons/{id}:
 *   put:
 *     tags: [Coupons]
 *     summary: Update coupon (admin)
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
 *               value: { type: number }
 *               minOrderAmount: { type: number }
 *               maxDiscount: { type: number }
 *               expiresAt: { type: string, format: date-time }
 *               usageLimit: { type: integer }
 *               isActive: { type: boolean }
 *     responses:
 *       200: { description: Updated }
 *       404: { description: Not found }
 *   delete:
 *     tags: [Coupons]
 *     summary: Delete coupon (admin)
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: string } }
 *     responses:
 *       200: { description: Deleted }
 */
router.put('/:id', admin, validate(idParam, 'params'), validate(v.update), ctrl.update);
router.delete('/:id', admin, validate(idParam, 'params'), ctrl.remove);

module.exports = router;