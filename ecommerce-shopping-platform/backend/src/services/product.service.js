
const Product = require('../models/Product');
const Category = require('../models/Category');
const ApiError = require('../utils/ApiError');

exports.getById = async (id) => {
  const p = await Product.findOne({ _id: id, isActive: true }).populate('category', 'name slug');
  if (!p) throw new ApiError(404, 'Product not found');
  return p;
};

const assertCategory = async (id) => {
  if (!(await Category.exists({ _id: id }))) throw new ApiError(400, 'Category does not exist');
};

const checkVariant = (v, basePrice) => {
  const base = v.price != null ? v.price : basePrice;
  if (v.discountPrice != null && v.discountPrice > base) {
    throw new ApiError(400, `Variant ${v.sku}: discountPrice cannot exceed price`);
  }
};

const assertUnique = (variants) => {
  const skus = new Set();
  const combos = new Set();

  for (const v of variants) {
    const s = String(v.sku).toUpperCase();
    const c = `${(v.color || '').toLowerCase()}|${(v.size || '').toLowerCase()}`;

    if (skus.has(s)) throw new ApiError(409, `Duplicate SKU: ${s}`);
    if (combos.has(c)) {
      throw new ApiError(409, `Duplicate variant: ${v.color || '-'} / ${v.size || '-'}`);
    }

    skus.add(s);
    combos.add(c);
  }
};

exports.create = async (data) => {
  await assertCategory(data.category);

  if (data.variants) {
    data.variants.forEach((v) => checkVariant(v, data.price));
    assertUnique(data.variants);
  }

  return Product.create(data);
};

exports.update = async (id, data) => {
  const p = await Product.findById(id);
  if (!p) throw new ApiError(404, 'Product not found');

  if (data.stock !== undefined && p.variants.length) {
    throw new ApiError(400, 'This product has variants. Change stock per variant via PATCH /inventory/{productId}');
  }

  if (data.category) await assertCategory(data.category);

  p.set(data);
  return p.save();
};

exports.remove = async (id) => {
  const p = await Product.findByIdAndUpdate(id, { isActive: false }, { new: true });
  if (!p) throw new ApiError(404, 'Product not found');
};

exports.addVariant = async (id, data) => {
  const p = await Product.findById(id);
  if (!p) throw new ApiError(404, 'Product not found');

  checkVariant(data, p.price);
  assertUnique([...p.variants, data]);

  p.variants.push(data);
  await p.save(); // product.stock is recalculated from the variants
  return p;
};

exports.updateVariant = async (id, variantId, data) => {
  const p = await Product.findById(id);
  if (!p) throw new ApiError(404, 'Product not found');

  const v = p.variants.id(variantId);
  if (!v) throw new ApiError(404, 'Variant not found');

  v.set(data);
  checkVariant(v, p.price);
  assertUnique(p.variants);

  await p.save();
  return p;
};

exports.removeVariant = async (id, variantId) => {
  const p = await Product.findById(id);
  if (!p) throw new ApiError(404, 'Product not found');

  if (!p.variants.id(variantId)) throw new ApiError(404, 'Variant not found');

  p.variants.pull(variantId);
  if (!p.variants.length) p.stock = 0;

  await p.save();
};

exports.checkVariant = checkVariant;
exports.assertUnique = assertUnique;
