const Joi = require('joi');

const STATUSES = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'];

exports.idParam = Joi.object({ id: Joi.string().hex().length(24).required() });

exports.checkout = Joi.object({
  shippingAddress: Joi.object({
    fullName: Joi.string().min(2).max(80).required(),
    phone: Joi.string().pattern(/^[0-9+\-\s]{7,15}$/).required(),
    line1: Joi.string().max(120).required(),
    line2: Joi.string().max(120).allow(''),
    city: Joi.string().max(60).required(),
    state: Joi.string().max(60).required(),
    postalCode: Joi.string().min(3).max(12).required(),
    country: Joi.string().max(60).required(),
  }),
  addressId: Joi.string().hex().length(24),
  paymentMethod: Joi.string().valid('mock', 'cod', 'razorpay').default('mock'),
  couponCode: Joi.string().min(3).max(20),
}).xor('shippingAddress', 'addressId');

exports.cancel = Joi.object({
  reason: Joi.string().max(200),
});

exports.listQuery = Joi.object({
  status: Joi.string().valid(...STATUSES),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(50).default(10),
});