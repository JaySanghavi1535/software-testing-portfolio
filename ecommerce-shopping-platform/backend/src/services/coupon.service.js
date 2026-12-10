const Coupon = require('../models/Coupon');
const ApiError = require('../utils/ApiError');

const round = (n) => Math.round(n * 100) / 100;

const calcDiscount = (c, subtotal) => {
  let d = c.type === 'percentage' ? (subtotal * c.value) / 100 : c.value;
  if (c.type === 'percentage' && c.maxDiscount != null) d = Math.min(d, c.maxDiscount);
  return round(Math.min(d, subtotal));
};

const check = (c, userId, subtotal) => {
  const now = new Date();
  if (!c || !c.isActive) throw new ApiError(400, 'Invalid coupon code');
  if (c.startsAt && c.startsAt > now) throw new ApiError(400, 'Coupon is not active yet');
  if (c.expiresAt && c.expiresAt < now) throw new ApiError(400, 'Coupon has expired');
  if (c.usageLimit != null && c.usedCount >= c.usageLimit) {
    throw new ApiError(400, 'Coupon usage limit reached');
  }
  if (c.oncePerUser && c.usedBy.some((id) => String(id) === String(userId))) {
    throw new ApiError(400, 'You have already used this coupon');
  }
  if (subtotal < c.minOrderAmount) {
    throw new ApiError(400, `Minimum order amount for this coupon is ${c.minOrderAmount}`);
  }
};

// Used by the validate endpoint and by checkout (Phase 6)
exports.validate = async (code, userId, subtotal) => {
  const coupon = await Coupon.findOne({ code: code.toUpperCase().trim() });
  check(coupon, userId, subtotal);
  return { coupon, discount: calcDiscount(coupon, subtotal) };
};

// Atomically marks a coupon as used (call when an order is placed)
exports.redeem = async (couponId, userId) => {
  const coupon = await Coupon.findOneAndUpdate(
    {
      _id: couponId,
      isActive: true,
      $and: [
        { $or: [{ usageLimit: null }, { $expr: { $lt: ['$usedCount', '$usageLimit'] } }] },
        { $or: [{ oncePerUser: false }, { usedBy: { $ne: userId } }] },
      ],
    },
    { $inc: { usedCount: 1 }, $addToSet: { usedBy: userId } },
    { new: true }
  );
  if (!coupon) throw new ApiError(400, 'Coupon is no longer available');
  return coupon;
};

// Undo a redemption (order cancelled or refunded)
exports.release = (couponId, userId) =>
  Coupon.findByIdAndUpdate(couponId, { $inc: { usedCount: -1 }, $pull: { usedBy: userId } });

exports.list = () => Coupon.find().sort('-createdAt');

exports.create = (data) => Coupon.create(data);

exports.update = async (id, data) => {
  const c = await Coupon.findById(id);
  if (!c) throw new ApiError(404, 'Coupon not found');
  c.set(data);
  return c.save();
};

exports.remove = async (id) => {
  const c = await Coupon.findById(id);
  if (!c) throw new ApiError(404, 'Coupon not found');
  await c.deleteOne();
};