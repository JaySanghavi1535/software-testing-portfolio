const mongoose = require('mongoose');
const Review = require('../models/Review');
const Product = require('../models/Product');
const Order = require('../models/Order');
const ApiError = require('../utils/ApiError');

const oid = (id) => new mongoose.Types.ObjectId(String(id));
const SORTS = {
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  highest: { rating: -1, createdAt: -1 },
  lowest: { rating: 1, createdAt: -1 },
};
const paginate = (page, limit, total) => ({ page, limit, total, pages: Math.ceil(total / limit) });

const summary = async (productId) => {
  const rows = await Review.aggregate([
    { $match: { product: oid(productId), status: 'visible' } },
    { $group: { _id: '$rating', count: { $sum: 1 } } },
  ]);
  const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  let count = 0;
  let sum = 0;
  rows.forEach((r) => {
    distribution[r._id] = r.count;
    count += r.count;
    sum += r._id * r.count;
  });
  return { average: count ? Math.round((sum / count) * 10) / 10 : 0, count, distribution };
};

// Keeps the rating stored on the product in sync with its visible reviews
const recompute = async (productId) => {
  const s = await summary(productId);
  await Product.updateOne({ _id: productId }, { ratingAverage: s.average, ratingCount: s.count });
};
exports.recompute = recompute;

exports.listForProduct = async (productId, { rating, verified, sort, page, limit }) => {
  if (!(await Product.exists({ _id: productId, isActive: true }))) {
    throw new ApiError(404, 'Product not found');
  }
  const filter = { product: productId, status: 'visible' };
  if (rating) filter.rating = rating;
  if (verified) filter.verifiedPurchase = true;

  const [items, total, sum] = await Promise.all([
    Review.find(filter)
      .sort({ ...SORTS[sort], _id: 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('user', 'name')
      .select('-status -moderationNote -__v'),
    Review.countDocuments(filter),
    summary(productId),
  ]);
  return { summary: sum, items, pagination: paginate(page, limit, total) };
};

exports.create = async (user, productId, { rating, title, comment }) => {
  if (!(await Product.exists({ _id: productId, isActive: true }))) {
    throw new ApiError(404, 'Product not found');
  }
  if (await Review.exists({ product: productId, user: user._id })) {
    throw new ApiError(409, 'You have already reviewed this product');
  }
  const verifiedPurchase = !!(await Order.exists({
    user: user._id,
    status: 'delivered',
    paymentStatus: { $ne: 'refunded' },
    'items.product': productId,
  }));
  const review = await Review.create({
    product: productId,
    user: user._id,
    rating,
    title,
    comment,
    verifiedPurchase,
  });
  await recompute(productId);
  return review.populate('user', 'name');
};

exports.update = async (id, user, data) => {
  const review = await Review.findOne({ _id: id, user: user._id });
  if (!review) throw new ApiError(404, 'Review not found');
  review.set(data);
  await review.save();
  await recompute(review.product);
  return review.populate('user', 'name');
};

exports.remove = async (id, user) => {
  const filter = { _id: id };
  if (user.role !== 'admin') filter.user = user._id;
  const review = await Review.findOne(filter);
  if (!review) throw new ApiError(404, 'Review not found');
  await review.deleteOne();
  await recompute(review.product);
};

exports.mine = async (userId, { page, limit }) => {
  const filter = { user: userId };
  const [items, total] = await Promise.all([
    Review.find(filter)
      .sort('-createdAt')
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('product', 'name slug images'),
    Review.countDocuments(filter),
  ]);
  return { items, pagination: paginate(page, limit, total) };
};

exports.adminList = async ({ status, rating, product, page, limit }) => {
  const filter = {};
  if (status) filter.status = status;
  if (rating) filter.rating = rating;
  if (product) filter.product = product;
  const [items, total] = await Promise.all([
    Review.find(filter)
      .sort('-createdAt')
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('product', 'name')
      .populate('user', 'name email'),
    Review.countDocuments(filter),
  ]);
  return { items, pagination: paginate(page, limit, total) };
};

exports.setStatus = async (id, { status, note }) => {
  const review = await Review.findById(id);
  if (!review) throw new ApiError(404, 'Review not found');
  review.status = status;
  review.moderationNote = status === 'hidden' ? note : undefined;
  await review.save();
  await recompute(review.product);
  return review;
};