
const Joi = require('joi');

const objectId = Joi.string().hex().length(24);
const sku = Joi.string()
  .pattern(/^[A-Za-z0-9_-]{3,30}$/)
  .uppercase()
  .messages({ 'string.pattern.base': 'sku must be 3-30 characters: letters, numbers, - or _' });

exports.idParam = Joi.object({ id: objectId.required() });
exports.variantParams = Joi.object({ id: objectId.required(), variantId: objectId.required() });

exports.category = Joi.object({
  name: Joi.string().min(2).max(60).required(),
  description: Joi.string().max(300),
});

exports.categoryUpdate = Joi.object({
  name: Joi.string().min(2).max(60),
  description: Joi.string().max(300),
  isActive: Joi.boolean(),
}).min(1);

const variant = Joi.object({
  sku: sku.required(),
  color: Joi.string().max(30),
  size: Joi.string().max(30),
  price: Joi.number().min(0),
  discountPrice: Joi.number().min(0),
  stock: Joi.number().integer().min(0),
  images: Joi.array().items(Joi.string().uri()),
}).or('color', 'size');

exports.variant = variant;

exports.variantUpdate = Joi.object({
  color: Joi.string().max(30),
  size: Joi.string().max(30),
  price: Joi.number().min(0).allow(null),
  discountPrice: Joi.number().min(0).allow(null),
  images: Joi.array().items(Joi.string().uri()),
}).min(1);

exports.product = Joi.object({
  name: Joi.string().min(2).max(120).required(),
  description: Joi.string().min(5).required(),
  shortDescription: Joi.string().max(200),
  price: Joi.number().min(0).required(),
  discountPrice: Joi.number().min(0).max(Joi.ref('price')),
  category: objectId.required(),
  brand: Joi.string().max(60),
  sku,
  images: Joi.array().items(Joi.string().uri()),
  stock: Joi.number().integer().min(0),
  variants: Joi.array().items(variant).min(1).max(100),
  isFeatured: Joi.boolean(),
}).oxor('stock', 'variants');

exports.productUpdate = Joi.object({
  name: Joi.string().min(2).max(120),
  description: Joi.string().min(5),
  shortDescription: Joi.string().max(200),
  price: Joi.number().min(0),
  discountPrice: Joi.number().min(0),
  category: objectId,
  brand: Joi.string().max(60),
  sku,
  images: Joi.array().items(Joi.string().uri()),
  stock: Joi.number().integer().min(0),
  isActive: Joi.boolean(),
  isFeatured: Joi.boolean(),
}).min(1);

// Accepts "a,b" or repeated params. Always ends up as an array
const list = (item) =>
  Joi.alternatives().try(
    Joi.array().items(item).max(20),
    Joi.string().custom((v, h) => {
      const parts = v.split(',').map((s) => s.trim()).filter(Boolean);
      const { error, value } = Joi.array().items(item).max(20).validate(parts);
      return error ? h.error('any.invalid') : value;
    })
  );

const filterFields = {
  q: Joi.string().max(100),
  category: list(objectId),
  brand: list(Joi.string().max(60)),
  color: list(Joi.string().max(30)),
  size: list(Joi.string().max(30)),
  minPrice: Joi.number().min(0),
  maxPrice: Joi.number().min(0).when('minPrice', {
    is: Joi.exist(),
    then: Joi.number().min(Joi.ref('minPrice')),
  }),
  minDiscount: Joi.number().integer().min(1).max(90),
  minRating: Joi.number().integer().min(1).max(4),
  inStock: Joi.boolean(),
};

exports.filtersQuery = Joi.object(filterFields);

exports.productQuery = Joi.object({
  ...filterFields,
  sort: Joi.string().valid('newest', 'price_asc', 'price_desc', 'name', 'discount').default('newest'),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(50).default(10),
});
