const XLSX = require('xlsx');
const Product = require('../models/Product');
const InventoryLog = require('../models/InventoryLog');
const inventoryService = require('./inventory.service');
const v = require('../validators/stock.validator');
const ApiError = require('../utils/ApiError');
const { toCsv } = require('../utils/csv');

const MAX_ROWS = 1000;
const COLS = { sku: 'sku', type: 'type', quantity: 'quantity', qty: 'quantity', note: 'note' };
const norm = (h) => String(h).toLowerCase().replace(/[^a-z]/g, '');

const readRows = (buffer) => {
  let wb;
  try {
    wb = XLSX.read(buffer, { type: 'buffer' });
  } catch (e) {
    throw new ApiError(400, 'Could not read the file. Upload a valid .csv or .xlsx');
  }
  const sheet = wb.Sheets[wb.SheetNames[0]];
  const raw = sheet ? XLSX.utils.sheet_to_json(sheet, { defval: '' }) : [];
  if (!raw.length) throw new ApiError(400, 'The file has no data rows');
  if (raw.length > MAX_ROWS) throw new ApiError(400, `Too many rows (max ${MAX_ROWS} per upload)`);

  const headers = new Set(Object.keys(raw[0]).map((h) => COLS[norm(h)]));
  const missing = ['sku', 'type', 'quantity'].filter((c) => !headers.has(c));
  if (missing.length) throw new ApiError(400, 'Missing required column(s)', missing);

  return raw
    .map((r, i) => {
      const row = { _row: i + 2 }; // row 1 is the header
      for (const [k, val] of Object.entries(r)) {
        const key = COLS[norm(k)];
        const t = typeof val === 'string' ? val.trim() : val;
        if (key && t !== '' && t !== null) row[key] = key === 'sku' || key === 'note' ? String(t) : t;
      }
      return row;
    })
    .filter((r) => Object.keys(r).length > 1);
};

exports.importStock = async (buffer, userId) => {
  const rows = readRows(buffer);
  const summary = { rowsRead: rows.length, applied: 0, failed: 0, totalIn: 0, totalOut: 0 };
  const applied = [];
  const errors = [];
  const fail = (row, sku, message) => {
    summary.failed++;
    errors.push({ row, sku: sku || null, message });
  };

  for (const r of rows) {
    const { _row, ...data } = r;
    const { error, value } = v.row.validate(data, { abortEarly: false, stripUnknown: true });
    if (error) {
      fail(_row, data.sku, error.details.map((d) => d.message.replace(/"/g, '')).join('; '));
      continue;
    }
    try {
      const product = await Product.findOne({
        $or: [{ 'variants.sku': value.sku }, { sku: value.sku }],
      }).select('name sku variants');
      if (!product) throw new ApiError(404, `No product or variant found with SKU ${value.sku}`);

      const variant = product.variants.find((x) => x.sku === value.sku);
      if (!variant && product.variants.length) {
        throw new ApiError(400, 'This SKU belongs to a product with variants. Use a variant SKU');
      }

      const isIn = value.type === 'in';
      const updated = await inventoryService.adjust(
        product._id,
        isIn ? value.quantity : -value.quantity,
        isIn ? 'restock' : 'adjustment',
        { variantId: variant && variant._id, note: value.note || 'Bulk stock upload', userId }
      );
      const stockAfter = variant ? updated.variants.id(variant._id).stock : updated.stock;
      summary.applied++;
      summary[isIn ? 'totalIn' : 'totalOut'] += value.quantity;
      applied.push({ row: _row, sku: value.sku, type: value.type, quantity: value.quantity, stockAfter });
    } catch (err) {
      fail(_row, value.sku, err.message);
    }
  }
  return { summary, applied, errors };
};

exports.template = () =>
  'sku,type,quantity,note\nSMP-001,in,50,Supplier delivery\nSMP-004-BLA-M,out,5,Damaged items\n';

exports.exportStock = async () => {
  const products = await Product.find()
    .select('name sku stock isActive variants category')
    .populate('category', 'name')
    .sort('name')
    .lean();
  const rows = [];
  for (const p of products) {
    const base = {
      product: p.name,
      category: p.category && p.category.name,
      productSku: p.sku,
      active: p.isActive ? 'yes' : 'no',
    };
    if (p.variants && p.variants.length) {
      p.variants.forEach((x) =>
        rows.push({ ...base, variantSku: x.sku, color: x.color, size: x.size, stock: x.stock })
      );
    } else {
      rows.push({ ...base, stock: p.stock });
    }
  }
  const cols = ['product', 'category', 'productSku', 'variantSku', 'color', 'size', 'stock', 'active'];
  return toCsv(cols, rows);
};

exports.exportMovements = async ({ from, to, sku, reason }) => {
  const filter = {};
  if (sku) filter.sku = sku;
  if (reason) filter.reason = reason;
  if (from || to) {
    filter.createdAt = {};
    if (from) filter.createdAt.$gte = from;
    if (to) {
      const end = new Date(to);
      // A date without a time (2026-11-26) includes that whole day
      if (!(end.getUTCHours() + end.getUTCMinutes() + end.getUTCSeconds() + end.getUTCMilliseconds())) {
        end.setUTCHours(23, 59, 59, 999);
      }
      filter.createdAt.$lte = end;
    }
  }
  const logs = await InventoryLog.find(filter)
    .sort('-createdAt')
    .limit(10000)
    .populate('product', 'name')
    .populate('performedBy', 'email')
    .lean();

  const rows = logs.map((l) => ({
    date: l.createdAt,
    product: l.product && l.product.name,
    sku: l.sku,
    type: l.change > 0 ? 'in' : 'out',
    change: l.change,
    stockAfter: l.stockAfter,
    reason: l.reason,
    note: l.note,
    performedBy: l.performedBy && l.performedBy.email,
    reference: l.reference,
  }));
  const cols = ['date', 'product', 'sku', 'type', 'change', 'stockAfter', 'reason', 'note', 'performedBy', 'reference'];
  return toCsv(cols, rows);
};