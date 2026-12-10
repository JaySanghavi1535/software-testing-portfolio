const bannerService = require('../services/banner.service');
const asyncHandler = require('../utils/asyncHandler');

exports.listActive = asyncHandler(async (req, res) => {
  res.json({ success: true, data: await bannerService.listActive(req.query.position) });
});
exports.listAll = asyncHandler(async (req, res) => {
  res.json({ success: true, data: await bannerService.listAll(req.query.position) });
});
exports.create = asyncHandler(async (req, res) => {
  res.status(201).json({ success: true, data: await bannerService.create(req.body) });
});
exports.update = asyncHandler(async (req, res) => {
  res.json({ success: true, data: await bannerService.update(req.params.id, req.body) });
});
exports.remove = asyncHandler(async (req, res) => {
  await bannerService.remove(req.params.id);
  res.json({ success: true, message: 'Banner deleted' });
});