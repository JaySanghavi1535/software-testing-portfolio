const crypto = require('crypto');
const Razorpay = require('razorpay');
const env = require('../config/env');
const ApiError = require('./ApiError');

let client;
const rand = () => crypto.randomBytes(7).toString('hex');

// Stands in for api.razorpay.com when RAZORPAY_MODE=simulated
const fakeClient = {
  orders: {
    create: async (o) => ({
      id: `order_${rand()}`,
      amount: o.amount,
      currency: o.currency,
      receipt: o.receipt,
      status: 'created',
    }),
  },
  payments: {
    refund: async (paymentId, p) => ({
      id: `rfnd_${rand()}`,
      payment_id: paymentId,
      amount: p.amount,
      status: 'processed',
    }),
  },
};

const enabled = () => {
  const { keyId, keySecret } = env.razorpay;
  return !!keyId && !!keySecret && keyId.startsWith('rzp_test_');
};

if (env.razorpay.keyId && !env.razorpay.keyId.startsWith('rzp_test_')) {
  console.warn('[RAZORPAY] Only test keys (rzp_test_...) are accepted. Razorpay is disabled');
}
if (env.razorpay.simulated) {
  console.log('[RAZORPAY] Simulated mode: no real Razorpay calls are made');
}

const need = (value, name) => {
  if (!value) throw new ApiError(503, `${name} is not configured`);
  return value;
};
const hmac = (secret, data) => crypto.createHmac('sha256', secret).update(data).digest('hex');
const safeEqual = (a, b) => {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};

const signCheckout = (orderId, paymentId) =>
  hmac(need(env.razorpay.keySecret, 'RAZORPAY_KEY_SECRET'), `${orderId}|${paymentId}`);
const signWebhook = (rawBody) =>
  hmac(need(env.razorpay.webhookSecret, 'RAZORPAY_WEBHOOK_SECRET'), rawBody);

module.exports = {
  enabled,
  client: () => {
    if (!enabled()) throw new ApiError(503, 'Razorpay is not enabled. Set RAZORPAY_MODE=simulated or add test keys');
    if (env.razorpay.simulated) return fakeClient;
    if (!client) client = new Razorpay({ key_id: env.razorpay.keyId, key_secret: env.razorpay.keySecret });
    return client;
  },
  toPaise: (amount) => Math.round(amount * 100),
  toApiError: (err) => {
    if (err instanceof ApiError) return err;
    const d = err && err.error && err.error.description;
    return new ApiError(502, `Razorpay error: ${d || (err && err.message) || 'request failed'}`);
  },
  signCheckout,
  verifyCheckout: (orderId, paymentId, signature) => safeEqual(signCheckout(orderId, paymentId), signature),
  signWebhook,
  verifyWebhook: (rawBody, signature) => safeEqual(signWebhook(rawBody), signature),
};