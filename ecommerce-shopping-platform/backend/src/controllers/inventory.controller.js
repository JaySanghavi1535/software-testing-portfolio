const inventoryService = require('../services/inventory.service');
const asyncHandler = require('../utils/asyncHandler');
const settingsService = require('../services/settings.service');

exports.adjust = asyncHandler(async (req, res) => {
  const { change, reason, note, variantId } = req.body;
  const product = await inventoryService.adjust(req.params.productId, change, reason, {
    variantId,
    note,
    userId: req.user._id,
  });
  const variant = variantId ? product.variants.id(variantId) : null;
  res.json({
    success: true,
    data: {
      _id: product._id,
      name: product.name,
      ...(variant && { variantId, sku: variant.sku, variantStock: variant.stock }),
      stock: product.stock,
    },
  });
});

exports.lowStock = asyncHandler(async (req, res) => {
  const threshold =
    req.query.threshold !== undefined ? req.query.threshold : (await settingsService.get()).lowStockThreshold;
  res.json({ success: true, data: await inventoryService.lowStock(threshold) });
});

exports.logs = asyncHandler(async (req, res) => {
  res.json({ success: true, data: await inventoryService.logs(req.params.productId) });
});