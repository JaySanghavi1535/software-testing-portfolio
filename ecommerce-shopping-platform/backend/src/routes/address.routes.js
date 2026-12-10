const router = require('express').Router();
const ctrl = require('../controllers/address.controller');
const validate = require('../middleware/validate.middleware');
const { protect } = require('../middleware/auth.middleware');
const { idParam } = require('../validators/catalog.validator');
const v = require('../validators/address.validator');

router.use(protect);

/**
 * @openapi
 * /addresses:
 *   get:
 *     tags: [Addresses]
 *     summary: List my saved addresses with the default first
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Saved addresses }
 *   post:
 *     tags: [Addresses]
 *     summary: Save a new address
 *     description: Maximum 10 per user. The first address becomes the default automatically.
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [fullName, phone, line1, city, state, postalCode, country]
 *             properties:
 *               label: { type: string, enum: [home, work, other] }
 *               fullName: { type: string, example: John Doe }
 *               phone: { type: string, example: "9876543210" }
 *               line1: { type: string, example: 12 Main Street }
 *               line2: { type: string }
 *               city: { type: string, example: Mumbai }
 *               state: { type: string, example: Maharashtra }
 *               postalCode: { type: string, example: "400001" }
 *               country: { type: string, example: India }
 *               isDefault: { type: boolean }
 *     responses:
 *       201: { description: Address saved }
 *       400: { description: Validation failed or limit reached }
 */
router.get('/', ctrl.list);
router.post('/', validate(v.create), ctrl.create);

/**
 * @openapi
 * /addresses/{id}:
 *   get:
 *     tags: [Addresses]
 *     summary: Get one of my addresses
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: string } }
 *     responses:
 *       200: { description: Address }
 *       404: { description: Not found or not yours }
 *   put:
 *     tags: [Addresses]
 *     summary: Update an address
 *     description: isDefault can only be set to true. To change the default choose another address.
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
 *               label: { type: string, enum: [home, work, other] }
 *               fullName: { type: string }
 *               phone: { type: string }
 *               line1: { type: string }
 *               line2: { type: string }
 *               city: { type: string }
 *               state: { type: string }
 *               postalCode: { type: string }
 *               country: { type: string }
 *               isDefault: { type: boolean }
 *     responses:
 *       200: { description: Address updated }
 *       404: { description: Not found or not yours }
 *   delete:
 *     tags: [Addresses]
 *     summary: Delete an address
 *     description: If it was the default the newest remaining address becomes the default. Past orders keep their own copy.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: string } }
 *     responses:
 *       200: { description: Address deleted }
 *       404: { description: Not found or not yours }
 */
router.get('/:id', validate(idParam, 'params'), ctrl.get);
router.put('/:id', validate(idParam, 'params'), validate(v.update), ctrl.update);
router.delete('/:id', validate(idParam, 'params'), ctrl.remove);

/**
 * @openapi
 * /addresses/{id}/default:
 *   patch:
 *     tags: [Addresses]
 *     summary: Make this my default address
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: string } }
 *     responses:
 *       200: { description: Default address set }
 *       404: { description: Not found or not yours }
 */
router.patch('/:id/default', validate(idParam, 'params'), ctrl.setDefault);

module.exports = router;