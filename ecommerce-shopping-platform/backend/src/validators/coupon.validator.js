const Joi = require('joi');

const fields = {
  description: Joi.string().max(200),
  minOrderAmount: Joi.number().min(0),
  maxDiscount: Joi.number().positive(),
  startsAt: Joi.date(),
  expiresAt: Joi.date().min('now'),
  usageLimit: Joi.number().integer().min(1),
  oncePerUser: Joi.boolean(),
};

exports.create = Joi.object({
  code: Joi.string().alphanum().min(3).max(20).uppercase().required(),
  type: Joi.string().valid('percentage', 'fixed').required(),
  value: Joi.number()
    .positive()
    .when('type', { is: 'percentage', then: Joi.number().max(100) })
    .required(),
  ...fields,
  minOrderAmount: fields.minOrderAmount.default(0),
});

exports.update = Joi.object({
  value: Joi.number().positive(),
  ...fields,
  isActive: Joi.boolean(),
}).min(1);

exports.validateCode = Joi.object({
  code: Joi.string().min(3).max(20).required(),
});