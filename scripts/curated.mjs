/**
 * Manages curated.txt — hand-curated official brand marks protected from automated overwrites.
 * Format: one relative path per line (e.g. "us/NVDA.svg", "china/300308.svg"). Comments start with #.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const CURATED_FILE = path.join(ROOT, 'curated.txt');

export function loadCurated() {
  const keys = new Set();
  if (!fs.existsSync(CURATED_FILE)) return keys;
  for (const line of fs.readFileSync(CURATED_FILE, 'utf8').split(/\r?\n/)) {
    const clean = line.replace(/#.*$/, '').trim();
    if (!clean) continue;
    // Track both exact path ("us/NVDA.svg") and extension-less key ("us/NVDA")
    keys.add(clean);
    keys.add(clean.replace(/\.(svg|png)$/i, ''));
  }
  return keys;
}

export function isCurated(curatedSet, market, symbol) {
  return curatedSet.has(`${market}/${symbol}`) || curatedSet.has(`${market}/${symbol}.svg`) || curatedSet.has(`${market}/${symbol}.png`);
}

export function addCurated(market, symbol, ext) {
  const header = '# Hand-curated official logos protected from automated sync / refresh overwrites.\n# One relative path under logos/ per line, e.g. us/NVDA.svg\n';
  const existingLines = fs.existsSync(CURATED_FILE)
    ? fs.readFileSync(CURATED_FILE, 'utf8').split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith('#'))
    : [];
  const baseKey = `${market}/${symbol}`;
  const filtered = existingLines.filter((l) => l.replace(/\.(svg|png)$/i, '') !== baseKey);
  filtered.push(`${baseKey}.${ext}`);
  filtered.sort();
  fs.writeFileSync(CURATED_FILE, `${header}${filtered.join('\n')}\n`, 'utf8');
}
