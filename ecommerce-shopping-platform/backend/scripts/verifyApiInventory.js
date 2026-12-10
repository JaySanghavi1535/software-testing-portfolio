#!/usr/bin/env node
/*
 * Compares the "API Inventory" sheet of the QA workbook with the live Swagger JSON.
 * Usage: node scripts/verifyApiInventory.js [workbookPath] [baseUrl]
 * Defaults: qa-docs/QA-Workbook-ecommerce-shopping-platform.xlsx and http://localhost:5000
 * Read-only: it changes no file and no application code. Exit code 0 = match, 1 = differences, 2 = could not run.
 */
const fs = require('fs');
const path = require('path');

let XLSX;
try { XLSX = require('xlsx'); } catch (e) {
  console.error('The "xlsx" package is missing. Run: npm install xlsx'); process.exit(2);
}

const DEFAULT_BOOK = 'qa-docs/QA-Workbook-ecommerce-shopping-platform.xlsx';
const bookArg = process.argv[2] || DEFAULT_BOOK;
const baseUrl = (process.argv[3] || process.env.API_URL || 'http://localhost:5000').replace(/\/$/, '');
const METHODS = ['get', 'post', 'put', 'patch', 'delete'];
const NO_SECURITY = ['public', 'dev only', 'signature'];
const NEEDS_SECURITY = ['user', 'admin'];

const norm = (p) => String(p).trim().replace(/^\/api(?=\/)/, '').replace(/\{[^}]+\}/g, '{}').replace(/\/+$/, '') || '/';
const params = (p) => (String(p).match(/\{[^}]+\}/g) || []).join(',');
const key = (m, p) => `${m.toUpperCase()} ${norm(p)}`;

function findBook() {
  const tries = [bookArg, path.resolve(__dirname, '..', bookArg), path.resolve(__dirname, '..', DEFAULT_BOOK)];
  return tries.find((f) => fs.existsSync(f));
}

function readInventory() {
  const file = findBook();
  if (!file) { console.error(`Workbook not found: ${bookArg}`); process.exit(2); }
  const wb = XLSX.readFile(file);
  const ws = wb.Sheets['API Inventory'];
  if (!ws) { console.error('Sheet "API Inventory" not found in ' + file); process.exit(2); }
  const rows = XLSX.utils.sheet_to_json(ws, { defval: '' });
  const out = [];
  for (const r of rows) {
    const method = String(r.Method || '').trim().toUpperCase();
    const p = String(r.Path || r['Path (relative to /api)'] || '').trim();
    if (!METHODS.includes(method.toLowerCase()) || !p.startsWith('/')) continue;
    out.push({ method, path: p, access: String(r.Access || '').trim() });
  }
  if (!out.length) { console.error('No endpoint rows found. Expected columns: Method, Path, Access'); process.exit(2); }
  return { file, items: out };
}

async function readSwagger() {
  // Second argument may be a local JSON file (see npm run swagger:export) instead of a running server
  const fileArg = process.argv[3];
  const url = baseUrl + '/api-docs.json';
  let spec;
  try {
    if (fileArg && /\.json$/i.test(fileArg) && fs.existsSync(fileArg)) {
      spec = JSON.parse(fs.readFileSync(fileArg, 'utf8'));
    } else {
      const res = await fetch(url);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      spec = await res.json();
    }
  } catch (e) {
    console.error(`Could not read the OpenAPI spec (${fileArg || url}): ${e.message}\nIs the backend running? Or pass a JSON file made by npm run swagger:export.`); process.exit(2);
  }
  const out = [];
  for (const [p, item] of Object.entries(spec.paths || {})) {
    for (const m of METHODS) {
      const op = item[m];
      if (!op) continue;
      const sec = op.security !== undefined ? op.security : spec.security;
      out.push({ method: m.toUpperCase(), path: p, secured: Array.isArray(sec) && sec.length > 0 });
    }
  }
  return out;
}

(async () => {
  const { file, items } = readInventory();
  const swagger = await readSwagger();
  console.log(`Workbook: ${file}\nSwagger:  ${/\.json$/i.test(process.argv[3] || '') && fs.existsSync(process.argv[3]) ? process.argv[3] : baseUrl + '/api-docs.json'}`);
  console.log(`Inventory endpoints: ${items.length}   Swagger endpoints: ${swagger.length}\n`);

  const inv = new Map(); const dup = [];
  for (const i of items) { const k = key(i.method, i.path); if (inv.has(k)) dup.push(k); inv.set(k, i); }
  const sw = new Map(swagger.map((s) => [key(s.method, s.path), s]));

  const missing = [...inv.keys()].filter((k) => !sw.has(k)).map((k) => `${inv.get(k).method} ${inv.get(k).path}`);
  const extra = [...sw.keys()].filter((k) => !inv.has(k)).map((k) => `${sw.get(k).method} ${sw.get(k).path}`);
  const mismatch = [];
  for (const [k, i] of inv) {
    const s = sw.get(k); if (!s) continue;
    const acc = i.access.toLowerCase();
    if (NO_SECURITY.includes(acc) && s.secured) mismatch.push(`${i.method} ${i.path}: inventory says ${i.access}, Swagger shows a security requirement`);
    if (NEEDS_SECURITY.includes(acc) && !s.secured) mismatch.push(`${i.method} ${i.path}: inventory says ${i.access}, Swagger has no security requirement`);
    if (!NO_SECURITY.concat(NEEDS_SECURITY).includes(acc)) mismatch.push(`${i.method} ${i.path}: unknown Access value "${i.access}"`);
    if (params(i.path) !== params(s.path)) mismatch.push(`${i.method} ${i.path}: path parameter names differ (Swagger uses ${s.path})`);
  }

  const show = (title, list) => {
    console.log(`${title}: ${list.length}`);
    list.forEach((x) => console.log('  - ' + x));
    console.log('');
  };
  show('Missing in Swagger (in inventory only)', missing);
  show('Extra in Swagger (not in inventory)', extra);
  show('Mismatches', mismatch);
  if (dup.length) show('Duplicate rows in inventory', dup);

  const bad = missing.length + extra.length + mismatch.length + dup.length;
  console.log(bad ? `RESULT: ${bad} difference(s) found. Update the API Inventory sheet or Swagger.` : 'RESULT: inventory and Swagger match.');
  process.exit(bad ? 1 : 0);
})();
