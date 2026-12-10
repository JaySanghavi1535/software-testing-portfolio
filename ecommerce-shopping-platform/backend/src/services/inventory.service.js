const Product = require('../models/Product');
const InventoryLog = require('../models/InventoryLog');
const ApiError = require('../utils/ApiError');

// Atomic stock change. For variant products pass variantId (product.stock is kept in sync).
// Negative changes fail if stock would drop below 0.
const adjust = async (productId, change, reason, opts = {}) => {
  const { variantId, reference, note, userId } = opts;
  const filter = { _id: productId };
  const update = { $inc: { stock: change } };

  if (variantId) {
    filter.variants = {
      $elemMatch: { _id: variantId, ...(change < 0 && { stock: { $gte: -change } }) },
    };
    update.$inc['variants.$.stock'] = change;
  } else {
    filter['variants.0'] = { $exists: false };
    if (change < 0) filter.stock = { $gte: -change };
  }

  const product = await Product.findOneAndUpdate(filter, update, { new: true });
  if (!product) {
    const p = await Product.findById(productId).select('variants stock');
    if (!p) throw new ApiError(404, 'Product not found');
    if (variantId) {
      if (!p.variants.id(variantId)) throw new ApiError(404, 'Variant not found');
      throw new ApiError(400, 'Insufficient stock');
    }
    if (p.variants.length) throw new ApiError(400, 'This product has variants. variantId is required');
    throw new ApiError(400, 'Insufficient stock');
  }

  const variant = variantId ? product.variants.id(variantId) : null;
  await InventoryLog.create({
    product: productId,
    variant: variantId,
    sku: variant ? variant.sku : product.sku,
    change,
    stockAfter: variant ? variant.stock : product.stock,
    reason,
    reference,
    note,
    performedBy: userId,
  });
  return product;
};
exports.adjust = adjust;

// items = [{ product, variant?, quantity }]. Rolls back on failure.
exports.deductMany = async (items, reference, userId) => {
  const done = [];
  try {
    for (const i of items) {
      await adjust(i.product, -i.quantity, 'order', { variantId: i.variant, reference, userId });
      done.push(i);
    }
  } catch (err) {
    for (const i of done) {
      await adjust(i.product, i.quantity, 'cancellation', {
        variantId: i.variant,
        reference,
        note: 'rollback',
        userId,
      });
    }
    throw err;
  }
};

// reason = 'cancellation' | 'refund'
exports.restoreMany = async (items, reason, reference, userId) => {
  for (const i of items) {
    await adjust(i.product, i.quantity, reason, { variantId: i.variant, reference, userId });
  }
};

exports.lowStock = (threshold) =>
  Product.find({
    isActive: true,
    $or: [
      { 'variants.0': { $exists: false }, stock: { $lte: threshold } },
      { variants: { $elemMatch: { stock: { $lte: threshold } } } },
    ],
  })
    .select('name brand sku stock variants')
    .sort('stock');

exports.logs = (productId) =>
  InventoryLog.find({ product: productId })
    .sort('-createdAt')
    .limit(50)
    .populate('performedBy', 'name email');