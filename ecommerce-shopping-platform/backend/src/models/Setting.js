const mongoose = require('mongoose');

// One document (key: store) holds all store settings
const settingSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'store', unique: true },
    shippingFee: { type: Number, default: 5, min: 0 },
    freeShippingThreshold: { type: Number, default: 100, min: 0 },
    lowStockThreshold: { type: Number, default: 10, min: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Setting', settingSchema);