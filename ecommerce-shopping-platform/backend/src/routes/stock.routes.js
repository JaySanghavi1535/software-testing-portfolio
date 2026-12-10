const router = require('express').Router();
const ctrl = require('../controllers/stock.controller');
const validate = require('../middleware/validate.middleware');
const { protect, authorize } = require('../middleware/auth.middleware');
const { uploadSheet } = require('../middleware/upload.middleware');
const v = require('../validators/stock.validator');

const admin = [protect, authorize('admin')];

/**
 * @openapi
 * /inventory/bulk/template:
 *   get:
 *     tags: [Stock CSV]
 *     summary: Download the stock upload template (admin)
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: A CSV file with the columns sku and type and quantity and note }
 */
router.get('/bulk/template', admin, ctrl.template);

/**
 * @openapi
 * /inventory/bulk/upload:
 *   post:
 *     tags: [Stock CSV]
 *     summary: Apply stock in or out from a CSV or Excel file (admin)
 *     description: Columns are sku and type (in or out) and quantity and optional note. Max 1000 rows and 5 MB. Good rows are applied and bad rows are reported. Stock never goes below zero.
 *     security: [{ bearerAuth: [] }]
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
 *       200: { description: Report with summary and applied and errors }
 *       400: { description: Missing file or wrong type or missing columns }
 */
router.post('/bulk/upload', admin, uploadSheet, ctrl.upload);

/**
 * @openapi
 * /inventory/export/stock:
 *   get:
 *     tags: [Stock CSV]
 *     summary: Download current stock as CSV (admin)
 *     description: One row per product or per variant.
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: CSV file }
 */
router.get('/export/stock', admin, ctrl.exportStock);

/**
 * @openapi
 * /inventory/export/movements:
 *   get:
 *     tags: [Stock CSV]
 *     summary: Download stock movement history (ins and outs) as CSV (admin)
 *     description: Newest first and capped at 10000 rows.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: query, name: from, schema: { type: string, format: date } }
 *       - { in: query, name: to, schema: { type: string, format: date }, description: Includes the whole day }
 *       - { in: query, name: sku, schema: { type: string } }
 *       - { in: query, name: reason, schema: { type: string, enum: [restock, adjustment, order, cancellation, refund] } }
 *     responses:
 *       200: { description: CSV file }
 */
router.get('/export/movements', admin, validate(v.movementsQuery, 'query'), ctrl.exportMovements);

module.exports = router;