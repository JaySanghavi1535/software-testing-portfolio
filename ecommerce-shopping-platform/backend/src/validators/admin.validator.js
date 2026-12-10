const Joi = require('joi');

const page = {
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
};

exports.userQuery = Joi.object({
  q: Joi.string().max(100),
  role: Joi.string().valid('user', 'admin'),
  isActive: Joi.boolean(),
  ...page,
});

exports.updateUser = Joi.object({
  role: Joi.string().valid('user', 'admin'),
  isActive: Joi.boolean(),
}).min(1);

exports.orderQuery = Joi.object({
  status: Joi.string().valid('pending', 'confirmed', 'shipped', 'delivered', 'cancelled'),
  paymentStatus: Joi.string().valid('pending', 'paid', 'failed', 'refunded'),
  q: Joi.string().max(60),
  from: Joi.date(),
    to: Joi.date().when('from', { is: Joi.exist(), then: Joi.date().min(Joi.ref('from')) }),
  ...page,
});

// Shipment fields. carrier and trackingNumber must be sent together.
const carrier = Joi.string().trim().min(2).max(40);
const trackingNumber = Joi.string().trim().pattern(/^[A-Za-z0-9\-_/]{4,40}$/);
const estimatedDelivery = Joi.date().iso().greater('now');

// Shipment fields are only allowed when the new status is shipped
const onlyWhenShipped = (rule) => rule.when('status', { is: 'shipped', otherwise: Joi.forbidden() });

exports.updateOrderStatus = Joi.object({
  status: Joi.string().valid('shipped', 'delivered', 'cancelled').required(),
  note: Joi.string().max(200),
  carrier: onlyWhenShipped(carrier),
  trackingNumber: onlyWhenShipped(trackingNumber),
  estimatedDelivery: onlyWhenShipped(estimatedDelivery),
}).and('carrier', 'trackingNumber');

exports.updateOrderTracking = Joi.object({
  carrier,
  trackingNumber,
  estimatedDelivery,
  note: Joi.string().max(200),
})
  .and('carrier', 'trackingNumber')
  .or('carrier', 'trackingNumber', 'estimatedDelivery');