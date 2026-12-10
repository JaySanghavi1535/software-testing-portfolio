const couponService = require('../services/coupon.service');
const cartService = require('../services/cart.service');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

exports.validate = asyncHandler(async (req, res) => {
  const cart = await cartService.getCart(req.user._id);
  if (cart.subtotal <= 0) throw new ApiError(400, 'Your cart is empty');
  const { coupon, discount } = await couponService.validate(req.body.code, req.user._id, cart.subtotal);
  res.json({
    success: true,
    data: {
      code: coupon.code,
      type: coupon.type,
      subtotal: cart.subtotal,
      discount,
      total: Math.round((cart.subtotal - discount) * 100) / 100,
    },
  });
});

exports.list = asyncHandler(async (req, res) => {
  res.json({ success: true, data: await couponService.list() });
});
exports.create = asyncHandler(async (req, res) => {
  res.status(201).json({ success: true, data: await couponService.create(req.body) });
});
exports.update = asyncHandler(async (req, res) => {
  res.json({ success: true, data: await couponService.update(req.params.id, req.body) });
});
exports.remove = asyncHandler(async (req, res) => {
  await couponService.remove(req.params.id);
  res.json({ success: true, message: 'Coupon deleted' });
});