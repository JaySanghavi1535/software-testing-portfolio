
const categoryService = require('../services/category.service');
const productService = require('../services/product.service');
const storefrontService = require('../services/storefront.service');
const asyncHandler = require('../utils/asyncHandler');


exports.listCategories = asyncHandler(async (req, res) => {
  res.json({ success: true, data: await categoryService.list() });
});

exports.createCategory = asyncHandler(async (req, res) => {
  res.status(201).json({ success: true, data: await categoryService.create(req.body) });
});

exports.updateCategory = asyncHandler(async (req, res) => {
  res.json({ success: true, data: await categoryService.update(req.params.id, req.body) });
});

exports.deleteCategory = asyncHandler(async (req, res) => {
  await categoryService.remove(req.params.id);
  res.json({ success: true, message: 'Category deleted' });
});

exports.listProducts = asyncHandler(async (req, res) => {
  const { items, pagination } = await storefrontService.list(req.query);
  res.json({ success: true, data: items, pagination });
});

exports.getProduct = asyncHandler(async (req, res) => {
  res.json({ success: true, data: await productService.getById(req.params.id) });
});

exports.createProduct = asyncHandler(async (req, res) => {
  res.status(201).json({ success: true, data: await productService.create(req.body) });
});

exports.updateProduct = asyncHandler(async (req, res) => {
  res.json({ success: true, data: await productService.update(req.params.id, req.body) });
});

exports.deleteProduct = asyncHandler(async (req, res) => {
  await productService.remove(req.params.id);
  res.json({ success: true, message: 'Product deactivated' });
});

exports.addVariant = asyncHandler(async (req, res) => {
  res.status(201).json({ success: true, data: await productService.addVariant(req.params.id, req.body) });
});

exports.updateVariant = asyncHandler(async (req, res) => {
  const { id, variantId } = req.params;
  res.json({ success: true, data: await productService.updateVariant(id, variantId, req.body) });
});

exports.deleteVariant = asyncHandler(async (req, res) => {
  await productService.removeVariant(req.params.id, req.params.variantId);
  res.json({ success: true, message: 'Variant deleted' });
});
