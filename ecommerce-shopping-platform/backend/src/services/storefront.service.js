const mongoose = require('mongoose');
const Product = require('../models/Product');
const Category = require('../models/Category');
const ApiError = require('../utils/ApiError');

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const exact = (list) => list.map((s) => new RegExp(`^${esc(s)}$`, 'i'));
const oid = (id) => new mongoose.Types.ObjectId(id);

const SORTS = {
  newest: { createdAt: -1 },
  price_asc: { finalPrice: 1 },
  price_desc: { finalPrice: -1 },
  name: { name: 1 },
  discount: { discountPercent: -1 },
  rating: { ratingAverage: -1, ratingCount: -1 },
};

const addPricing = {
  $addFields: {
    finalPrice: { $ifNull: ['$discountPrice', '$price'] },
    discountPercent: {
      $cond: [
        { $gt: ['$price', 0] },
        {
          $round: [
            { $multiply: [{ $divide: [{ $subtract: ['$price', { $ifNull: ['$discountPrice', '$price'] }] }, '$price'] }, 100] },
            0,
          ],
        },
        0,
      ],
    },
  },
};

// skip = filter groups to ignore (used for sidebar counts)
const buildPipeline = (q, skip = []) => {
  const ex = new Set(skip);
  const base = { isActive: true };
  if (q.q) {
    const r = new RegExp(esc(q.q), 'i');
    base.$or = [
      { name: r }, { brand: r }, { description: r },
      { shortDescription: r }, { sku: r }, { 'variants.sku': r },
    ];
  }
  if (q.category && !ex.has('category')) base.category = { $in: q.category.map(oid) };
  if (q.brand && !ex.has('brand')) base.brand = { $in: exact(q.brand) };
  if (q.minRating && !ex.has('rating')) base.ratingAverage = { $gte: q.minRating };

  const variant = {};
  if (q.color && !ex.has('color')) variant.color = { $in: exact(q.color) };
  if (q.size && !ex.has('size')) variant.size = { $in: exact(q.size) };
  if (Object.keys(variant).length) base.variants = { $elemMatch: variant };
  if (q.inStock) base.stock = { $gt: 0 };

  const post = {};
  if (!ex.has('price')) {
    const price = {};
    if (q.minPrice !== undefined) price.$gte = q.minPrice;
    if (q.maxPrice !== undefined) price.$lte = q.maxPrice;
    if (Object.keys(price).length) post.finalPrice = price;
  }
  if (q.minDiscount && !ex.has('discount')) post.discountPercent = { $gte: q.minDiscount };

  return [{ $match: base }, addPricing, ...(Object.keys(post).length ? [{ $match: post }] : [])];
};

// Loads full documents for aggregate rows and keeps the aggregate order
const hydrate = async (rows) => {
  const docs = await Product.find({ _id: { $in: rows.map((r) => r._id) } })
    .populate('category', 'name slug')
    .lean();
  const byId = new Map(docs.map((d) => [String(d._id), d]));
  return rows
    .filter((r) => byId.has(String(r._id)))
    .map((r) => {
      const { __v, ...doc } = byId.get(String(r._id));
      return { ...doc, finalPrice: r.finalPrice, discountPercent: r.discountPercent };
    });
};

const PICK = { $project: { finalPrice: 1, discountPercent: 1 } };

exports.list = async (q) => {
  const [res] = await Product.aggregate([
    ...buildPipeline(q),
    { $sort: { ...SORTS[q.sort], _id: 1 } },
    {
      $facet: {
        rows: [{ $skip: (q.page - 1) * q.limit }, { $limit: q.limit }, PICK],
        total: [{ $count: 'n' }],
      },
    },
  ]);
  const total = res.total.length ? res.total[0].n : 0;
  return {
    items: await hydrate(res.rows),
    pagination: { page: q.page, limit: q.limit, total, pages: Math.ceil(total / q.limit) },
  };
};

const BUCKETS = [10, 20, 30, 40, 50];

