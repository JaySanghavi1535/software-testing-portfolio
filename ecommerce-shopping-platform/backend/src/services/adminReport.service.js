const mongoose = require('mongoose');
const Order = require('../models/Order');
const User = require('../models/User');
const Payment = require('../models/Payment');
const InventoryLog = require('../models/InventoryLog');
const AuditLog = require('../models/AuditLog');
const ApiError = require('../utils/ApiError');
const { toCsv } = require('../utils/csv');
const { range, between } = require('../utils/dateRange');

const MAX_EXPORT = 10000;
const round = (n) => Math.round((n || 0) * 100) / 100;
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const paginate = (page, limit, total) => ({ page, limit, total, pages: Math.ceil(total / limit) });

// Every period in the range, so charts get zeros instead of gaps
const periods = ({ from, to }, groupBy) => {
  const keys = [];
  const d = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), groupBy === 'month' ? 1 : from.getUTCDate()));
  while (d <= to) {
    keys.push(d.toISOString().slice(0, groupBy === 'month' ? 7 : 10));
    if (groupBy === 'month') d.setUTCMonth(d.getUTCMonth() + 1);
    else d.setUTCDate(d.getUTCDate() + 1);
  }
  return keys;
};

exports.sales = async ({ from, to, groupBy }) => {
  const r = range({ from, to });
  const fmt = groupBy === 'month' ? '%Y-%m' : '%Y-%m-%d';
  const within = (field) => ({ [field]: { $gte: r.from, $lte: r.to } });
  const period = (field) => ({ $dateToString: { format: fmt, date: field } });
  const paid = within('paidAt');
  const refunded = { ...within('refundedAt'), paymentStatus: 'refunded', paidAt: { $exists: true } };

  const [placed, gross, refunds, byMethod, grossSeries, refundSeries, top, newCustomers] = await Promise.all([
    Order.aggregate([{ $match: within('createdAt') }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
    Order.aggregate([
      { $match: paid },
      {
        $group: {
          _id: null,
          orders: { $sum: 1 },
          revenue: { $sum: '$total' },
          discounts: { $sum: '$discount' },
          shipping: { $sum: '$shippingFee' },
        },
      },
    ]),
    Order.aggregate([{ $match: refunded }, { $group: { _id: null, orders: { $sum: 1 }, amount: { $sum: '$total' } } }]),
    Order.aggregate([
      { $match: paid },
      { $group: { _id: '$paymentMethod', orders: { $sum: 1 }, revenue: { $sum: '$total' } } },
      { $sort: { revenue: -1 } },
    ]),
    Order.aggregate([
      { $match: paid },
      { $group: { _id: period('$paidAt'), orders: { $sum: 1 }, revenue: { $sum: '$total' } } },
    ]),
    Order.aggregate([
      { $match: refunded },
      { $group: { _id: period('$refundedAt'), refunds: { $sum: '$total' } } },
    ]),
    Order.aggregate([
      { $match: { ...within('createdAt'), status: { $ne: 'cancelled' } } },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.product',
          name: { $first: '$items.name' },
          units: { $sum: '$items.quantity' },
          revenue: { $sum: '$items.lineTotal' },
        },
      },
      { $sort: { units: -1, _id: 1 } },
      { $limit: 10 },
    ]),
    User.countDocuments({ role: 'user', ...within('createdAt') }),
  ]);

  const g = gross[0] || {};
  const rf = refunds[0] || {};
  const gm = new Map(grossSeries.map((x) => [x._id, x]));
  const rm = new Map(refundSeries.map((x) => [x._id, x]));

  return {
    range: { from: r.from, to: r.to, groupBy, timezone: 'UTC' },
    summary: {
      ordersPlaced: placed.reduce((s, x) => s + x.count, 0),
      paidOrders: g.orders || 0,
      grossRevenue: round(g.revenue),
      discountsGiven: round(g.discounts),
      shippingCollected: round(g.shipping),
      refundedOrders: rf.orders || 0,
      refundedAmount: round(rf.amount),
      netRevenue: round((g.revenue || 0) - (rf.amount || 0)),
      averageOrderValue: g.orders ? round(g.revenue / g.orders) : 0,
      newCustomers,
    },
    ordersByStatus: Object.fromEntries(placed.map((x) => [x._id, x.count])),
    byPaymentMethod: byMethod.map((x) => ({ method: x._id, orders: x.orders, revenue: round(x.revenue) })),
    series: periods(r, groupBy).map((key) => ({
      period: key,
      orders: gm.has(key) ? gm.get(key).orders : 0,
      revenue: gm.has(key) ? round(gm.get(key).revenue) : 0,
      refunds: rm.has(key) ? round(rm.get(key).refunds) : 0,
    })),
    topProducts: top.map((x) => ({ productId: x._id, name: x.name, units: x.units, revenue: round(x.revenue) })),
  };
};

