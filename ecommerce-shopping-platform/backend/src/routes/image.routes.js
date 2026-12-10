const router = require('express').Router();
const ctrl = require('../controllers/image.controller');
const validate = require('../middleware/validate.middleware');
const { protect, authorize } = require('../middleware/auth.middleware');
const { uploadImages } = require('../middleware/upload.middleware');
const v = require('../validators/image.validator');
const { idParam } = require('../validators/catalog.validator');

const admin = [protect, authorize('admin')];

/**
 * @openapi
 * /products/{id}/images:
 *   post:
 *     tags: [Product Images]
 *     summary: Upload images for a product or one of its variants (admin)
 *     description: JPG or PNG or WebP. Max 5 files per request and 2 MB each and 10 images per product or variant.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: string } }
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [images]
 *             properties:
 *               images: { type: array, items: { type: string, format: binary } }
 *               variantId: { type: string, description: Optional. Attach the images to this variant }
 *     responses:
 *       201: { description: Uploaded URLs and the updated product }
 *       400: { description: No file or wrong type or too large or too many }
 *       404: { description: Product or variant not found }
 *   delete:
 *     tags: [Product Images]
 *     summary: Remove an image from a product or variant (admin)
 *     description: Uploaded files are also deleted from the server.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: string } }
 *       - { in: query, name: url, required: true, schema: { type: string }, description: Exact image URL }
 *       - { in: query, name: variantId, schema: { type: string } }
 *     responses:
 *       200: { description: Image removed }
 *       404: { description: Image or product not found }
 */
router.post('/:id/images', admin, validate(idParam, 'params'), uploadImages, ctrl.add);
router.delete('/:id/images', admin, validate(idParam, 'params'), validate(v.removeQuery, 'query'), ctrl.remove);

module.exports = router;