exports.facets = async (q) => {
  const run = (skip, ...stages) => Product.aggregate([...buildPipeline(q, skip), ...stages]);
  const byValue = (field) => [
    { $unwind: '$variants' },
    { $match: { [`variants.${field}`]: { $nin: [null, ''] } } },
    { $group: { _id: `$variants.${field}`, products: { $addToSet: '$_id' } } },
  ];

  const [cats, brands, colors, sizes, price, disc] = await Promise.all([
    run(['category'], { $group: { _id: '$category', count: { $sum: 1 } } }),
    run(['brand'], { $match: { brand: { $nin: [null, ''] } } }, { $group: { _id: '$brand', count: { $sum: 1 } } }),
    run(['color'], ...byValue('color')),
    run(['size'], ...byValue('size')),
    run(['price'], { $group: { _id: null, min: { $min: '$finalPrice' }, max: { $max: '$finalPrice' } } }),
    run(
      ['discount'],
      {
        $group: {
          _id: null,
          ...Object.fromEntries(BUCKETS.map((n) => [`d${n}`, { $sum: { $cond: [{ $gte: ['$discountPercent', n] }, 1, 0] } }])),
        },
      }
    ),
  ]);

  const catDocs = await Category.find({ _id: { $in: cats.map((c) => c._id) }, isActive: true })
    .select('name slug')
    .lean();
  const byCount = (a, b) => b.count - a.count || String(a.name).localeCompare(String(b.name));

  const [rate] = await run(['rating'], {
    $group: {
      _id: null,
      ...Object.fromEntries([4, 3, 2, 1].map((n) => [`r${n}`, { $sum: { $cond: [{ $gte: ['$ratingAverage', n] }, 1, 0] } }])),
    },
  });

  return {
    categories: catDocs
      .map((c) => ({ _id: c._id, name: c.name, slug: c.slug, count: cats.find((x) => String(x._id) === String(c._id)).count }))
      .sort(byCount),
    brands: brands.map((b) => ({ name: b._id, count: b.count })).sort(byCount),
    colors: colors.map((c) => ({ name: c._id, count: c.products.length })).sort(byCount),
    sizes: sizes
      .map((s) => ({ name: s._id, count: s.products.length }))
      .sort((a, b) => String(a.name).localeCompare(String(b.name), undefined, { numeric: true })),
    priceRange: { min: price.length ? price[0].min : 0, max: price.length ? price[0].max : 0 },
    discounts: BUCKETS.map((n) => ({ minDiscount: n, count: disc.length ? disc[0][`d${n}`] : 0 })),
    ratings: [4, 3, 2, 1].map((n) => ({ minRating: n, count: rate ? rate[`r${n}`] : 0 })),
  };
};

exports.featured = async ({ limit }) => {
  const rows = await Product.aggregate([
    { $match: { isActive: true, isFeatured: true } },
    addPricing,
    { $sort: { createdAt: -1, _id: 1 } },
    { $limit: limit },
    PICK,
  ]);
  return hydrate(rows);
};

exports.deals = async ({ minDiscount, limit }) => {
  const rows = await Product.aggregate([
    { $match: { isActive: true } },
    addPricing,
    { $match: { discountPercent: { $gte: minDiscount } } },
    { $sort: { discountPercent: -1, _id: 1 } },
    { $limit: limit },
    PICK,
  ]);
  return hydrate(rows);
};

exports.suggestions = async ({ q, limit }) => {
  const word = new RegExp(`(^|\\s)${esc(q)}`, 'i');
  const [products, brands, categories] = await Promise.all([
    Product.find({ isActive: true, name: word }).select('name slug images').limit(limit).lean(),
    Product.distinct('brand', { isActive: true, brand: word }),
    Category.find({ isActive: true, name: word }).select('name slug').limit(3).lean(),
  ]);
  return {
    products: products.map((p) => ({ _id: p._id, name: p.name, slug: p.slug, image: p.images && p.images[0] })),
    brands: brands.slice(0, 3),
    categories,
  };
};

// Same category first from the same brand, then the rest of the category
exports.related = async (id, limit) => {
  const p = await Product.findOne({ _id: id, isActive: true });
  if (!p) throw new ApiError(404, 'Product not found');

  const base = { isActive: true, category: p.category };
  const find = (extra, n) =>
    Product.find({ ...base, ...extra }).sort('-createdAt').limit(n).populate('category', 'name slug');

  let items = p.brand ? await find({ _id: { $ne: p._id }, brand: p.brand }, limit) : [];
  if (items.length < limit) {
    const skip = [p._id, ...items.map((i) => i._id)];
    items = items.concat(await find({ _id: { $nin: skip } }, limit - items.length));
  }
  return items;
};