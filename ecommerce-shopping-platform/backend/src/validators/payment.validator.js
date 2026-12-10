const Joi = require('joi');

const objectId = Joi.string().hex().length(24);

exports.orderIdParam = Joi.object({ orderId: objectId.required() });

exports.pay = Joi.object({
  orderId: objectId.required(),
  card: Joi.object({
    number: Joi.string().replace(/[\s-]/g, '').pattern(/^\d{16}$/).required()
      .messages({ 'string.pattern.base': 'card number must be 16 digits' }),
    expiry: Joi.string()
      .pattern(/^(0[1-9]|1[0-2])\/\d{2}$/)
      .custom((v, helpers) => {
        const [m, y] = v.split('/').map(Number);
        return new Date(2000 + y, m, 1) > new Date() ? v : helpers.error('any.invalid');
      })
      .required()
      .messages({
        'string.pattern.base': 'expiry must be in MM/YY format',
        'any.invalid': 'card has expired',
      }),
    cvv: Joi.string().pattern(/^\d{3,4}$/).required()
      .messages({ 'string.pattern.base': 'cvv must be 3 or 4 digits' }),
    name: Joi.string().max(60),
  }).required(),
});

exports.refund = Joi.object({
  reason: Joi.string().max(200),
});

exports.rzpOrder = Joi.object({ orderId: objectId.required() });

exports.rzpVerify = Joi.object({
  orderId: objectId.required(),
  razorpay_order_id: Joi.string().pattern(/^order_[A-Za-z0-9]+$/).required(),
  razorpay_payment_id: Joi.string().pattern(/^pay_[A-Za-z0-9]+$/).required(),
  razorpay_signature: Joi.string().hex().length(64).required(),
});