const stockService = require('../services/stock.service');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const sendCsv = (res, name, body) => {
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${name}"`);
  res.send(`\uFEFF${body}`); // BOM so Excel reads UTF-8 correctly
};
const today = () => new Date().toISOString().slice(0, 10);

exports.upload = asyncHandler(async (req, res) => {
  if (!req.file) throw new ApiError(400, 'file is required (form field name: file)');
  const data = await stockService.importStock(req.file.buffer, req.user._id);
  res.json({
    success: true,
    message: `Applied ${data.summary.applied} of ${data.summary.rowsRead} row(s)`,
    data,
  });
});

exports.template = (req, res) => sendCsv(res, 'stock-upload-template.csv', stockService.template());

exports.exportStock = asyncHandler(async (req, res) => {
  sendCsv(res, `stock-${today()}.csv`, await stockService.exportStock());
});

exports.exportMovements = asyncHandler(async (req, res) => {
  sendCsv(res, `stock-movements-${today()}.csv`, await stockService.exportMovements(req.query));
});