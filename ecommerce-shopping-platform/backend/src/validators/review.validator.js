const Joi = require('joi');

const objectId = Joi.string().hex().length(24);
const page = {
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(50).default(10),
};
const rating = Joi.number().integer().min(1).max(5);

exports.create = Joi.object({
  rating: rating.required(),
  title: Joi.string().trim().max(100),
  comment: Joi.string().trim().min(3).max(1000),
});

exports.update = Joi.object({
  rating,
  title: Joi.string().trim().max(100).allow(''),
  comment: Joi.string().trim().min(3).max(1000).allow(''),
}).min(1);

exports.listQuery = Joi.object({
  rating,
  verified: Joi.boolean(),
  sort: Joi.string().valid('newest', 'oldest', 'highest', 'lowest').default('newest'),
  ...page,
});

exports.mineQuery = Joi.object({ ...page });

exports.adminQuery = Joi.object({
  status: Joi.string().valid('visible', 'hidden'),
  rating,
  product: objectId,
  ...page,
});

exports.status = Joi.object({
  status: Joi.string().valid('visible', 'hidden').required(),
  note: Joi.string().max(200),
});