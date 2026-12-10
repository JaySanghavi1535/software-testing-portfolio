
const router = require('express').Router();
const { nodeEnv } = require('../config/env');


/**
 * @openapi
 * /health:
 *   get:
 *     tags: [System]
 *     summary: Health check
 *     responses:
 *       200:
 *         description: API is running
 */
router.get('/health', (req, res) => res.json({ success: true, message: 'API is running' }));

// Module routes get mounted here later:
// router.use('/auth', require('./auth.routes'));
router.use('/auth', require('./auth.routes'));
if (nodeEnv !== 'production') router.use('/dev', require('./dev.routes'));
router.use(require('./review.routes'));
router.use('/products/bulk', require('./bulk.routes'));
router.use('/products', require('./image.routes'));
router.use('/products', require('./storefront.routes'));
router.use('/products', require('./product.routes'));
router.use('/banners', require('./banner.routes'));
router.use('/categories', require('./category.routes'));
router.use('/cart', require('./cart.routes'));
router.use('/wishlist', require('./wishlist.routes'));
router.use('/addresses', require('./address.routes'));
router.use('/coupons', require('./coupon.routes'));
router.use('/inventory', require('./stock.routes'));
router.use('/inventory', require('./inventory.routes'));
router.use('/orders', require('./order.routes'));
router.use('/payments', require('./payment.routes'));
router.use('/admin', require('./admin.routes'));
router.use('/settings', require('./settings.routes'));
router.use('/admin', require('./adminExtra.routes'));

module.exports = router;
