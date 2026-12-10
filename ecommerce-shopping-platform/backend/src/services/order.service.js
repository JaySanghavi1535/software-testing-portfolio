const Order = require('../models/Order');
const cartService = require('./cart.service');
const couponService = require('./coupon.service');
const inventoryService = require('./inventory.service');
const ApiError = require('../utils/ApiError');
const notification = require('./notification.service');
const requireVerified = require('../utils/requireVerified');
const settingsService = require('./settings.service');
const Address = require('../models/Address');
const rzp = require('../utils/razorpay');
const { buildTracking } = require('../utils/trackingTimeline');

const round = (n) => Math.round(n * 100) / 100;
const makeOrderNumber = () =>
  `ORD-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

exports.checkout = async (user, { shippingAddress, addressId, paymentMethod, couponCode }) => {
  requireVerified(user);

  const cart = await cartService.getCart(user._id);
  if (!cart.items.length) throw new ApiError(400, 'Your cart is empty');
  let address = shippingAddress;
  if (addressId) {
    const saved = await Address.findOne({ _id: addressId, user: user._id });
    if (!saved) throw new ApiError(404, 'Address not found');
    const { fullName, phone, line1, line2, city, state, postalCode, country } = saved;
    address = { fullName, phone, line1, line2, city, state, postalCode, country };
  }

  const short = cart.items.filter((i) => !i.inStock);
  if (short.length) {
    throw new ApiError(
      400,
      'Some items are not available in the requested quantity',
      short.map((i) => `${i.product.name}: only ${i.product.stock} in stock`)
    );
  }

  const settings = await settingsService.get();
  const shippingFee = cart.subtotal >= settings.freeShippingThreshold ? 0 : settings.shippingFee;

  let coupon = null;
  let discount = 0;
  if (couponCode) {
    const result = await couponService.validate(couponCode, user._id, cart.subtotal);
    coupon = result.coupon;
    discount = result.discount;
  }

  const status = paymentMethod === 'cod' ? 'confirmed' : 'pending';

  const order = new Order({
    orderNumber: makeOrderNumber(),
    user: user._id,
    items: cart.items.map((i) => ({
      product: i.product._id,
      variant: i.variant && i.variant._id,
      sku: i.variant && i.variant.sku,
      color: i.variant && i.variant.color,
      size: i.variant && i.variant.size,
      name: i.product.name,
      image: i.product.images && i.product.images[0],
      quantity: i.quantity,
      unitPrice: i.unitPrice,
      lineTotal: i.lineTotal,
    })),
    shippingAddress: address,
    subtotal: cart.subtotal,
    discount,
    coupon: coupon ? { id: coupon._id, code: coupon.code } : undefined,
    shippingFee,
    total: round(cart.subtotal - discount + shippingFee),
    paymentMethod,
    status,
    statusHistory: [{ status, note: 'Order placed' }],
  });

  const stockItems = order.items;
  await inventoryService.deductMany(stockItems, order._id, user._id);

  let redeemed = false;
  try {
    if (coupon) {
      await couponService.redeem(coupon._id, user._id);
      redeemed = true;
    }
    await order.save();
  } catch (err) {
    await inventoryService.restoreMany(stockItems, 'cancellation', order._id, user._id);
    if (redeemed) await couponService.release(coupon._id, user._id);
    throw err;
  }

  await cartService.clear(user._id);
  notification.notifyOrder(order, 'placed');
  return order;
};

exports.list = async (userId, { status, page, limit }) => {
  const filter = { user: userId };
  if (status) filter.status = status;
  const [items, total] = await Promise.all([
    Order.find(filter)
      .sort('-createdAt')
      .skip((page - 1) * limit)
      .limit(limit)
      .select('-statusHistory'),
    Order.countDocuments(filter),
  ]);
  return { items, pagination: { page, limit, total, pages: Math.ceil(total / limit) } };
};

exports.getById = async (id, user) => {
  const filter = { _id: id };
  if (user.role !== 'admin') filter.user = user._id;
  const order = await Order.findOne(filter);
  if (!order) throw new ApiError(404, 'Order not found');
  return order;
};

// Same access rule as getById: a normal user gets 404 for someone else's order
exports.getTracking = async (id, user) => buildTracking(await exports.getById(id, user));

exports.cancel = async (id, user, reason) => {
  const isAdmin = user.role === 'admin';
  const filter = {
    _id: id,
    status: { $in: ['pending', 'confirmed'] },
    paymentStatus: { $ne: 'paid' },
  };
  if (!isAdmin) filter.user = user._id;

  // Atomic status flip prevents double-cancel and double stock restore
  const order = await Order.findOneAndUpdate(
    filter,
    {
      $set: { status: 'cancelled', cancelReason: reason },
      $push: { statusHistory: { status: 'cancelled', note: reason || 'Cancelled', at: new Date() } },
    },
    { new: true }
  );

  if (!order) {
    const existing = await Order.findById(id);
    if (!existing || (!isAdmin && String(existing.user) !== String(user._id))) {
      throw new ApiError(404, 'Order not found');
    }
    if (existing.paymentStatus === 'paid') {
      throw new ApiError(400, 'Paid orders must be refunded before cancelling');
    }
    throw new ApiError(400, `Order cannot be cancelled once it is ${existing.status}`);
  }

  await inventoryService.restoreMany(order.items, 'cancellation', order._id, user._id);

  if (order.coupon && order.coupon.id) {
    await couponService.release(order.coupon.id, order.user);
  }
  notification.notifyOrder(order, 'cancelled');
  return order;
};