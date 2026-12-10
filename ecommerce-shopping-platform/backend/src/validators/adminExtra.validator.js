const Joi = require('joi');

const objectId = Joi.string().hex().length(24);
const page = {
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
};
const dates = {
  from: Joi.date(),
  to: Joi.date().when('from', { is: Joi.exist(), then: Joi.date().min(Joi.ref('from')) }),
};
const activeFilter = Joi.string().valid('active', 'inactive', 'all').default('all');
const ORDER_STATUS = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'];

exports.productQuery = Joi.object({
  q: Joi.string().max(100),
  category: objectId,
  status: activeFilter,
  stock: Joi.string().valid('out', 'low', 'ok'),
  featured: Joi.boolean(),
  sort: Joi.string()
    .valid('newest', 'name', 'price_asc', 'price_desc', 'stock_asc', 'stock_desc')
    .default('newest'),
  ...page,
});

exports.categoryQuery = Joi.object({ q: Joi.string().max(60), status: activeFilter });

exports.bulkUpdate = Joi.object({
  ids: Joi.array().items(objectId).min(1).max(100).required(),
  isActive: Joi.boolean(),
  isFeatured: Joi.boolean(),
}).or('isActive', 'isFeatured');

exports.movementsQuery = Joi.object({
  product: objectId,
  sku: Joi.string().max(40).uppercase(),
  reason: Joi.string().valid('restock', 'adjustment', 'order', 'cancellation', 'refund'),
  type: Joi.string().valid('in', 'out'),
  ...dates,
  ...page,
});

exports.paymentsQuery = Joi.object({
  status: Joi.string().valid('success', 'failed', 'refunded'),
  provider: Joi.string().valid('mock', 'razorpay'),
  q: Joi.string().max(60),
  ...dates,
  ...page,
});

exports.userOrdersQuery = Joi.object({
  status: Joi.string().valid(...ORDER_STATUS),
  ...page,
});

exports.salesQuery = Joi.object({
  ...dates,
  groupBy: Joi.string().valid('day', 'month').default('day'),
});

exports.ordersExportQuery = Joi.object({
  status: Joi.string().valid(...ORDER_STATUS),
  paymentStatus: Joi.string().valid('pending', 'paid', 'failed', 'refunded'),
  q: Joi.string().max(60),
  ...dates,
});

exports.auditQuery = Joi.object({
  admin: objectId,
  entity: Joi.string().max(30),
  method: Joi.string().uppercase().valid('POST', 'PUT', 'PATCH', 'DELETE', 'GET'),
  q: Joi.string().max(60),
  ...dates,
  ...page,
});

exports.updateSettings = Joi.object({
  shippingFee: Joi.number().min(0).max(10000),
  freeShippingThreshold: Joi.number().min(0).max(10000000),
  lowStockThreshold: Joi.number().integer().min(0).max(100000),
}).min(1);