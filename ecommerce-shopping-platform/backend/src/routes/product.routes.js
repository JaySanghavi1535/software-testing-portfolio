
const router = require('express').Router();
const ctrl = require('../controllers/catalog.controller');
const validate = require('../middleware/validate.middleware');
const { protect, authorize } = require('../middleware/auth.middleware');
const v = require('../validators/catalog.validator');

const admin = [protect, authorize('admin')];

/**
 * @openapi
 * /products:
 *   get:
 *     tags: [Products]
 *     summary: List and search products
  *     parameters:
 *       - { in: query, name: q, schema: { type: string }, description: Search name or brand or description or SKU }
 *       - { in: query, name: category, schema: { type: string }, description: Category IDs separated by commas }
 *       - { in: query, name: brand, schema: { type: string }, description: Brands separated by commas }
 *       - { in: query, name: color, schema: { type: string }, description: Variant colors separated by commas }
 *       - { in: query, name: size, schema: { type: string }, description: Variant sizes separated by commas }
 *       - { in: query, name: minPrice, schema: { type: number }, description: Minimum selling price }
 *       - { in: query, name: maxPrice, schema: { type: number }, description: Maximum selling price }
 *       - { in: query, name: minDiscount, schema: { type: integer }, description: Minimum discount percent }
 *       - { in: query, name: inStock, schema: { type: boolean } }
 *       - { in: query, name: minRating, schema: { type: integer, minimum: 1, maximum: 4 }, description: Minimum average rating }
 *       - { in: query, name: sort, schema: { type: string, enum: [newest, price_asc, price_desc, name, discount, rating] } }
 *       - { in: query, name: page, schema: { type: integer, default: 1 } }
 *       - { in: query, name: limit, schema: { type: integer, default: 10 } }
 *     responses:
 *       200: { description: "Products with pagination" }
 *   post:
 *     tags: [Products]
 *     summary: Create product (admin)
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, description, price, category]
 *             properties:
 *               name: { type: string, example: Wireless Mouse }
 *               description: { type: string, example: Ergonomic 2.4GHz mouse }
 *               price: { type: number, example: 29.99 }
 *               discountPrice: { type: number, example: 24.99 }
 *               category: { type: string, description: "Category ID" }
 *               brand: { type: string, example: Logitech }
 *               images: { type: array, items: { type: string } }
 *               stock: { type: integer, example: 100 }
 *               isFeatured: { type: boolean }
 *               variants: { type: array, items: { type: object }, description: "e.g. [{sku, color, size, stock}]" }
 *     responses:
 *       201: { description: Created }
 *       400: { description: Validation failed }
 *       403: { description: Admin only }
 */
router.get('/', validate(v.productQuery, 'query'), ctrl.listProducts);
router.post('/', admin, validate(v.product), ctrl.createProduct);

/**
 * @openapi
 * /products/{id}:
 *   get:
 *     tags: [Products]
 *     summary: Get product by ID
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: string } }
 *     responses:
 *       200: { description: Product }
 *       404: { description: Not found }
 *   put:
 *     tags: [Products]
 *     summary: Update product (admin)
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
 *               price: { type: number }
 *               discountPrice: { type: number }
 *               category: { type: string }
 *               brand: { type: string }
 *               stock: { type: integer }
 *               isActive: { type: boolean }
 *     responses:
 *       200: { description: Updated }
 *   delete:
 *     tags: [Products]
 *     summary: Deactivate product (admin, soft delete)
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: string } }
 *     responses:
 *       200: { description: Deactivated }
 */
router.get('/:id', validate(v.idParam, 'params'), ctrl.getProduct);
router.put('/:id', admin, validate(v.idParam, 'params'), validate(v.productUpdate), ctrl.updateProduct);
router.delete('/:id', admin, validate(v.idParam, 'params'), ctrl.deleteProduct);

/**
 * @openapi
 * /products/{id}/variants:
 *   post:
 *     tags: [Products]
 *     summary: Add a variant to a product (admin)
 *     description: Needs color and/or size. Without its own price the variant uses the product price.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: string } }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [sku]
 *             properties:
 *               sku: { type: string, example: TSH-RED-M }
 *               color: { type: string, example: Red }
 *               size: { type: string, example: M }
 *               price: { type: number }
 *               discountPrice: { type: number }
 *               stock: { type: integer, example: 25 }
 *               images: { type: array, items: { type: string } }
 *     responses:
 *       201: { description: Product with variants }
 *       409: { description: Duplicate SKU or color and size combination }
 */
router.post('/:id/variants', admin, validate(v.idParam, 'params'), validate(v.variant), ctrl.addVariant);

/**
 * @openapi
 * /products/{id}/variants/{variantId}:
 *   put:
 *     tags: [Products]
 *     summary: Update a variant (admin). Stock changes go through the inventory endpoint
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: string } }
 *       - { in: path, name: variantId, required: true, schema: { type: string } }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               color: { type: string }
 *               size: { type: string }
 *               price: { type: number, nullable: true }
 *               discountPrice: { type: number, nullable: true }
 *               images: { type: array, items: { type: string } }
 *     responses:
 *       200: { description: Updated product }
 *       404: { description: Product or variant not found }
 *   delete:
 *     tags: [Products]
 *     summary: Delete a variant (admin)
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: string } }
 *       - { in: path, name: variantId, required: true, schema: { type: string } }
 *     responses:
 *       200: { description: Deleted }
 *       404: { description: Not found }
 */
router.put('/:id/variants/:variantId', admin, validate(v.variantParams, 'params'), validate(v.variantUpdate), ctrl.updateVariant);
router.delete('/:id/variants/:variantId', admin, validate(v.variantParams, 'params'), ctrl.deleteVariant);

module.exports = router;
