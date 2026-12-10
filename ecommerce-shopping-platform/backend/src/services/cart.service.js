const Cart = require('../models/Cart');
const Product = require('../models/Product');
const ApiError = require('../utils/ApiError');
const { unitPrice } = require('../utils/pricing');

const round = (n) => Math.round(n * 100) / 100;

const sameLine = (i, productId, variantId) =>
  String(i.product) === String(productId) && String(i.variant || '') === String(variantId || '');

const resolve = async (productId, variantId) => {
  const product = await Product.findOne({ _id: productId, isActive: true });
  if (!product) throw new ApiError(404, 'Product not found');
  let variant = null;
  if (product.variants.length) {
    if (!variantId) throw new ApiError(400, 'This product has variants. variantId is required');
    variant = product.variants.id(variantId);
    if (!variant) throw new ApiError(404, 'Variant not found');
  } else if (variantId) {
    throw new ApiError(400, 'This product has no variants');
  }
  return { product, variant, stock: variant ? variant.stock : product.stock };
};

const getOrCreate = async (userId) =>
  (await Cart.findOne({ user: userId })) || Cart.create({ user: userId, items: [] });

const assertStock = (name, stock, qty) => {
  if (qty > stock) throw new ApiError(400, `Only ${stock} unit(s) of "${name}" in stock`);
};

exports.getCart = async (userId) => {
  const cart = await Cart.findOne({ user: userId }).populate(
    'items.product',
    'name slug price discountPrice images stock isActive variants'
  );
  const items = [];
  for (const i of cart ? cart.items : []) {
    const p = i.product;
    if (!p || !p.isActive) continue;
    const v = i.variant ? p.variants.id(i.variant) : null;
    // Skip lines whose variant was deleted, or whose product now requires a variant
    if ((i.variant && !v) || (!i.variant && p.variants.length)) continue;
    const price = unitPrice(p, v);
    const stock = v ? v.stock : p.stock;
    items.push({
      product: {
        _id: p._id,
        name: p.name,
        slug: p.slug,
        images: v && v.images.length ? v.images : p.images,
        stock,
      },
      ...(v && { variant: { _id: v._id, sku: v.sku, color: v.color, size: v.size } }),
      quantity: i.quantity,
      unitPrice: price,
      lineTotal: round(price * i.quantity),
      inStock: stock >= i.quantity,
    });
  }
  return {
    items,
    totalItems: items.reduce((s, i) => s + i.quantity, 0),
    subtotal: round(items.reduce((s, i) => s + i.lineTotal, 0)),
  };
};

exports.addItem = async (userId, { productId, variantId, quantity }) => {
  const { product, stock } = await resolve(productId, variantId);
  const cart = await getOrCreate(userId);
  const existing = cart.items.find((i) => sameLine(i, productId, variantId));
  const newQty = (existing ? existing.quantity : 0) + quantity;
  assertStock(product.name, stock, newQty);
  if (existing) existing.quantity = newQty;
  else cart.items.push({ product: productId, variant: variantId, quantity });
  await cart.save();
  return exports.getCart(userId);
};

exports.updateItem = async (userId, productId, variantId, quantity) => {
  const cart = await getOrCreate(userId);
  const item = cart.items.find((i) => sameLine(i, productId, variantId));
  if (!item) throw new ApiError(404, 'Item not in cart');
  const { product, stock } = await resolve(productId, variantId);
  assertStock(product.name, stock, quantity);
  item.quantity = quantity;
  await cart.save();
  return exports.getCart(userId);
};

exports.removeItem = async (userId, productId, variantId) => {
  const cart = await getOrCreate(userId);
  cart.items = cart.items.filter((i) => !sameLine(i, productId, variantId));
  await cart.save();
  return exports.getCart(userId);
};

exports.clear = async (userId) => {
  await Cart.findOneAndUpdate({ user: userId }, { items: [] });
};