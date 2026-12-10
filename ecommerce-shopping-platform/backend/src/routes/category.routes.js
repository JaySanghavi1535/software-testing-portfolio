const router = require('express').Router();
const ctrl = require('../controllers/catalog.controller');
const validate = require('../middleware/validate.middleware');
const { protect, authorize } = require('../middleware/auth.middleware');
const v = require('../validators/catalog.validator');

const admin = [protect, authorize('admin')];

/**
 * @openapi
 * /categories:
 *   get:
 *     tags: [Categories]
 *     summary: List active categories
 *     responses:
 *       200: { description: List of categories }
 *   post:
 *     tags: [Categories]
 *     summary: Create category (admin)
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name]
 *             properties:
 *               name: { type: string, example: Electronics }
 *               description: { type: string }
 *     responses:
 *       201: { description: Created }
 *       403: { description: Admin only }
 *       409: { description: Duplicate name }
 */
router.get('/', ctrl.listCategories);
router.post('/', admin, validate(v.category), ctrl.createCategory);

/**
 * @openapi
 * /categories/{id}:
 *   put:
 *     tags: [Categories]
 *     summary: Update category (admin)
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
 *               name: { type: string }
 *               description: { type: string }
 *               isActive: { type: boolean }
 *     responses:
 *       200: { description: Updated }
 *       404: { description: Not found }
 *   delete:
 *     tags: [Categories]
 *     summary: Delete category (admin, only if it has no products)
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: string } }
 *     responses:
 *       200: { description: Deleted }
 *       400: { description: Category has products }
 */
router.put('/:id', admin, validate(v.idParam, 'params'), validate(v.categoryUpdate), ctrl.updateCategory);
router.delete('/:id', admin, validate(v.idParam, 'params'), ctrl.deleteCategory);

module.exports = router;