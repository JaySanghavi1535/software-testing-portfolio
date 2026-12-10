const adminService = require('../services/admin.service');
const asyncHandler = require('../utils/asyncHandler');

exports.dashboard = asyncHandler(async (req, res) => {
  res.json({ success: true, data: await adminService.dashboard() });
});

exports.listUsers = asyncHandler(async (req, res) => {
  const { items, pagination } = await adminService.listUsers(req.query);
  res.json({ success: true, data: items, pagination });
});
exports.getUser = asyncHandler(async (req, res) => {
  res.json({ success: true, data: await adminService.getUser(req.params.id) });
});
exports.updateUser = asyncHandler(async (req, res) => {
  const data = await adminService.updateUser(req.params.id, req.user, req.body);
  res.json({ success: true, message: 'User updated', data });
});

exports.listOrders = asyncHandler(async (req, res) => {
  const { items, pagination } = await adminService.listOrders(req.query);
  res.json({ success: true, data: items, pagination });
});
exports.updateOrderStatus = asyncHandler(async (req, res) => {
  const data = await adminService.updateOrderStatus(req.params.id, req.user, req.body);
  res.json({ success: true, message: 'Order status updated', data });
});
exports.updateOrderTracking = asyncHandler(async (req, res) => {
  const data = await adminService.updateTracking(req.params.id, req.user, req.body);
  res.json({ success: true, message: 'Tracking updated', data });
});