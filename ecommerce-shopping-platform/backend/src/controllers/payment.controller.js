const paymentService = require('../services/payment.service');
const gateway = require('../utils/mockGateway');
const rzp = require('../utils/razorpay');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

exports.testCards = (req, res) => res.json({ success: true, data: gateway.testCards });

exports.methods = (req, res) =>
  res.json({
    success: true,
    data: {
      cod: true,
      mock: true,
      razorpay: rzp.enabled(),
      razorpayKeyId: rzp.enabled() ? env.razorpay.keyId : null,
    },
  });

exports.pay = asyncHandler(async (req, res) => {
  const data = await paymentService.pay(req.user, req.body);
  res.json({ success: true, message: 'Payment successful', data });
});

exports.listForOrder = asyncHandler(async (req, res) => {
  res.json({ success: true, data: await paymentService.listForOrder(req.params.orderId, req.user) });
});

exports.refund = asyncHandler(async (req, res) => {
  const data = await paymentService.refund(req.params.orderId, req.user, req.body.reason);
  res.json({ success: true, message: 'Refund processed', data });
});

exports.razorpayOrder = asyncHandler(async (req, res) => {
  res.json({ success: true, data: await paymentService.createRazorpayOrder(req.user, req.body.orderId) });
});

exports.razorpayVerify = asyncHandler(async (req, res) => {
  const out = await paymentService.verifyRazorpay(req.user, req.body);
  if (out.result === 'auto_refunded') {
    throw new ApiError(409, `Payment was refunded automatically: ${out.reason}`);
  }
  res.json({
    success: true,
    message: out.result === 'paid' ? 'Payment successful' : 'Payment was already recorded',
    data: out,
  });
});