const router = require('express').Router();
const ctrl = require('../controllers/storefront.controller');
const validate = require('../middleware/validate.middleware');
const catalog = require('../validators/catalog.validator');
const v = require('../validators/storefront.validator');

/**
 * @openapi
 * /products/filters:
 *   get:
 *     tags: [Storefront]
 *     summary: Sidebar filter options with counts
 *     description: Accepts the same filters as GET /products. Each group ignores its own selection so the other options stay visible.
 *     parameters:
 *       - { in: query, name: q, schema: { type: string } }
 *       - { in: query, name: category, schema: { type: string }, description: Category IDs separated by commas }
 *       - { in: query, name: brand, schema: { type: string }, description: Brands separated by commas }
 *       - { in: query, name: color, schema: { type: string }, description: Colors separated by commas }
 *       - { in: query, name: size, schema: { type: string }, description: Sizes separated by commas }
 *       - { in: query, name: minPrice, schema: { type: number } }
 *       - { in: query, name: maxPrice, schema: { type: number } }
 *       - { in: query, name: minRating, schema: { type: integer } }
 *       - { in: query, name: minDiscount, schema: { type: integer } }
 *       - { in: query, name: inStock, schema: { type: boolean } }
 *     responses:
 *       200: { description: Categories and brands and colors and sizes and priceRange and discounts }
 *       400: { description: Invalid filter }
 */
router.get('/filters', validate(catalog.filtersQuery, 'query'), ctrl.filters);

/**
 * @openapi
 * /products/featured:
 *   get:
 *     tags: [Storefront]
 *     summary: Featured products for the home page
 *     parameters:
 *       - { in: query, name: limit, schema: { type: integer, default: 10 } }
 *     responses:
 *       200: { description: Featured products }
 */
router.get('/featured', validate(v.featuredQuery, 'query'), ctrl.featured);

/**
 * @openapi
 * /products/deals:
 *   get:
 *     tags: [Storefront]
 *     summary: Discounted products with the biggest discount first
 *     parameters:
 *       - { in: query, name: minDiscount, schema: { type: integer, default: 20 }, description: Minimum discount percent }
 *       - { in: query, name: limit, schema: { type: integer, default: 10 } }
 *     responses:
 *       200: { description: Deal products }
 */
router.get('/deals', validate(v.dealsQuery, 'query'), ctrl.deals);

/**
 * @openapi
 * /products/suggestions:
 *   get:
 *     tags: [Storefront]
 *     summary: Search suggestions while typing
 *     description: Matches the start of a word in product names and brands and categories. Needs at least 2 characters.
 *     parameters:
 *       - { in: query, name: q, required: true, schema: { type: string } }
 *       - { in: query, name: limit, schema: { type: integer, default: 5 } }
 *     responses:
 *       200: { description: Products and brands and categories }
 *       400: { description: Query too short }
 */
router.get('/suggestions', validate(v.suggestions, 'query'), ctrl.suggestions);

/**
 * @openapi
 * /products/{id}/related:
 *   get:
 *     tags: [Storefront]
 *     summary: Related products from the same category
 *     description: Products of the same brand come first.
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: string } }
 *       - { in: query, name: limit, schema: { type: integer, default: 8 } }
 *     responses:
 *       200: { description: Related products }
 *       404: { description: Product not found }
 */
router.get('/:id/related', validate(catalog.idParam, 'params'), validate(v.relatedQuery, 'query'), ctrl.related);

module.exports = router;