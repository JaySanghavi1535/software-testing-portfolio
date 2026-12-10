const svc = require('../services/address.service');
const asyncHandler = require('../utils/asyncHandler');

exports.list = asyncHandler(async (req, res) => {
  res.json({ success: true, data: await svc.list(req.user._id) });
});
exports.get = asyncHandler(async (req, res) => {
  res.json({ success: true, data: await svc.get(req.params.id, req.user._id) });
});
exports.create = asyncHandler(async (req, res) => {
  res.status(201).json({ success: true, message: 'Address saved', data: await svc.create(req.user._id, req.body) });
});
exports.update = asyncHandler(async (req, res) => {
  res.json({ success: true, message: 'Address updated', data: await svc.update(req.params.id, req.user._id, req.body) });
});
exports.setDefault = asyncHandler(async (req, res) => {
  res.json({ success: true, message: 'Default address set', data: await svc.setDefault(req.params.id, req.user._id) });
});
exports.remove = asyncHandler(async (req, res) => {
  await svc.remove(req.params.id, req.user._id);
  res.json({ success: true, message: 'Address deleted' });
});