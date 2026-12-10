const bulkService = require('../services/bulk.service');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

exports.upload = asyncHandler(async (req, res) => {
  if (!req.file) throw new ApiError(400, 'file is required (form field name: file)');
  const data = await bulkService.importProducts(req.file.buffer, req.query, req.user._id);
  res.json({ success: true, message: `Processed ${data.summary.productsFound} product(s)`, data });
});

exports.template = (req, res) => {
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename="product-upload-template.xlsx"');
  res.send(bulkService.template());
};