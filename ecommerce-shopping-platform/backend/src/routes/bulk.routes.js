const router = require('express').Router();
const ctrl = require('../controllers/bulk.controller');
const validate = require('../middleware/validate.middleware');
const { protect, authorize } = require('../middleware/auth.middleware');
const { uploadSheet } = require('../middleware/upload.middleware');
const v = require('../validators/bulk.validator');

router.use(protect, authorize('admin'));

/**
 * @openapi
 * /products/bulk/template:
 *   get:
 *     tags: [Bulk Upload]
 *     summary: Download the Excel template (admin)
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: An xlsx file with example rows and an Instructions sheet }
 */
router.get('/template', ctrl.template);

/**
 * @openapi
 * /products/bulk/upload:
 *   post:
 *     tags: [Bulk Upload]
 *     summary: Bulk create products from an Excel or CSV file (admin)
 *     description: Max 1000 rows and 5 MB. Rows with the same name become variants of one product. Each product is validated separately and the report lists every failed row.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: query, name: updateExisting, schema: { type: boolean, default: false }, description: Update products that already exist (matched by SKU or name) instead of skipping them }
 *       - { in: query, name: createCategories, schema: { type: boolean, default: true }, description: Create categories that do not exist yet }
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [file]
 *             properties:
 *               file: { type: string, format: binary }
 *     responses:
 *       200: { description: Import report with summary and errors and skipped }
 *       400: { description: Missing file or wrong type or missing columns or too many rows }
 *       403: { description: Admin only }
 */
router.post('/upload', uploadSheet, validate(v.query, 'query'), ctrl.upload);

module.exports = router;