/**
 * Biweekly incremental logo sync for the 20 core global equity markets (21 scan jobs).
 *
 * Key guarantees:
 * - Health assertions: fails with exit code 1 if any market returns fewer rows than minExpected (no silent fake-green!)
 * - US main-board & US OTC scanned separately so new IPOs with null marketCap are never truncated
 * - Polite multi-source fallback (LogoAPI.sh -> FMP) on main-board gaps where TradingView has no logoid
 * - Independent SEC EDGAR fallback mode (`--source sec`) for US equities if TradingView ever blocks Actions IPs
 * - Append-only & respects curated.txt (never overwrites existing or hand-curated files)
 *
 * Usage:
 *   node scripts/sync-logos.mjs                         # all 21 scan jobs across 20 markets
 *   node scripts/sync-logos.mjs --markets us,china      # subset
 *   node scripts/sync-logos.mjs --source sec            # US fallback via official SEC EDGAR + LogoAPI/FMP
 *   node scripts/sync-logos.mjs --dry-run               # report missing & health without writing
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { MARKETS, toYahooTicker, isSingleStockLeveragedEtf } from './markets.mjs';
import { loadCurated, isCurated } from './curated.mjs';
import { UA, fetchTradingViewSvg, fetchLogoApiSvg, fetchFmpPng } from './svg-utils.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LOGOS_DIR = path.join(ROOT, 'logos');
const PAGE = 5000;
const CONCURRENCY = 12;
const MAX_FALLBACK_PER_MARKET = 30; // Keep external fallback polite per biweekly run

const args = process.argv.slice(2);
const opt = (flag, fallback = null) => {
  const i = args.indexOf(flag);
  return i >= 0 && i + 1 < args.length ? args[i + 1] : fallback;
};
const dryRun = args.includes('--dry-run');
const source = opt('--source', 'tradingview').toLowerCase();
const maxMB = parseFloat(opt('--max-mb', '500'));
const maxBytes = Math.floor(maxMB * 1024 * 1024);
const selectedKeys = opt('--markets')
  ? opt('--markets').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean)
  : Object.keys(MARKETS);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const curated = loadCurated();

function dirBytes(dir) {
  if (!fs.existsSync(dir)) return 0;
  let total = 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    total += entry.isDirectory() ? dirBytes(p) : fs.statSync(p).size;
  }
  return total;
}

async function tvScan(cfg) {
  const { scanner: region, filter, limit, sortBy = 'market_cap_basic' } = cfg;
  const isCoin = region === 'coin';
  const columns = isCoin
    ? ['base_currency', 'base_currency_logoid', 'exchange', 'description']
    : ['name', 'logoid', 'exchange', 'subtype', 'description'];
  const rows = [];
  for (let start = 0; start < limit; start += PAGE) {
    const end = Math.min(start + PAGE, limit);
    const body = {
      columns,
      sort: { sortBy, sortOrder: 'desc' },
      range: [start, end],
    };
    if (filter && filter.length) body.filter = filter;
    let ok = false;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const res = await fetch(`https://scanner.tradingview.com/${region}/scan`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'User-Agent': UA },
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(45000),
        });
        if (res.ok) {
          const data = await res.json();
          const batch = data.data || [];
          rows.push(...batch);
          ok = true;
          if (batch.length < end - start) break;
          break;
        }
      } catch {}
      await sleep(1500 * (attempt + 1));
    }
    if (!ok || rows.length < end) break;
  }

  // Also fetch pinned high-importance tickers (e.g. flagship ETFs whose AUM may fluctuate below rank cutoff)
  if (cfg.pinnedTickers?.length) {
    try {
      const res = await fetch(`https://scanner.tradingview.com/${region}/scan`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'User-Agent': UA },
        body: JSON.stringify({ symbols: { tickers: cfg.pinnedTickers }, columns }),
        signal: AbortSignal.timeout(30000),
      });
      if (res.ok) {
        const pinned = (await res.json()).data || [];
        rows.push(...pinned);
      }
    } catch {}
  }
  return rows;
}

async function pool(items, worker, concurrency = CONCURRENCY) {
  let idx = 0;
  await Promise.all(Array.from({ length: concurrency }, async () => {
    while (idx < items.length) {
      await worker(items[idx++]);
    }
  }));
}

function hasLocal(mdir, sym) {
  return fs.existsSync(path.join(mdir, `${sym}.svg`)) || fs.existsSync(path.join(mdir, `${sym}.png`));
}

/** Independent US fallback using official SEC EDGAR (or NASDAQ Trader) + LogoAPI.sh / FMP. */
async function fetchOfficialUsTickers() {
  // 1. SEC EDGAR official ticker list (requires descriptive User-Agent with contact email)
  try {
    const res = await fetch('https://www.sec.gov/files/company_tickers.json', {
      headers: { 'User-Agent': 'global-stock-logos/2.1 wenjinliuu@outlook.com' },
      signal: AbortSignal.timeout(30000),
    });
    if (res.ok) {
      const entries = Object.values(await res.json());
      if (entries.length >= 5000) {
        return {
          source: 'sec-edgar',
          tickers: entries.map((e) => String(e.ticker || '').toUpperCase().trim()),
        };
      }
    }
  } catch {}

  // 2. NASDAQ Trader official listed symbols (NASDAQ + NYSE/AMEX)
  const tickers = [];
  for (const url of [
    'https://www.nasdaqtrader.com/dynamic/SymDir/nasdaqlisted.txt',
    'https://www.nasdaqtrader.com/dynamic/SymDir/otherlisted.txt',
  ]) {
    const res = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(30000) });
    if (!res.ok) continue;
    const lines = (await res.text()).split(/\r?\n/).slice(1);
    for (const line of lines) {
      if (!line || line.startsWith('File Creation Time')) continue;
      const sym = line.split('|')[0]?.trim().toUpperCase();
      if (sym && /^[A-Z0-9.-]{1,6}$/.test(sym)) tickers.push(sym);
    }
  }
  if (tickers.length >= 4000) return { source: 'nasdaq-trader', tickers };
  throw new Error(`Official US ticker sources failed (got ${tickers.length} rows)`);
}

