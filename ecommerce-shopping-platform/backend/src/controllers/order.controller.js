const orderService = require('../services/order.service');
const asyncHandler = require('../utils/asyncHandler');

exports.checkout = asyncHandler(async (req, res) => {
  const order = await orderService.checkout(req.user, req.body);
  res.status(201).json({ success: true, message: 'Order placed', data: order });
});

exports.list = asyncHandler(async (req, res) => {
  const { items, pagination } = await orderService.list(req.user._id, req.query);
  res.json({ success: true, data: items, pagination });
});

exports.getById = asyncHandler(async (req, res) => {
  res.json({ success: true, data: await orderService.getById(req.params.id, req.user) });
});

exports.getTracking = asyncHandler(async (req, res) => {
  res.json({ success: true, data: await orderService.getTracking(req.params.id, req.user) });
});

exports.cancel = asyncHandler(async (req, res) => {
  const order = await orderService.cancel(req.params.id, req.user, req.body.reason);
  res.json({ success: true, message: 'Order cancelled', data: order });
});