const XLSX = require('xlsx');
const Product = require('../models/Product');
const Category = require('../models/Category');
const InventoryLog = require('../models/InventoryLog');
const productService = require('./product.service');
const v = require('../validators/bulk.validator');
const ApiError = require('../utils/ApiError');

const MAX_ROWS = 1000;
const COLUMNS = [
  'name', 'shortDescription', 'description', 'price', 'discountPrice', 'category', 'brand', 'sku',
  'stock', 'images', 'variantSku', 'color', 'size', 'variantPrice', 'variantDiscountPrice',
  'variantStock', 'variantImages',
];
const REQUIRED = ['name', 'description', 'price', 'category'];

const norm = (h) => String(h).toLowerCase().replace(/[^a-z]/g, '');
const HEADER_MAP = Object.fromEntries(COLUMNS.map((c) => [norm(c), c]));
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const str = (x) => (x === undefined || x === null || x === '' ? undefined : String(x).trim());
const list = (x) => {
  const s = str(x);
  return s ? s.split(/[,|\n]+/).map((t) => t.trim()).filter(Boolean) : undefined;
};
const hasVariant = (r) => r.variantSku || r.color || r.size;

const errMessage = (err) => {
  if (err.code === 11000) {
    return `Duplicate value for ${Object.keys(err.keyValue || {}).join(', ') || 'a unique field'}`;
  }
  if (err.name === 'ValidationError') return Object.values(err.errors).map((e) => e.message).join('; ');
  return err.message;
};

const readRows = (buffer) => {
  let wb;
  try {
    wb = XLSX.read(buffer, { type: 'buffer' });
  } catch (e) {
    throw new ApiError(400, 'Could not read the file. Upload a valid .xlsx or .csv');
  }
  const sheet = wb.Sheets[wb.SheetNames[0]];
  const raw = sheet ? XLSX.utils.sheet_to_json(sheet, { defval: '' }) : [];
  if (!raw.length) throw new ApiError(400, 'The file has no data rows');
  if (raw.length > MAX_ROWS) throw new ApiError(400, `Too many rows (max ${MAX_ROWS} per upload)`);

  const headers = new Set(Object.keys(raw[0]).map((h) => HEADER_MAP[norm(h)]));
  const missing = REQUIRED.filter((c) => !headers.has(c));
  if (missing.length) throw new ApiError(400, 'Missing required column(s)', missing);

  return raw
    .map((r, i) => {
      const row = { _row: i + 2 }; // row 1 is the header
      for (const [k, val] of Object.entries(r)) {
        const key = HEADER_MAP[norm(k)];
        const t = typeof val === 'string' ? val.trim() : val;
        if (key && t !== '' && t !== null) row[key] = t;
      }
      return row;
    })
    .filter((r) => Object.keys(r).length > 1);
};

// Rows with the same name belong to one product
const groupRows = (rows) => {
  const map = new Map();
  const errors = [];
  for (const r of rows) {
    if (!r.name) {
      errors.push({ row: r._row, product: null, message: 'name is required' });
      continue;
    }
    const key = String(r.name).toLowerCase();
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(r);
  }
  return { groups: [...map.values()], errors };
};

const build = (rows) => {
  const f = rows[0];
  const variantRows = rows.filter(hasVariant);
  const p = {
    name: str(f.name),
    shortDescription: str(f.shortDescription),
    description: str(f.description),
    price: f.price,
    discountPrice: f.discountPrice,
    category: str(f.category),
    brand: str(f.brand),
    sku: str(f.sku),
    images: list(f.images),
    stock: f.stock,
  };
  if (variantRows.length) {
    p.variants = variantRows.map((r) => ({
      sku: str(r.variantSku),
      color: str(r.color),
      size: str(r.size),
      price: r.variantPrice,
      discountPrice: r.variantDiscountPrice,
      stock: r.variantStock,
      images: list(r.variantImages),
    }));
  }
  return { p, variantRows };
};

const structureError = (rows, variantRows) => {
  if (variantRows.length && variantRows.length !== rows.length) {
    return {
      row: rows.find((r) => !hasVariant(r))._row,
      message: 'Mixed rows: when a product has variants every row needs a variantSku and a color or size',
    };
  }
  if (!variantRows.length && rows.length > 1) {
    return { row: rows[1]._row, message: 'Duplicate product name. Use the variant columns for variants' };
  }
  return null;
};

const logStock = (entries, userId) =>
  entries.length
    ? InventoryLog.insertMany(
        entries.map((e) => ({
          ...e,
          reason: 'restock',
          note: 'Initial stock (bulk upload)',
          performedBy: userId,
        }))
      )
    : null;

const logInitialStock = (product, userId) => {
  const entries = product.variants.length
    ? product.variants
        .filter((x) => x.stock > 0)
        .map((x) => ({ product: product._id, variant: x._id, sku: x.sku, change: x.stock, stockAfter: x.stock }))
    : product.stock > 0
    ? [{ product: product._id, sku: product.sku, change: product.stock, stockAfter: product.stock }]
    : [];
  return logStock(entries, userId);
};

