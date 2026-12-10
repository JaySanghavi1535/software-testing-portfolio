const User = require('../models/User');
const mailer = require('../utils/mailer');
const templates = require('../utils/emailTemplates');

// Fire and forget: never blocks or breaks the order flow. Mails the order owner.
exports.notifyOrder = (order, event) =>
  (async () => {
    const user = await User.findById(order.user).select('name email');
    if (!user) return;
    await mailer.send({
      to: user.email,
      ...templates.order(event, order, user.name),
      type: `order_${event}`,
      meta: { orderNumber: order.orderNumber },
    });
  })().catch((err) => console.error('[EMAIL] Order notification failed:', err.message));