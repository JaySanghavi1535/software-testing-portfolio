const fs = require('fs');
const path = require('path');
const XLSX = require('xlsx');
const { COLUMNS } = require('../services/bulk.service');

const cats = ['Electronics', 'Fashion', 'Home & Kitchen', 'Books', 'Sports', 'Toys', 'Beauty', 'Grocery'];
const brands = ['Acme', 'Nova', 'Zenith', 'Orbit', 'Pixel', 'Terra'];
const colors = ['Black', 'White', 'Blue'];
const pad = (n) => String(n).padStart(3, '0');
const rows = [];

// 120 valid products. Every 4th one has 3 variants.
for (let i = 1; i <= 120; i++) {
  const cat = cats[i % cats.length];
  const price = Math.round((10 + ((i * 7) % 190) + 0.99) * 100) / 100;
  const base = {
    name: `Sample ${cat} Item ${pad(i)}`,
    shortDescription: `Short summary for item ${pad(i)}`,
    description: `Sample ${cat.toLowerCase()} product number ${i} generated for bulk upload testing.`,
    price,
    ...(i % 3 === 0 && { discountPrice: Math.round(price * 0.8 * 100) / 100 }),
    category: cat,
    brand: brands[i % brands.length],
    sku: `SMP-${pad(i)}`,
    images: `https://picsum.photos/seed/sample-${i}/600/600`,
  };
  if (i % 4 === 0) {
    colors.forEach((color, k) => {
      const variant = {
        variantSku: `SMP-${pad(i)}-${color.slice(0, 3).toUpperCase()}-M`,
        color,
        size: 'M',
        variantStock: (i + k * 10) % 50,
      };
      rows.push(k === 0 ? { ...base, ...variant } : { name: base.name, ...variant });
    });
  } else {
    rows.push({ ...base, stock: (i * 13) % 120 });
  }
}

// Deliberately broken rows
const ok = { description: 'Valid description text', category: 'Electronics', price: 49.99 };
rows.push(
  { name: 'Bad Missing Price', description: ok.description, category: ok.category },
  { name: 'Bad Negative Price', ...ok, price: -5 },
  { name: 'Bad Discount Above Price', ...ok, price: 50, discountPrice: 60 },
  { name: 'Bad Image URL', ...ok, images: 'not-a-url' },
  { name: 'Bad Short Description', ...ok, description: 'abc' },
  { name: 'Bad Decimal Stock', ...ok, stock: 12.5 },
  { name: 'Bad SKU Format', ...ok, sku: 'A B' },
  { name: 'Bad Missing Category', description: ok.description, price: 20 },
  { name: 'Bad Stock And Variants', ...ok, stock: 10, variantSku: 'BAD-STK-1', color: 'Red', size: 'M' },
  { name: 'Bad Variant Without Option', ...ok, variantSku: 'BAD-VAR-1' },
  { name: 'Bad Duplicate Variant', ...ok, variantSku: 'BAD-DUP-1', color: 'Black', size: 'M', variantStock: 5 },
  { name: 'Bad Duplicate Variant', variantSku: 'BAD-DUP-2', color: 'Black', size: 'M', variantStock: 5 },
  { description: ok.description, price: 10, category: ok.category }, // no name
  { name: 'Duplicate Of First Product', ...ok, sku: 'SMP-001' } // same SKU as an existing product
);

const dir = path.join(__dirname, '../../sample-data');
fs.mkdirSync(dir, { recursive: true });
const ws = XLSX.utils.json_to_sheet(rows, { header: COLUMNS });
const wb = XLSX.utils.book_new();
XLSX.utils.book_append_sheet(wb, ws, 'Products');
XLSX.writeFile(wb, path.join(dir, 'sample-products.xlsx'));
fs.writeFileSync(path.join(dir, 'sample-products.csv'), XLSX.utils.sheet_to_csv(ws));

console.log(`Created sample-data/sample-products.xlsx and .csv (${rows.length} rows)`);
console.log('Expected result on a fresh upload: created 120, skipped 1, failed 12');