const crypto = require('crypto');
const Order = require('../models/Order');
const Payment = require('../models/Payment');
const WebhookEvent = require('../models/WebhookEvent');
const inventoryService = require('./inventory.service');
const couponService = require('./coupon.service');
const notification = require('./notification.service');
const gateway = require('../utils/mockGateway');
const rzp = require('../utils/razorpay');
const requireVerified = require('../utils/requireVerified');
const ApiError = require('../utils/ApiError');
const env = require('../config/env');


const LOCK_MS = 2 * 60 * 1000;

const recordPayment = async (data) => {
  try {
    return await Payment.create(data);
  } catch (e) {
    if (e.code === 11000) return Payment.findOne({ providerPaymentId: data.providerPaymentId });
    throw e;
  }
};

/* ---------------- Mock payment ---------------- */

exports.pay = async (user, { orderId, card }) => {
  requireVerified(user);
  const order = await Order.findOne({ _id: orderId, user: user._id });
  if (!order) throw new ApiError(404, 'Order not found');
  if (order.paymentMethod !== 'mock') {
    throw new ApiError(400, `This order uses ${order.paymentMethod} payment, not mock payment`);
  }
  if (order.paymentStatus === 'paid') throw new ApiError(400, 'Order is already paid');
  if (order.status !== 'pending') {
    throw new ApiError(400, `Order is ${order.status} and cannot be paid`);
  }

  const base = {
    order: order._id,
    user: user._id,
    amount: order.total,
    provider: 'mock',
    cardLast4: card.number.slice(-4),
  };

  const result = gateway.charge(card.number);
  if (!result.ok) {
    await Order.updateOne({ _id: order._id, paymentStatus: { $ne: 'paid' } }, { paymentStatus: 'failed' });
    await Payment.create({ ...base, status: 'failed', failureReason: result.reason });
    throw new ApiError(402, `Payment failed - ${result.reason}`);
  }

  // Atomic update blocks double payment from parallel requests
  const updated = await Order.findOneAndUpdate(
    { _id: order._id, user: user._id, status: 'pending', paymentStatus: { $in: ['pending', 'failed'] } },
    {
      $set: { paymentStatus: 'paid', status: 'confirmed', paidAt: new Date() },
      $push: { statusHistory: { status: 'confirmed', note: 'Payment received', at: new Date() } },
    },
    { new: true }
  );
  if (!updated) throw new ApiError(409, 'Order was already paid or has changed');

  const payment = await Payment.create({
    ...base,
    status: 'success',
    transactionId: gateway.newTransactionId(),
  });
  notification.notifyOrder(updated, 'paid');
  return { payment, order: updated };
};

/* ---------------- Razorpay: checkout ---------------- */

const loadRazorpayOrder = async (user, orderId) => {
  const order = await Order.findOne({ _id: orderId, user: user._id });
  if (!order) throw new ApiError(404, 'Order not found');
  if (order.paymentMethod !== 'razorpay') {
    throw new ApiError(400, `This order uses ${order.paymentMethod} payment, not Razorpay`);
  }
  if (order.paymentStatus === 'paid') throw new ApiError(400, 'Order is already paid');
  if (order.status !== 'pending') throw new ApiError(400, `Order is ${order.status} and cannot be paid`);
  return order;
};

exports.createRazorpayOrder = async (user, orderId) => {
  requireVerified(user);
  const order = await loadRazorpayOrder(user, orderId);
  const client = rzp.client();

  let rzpOrderId = order.razorpay && order.razorpay.orderId;
  if (!rzpOrderId) {
    let created;
    try {
      created = await client.orders.create({
        amount: rzp.toPaise(order.total),
        currency: 'INR',
        receipt: order.orderNumber,
        notes: { orderId: String(order._id) },
      });
    } catch (err) {
      throw rzp.toApiError(err);
    }
    const r = await Order.updateOne(
      { _id: order._id, 'razorpay.orderId': { $exists: false } },
      { $set: { 'razorpay.orderId': created.id } }
    );
    // A parallel request may have stored its own order id first. Use that one
    rzpOrderId = r.modifiedCount ? created.id : (await Order.findById(order._id)).razorpay.orderId;
  }

  return {
    keyId: env.razorpay.keyId,
    razorpayOrderId: rzpOrderId,
    amount: rzp.toPaise(order.total),
    currency: 'INR',
    simulated: env.razorpay.simulated,
    orderId: order._id,
    orderNumber: order.orderNumber,
    prefill: { name: user.name, email: user.email, contact: user.phone },
  };
};

