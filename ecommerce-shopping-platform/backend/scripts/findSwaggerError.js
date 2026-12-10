const fs = require('fs');
const path = require('path');
const os = require('os');
const swaggerJsdoc = require('swagger-jsdoc');

const dir = path.join(__dirname, '../src/routes');
const base = { openapi: '3.0.0', info: { title: 't', version: '1' } };
let bad = 0;

for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.js'))) {
  const src = fs.readFileSync(path.join(dir, f), 'utf8');
  const blocks = (src.match(/\/\*\*[\s\S]*?\*\//g) || []).filter((b) => b.includes('@openapi'));
  blocks.forEach((b, i) => {
    const tmp = path.join(os.tmpdir(), `swg-${process.pid}-${i}.js`);
    fs.writeFileSync(tmp, b);
    try {
      swaggerJsdoc({ definition: base, apis: [tmp], failOnErrors: true });
    } catch (e) {
      bad++;
      console.log(`\nFAIL: ${f}, block ${i + 1} of ${blocks.length}`);
      console.log(b.split('\n').slice(0, 6).join('\n'));
      console.log(`-> ${e.message.split('\n')[0]}`);
    }
    fs.unlinkSync(tmp);
  });
}
console.log(bad ? `\n${bad} bad block(s) found` : '\nAll blocks parse OK');