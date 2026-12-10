const Joi = require('joi');
const { variant } = require('./catalog.validator');

const sku = Joi.string()
  .pattern(/^[A-Za-z0-9_-]{3,30}$/)
  .uppercase()
  .messages({ 'string.pattern.base': 'sku must be 3-30 characters: letters, numbers, - or _' });

// One product assembled from one or more sheet rows. category is a name here.
exports.row = Joi.object({
  name: Joi.string().min(2).max(120).required(),
  shortDescription: Joi.string().max(200),
  description: Joi.string().min(5).required(),
  price: Joi.number().min(0).required(),
  discountPrice: Joi.number().min(0).max(Joi.ref('price')),
  category: Joi.string().min(2).max(60).required(),
  brand: Joi.string().max(60),
  sku,
  images: Joi.array().items(Joi.string().uri()),
  stock: Joi.number().integer().min(0),
  variants: Joi.array().items(variant).min(1).max(100),
}).oxor('stock', 'variants');

exports.query = Joi.object({
  updateExisting: Joi.boolean().default(false),
  createCategories: Joi.boolean().default(true),
});