const refundAtGateway = async (paymentId, amountPaise, reason) => {
  try {
    return await rzp.client().payments.refund(paymentId, {
      amount: amountPaise,
      speed: 'normal',
      notes: { reason: String(reason || 'Refund').slice(0, 200) },
    });
  } catch (err) {
    throw rzp.toApiError(err);
  }
};

// Money arrived but the order cannot take it, so it goes back to the customer
const autoRefund = async (order, base, paymentId, amountPaise, reason, orderWasCancelled) => {
  const rf = await refundAtGateway(paymentId, amountPaise, reason);
  const now = new Date();
  const payment = await recordPayment({
    ...base,
    status: 'refunded',
    transactionId: paymentId,
    refundId: rf.id,
    refundedAt: now,
    refundReason: reason,
  });
  if (orderWasCancelled) {
    await Order.updateOne(
      { _id: order._id, status: 'cancelled', paymentStatus: { $ne: 'paid' } },
      {
        $set: { paymentStatus: 'refunded', refundedAt: now, 'razorpay.paymentId': paymentId },
        $push: { statusHistory: { status: 'cancelled', note: `Auto-refunded: ${reason}`, at: now } },
      }
    );
  }
  return { result: 'auto_refunded', reason, payment, order: await Order.findById(order._id) };
};

// Used by both the browser verify call and the webhook. Safe to run many times
const settlePayment = async (order, { paymentId, method, amountPaise }) => {
  const existing = await Payment.findOne({ providerPaymentId: paymentId });
  if (existing) {
    return { result: 'already_processed', payment: existing, order: await Order.findById(order._id) };
  }

  const expected = rzp.toPaise(order.total);
  const base = {
    order: order._id,
    user: order.user,
    amount: order.total,
    provider: 'razorpay',
    method: method || 'razorpay',
    providerOrderId: order.razorpay.orderId,
    providerPaymentId: paymentId,
  };

  let reason = null;
  let cancelled = false;
  if (amountPaise !== undefined && amountPaise !== expected) {
    reason = 'Paid amount did not match the order total';
  } else if (order.status === 'cancelled') {
    reason = 'Order was cancelled before the payment completed';
    cancelled = true;
  }

  if (!reason) {
    const updated = await Order.findOneAndUpdate(
      { _id: order._id, status: 'pending', paymentStatus: { $in: ['pending', 'failed'] } },
      {
        $set: { paymentStatus: 'paid', status: 'confirmed', paidAt: new Date(), 'razorpay.paymentId': paymentId },
        $push: { statusHistory: { status: 'confirmed', note: 'Payment received', at: new Date() } },
      },
      { new: true }
    );
    if (updated) {
      const payment = await recordPayment({ ...base, status: 'success', transactionId: paymentId });
      notification.notifyOrder(updated, 'paid');
      return { result: 'paid', payment, order: updated };
    }

    const current = await Order.findById(order._id);
    if (current.paymentStatus === 'paid' && current.razorpay && current.razorpay.paymentId === paymentId) {
      const payment = await recordPayment({ ...base, status: 'success', transactionId: paymentId });
      return { result: 'already_processed', payment, order: current };
    }
    cancelled = current.status === 'cancelled';
    reason = cancelled
      ? 'Order was cancelled before the payment completed'
      : 'Duplicate payment for an order that is already paid';
  }

  return autoRefund(order, base, paymentId, amountPaise !== undefined ? amountPaise : expected, reason, cancelled);
};