// Updates an existing product. Stock of existing products is never changed here.
const applyUpdate = async (existing, data, userId) => {
  for (const k of ['shortDescription', 'description', 'price', 'discountPrice', 'brand', 'images', 'sku']) {
    if (data[k] !== undefined) existing[k] = data[k];
  }
  existing.category = data.category;

  const added = [];
  if (data.variants) {
    if (!existing.variants.length) {
      throw new ApiError(400, 'Existing product has no variants and cannot be converted by bulk upload');
    }
    for (const nv of data.variants) {
      const cur = existing.variants.find((x) => x.sku === nv.sku);
      if (cur) {
        for (const k of ['color', 'size', 'price', 'discountPrice', 'images']) {
          if (nv[k] !== undefined) cur[k] = nv[k];
        }
      } else {
        productService.checkVariant(nv, existing.price);
        existing.variants.push(nv);
        added.push(nv.sku);
      }
    }
    productService.assertUnique(existing.variants);
  }
  existing.variants.forEach((x) => productService.checkVariant(x, existing.price));
  await existing.save();

  const entries = existing.variants
    .filter((x) => added.includes(x.sku) && x.stock > 0)
    .map((x) => ({ product: existing._id, variant: x._id, sku: x.sku, change: x.stock, stockAfter: x.stock }));
  await logStock(entries, userId);
};

exports.importProducts = async (buffer, { updateExisting, createCategories }, userId) => {
  const rows = readRows(buffer);
  const { groups, errors } = groupRows(rows);
  const summary = {
    rowsRead: rows.length,
    productsFound: groups.length,
    created: 0,
    updated: 0,
    skipped: 0,
    failed: errors.length,
    categoriesCreated: [],
  };
  const skipped = [];
  const fail = (name, items) => {
    summary.failed++;
    items.forEach((e) => errors.push({ row: e.row, product: name, message: e.message }));
  };

  const cats = new Map((await Category.find()).map((c) => [c.name.toLowerCase(), c]));

  for (const productRows of groups) {
    const { p, variantRows } = build(productRows);
    const first = productRows[0]._row;

    const sErr = structureError(productRows, variantRows);
    if (sErr) {
      fail(p.name, [sErr]);
      continue;
    }

    const { error, value } = v.row.validate(p, { abortEarly: false, stripUnknown: true });
    if (error) {
      fail(
        p.name,
        error.details.map((d) => {
          const m = /^variants\.(\d+)/.exec(d.path.join('.'));
          return { row: m ? variantRows[+m[1]]._row : first, message: d.message.replace(/"/g, '') };
        })
      );
      continue;
    }

    try {
      const key = value.category.toLowerCase();
      let cat = cats.get(key);
      if (!cat) {
        if (!createCategories) throw new ApiError(400, `Category "${value.category}" does not exist`);
        cat = await Category.create({ name: value.category });
        cats.set(key, cat);
        summary.categoriesCreated.push(cat.name);
      }
      const data = { ...value, category: cat._id };

      let existing = value.sku ? await Product.findOne({ sku: value.sku }) : null;
      if (!existing) {
        existing = await Product.findOne({ name: new RegExp(`^${escapeRegex(value.name)}$`, 'i') });
      }

      if (existing) {
        if (!updateExisting) {
          summary.skipped++;
          skipped.push({
            row: first,
            product: value.name,
            reason: 'Already exists (matched by SKU or name). Use updateExisting=true to update',
          });
          continue;
        }
        await applyUpdate(existing, data, userId);
        summary.updated++;
        continue;
      }

      const product = await productService.create(data);
      await logInitialStock(product, userId);
      summary.created++;
    } catch (err) {
      fail(value.name, [{ row: first, message: errMessage(err) }]);
    }
  }

  errors.sort((a, b) => a.row - b.row);
  return { summary, errors, skipped };
};

const INSTRUCTIONS = [
  'Required columns: name, description, price, category',
  'One row per product. For variants use one row per variant with the same name.',
  'Only the first row of a product is used for product fields (description, price, category and so on).',
  'Variant rows need variantSku and a color or size. Leave stock blank on variant products and use variantStock.',
  'images and variantImages: separate several URLs with a comma.',
  'Existing products (same SKU or name) are skipped unless updateExisting=true. Their stock is never changed here.',
  'Limits: 1000 rows and 5 MB per file.',
];

exports.template = () => {
  const rows = [
    {
      name: 'Sample Desk Lamp', shortDescription: 'LED lamp with dimmer',
      description: 'Adjustable LED desk lamp with three brightness levels', price: 29.99, discountPrice: 24.99,
      category: 'Home & Kitchen', brand: 'Acme', sku: 'LAMP-001', stock: 40,
      images: 'https://picsum.photos/seed/lamp/600/600',
    },
    {
      name: 'Sample Hoodie', shortDescription: 'Soft fleece hoodie',
      description: 'Warm fleece hoodie for everyday wear', price: 49.99, category: 'Fashion', brand: 'Acme',
      sku: 'HOOD-001', variantSku: 'HOOD-BLK-M', color: 'Black', size: 'M', variantStock: 20,
    },
    { name: 'Sample Hoodie', variantSku: 'HOOD-BLK-L', color: 'Black', size: 'L', variantStock: 15, variantPrice: 52.99 },
  ];
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(rows, { header: COLUMNS });
  ws['!cols'] = COLUMNS.map((c) => ({ wch: Math.max(c.length + 2, 16) }));
  XLSX.utils.book_append_sheet(wb, ws, 'Products');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(INSTRUCTIONS.map((l) => [l])), 'Instructions');
  return XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
};

exports.COLUMNS = COLUMNS;