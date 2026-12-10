const router = require('express').Router();
const ctrl = require('../controllers/adminExtra.controller');

/**
 * @openapi
 * /settings:
 *   get:
 *     tags: [Settings]
 *     summary: Public store settings
 *     responses:
 *       200: { description: Shipping fee and free shipping threshold }
 */
router.get('/', ctrl.publicSettings);

module.exports = router;