async function runSecFallback() {
  const mdir = path.join(LOGOS_DIR, 'us');
  if (!dryRun) fs.mkdirSync(mdir, { recursive: true });
  let list;
  try {
    list = await fetchOfficialUsTickers();
  } catch (err) {
    console.error(`::error::${err.message}`);
    process.exit(1);
  }
  const missing = [];
  const seen = new Set();
  for (const rawSym of list.tickers) {
    const sym = rawSym.replace(/[^A-Z0-9_.-]/g, '');
    if (!sym || seen.has(sym) || hasLocal(mdir, sym) || isCurated(curated, 'us', sym)) continue;
    seen.add(sym);
    missing.push(sym);
  }
  console.log(`[${list.source}] listed=${list.tickers.length} missing=${missing.length}${dryRun ? ' (DRY-RUN)' : ''}`);
  if (dryRun) return;

  let currentBytes = dirBytes(LOGOS_DIR);
  let added = 0;
  const batch = missing.slice(0, 120); // Polite cap per run
  await pool(batch, async (sym) => {
    if (currentBytes >= maxBytes) return;
    const hit = (await fetchLogoApiSvg('us', sym)) || (await fetchFmpPng(sym));
    if (!hit) return;
    if (currentBytes + hit.data.length > maxBytes) return;
    fs.writeFileSync(path.join(mdir, `${sym}.${hit.ext}`), hit.data);
    currentBytes += hit.data.length;
    added++;
  }, 6);
  console.log(`Official US fallback (${list.source}) done. Checked ${batch.length}/${missing.length} missing US tickers, added ${added}. Total: ${(currentBytes / 1048576).toFixed(2)} MiB.`);
}

if (source === 'sec') {
  await runSecFallback();
  process.exit(0);
}

let currentBytes = dirBytes(LOGOS_DIR);
console.log(`Starting incremental sync (${selectedKeys.length} scan jobs, current=${(currentBytes / 1048576).toFixed(2)} MiB, cap=${maxMB} MiB${dryRun ? ', DRY-RUN' : ''})`);

let totalAdded = 0;
let totalFallbackAdded = 0;
const healthErrors = [];

