const Joi = require('joi');

exports.row = Joi.object({
  sku: Joi.string()
    .pattern(/^[A-Za-z0-9_-]{3,30}$/)
    .uppercase()
    .required()
    .messages({ 'string.pattern.base': 'sku must be 3-30 characters: letters, numbers, - or _' }),
  type: Joi.string().lowercase().valid('in', 'out').required(),
  quantity: Joi.number().integer().min(1).max(1000000).required(),
  note: Joi.string().max(200),
});

exports.movementsQuery = Joi.object({
  from: Joi.date(),
  to: Joi.date().when('from', { is: Joi.exist(), then: Joi.date().min(Joi.ref('from')) }),
  sku: Joi.string().max(40).uppercase(),
  reason: Joi.string().valid('restock', 'adjustment', 'order', 'cancellation', 'refund'),
});