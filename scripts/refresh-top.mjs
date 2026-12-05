/**
 * Quarterly rebrand & recycled-ticker detector for top global market-cap leaders (~1,000 companies).
 *
 * How it works without bloating Git:
 * - Stores only a compact `top-logoids.json` (~30 KB) mapping `market/SYMBOL` -> TradingView `logoid`.
 * - On subsequent runs, compares current `logoid` vs stored `logoid`.
 * - ONLY when a top company's `logoid` actually changed (brand refresh or ticker reuse) AND the logo
 *   is NOT protected in `curated.txt`, downloads and replaces the SVG.
 *
 * Usage:
 *   node scripts/refresh-top.mjs            # compare & update changed leaders
 *   node scripts/refresh-top.mjs --dry-run  # preview changes without writing
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { MARKETS } from './markets.mjs';
import { loadCurated, isCurated } from './curated.mjs';
import { UA, fetchTradingViewSvg } from './svg-utils.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LOGOS_DIR = path.join(ROOT, 'logos');
const STATE_FILE = path.join(ROOT, 'top-logoids.json');
const dryRun = process.argv.includes('--dry-run');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const prev = fs.existsSync(STATE_FILE) ? JSON.parse(fs.readFileSync(STATE_FILE, 'utf8')) : {};
const isInitialSeed = Object.keys(prev).length === 0;
const next = { ...prev };
const curated = loadCurated();

async function scanTop(cfg) {
  const { scanner: region, filter, topRefresh: count, sortBy = 'market_cap_basic' } = cfg;
  const isCoin = region === 'coin';
  const body = {
    columns: isCoin ? ['base_currency', 'base_currency_logoid'] : ['name', 'logoid', 'subtype'],
    sort: { sortBy, sortOrder: 'desc' },
    range: [0, Math.min(count * 2, 1000)],
  };
  if (filter && filter.length) body.filter = filter;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(`https://scanner.tradingview.com/${region}/scan`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'User-Agent': UA },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(30000),
      });
      if (res.ok) return (await res.json()).data || [];
    } catch {}
    await sleep(1500 * (attempt + 1));
  }
  return [];
}

let tracked = 0;
let changed = 0;
let updated = 0;
let skippedCurated = 0;
const changes = [];

console.log(`Quarterly top-leader rebrand check (${isInitialSeed ? 'INITIAL SEED' : 'DIFF MODE'}${dryRun ? ', DRY-RUN' : ''})`);

for (const [key, cfg] of Object.entries(MARKETS)) {
  if (!cfg.topRefresh) continue;
  const dirKey = cfg.dir || key;
  const rows = await scanTop(cfg);
  const seen = new Set();
  let picked = 0;

  for (const row of rows) {
    if (picked >= cfg.topRefresh) break;
    const [rawName, logoid, subtype] = row.d;
    if (!rawName || !logoid) continue;
    if (cfg.excludePreferred && subtype === 'preferred') continue;
    let sym = String(rawName).toUpperCase().trim().replace(/[^A-Z0-9_.-]/g, '');
    if (dirKey === 'hongkong') sym = sym.replace(/^0+/, '') || '0';
    if (!sym || seen.has(sym)) continue;
    seen.add(sym);
    picked++;
    tracked++;

    const idKey = `${dirKey}/${sym}`;
    const oldId = prev[idKey];
    next[idKey] = logoid;

    if (!isInitialSeed && oldId && oldId !== logoid) {
      changed++;
      if (isCurated(curated, dirKey, sym)) {
        skippedCurated++;
        console.log(`  [curated-skip] ${idKey}: ${oldId} -> ${logoid}`);
        continue;
      }
      changes.push({ idKey, dirKey, sym, oldId, logoid });
      if (!dryRun) {
        const svg = await fetchTradingViewSvg(logoid);
        if (svg) {
          const mdir = path.join(LOGOS_DIR, dirKey);
          fs.mkdirSync(mdir, { recursive: true });
          const pngPath = path.join(mdir, `${sym}.png`);
          if (fs.existsSync(pngPath)) fs.unlinkSync(pngPath);
          fs.writeFileSync(path.join(mdir, `${sym}.svg`), svg, 'utf8');
          updated++;
          console.log(`  [updated] ${idKey}: ${oldId} -> ${logoid}`);
        }
      } else {
        console.log(`  [would-update] ${idKey}: ${oldId} -> ${logoid}`);
      }
    }
  }
  await sleep(200);
}

if (!dryRun) {
  const sorted = Object.fromEntries(Object.entries(next).sort(([a], [b]) => a.localeCompare(b)));
  fs.writeFileSync(STATE_FILE, JSON.stringify(sorted, null, 2) + '\n', 'utf8');
}

console.log(`Done. Tracked=${tracked} leaders, totalStored=${Object.keys(next).length}, changed=${changed}, updated=${updated}, skippedCurated=${skippedCurated}.`);
