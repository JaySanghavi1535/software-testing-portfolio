const svc = require('../services/review.service');
const asyncHandler = require('../utils/asyncHandler');

exports.listForProduct = asyncHandler(async (req, res) => {
  const { summary, items, pagination } = await svc.listForProduct(req.params.id, req.query);
  res.json({ success: true, summary, data: items, pagination });
});
exports.create = asyncHandler(async (req, res) => {
  const data = await svc.create(req.user, req.params.id, req.body);
  res.status(201).json({ success: true, message: 'Review added', data });
});
exports.update = asyncHandler(async (req, res) => {
  res.json({ success: true, message: 'Review updated', data: await svc.update(req.params.id, req.user, req.body) });
});
exports.remove = asyncHandler(async (req, res) => {
  await svc.remove(req.params.id, req.user);
  res.json({ success: true, message: 'Review deleted' });
});
exports.mine = asyncHandler(async (req, res) => {
  const { items, pagination } = await svc.mine(req.user._id, req.query);
  res.json({ success: true, data: items, pagination });
});
exports.adminList = asyncHandler(async (req, res) => {
  const { items, pagination } = await svc.adminList(req.query);
  res.json({ success: true, data: items, pagination });
});
exports.setStatus = asyncHandler(async (req, res) => {
  res.json({ success: true, message: 'Review status updated', data: await svc.setStatus(req.params.id, req.body) });
});