exports.verifyRazorpay = async (user, body) => {
  const order = await Order.findOne({ _id: body.orderId, user: user._id });
  if (!order) throw new ApiError(404, 'Order not found');
  if (order.paymentMethod !== 'razorpay' || !order.razorpay || !order.razorpay.orderId) {
    throw new ApiError(400, 'No Razorpay payment was started for this order');
  }
  if (order.razorpay.orderId !== body.razorpay_order_id) {
    throw new ApiError(400, 'Razorpay order does not match this order');
  }
  if (!rzp.verifyCheckout(body.razorpay_order_id, body.razorpay_payment_id, body.razorpay_signature)) {
    throw new ApiError(400, 'Invalid payment signature');
  }
  return settlePayment(order, { paymentId: body.razorpay_payment_id });
};

const recordRazorpayFailure = async (order, { paymentId, method, reason }) => {
  if (order.paymentStatus === 'paid') return;
  if (await Payment.exists({ providerPaymentId: paymentId })) return;
  await recordPayment({
    order: order._id,
    user: order.user,
    amount: order.total,
    provider: 'razorpay',
    method: method || 'razorpay',
    status: 'failed',
    providerOrderId: order.razorpay.orderId,
    providerPaymentId: paymentId,
    failureReason: reason,
  });
  // The order stays pending so the customer can try again
  await Order.updateOne({ _id: order._id, paymentStatus: { $in: ['pending', 'failed'] } }, { paymentStatus: 'failed' });
};

/* ---------------- Refunds ---------------- */

// Marks the order refunded, restores stock and coupon, and sends the email
const finalizeRefund = async (order, { refundId, reason, userId }) => {
  const cancelling = order.status !== 'delivered';
  const now = new Date();
  const set = { paymentStatus: 'refunded', refundedAt: now };
  if (cancelling) {
    set.status = 'cancelled';
    set.cancelReason = reason || 'Refunded';
  }

  // Filter on current state so only one refund request can succeed
  const updated = await Order.findOneAndUpdate(
    { _id: order._id, paymentStatus: 'paid', status: order.status },
    {
      $set: set,
      $unset: { refundLockedAt: 1 },
      $push: {
        statusHistory: { status: cancelling ? 'cancelled' : order.status, note: reason || 'Refunded', at: now },
      },
    },
    { new: true }
  );
  if (!updated) throw new ApiError(409, 'Order has changed. Please retry');

  const payment = await Payment.findOneAndUpdate(
    { order: order._id, status: 'success' },
    { status: 'refunded', refundId, refundedAt: now, refundReason: reason },
    { new: true }
  );

  if (cancelling) {
    await inventoryService.restoreMany(updated.items, 'refund', updated._id, userId);
    if (updated.coupon && updated.coupon.id) {
      await couponService.release(updated.coupon.id, updated.user);
    }
  }
  notification.notifyOrder(updated, 'refunded');
  return { payment, order: updated };
};

exports.refund = async (orderId, user, reason) => {
  const isAdmin = user.role === 'admin';
  const filter = { _id: orderId };
  if (!isAdmin) filter.user = user._id;

  const order = await Order.findOne(filter);
  if (!order) throw new ApiError(404, 'Order not found');
  if (order.paymentStatus === 'refunded') throw new ApiError(400, 'Order is already refunded');
  if (order.paymentStatus !== 'paid') throw new ApiError(400, 'Only paid orders can be refunded');
  if (!isAdmin && !['pending', 'confirmed'].includes(order.status)) {
    throw new ApiError(403, `Order is ${order.status}. Please contact admin for a refund`);
  }

  // Lock so two requests cannot both refund at the gateway. A stale lock expires
  const claimed = await Order.findOneAndUpdate(
    {
      _id: order._id,
      paymentStatus: 'paid',
      status: order.status,
      $or: [
        { refundLockedAt: { $exists: false } },
        { refundLockedAt: null },
        { refundLockedAt: { $lt: new Date(Date.now() - LOCK_MS) } },
      ],
    },
    { $set: { refundLockedAt: new Date() } }
  );
  if (!claimed) throw new ApiError(409, 'Order has changed or a refund is already in progress. Please retry');

  try {
    let refundId;
    if (order.paymentMethod === 'razorpay') {
      const pay = await Payment.findOne({ order: order._id, status: 'success', provider: 'razorpay' });
      if (!pay) throw new ApiError(400, 'No captured Razorpay payment found for this order');
      refundId = (await refundAtGateway(pay.providerPaymentId, rzp.toPaise(order.total), reason)).id;
    } else {
      refundId = gateway.newRefundId();
    }
    return await finalizeRefund(order, { refundId, reason, userId: user._id });
  } catch (err) {
    await Order.updateOne({ _id: order._id }, { $unset: { refundLockedAt: 1 } });
    throw err;
  }
};

