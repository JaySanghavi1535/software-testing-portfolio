const imageService = require('../services/image.service');
const v = require('../validators/image.validator');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

exports.add = asyncHandler(async (req, res) => {
  const { error, value } = v.addBody.validate(req.body || {}, { stripUnknown: true });
  if (error) {
    await imageService.removeFiles(req.files);
    throw new ApiError(400, 'Validation failed', error.details.map((d) => d.message.replace(/"/g, '')));
  }
  const baseUrl = `${req.protocol}://${req.get('host')}`;
  const data = await imageService.addImages(req.params.id, req.files, value.variantId, baseUrl);
  res.status(201).json({ success: true, message: 'Images uploaded', data });
});

exports.remove = asyncHandler(async (req, res) => {
  const product = await imageService.removeImage(req.params.id, req.query.url, req.query.variantId);
  res.json({ success: true, message: 'Image removed', data: product });
});