exports.exportOrders = async ({ status, paymentStatus, q, from, to }) => {
  const filter = {};
  if (status) filter.status = status;
  if (paymentStatus) filter.paymentStatus = paymentStatus;
  if (q) filter.orderNumber = new RegExp(esc(q), 'i');
  const createdAt = between({ from, to });
  if (createdAt) filter.createdAt = createdAt;

  const orders = await Order.find(filter)
    .sort('-createdAt')
    .limit(MAX_EXPORT + 1)
    .populate('user', 'name email')
    .lean();
  const truncated = orders.length > MAX_EXPORT;
  if (truncated) orders.pop();

  const rows = orders.map((o) => ({
    orderNumber: o.orderNumber,
    date: o.createdAt,
    customer: o.user && o.user.name,
    email: o.user && o.user.email,
    status: o.status,
    paymentStatus: o.paymentStatus,
    paymentMethod: o.paymentMethod,
    items: o.items.length,
    units: o.items.reduce((s, i) => s + i.quantity, 0),
    subtotal: o.subtotal,
    discount: o.discount,
    coupon: o.coupon && o.coupon.code,
    shippingFee: o.shippingFee,
    total: o.total,
    carrier: o.carrier,
    trackingNumber: o.trackingNumber,
    city: o.shippingAddress && o.shippingAddress.city,
    state: o.shippingAddress && o.shippingAddress.state,
    country: o.shippingAddress && o.shippingAddress.country,
  }));
  const cols = [
    'orderNumber', 'date', 'customer', 'email', 'status', 'paymentStatus', 'paymentMethod', 'items', 'units',
    'subtotal', 'discount', 'coupon', 'shippingFee', 'total', 'carrier', 'trackingNumber', 'city', 'state', 'country',
  ];
  return { csv: toCsv(cols, rows), truncated };
};

exports.listPayments = async ({ status, provider, q, from, to, page, limit }) => {
  const filter = {};
  if (status) filter.status = status;
  if (provider) filter.provider = provider;
  if (q) {
    const r = new RegExp(esc(q), 'i');
    filter.$or = [{ transactionId: r }, { providerPaymentId: r }, { providerOrderId: r }, { refundId: r }];
  }
  const createdAt = between({ from, to });
  if (createdAt) filter.createdAt = createdAt;

  const [items, total, totals] = await Promise.all([
    Payment.find(filter)
      .sort('-createdAt')
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('order', 'orderNumber total status paymentStatus')
      .populate('user', 'name email'),
    Payment.countDocuments(filter),
    Payment.aggregate([
      { $match: filter },
      { $group: { _id: '$status', count: { $sum: 1 }, amount: { $sum: '$amount' } } },
    ]),
  ]);
  return {
    items,
    totals: Object.fromEntries(totals.map((t) => [t._id, { count: t.count, amount: round(t.amount) }])),
    pagination: paginate(page, limit, total),
  };
};

exports.listMovements = async ({ product, sku, reason, type, from, to, page, limit }) => {
  const filter = {};
  if (product) filter.product = product;
  if (sku) filter.sku = sku;
  if (reason) filter.reason = reason;
  if (type) filter.change = type === 'in' ? { $gt: 0 } : { $lt: 0 };
  const createdAt = between({ from, to });
  if (createdAt) filter.createdAt = createdAt;

  const [items, total] = await Promise.all([
    InventoryLog.find(filter)
      .sort('-createdAt')
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('product', 'name')
      .populate('performedBy', 'name email'),
    InventoryLog.countDocuments(filter),
  ]);
  return { items, pagination: paginate(page, limit, total) };
};

exports.userOrders = async (id, { status, page, limit }) => {
  const user = await User.findById(id).select('name email');
  if (!user) throw new ApiError(404, 'User not found');

  const filter = { user: id };
  if (status) filter.status = status;
  const [items, total, agg] = await Promise.all([
    Order.find(filter)
      .sort('-createdAt')
      .skip((page - 1) * limit)
      .limit(limit)
      .select('-statusHistory'),
    Order.countDocuments(filter),
    Order.aggregate([
      { $match: { user: new mongoose.Types.ObjectId(id) } },
      {
        $group: {
          _id: null,
          orders: { $sum: 1 },
          totalSpent: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'paid'] }, '$total', 0] } },
          lastOrderAt: { $max: '$createdAt' },
        },
      },
    ]),
  ]);
  const s = agg[0] || {};
  return {
    user,
    summary: { orders: s.orders || 0, totalSpent: round(s.totalSpent), lastOrderAt: s.lastOrderAt || null },
    items,
    pagination: paginate(page, limit, total),
  };
};

exports.listAuditLogs = async ({ admin, entity, method, q, from, to, page, limit }) => {
  const filter = {};
  if (admin) filter.admin = admin;
  if (entity) filter.entity = entity;
  if (method) filter.method = method;
  if (q) {
    const r = new RegExp(esc(q), 'i');
    filter.$or = [{ path: r }, { message: r }, { adminEmail: r }];
  }
  const createdAt = between({ from, to });
  if (createdAt) filter.createdAt = createdAt;

  const [items, total] = await Promise.all([
    AuditLog.find(filter)
      .sort('-createdAt')
      .skip((page - 1) * limit)
      .limit(limit)
      .select('-__v'),
    AuditLog.countDocuments(filter),
  ]);
  return { items, pagination: paginate(page, limit, total) };
};