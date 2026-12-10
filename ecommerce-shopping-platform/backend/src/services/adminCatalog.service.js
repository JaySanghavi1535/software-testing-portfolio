const Product = require('../models/Product');
const Category = require('../models/Category');
const settingsService = require('./settings.service');
const ApiError = require('../utils/ApiError');

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const SORTS = {
  newest: { createdAt: -1 },
  name: { name: 1 },
  price_asc: { price: 1 },
  price_desc: { price: -1 },
  stock_asc: { stock: 1 },
  stock_desc: { stock: -1 },
};

exports.listProducts = async (q) => {
  const filter = {};
  if (q.status !== 'all') filter.isActive = q.status === 'active';
  if (q.q) {
    const r = new RegExp(esc(q.q), 'i');
    filter.$or = [{ name: r }, { brand: r }, { sku: r }, { 'variants.sku': r }];
  }
  if (q.category) filter.category = q.category;
  if (q.featured !== undefined) filter.isFeatured = q.featured;
  if (q.stock) {
    const { lowStockThreshold: t } = await settingsService.get();
    filter.stock = q.stock === 'out' ? 0 : q.stock === 'low' ? { $gt: 0, $lte: t } : { $gt: t };
  }

  const [items, total] = await Promise.all([
    Product.find(filter)
      .sort({ ...SORTS[q.sort], _id: 1 })
      .skip((q.page - 1) * q.limit)
      .limit(q.limit)
      .populate('category', 'name slug'),
    Product.countDocuments(filter),
  ]);
  return { items, pagination: { page: q.page, limit: q.limit, total, pages: Math.ceil(total / q.limit) } };
};

exports.getProduct = async (id) => {
  const p = await Product.findById(id).populate('category', 'name slug');
  if (!p) throw new ApiError(404, 'Product not found');
  return p;
};

exports.listCategories = async ({ status, q }) => {
  const filter = {};
  if (status !== 'all') filter.isActive = status === 'active';
  if (q) filter.name = new RegExp(esc(q), 'i');

  const [cats, counts] = await Promise.all([
    Category.find(filter).sort('name').lean(),
    Product.aggregate([
      {
        $group: {
          _id: '$category',
          total: { $sum: 1 },
          active: { $sum: { $cond: ['$isActive', 1, 0] } },
        },
      },
    ]),
  ]);
  const byId = new Map(counts.map((c) => [String(c._id), c]));
  return cats.map(({ __v, ...c }) => {
    const n = byId.get(String(c._id));
    return { ...c, productCount: n ? n.total : 0, activeProductCount: n ? n.active : 0 };
  });
};

exports.bulkUpdate = async ({ ids, isActive, isFeatured }) => {
  const unique = [...new Set(ids)];
  const set = {};
  if (isActive !== undefined) set.isActive = isActive;
  if (isFeatured !== undefined) set.isFeatured = isFeatured;

  const found = new Set((await Product.find({ _id: { $in: unique } }).select('_id')).map((p) => String(p._id)));
  const r = await Product.updateMany({ _id: { $in: unique } }, { $set: set });
  return {
    requested: unique.length,
    matched: r.matchedCount,
    modified: r.modifiedCount,
    notFound: unique.filter((id) => !found.has(id)),
  };
};