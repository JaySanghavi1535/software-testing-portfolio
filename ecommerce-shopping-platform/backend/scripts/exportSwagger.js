/**
 * Writes the OpenAPI spec to a JSON file WITHOUT starting the server or connecting to MongoDB.
 * Usage: node scripts/exportSwagger.js [outputFile]
 * Default output: evidence/_setup/api-docs.json
 */
const fs = require('fs');
const path = require('path');

const out = process.argv[2] || 'evidence/_setup/api-docs.json';
const spec = require('../src/config/swagger');

fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify(spec, null, 2));
const ops = Object.values(spec.paths || {}).reduce((n, p) => n + Object.keys(p).filter((k) => ['get', 'post', 'put', 'patch', 'delete'].includes(k)).length, 0);
console.log(`Wrote ${out} (${ops} operations)`);
