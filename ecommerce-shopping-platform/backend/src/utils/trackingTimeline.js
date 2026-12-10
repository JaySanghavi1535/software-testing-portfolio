// Builds the customer-facing tracking timeline from an order.
// Pure function: it never touches the database. It tolerates old orders that have no
// statusHistory, no shipment fields or missing dates, and never throws on bad data.

const STEPS = [
  { key: 'placed', label: 'Order placed' },
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'shipped', label: 'Shipped' },
  { key: 'delivered', label: 'Delivered' },
];
// Position of each order status in the timeline
const RANK = { pending: 0, confirmed: 1, shipped: 2, delivered: 3 };

const toDate = (v) => {
  if (!v) return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
};

exports.buildTracking = (orderDoc) => {
  const order = orderDoc && typeof orderDoc.toObject === 'function' ? orderDoc.toObject() : orderDoc || {};
  const history = Array.isArray(order.statusHistory)
    ? order.statusHistory.filter((h) => h && typeof h === 'object')
    : [];

  // The FIRST entry of a status defines its step. Later entries with the same status
  // (for example a refund note on a delivered order) never create a second step.
  const firstEntry = (status) => history.find((h) => h.status === status) || null;
  const histAt = (status) => toDate((firstEntry(status) || {}).at);
  const histNote = (status) => (firstEntry(status) || {}).note || null;

  const status = order.status === 'cancelled' || RANK[order.status] !== undefined ? order.status : 'pending';

  // How far the order got. A cancelled order stops at the last step its history shows (placed when unknown).
  const reached =
    status === 'cancelled'
      ? Math.max(0, ...history.map((h) => RANK[h.status]).filter((r) => r !== undefined))
      : RANK[status];

  const at = {
    placed: toDate(order.createdAt) || toDate((history[0] || {}).at),
    confirmed: histAt('confirmed'),
    shipped: toDate(order.shippedAt) || histAt('shipped'),
    delivered: toDate(order.deliveredAt) || histAt('delivered'),
  };
  const note = {
    placed: (history[0] || {}).note || null,
    confirmed: histNote('confirmed'),
    shipped: histNote('shipped'),
    delivered: histNote('delivered'),
  };

  const cancelled = status === 'cancelled';
  const steps = STEPS.map((s, i) => ({
    key: s.key,
    label: s.label,
    state: i <= reached ? 'done' : cancelled ? 'skipped' : 'pending',
    at: i <= reached ? at[s.key] : null,
    note: i <= reached ? note[s.key] : null,
  }));

  if (cancelled) {
    steps.push({
      key: 'cancelled',
      label: 'Cancelled',
      state: 'done',
      at: histAt('cancelled') || toDate(order.updatedAt),
      note: order.cancelReason || histNote('cancelled'),
    });
  }

  return {
    orderId: order._id || null,
    orderNumber: order.orderNumber || null,
    status,
    paymentMethod: order.paymentMethod || null,
    paymentStatus: order.paymentStatus || null,
    currentStep: cancelled ? 'cancelled' : STEPS[reached].key,
    steps,
    shipment: {
      carrier: order.carrier || null,
      trackingNumber: order.trackingNumber || null,
      estimatedDelivery: toDate(order.estimatedDelivery),
      shippedAt: reached >= 2 ? at.shipped : null,
      deliveredAt: reached >= 3 ? at.delivered : null,
    },
  };
};