for (const key of selectedKeys) {
  const cfg = MARKETS[key];
  if (!cfg) {
    console.warn(`Skipping unknown market key: ${key}`);
    continue;
  }
  const dirKey = cfg.dir || key;
  const mdir = path.join(LOGOS_DIR, dirKey);
  if (!dryRun) fs.mkdirSync(mdir, { recursive: true });

  const rows = await tvScan(cfg);

  // Health assertion: never silently pretend everything is fine if upstream returned 0 / truncated data!
  if (cfg.minExpected && rows.length < cfg.minExpected) {
    const msg = `[${key}] Health check failed: scanned ${rows.length} rows < minExpected ${cfg.minExpected} (possible API change or IP block)`;
    console.error(`::error::${msg}`);
    healthErrors.push(msg);
    continue;
  }

  const seen = new Set();
  const missingTv = [];
  const missingNoLogoid = [];
  const isCoin = cfg.scanner === 'coin';
  const pinnedSet = new Set((cfg.pinnedTickers || []).map((t) => {
    let s = t.split(':').pop().toUpperCase().trim().replace(/[^A-Z0-9_.-]/g, '');
    if (dirKey === 'hongkong') s = s.replace(/^0+/, '') || '0';
    return s;
  }));
  let accepted = 0;

  for (const row of rows) {
    const rawName = row.d[0];
    const logoid = row.d[1];
    const subtype = isCoin ? null : row.d[3];
    const desc = isCoin ? row.d[3] : row.d[4];
    if (!rawName) continue;
    if (cfg.excludePreferred && subtype === 'preferred') continue;
    let sym = String(rawName).toUpperCase().trim().replace(/[^A-Z0-9_.-]/g, '');
    if (dirKey === 'hongkong') sym = sym.replace(/^0+/, '') || '0';
    if (!sym || sym.startsWith('.') || sym.length > 24 || seen.has(sym)) continue;
    if (cfg.dedupeHkCounter && /^(8\d{4}|9\d{3})$/.test(sym) && !pinnedSet.has(sym)) continue;
    if (cfg.excludeSingleStockLev && isSingleStockLeveragedEtf(sym, desc)) continue;
    if (cfg.targetCap && accepted >= cfg.targetCap && !pinnedSet.has(sym)) continue;
    seen.add(sym);
    accepted++;
    if (hasLocal(mdir, sym) || isCurated(curated, dirKey, sym)) continue;
    if (logoid) missingTv.push({ sym, logoid });
    else if (cfg.fallbackSources) missingNoLogoid.push(sym);
  }

  if (dryRun) {
    console.log(`[${key.padEnd(11)}] scanned=${String(rows.length).padStart(5)} (min=${cfg.minExpected}) missingTV=${String(missingTv.length).padStart(4)} noLogoid=${String(missingNoLogoid.length).padStart(4)}`);
    continue;
  }

  let added = 0;
  let fbAdded = 0;
  let skipped = 0;
  const tvFailed = [];

  await pool(missingTv, async ({ sym, logoid }) => {
    if (currentBytes >= maxBytes) { skipped++; return; }
    const svg = await fetchTradingViewSvg(logoid);
    if (!svg) { tvFailed.push(sym); skipped++; return; }
    const sz = Buffer.byteLength(svg, 'utf8');
    if (currentBytes + sz > maxBytes) { skipped++; return; }
    fs.writeFileSync(path.join(mdir, `${sym}.svg`), svg, 'utf8');
    currentBytes += sz;
    added++;
  });

  // Multi-source polite fallback for main-board gaps (LogoAPI.sh -> FMP)
  if (cfg.fallbackSources) {
    const fbCandidates = [...tvFailed, ...missingNoLogoid].slice(0, MAX_FALLBACK_PER_MARKET);
    await pool(fbCandidates, async (sym) => {
      if (currentBytes >= maxBytes || hasLocal(mdir, sym)) return;
      const hit = (await fetchLogoApiSvg(dirKey, sym)) || (await fetchFmpPng(toYahooTicker(dirKey, sym)));
      if (!hit || currentBytes + hit.data.length > maxBytes) return;
      fs.writeFileSync(path.join(mdir, `${sym}.${hit.ext}`), hit.data);
      currentBytes += hit.data.length;
      fbAdded++;
    }, 6);
  }

  totalAdded += added + fbAdded;
  totalFallbackAdded += fbAdded;
  console.log(`[${key.padEnd(11)}] scanned=${String(rows.length).padStart(5)} added=${String(added).padStart(4)} fb=${String(fbAdded).padStart(2)} skipped=${String(skipped).padStart(3)} total=${(currentBytes / 1048576).toFixed(2)} MiB`);
  await sleep(300);
}

console.log(`Done. Added ${totalAdded} logos (fallback=${totalFallbackAdded}). Total logos/: ${(currentBytes / 1048576).toFixed(2)} MiB.`);

if (healthErrors.length) {
  console.error(`\nFAILED: ${healthErrors.length} market(s) failed scanner health checks.`);
  process.exit(1);
}
