
const User = require('../models/User');
const Product = require('../models/Product');
const Order = require('../models/Order');
const orderService = require('./order.service');
const ApiError = require('../utils/ApiError');
const settingsService = require('./settings.service');
const notification = require('./notification.service');
const { endOfDay } = require('../utils/dateRange');


const round = (n) => Math.round((n || 0) * 100) / 100;
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const paginate = (page, limit, total) => ({ page, limit, total, pages: Math.ceil(total / limit) });

exports.dashboard = async () => {
  const { lowStockThreshold } = await settingsService.get();

  const since = new Date();
  since.setDate(since.getDate() - 6);
  since.setHours(0, 0, 0, 0);

  const [users, products, totalOrders, byPayment, byStatus, lowStock, topProducts, salesByDay, recentOrders] =
    await Promise.all([
      User.countDocuments({ role: 'user' }),
      Product.countDocuments({ isActive: true }),
      Order.countDocuments(),
      Order.aggregate([{ $group: { _id: '$paymentStatus', count: { $sum: 1 }, amount: { $sum: '$total' } } }]),
      Order.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      Product.countDocuments({ isActive: true, stock: { $lte: lowStockThreshold } }),
      Order.aggregate([
        { $match: { status: { $ne: 'cancelled' } } },
        { $unwind: '$items' },
        {
          $group: {
            _id: '$items.product',
            name: { $first: '$items.name' },
            unitsSold: { $sum: '$items.quantity' },
            revenue: { $sum: '$items.lineTotal' },
          },
        },
        { $sort: { unitsSold: -1 } },
        { $limit: 5 },
      ]),
      Order.aggregate([
        { $match: { paymentStatus: 'paid', createdAt: { $gte: since } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            orders: { $sum: 1 },
            revenue: { $sum: '$total' },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Order.find()
        .sort('-createdAt')
        .limit(5)
        .populate('user', 'name email')
        .select('orderNumber total status paymentStatus createdAt user'),
    ]);

  const pay = (s) => byPayment.find((p) => p._id === s) || { count: 0, amount: 0 };

  return {
    totals: {
      users,
      products,
      orders: totalOrders,
      revenue: round(pay('paid').amount),
      paidOrders: pay('paid').count,
      refundedOrders: pay('refunded').count,
      refundedAmount: round(pay('refunded').amount),
      lowStockProducts: lowStock,
    },
    ordersByStatus: Object.fromEntries(byStatus.map((s) => [s._id, s.count])),
    topProducts: topProducts.map((p) => ({ ...p, productId: p._id, _id: undefined, revenue: round(p.revenue) })),
    salesLast7Days: salesByDay.map((d) => ({ date: d._id, orders: d.orders, revenue: round(d.revenue) })),
    recentOrders,
  };
};

exports.listUsers = async ({ q, role, isActive, page, limit }) => {
  const filter = {};
  if (role) filter.role = role;
  if (isActive !== undefined) filter.isActive = isActive;
  if (q) {
    const r = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ name: r }, { email: r }];
  }
  const [items, total] = await Promise.all([
    User.find(filter).sort('-createdAt').skip((page - 1) * limit).limit(limit),
    User.countDocuments(filter),
  ]);
  return { items, pagination: paginate(page, limit, total) };
};

exports.getUser = async (id) => {
  const user = await User.findById(id);
  if (!user) throw new ApiError(404, 'User not found');
  const orders = await Order.countDocuments({ user: id });
  return { ...user.toObject(), orderCount: orders };
};

exports.updateUser = async (id, admin, data) => {
  if (String(id) === String(admin._id)) {
    throw new ApiError(400, 'You cannot change your own role or status');
  }
  const user = await User.findByIdAndUpdate(id, data, { new: true, runValidators: true });
  if (!user) throw new ApiError(404, 'User not found');
  return user;
};

exports.listOrders = async ({ status, paymentStatus, q, from, to, page, limit }) => {
  const filter = {};
  if (status) filter.status = status;
  if (paymentStatus) filter.paymentStatus = paymentStatus;
  if (q) filter.orderNumber = new RegExp(escapeRegex(q), 'i');
  if (from || to) {
    filter.createdAt = {};
    if (from) filter.createdAt.$gte = from;
    if (to) filter.createdAt.$lte = endOfDay(to);
  }
  const [items, total] = await Promise.all([
    Order.find(filter)
      .sort('-createdAt')
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('user', 'name email')
      .select('-statusHistory'),
    Order.countDocuments(filter),
  ]);
  return { items, pagination: paginate(page, limit, total) };
};

const NEXT_STATUS = { confirmed: 'shipped', shipped: 'delivered' };
const DAY = 24 * 60 * 60 * 1000;
const DEFAULT_DELIVERY_DAYS = 5;

exports.updateOrderStatus = async (id, admin, { status, note, carrier, trackingNumber, estimatedDelivery }) => {
  if (status === 'cancelled') return orderService.cancel(id, admin, note);

  const order = await Order.findById(id);
  if (!order) throw new ApiError(404, 'Order not found');
  if (NEXT_STATUS[order.status] !== status) {
    throw new ApiError(400, `Cannot change status from ${order.status} to ${status}`);
  }

  const now = new Date();
  const set = { status };
  if (status === 'shipped') {
    set.shippedAt = now;
    set.estimatedDelivery = estimatedDelivery ? new Date(estimatedDelivery) : new Date(now.getTime() + DEFAULT_DELIVERY_DAYS * DAY);
    if (carrier && trackingNumber) {
      set.carrier = carrier;
      set.trackingNumber = trackingNumber;
    }
  }
  if (status === 'delivered') set.deliveredAt = now;
  if (status === 'delivered' && order.paymentMethod === 'cod' && order.paymentStatus !== 'paid') {
    set.paymentStatus = 'paid';
    set.paidAt = new Date();
  }

  // Filter on the current status so two admins cannot apply the same step twice
  const updated = await Order.findOneAndUpdate(
    { _id: id, status: order.status },
    {
      $set: set,
      $push: { statusHistory: { status, note: note || `Marked as ${status}`, at: now } },
    },
    { new: true }
  );
 if (!updated) throw new ApiError(409, 'Order status has just changed. Please retry');

  if (status === 'shipped' || status === 'delivered') notification.notifyOrder(updated, status);
  return updated;
};

// Edit shipment details of an order that is already shipped.
// History gets a 'tracking_updated' entry, never a second 'shipped' entry.
exports.updateTracking = async (id, admin, { carrier, trackingNumber, estimatedDelivery, note }) => {
  const order = await Order.findById(id);
  if (!order) throw new ApiError(404, 'Order not found');
  if (order.status !== 'shipped') {
    throw new ApiError(400, `Tracking can only be updated while the order is shipped (current status: ${order.status})`);
  }

  const set = {};
  if (carrier && trackingNumber) {
    set.carrier = carrier;
    set.trackingNumber = trackingNumber;
  }
  if (estimatedDelivery) set.estimatedDelivery = new Date(estimatedDelivery);

  // Filter on status so a parallel delivered/cancel update cannot be overwritten
  const updated = await Order.findOneAndUpdate(
    { _id: id, status: 'shipped' },
    {
      $set: set,
      $push: { statusHistory: { status: 'tracking_updated', note: note || 'Tracking details updated', at: new Date() } },
    },
    { new: true }
  );
  if (!updated) throw new ApiError(409, 'Order status has just changed. Please retry');
  return updated;
};
