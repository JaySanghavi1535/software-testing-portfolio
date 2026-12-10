const express = require('express');
const ctrl = require('../controllers/webhook.controller');

const router = express.Router();

/**
 * @openapi
 * /payments/razorpay/webhook:
 *   post:
 *     tags: [Payments]
 *     summary: Razorpay webhook receiver (called by Razorpay)
 *     description: Needs the exact raw body and a valid x-razorpay-signature so it cannot be tested by hand here. Use POST /dev/razorpay/simulate-webhook for testing.
 *     parameters:
 *       - { in: header, name: x-razorpay-signature, required: true, schema: { type: string } }
 *       - { in: header, name: x-razorpay-event-id, schema: { type: string } }
 *     responses:
 *       200: { description: Event processed or duplicate ignored }
 *       400: { description: Invalid signature or body }
 *       409: { description: Refund in progress so Razorpay will retry }
 *       503: { description: Webhook secret not configured }
 */
router.post('/', express.raw({ type: '*/*', limit: '1mb' }), ctrl.razorpay);

module.exports = router;