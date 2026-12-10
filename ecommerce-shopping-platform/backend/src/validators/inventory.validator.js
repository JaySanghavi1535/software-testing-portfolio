const Joi = require('joi');

const objectId = Joi.string().hex().length(24);

exports.productIdParam = Joi.object({ productId: objectId.required() });

exports.adjust = Joi.object({
  variantId: objectId,
  change: Joi.number().integer().invalid(0).required(),
  reason: Joi.string().valid('restock', 'adjustment').default('adjustment'),
  note: Joi.string().max(200),
});

exports.lowStockQuery = Joi.object({
  threshold: Joi.number().integer().min(0),
});