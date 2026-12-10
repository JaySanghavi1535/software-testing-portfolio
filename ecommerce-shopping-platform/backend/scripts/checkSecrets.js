#!/usr/bin/env node
/**
 * GitHub safety check.
 * Scans files Git would commit and checks for secrets/private files.
 * Prints file names and line numbers only, never secret values.
 *
 * Usage: node scripts/checkSecrets.js
 * Exit 0 = no findings
 * Exit 1 = findings
 * Exit 2 = Git/repository error
 */

const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const root = process.cwd();
let files;

try {
  files = execFileSync(
    'git',
    ['ls-files', '-co', '--exclude-standard', '-z'],
    { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }
  ).split('\0').filter(Boolean);
} catch {
  console.error('Run this inside a Git repository. Git must be installed.');
  process.exit(2);
}

const BINARY = /\.(png|jpe?g|gif|webp|ico|pdf|xlsx|xls|zip|gz|woff2?|ttf|eot|mp4|mov)$/i;

const FORBIDDEN = [
  [/(^|\/)\.env($|\.(?!example$))/i, 'environment file'],
  [/\.(pem|key|p12|pfx)$/i, 'key or certificate file'],
  [/\.(dump|bson|archive|sqlite3?)$/i, 'database dump'],
  [/(^|\/)node_modules\//i, 'node_modules'],
  [/(^|\/)(db-backup|mongodump|postman-backup)\//i, 'backup folder'],
  [/(^|\/)evidence\/_private\//i, 'private evidence'],
  [/(^|\/)evidence\/_setup\//i, 'private setup evidence'],
  [/(^|\/)src\/config\/env\.backup\.js$/i, 'environment backup file'],
  [/(^|\/)frontend\//i, 'frontend excluded from backend-only repository'],
  [/(^|\/)seed-output\.txt$/i, 'seed output'],
  [/(^|\/)HANDOFF-PROMPT\.md$/i, 'local handoff notes'],
  [/(^|\/)folder-structure\.txt$/i, 'temporary folder structure file'],
];

const RULES = [
  ['JWT token', /eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{5,}/],
  ['MongoDB URI with password', /mongodb(?:\+srv)?:\/\/[^/\s:@"']+:[^/\s@"']+@/],
  ['Private key block', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ['AWS access key', /AKIA[0-9A-Z]{16}/],
  ['GitHub token', /gh[pousr]_[A-Za-z0-9]{30,}/],
  ['Slack token', /xox[baprs]-[A-Za-z0-9-]{10,}/],
];

const ASSIGN = /\b(JWT_SECRET|SMTP_PASS|RAZORPAY_KEY_SECRET|RAZORPAY_WEBHOOK_SECRET|[A-Z_]*API_KEY|[A-Z_]*PASSWORD|[A-Z_]*TOKEN)\s*[=:]\s*['"]?([^\s'"#,)]{6,})/;
const PLACEHOLDER = /^(change_me|your_|<|\$\{|process\.env|example|xxx|placeholder)/i;

// Read local database name without printing it.
let dbName = '';

try {
  const env = fs.readFileSync(path.join(root, '.env'), 'utf8');
  const seed = /^SEED_ALLOWED_DB=(.+)$/m.exec(env);
  const uri = /^MONGO_URI=mongodb(?:\+srv)?:\/\/[^/\r\n]+\/([^?\r\n]+)/m.exec(env);

  dbName = ((seed && seed[1]) || (uri && uri[1]) || '')
    .trim()
    .replace(/^["']|["']$/g, '');
} catch {}

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const dbRules = dbName.length >= 3
  ? [
      new RegExp(`27017/${esc(dbName)}\\b`),
      new RegExp(`Seeding database "${esc(dbName)}"`)
    ]
  : [];

const findings = [];
const images = [];
let scanned = 0;

for (const f of files) {
  for (const [re, why] of FORBIDDEN) {
    if (re.test(f)) findings.push(`${f}  <- ${why}`);
  }

  if (BINARY.test(f)) {
    if (/\.(png|jpe?g|gif|webp)$/i.test(f)) images.push(f);
    continue;
  }

  let content;

  try {
    const full = path.join(root, f);

    if (fs.statSync(full).size > 5 * 1024 * 1024) {
      findings.push(`${f}  <- file larger than 5 MB`);
      continue;
    }

    content = fs.readFileSync(full, 'utf8');
  } catch {
    continue;
  }

  scanned++;

  content.split(/\r?\n/).forEach((line, i) => {
    for (const [name, re] of RULES) {
      if (re.test(line)) findings.push(`${f}:${i + 1}  <- ${name}`);
    }

    const match = ASSIGN.exec(line);

    if (
      match &&
      !PLACEHOLDER.test(match[2]) &&
      !/process\.env/.test(line)
    ) {
      findings.push(`${f}:${i + 1}  <- secret assignment (${match[1]})`);
    }

    for (const re of dbRules) {
      if (re.test(line)) findings.push(`${f}:${i + 1}  <- local database name`);
    }
  });
}

console.log(`Files Git would commit: ${files.length} | text files scanned: ${scanned}`);

if (images.length) {
  console.log(`\nMANUAL REVIEW: ${images.length} image file(s) cannot be scanned for visible secrets.`);
  console.log('Review screenshots visually before publishing:');
  images.forEach((f) => console.log('  ' + f));
}

if (findings.length) {
  console.log(`\nFOUND ${findings.length} problem(s). Fix them before committing or pushing:`);
  findings.forEach((x) => console.log('  ' + x));
  process.exit(1);
}

console.log('\nOK: no detected secrets or forbidden files in the scanned text files.');
