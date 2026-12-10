const router = require('express').Router();
const ctrl = require('../controllers/banner.controller');
const validate = require('../middleware/validate.middleware');
const { protect, authorize } = require('../middleware/auth.middleware');
const { idParam } = require('../validators/catalog.validator');
const v = require('../validators/storefront.validator');

const admin = [protect, authorize('admin')];

/**
 * @openapi
 * /banners:
 *   get:
 *     tags: [Banners]
 *     summary: Active banners for the storefront
 *     description: Only active banners inside their start and end dates are returned.
 *     parameters:
 *       - { in: query, name: position, schema: { type: string, enum: [hero, secondary, footer] } }
 *     responses:
 *       200: { description: Banners sorted by sortOrder }
 *   post:
 *     tags: [Banners]
 *     summary: Create a banner (admin)
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [title, image]
 *             properties:
 *               title: { type: string, example: Mega Sale }
 *               subtitle: { type: string, example: Up to 30 percent off }
 *               image: { type: string, example: "https://picsum.photos/seed/b1/1200/400" }
 *               link: { type: string, example: /deals }
 *               position: { type: string, enum: [hero, secondary, footer] }
 *               sortOrder: { type: integer, example: 1 }
 *               startsAt: { type: string, format: date-time }
 *               endsAt: { type: string, format: date-time }
 *               isActive: { type: boolean }
 *     responses:
 *       201: { description: Created }
 *       400: { description: Validation failed }
 *       403: { description: Admin only }
 */
router.get('/', validate(v.bannerQuery, 'query'), ctrl.listActive);
router.post('/', admin, validate(v.bannerCreate), ctrl.create);

/**
 * @openapi
 * /banners/admin:
 *   get:
 *     tags: [Banners]
 *     summary: List all banners including inactive and scheduled (admin)
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: query, name: position, schema: { type: string, enum: [hero, secondary, footer] } }
 *     responses:
 *       200: { description: All banners }
 */
router.get('/admin', admin, validate(v.bannerQuery, 'query'), ctrl.listAll);

/**
 * @openapi
 * /banners/{id}:
 *   put:
 *     tags: [Banners]
 *     summary: Update a banner (admin)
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
 *               title: { type: string }
 *               subtitle: { type: string }
 *               image: { type: string }
 *               link: { type: string }
 *               position: { type: string, enum: [hero, secondary, footer] }
 *               sortOrder: { type: integer }
 *               startsAt: { type: string, format: date-time, nullable: true }
 *               endsAt: { type: string, format: date-time, nullable: true }
 *               isActive: { type: boolean }
 *     responses:
 *       200: { description: Updated }
 *       404: { description: Not found }
 *   delete:
 *     tags: [Banners]
 *     summary: Delete a banner (admin)
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: string } }
 *     responses:
 *       200: { description: Deleted }
 *       404: { description: Not found }
 */
router.put('/:id', admin, validate(idParam, 'params'), validate(v.bannerUpdate), ctrl.update);
router.delete('/:id', admin, validate(idParam, 'params'), ctrl.remove);

module.exports = router;