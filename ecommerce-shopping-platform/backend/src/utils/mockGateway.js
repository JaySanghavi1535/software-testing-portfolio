const CARDS = {
  '4111111111111111': { ok: true },
  '4242424242424242': { ok: true },
  '4000000000000002': { ok: false, reason: 'Card declined' },
  '4000000000009995': { ok: false, reason: 'Insufficient funds' },
  '4000000000000069': { ok: false, reason: 'Card expired' },
};

const charge = (number) =>
  CARDS[number] || { ok: false, reason: 'Unsupported test card' };

const id = (prefix) => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;

module.exports = {
  charge,
  newTransactionId: () => id('TXN'),
  newRefundId: () => id('RFD'),
  testCards: Object.entries(CARDS).map(([number, r]) => ({
    number,
    result: r.ok ? 'success' : r.reason,
  })),
};