const env = require('../config/env');

exports.verify = (name, link) => ({
  subject: 'Verify your email',
  text: `Hi ${name},\n\nPlease verify your email using this link (valid for ${env.verifyTokenHours} hours):\n${link}\n\nIf you did not create an account, you can ignore this email.`,
});

exports.reset = (name, link) => ({
  subject: 'Reset your password',
  text: `Hi ${name},\n\nUse this link to reset your password (valid for ${env.resetTokenMinutes} minutes, one use only):\n${link}\n\nIf you did not ask for this, you can ignore this email.`,
});

exports.passwordChanged = (name) => ({
  subject: 'Your password was changed',
  text: `Hi ${name},\n\nYour password was just changed and all your sessions were logged out. If this was not you, please reset your password again.`,
});

const EVENTS = {
  placed: ['Order placed', 'Thank you for your order. We have received it.'],
  paid: ['Payment received', 'We received your payment.'],
  shipped: ['Order shipped', 'Your order is on its way.'],
  delivered: ['Order delivered', 'Your order was delivered.'],
  cancelled: ['Order cancelled', 'Your order has been cancelled.'],
  refunded: ['Refund processed', 'Your payment has been refunded.'],
};

exports.order = (event, order, name) => {
  const [title, line] = EVENTS[event];
  const items = order.items
    .map((i) => `- ${i.name}${i.sku ? ` (${i.sku})` : ''} x ${i.quantity}: ${i.lineTotal}`)
    .join('\n');
  return {
    subject: `${title} - ${order.orderNumber}`,
    text: `Hi ${name},\n\n${line}\n\nOrder: ${order.orderNumber}\nStatus: ${order.status}\nPayment: ${order.paymentStatus}\n\n${items}\n\nTotal: ${order.total}\n`,
  };
};