const svc = require('../services/storefront.service');
const asyncHandler = require('../utils/asyncHandler');

exports.filters = asyncHandler(async (req, res) => {
  res.json({ success: true, data: await svc.facets(req.query) });
});
exports.featured = asyncHandler(async (req, res) => {
  res.json({ success: true, data: await svc.featured(req.query) });
});
exports.deals = asyncHandler(async (req, res) => {
  res.json({ success: true, data: await svc.deals(req.query) });
});
exports.suggestions = asyncHandler(async (req, res) => {
  res.json({ success: true, data: await svc.suggestions(req.query) });
});
exports.related = asyncHandler(async (req, res) => {
  res.json({ success: true, data: await svc.related(req.params.id, req.query.limit) });
});