exports.listForOrder = async (orderId, user) => {
  const filter = { _id: orderId };
  if (user.role !== 'admin') filter.user = user._id;
  if (!(await Order.exists(filter))) throw new ApiError(404, 'Order not found');
  return Payment.find({ order: orderId }).sort('-createdAt');
};

/* ---------------- Razorpay: webhook ---------------- */

const entity = (event, key) => event.payload && event.payload[key] && event.payload[key].entity;

const processEvent = async (event) => {
  switch (event.event) {
    case 'payment.captured':
    case 'order.paid': {
      const p = entity(event, 'payment');
      if (!p) return;
      const order = await Order.findOne({ 'razorpay.orderId': p.order_id });
      if (!order) return; // not one of our orders
      await settlePayment(order, { paymentId: p.id, method: p.method, amountPaise: p.amount });
      return;
    }
    case 'payment.failed': {
      const p = entity(event, 'payment');
      if (!p) return;
      const order = await Order.findOne({ 'razorpay.orderId': p.order_id });
      if (!order) return;
      await recordRazorpayFailure(order, {
        paymentId: p.id,
        method: p.method,
        reason: p.error_description || p.error_reason || 'Payment failed',
      });
      return;
    }
    case 'refund.processed': {
      const r = entity(event, 'refund');
      if (!r) return;
      const pay = await Payment.findOne({ providerPaymentId: r.payment_id });
      if (!pay) return;
      const order = await Order.findById(pay.order);
      if (!order || order.paymentStatus !== 'paid') return; // already refunded or not paid
      if (r.amount !== rzp.toPaise(order.total)) {
        console.warn(`[RAZORPAY] Partial refund of ${r.amount} on order ${order.orderNumber} ignored`);
        return;
      }
      if (order.refundLockedAt && order.refundLockedAt > new Date(Date.now() - LOCK_MS)) {
        throw new ApiError(409, 'Refund in progress. Razorpay will retry'); // non-2xx makes Razorpay retry later
      }
      await finalizeRefund(order, { refundId: r.id, reason: 'Refunded from the Razorpay dashboard' });
      return;
    }
    default:
      return; // other events are acknowledged and ignored
  }
};

exports.handleWebhook = async (rawBody, signature, eventIdHeader) => {
  if (!rzp.verifyWebhook(rawBody, signature)) throw new ApiError(400, 'Invalid webhook signature');

  let event;
  try {
    event = JSON.parse(rawBody.toString('utf8'));
  } catch (e) {
    throw new ApiError(400, 'Webhook body is not valid JSON');
  }

  const eventId = eventIdHeader || crypto.createHash('sha256').update(rawBody).digest('hex');
  try {
    await WebhookEvent.create({ eventId, event: event.event });
  } catch (e) {
    if (e.code === 11000) return { duplicate: true };
    throw e;
  }

  try {
    await processEvent(event);
  } catch (err) {
    await WebhookEvent.deleteOne({ eventId }); // allow the retry to be processed
    throw err;
  }
  return { duplicate: false };
};