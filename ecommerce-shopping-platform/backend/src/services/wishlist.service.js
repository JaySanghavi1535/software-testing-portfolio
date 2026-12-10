const Wishlist = require('../models/Wishlist');
const Product = require('../models/Product');
const ApiError = require('../utils/ApiError');
const cartService = require('./cart.service');

exports.get = async (userId) => {
  const wl = await Wishlist.findOne({ user: userId }).populate({
    path: 'products',
    match: { isActive: true },
    select: 'name slug price discountPrice images stock',
  });
  return wl ? wl.products : [];
};

exports.add = async (userId, productId) => {
  if (!(await Product.exists({ _id: productId, isActive: true }))) {
    throw new ApiError(404, 'Product not found');
  }
  await Wishlist.findOneAndUpdate(
    { user: userId },
    { $addToSet: { products: productId } },
    { upsert: true }
  );
  return exports.get(userId);
};

exports.remove = async (userId, productId) => {
  await Wishlist.findOneAndUpdate({ user: userId }, { $pull: { products: productId } });
  return exports.get(userId);
};

exports.moveToCart = async (userId, productId) => {
  const wl = await Wishlist.findOne({ user: userId });
  if (!wl || !wl.products.some((p) => String(p) === productId)) {
    throw new ApiError(404, 'Product not in wishlist');
  }
  const cart = await cartService.addItem(userId, { productId, quantity: 1 });
  await exports.remove(userId, productId);
  return cart;
};