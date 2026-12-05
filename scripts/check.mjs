import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { MARKETS } from './markets.mjs';
import { isSafeSvg, hasVisibleArt, MAX_SVG_BYTES } from './svg-utils.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LOGOS_DIR = path.join(ROOT, 'logos');
const MAX_TOTAL_MIB = 500; // Safe headroom under GitHub / GitHub Pages 1 GB limit

let totalFiles = 0;
let totalBytes = 0;
let errors = 0;
let noViewBox = 0;
const stats = [];

if (!fs.existsSync(LOGOS_DIR)) {
  console.error('Missing logos/ directory');
  process.exit(1);
}

for (const entry of fs.readdirSync(LOGOS_DIR, { withFileTypes: true })) {
  const full = path.join(LOGOS_DIR, entry.name);
  if (!entry.isDirectory()) {
    console.error(`Stray file in logos/ root: ${entry.name}`);
    errors++;
    continue;
  }
  if (!MARKETS[entry.name]) {
    console.warn(`Unexpected market directory: ${entry.name}`);
  }
  let mFiles = 0;
  let mBytes = 0;
  for (const f of fs.readdirSync(full)) {
    const fp = path.join(full, f);
    const sz = fs.statSync(fp).size;
    if (f.endsWith('.svg')) {
      const text = fs.readFileSync(fp, 'utf8');
      if (!isSafeSvg(text) || !hasVisibleArt(text)) {
        console.error(`Invalid/unsafe SVG: ${entry.name}/${f}`);
        errors++;
      }
      if (!/\bviewBox=/i.test(text.slice(0, 300))) noViewBox++;
      if (sz > MAX_SVG_BYTES) {
        console.error(`Oversized SVG (${(sz / 1024).toFixed(1)} KB): ${entry.name}/${f}`);
        errors++;
      }
    } else if (f.endsWith('.png')) {
      if (sz < 64 || sz > 200 * 1024) {
        console.error(`Suspicious PNG size (${(sz / 1024).toFixed(1)} KB): ${entry.name}/${f}`);
        errors++;
      }
    } else {
      console.error(`Unexpected file extension: ${entry.name}/${f}`);
      errors++;
    }
    mFiles++;
    mBytes += sz;
    totalFiles++;
    totalBytes += sz;
  }
  stats.push({ market: entry.name, files: mFiles, mib: mBytes / 1048576 });
}

stats.sort((a, b) => b.mib - a.mib);
console.log('Market breakdown:');
for (const s of stats) {
  console.log(`  ${s.market.padEnd(13)} ${String(s.files).padStart(6)} files | ${s.mib.toFixed(2).padStart(6)} MiB`);
}
const totalMiB = totalBytes / 1048576;
console.log(`\nTotal: ${totalFiles} files, ${totalMiB.toFixed(2)} MiB (limit: ${MAX_TOTAL_MIB} MiB), missingViewBox=${noViewBox}`);

if (totalMiB > MAX_TOTAL_MIB) {
  console.error(`FAIL: total logos/ size ${totalMiB.toFixed(2)} MiB exceeds ${MAX_TOTAL_MIB} MiB limit.`);
  errors++;
}
if (errors > 0) {
  console.error(`FAILED with ${errors} error(s).`);
  process.exit(1);
}
console.log('OK: all checks passed.');
