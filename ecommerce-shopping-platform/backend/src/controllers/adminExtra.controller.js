const catalog = require('../services/adminCatalog.service');
const report = require('../services/adminReport.service');
const settingsService = require('../services/settings.service');
const asyncHandler = require('../utils/asyncHandler');

const withPages = (res, { items, pagination, ...rest }) =>
  res.json({ success: true, ...rest, data: items, pagination });

exports.listProducts = asyncHandler(async (req, res) => withPages(res, await catalog.listProducts(req.query)));
exports.getProduct = asyncHandler(async (req, res) => {
  res.json({ success: true, data: await catalog.getProduct(req.params.id) });
});
exports.bulkUpdate = asyncHandler(async (req, res) => {
  res.json({ success: true, message: 'Bulk update done', data: await catalog.bulkUpdate(req.body) });
});
exports.listCategories = asyncHandler(async (req, res) => {
  res.json({ success: true, data: await catalog.listCategories(req.query) });
});

exports.movements = asyncHandler(async (req, res) => withPages(res, await report.listMovements(req.query)));
exports.payments = asyncHandler(async (req, res) => withPages(res, await report.listPayments(req.query)));
exports.userOrders = asyncHandler(async (req, res) =>
  withPages(res, await report.userOrders(req.params.id, req.query))
);
exports.auditLogs = asyncHandler(async (req, res) => withPages(res, await report.listAuditLogs(req.query)));

exports.sales = asyncHandler(async (req, res) => {
  res.json({ success: true, data: await report.sales(req.query) });
});

exports.exportOrders = asyncHandler(async (req, res) => {
  const { csv, truncated } = await report.exportOrders(req.query);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="orders-${new Date().toISOString().slice(0, 10)}.csv"`);
  if (truncated) res.setHeader('X-Export-Truncated', 'true');
  res.send(`\uFEFF${csv}`);
});

const view = (s) => ({
  shippingFee: s.shippingFee,
  freeShippingThreshold: s.freeShippingThreshold,
  lowStockThreshold: s.lowStockThreshold,
});

exports.getSettings = asyncHandler(async (req, res) => {
  res.json({ success: true, data: view(await settingsService.get()) });
});
exports.updateSettings = asyncHandler(async (req, res) => {
  const s = await settingsService.update(req.body);
  res.json({ success: true, message: 'Settings updated', data: view(s) });
});
exports.publicSettings = asyncHandler(async (req, res) => {
  const s = await settingsService.get();
  res.json({
    success: true,
    data: { shippingFee: s.shippingFee, freeShippingThreshold: s.freeShippingThreshold },
  });
});