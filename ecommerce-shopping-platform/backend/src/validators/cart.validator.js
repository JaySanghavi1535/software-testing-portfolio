const Joi = require('joi');

const objectId = Joi.string().hex().length(24);

exports.productIdParam = Joi.object({ productId: objectId.required() });

exports.addItem = Joi.object({
  productId: objectId.required(),
  variantId: objectId,
  quantity: Joi.number().integer().min(1).max(100).default(1),
});

exports.variantQuery = Joi.object({ variantId: objectId });

exports.updateItem = Joi.object({
  quantity: Joi.number().integer().min(1).max(100).required(),
});

