const paymentService = require('../services/payment.service');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

exports.razorpay = asyncHandler(async (req, res) => {
  const signature = req.get('x-razorpay-signature');
  if (!signature) throw new ApiError(400, 'Missing signature header');
  if (!Buffer.isBuffer(req.body) || !req.body.length) throw new ApiError(400, 'Empty webhook body');
  const out = await paymentService.handleWebhook(req.body, signature, req.get('x-razorpay-event-id'));
  res.json({ success: true, message: out.duplicate ? 'Duplicate event ignored' : 'Event processed' });
});