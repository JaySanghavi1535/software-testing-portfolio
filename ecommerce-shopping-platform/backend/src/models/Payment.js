const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema(
  {
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    amount: { type: Number, required: true },
    provider: { type: String, enum: ['mock', 'razorpay'], default: 'mock' },
    method: { type: String, default: 'card' },
    cardLast4: String,
    status: { type: String, enum: ['success', 'failed', 'refunded'], required: true },
    transactionId: String,
    providerOrderId: String,
    providerPaymentId: String,
    failureReason: String,
    refundId: String,
    refundedAt: Date,
    refundReason: String,
  },
  { timestamps: true }
);

// One record per gateway payment makes webhook and verify retries safe
paymentSchema.index(
  { providerPaymentId: 1 },
  { unique: true, partialFilterExpression: { providerPaymentId: { $type: 'string' } } }
);

module.exports = mongoose.model('Payment', paymentSchema);