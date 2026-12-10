const cartService = require('../services/cart.service');
const wishlistService = require('../services/wishlist.service');
const asyncHandler = require('../utils/asyncHandler');

const uid = (req) => req.user._id;

exports.getCart = asyncHandler(async (req, res) => {
  res.json({ success: true, data: await cartService.getCart(uid(req)) });
});
exports.addItem = asyncHandler(async (req, res) => {
  res.status(201).json({ success: true, data: await cartService.addItem(uid(req), req.body) });
});
exports.updateItem = asyncHandler(async (req, res) => {
  const data = await cartService.updateItem(
    uid(req), req.params.productId, req.query.variantId, req.body.quantity
  );
  res.json({ success: true, data });
});
exports.removeItem = asyncHandler(async (req, res) => {
  const data = await cartService.removeItem(uid(req), req.params.productId, req.query.variantId);
  res.json({ success: true, data });
});

exports.clearCart = asyncHandler(async (req, res) => {
  await cartService.clear(uid(req));
  res.json({ success: true, message: 'Cart cleared' });
});

exports.getWishlist = asyncHandler(async (req, res) => {
  res.json({ success: true, data: await wishlistService.get(uid(req)) });
});
exports.addWishlist = asyncHandler(async (req, res) => {
  res.status(201).json({ success: true, data: await wishlistService.add(uid(req), req.params.productId) });
});
exports.removeWishlist = asyncHandler(async (req, res) => {
  res.json({ success: true, data: await wishlistService.remove(uid(req), req.params.productId) });
});
exports.moveToCart = asyncHandler(async (req, res) => {
  res.json({ success: true, data: await wishlistService.moveToCart(uid(req), req.params.productId) });
});