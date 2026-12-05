/**
 * Builds lightweight static data indexes for the GitHub Pages frontend showcase (index.html):
 *   - data/catalog.tsv  (1 sorted line per company: market\tsymbol\text\texchange\tzh\ten)
 *   - data/meta.json    (tiny summary: total, per-market counts, curated list, updatedAt)
 *
 * Modes:
 *   node scripts/build-site.mjs          # fast incremental update (reads existing catalog.tsv, only fetches names for new logos)
 *   node scripts/build-site.mjs --full   # full refresh of company names across all 20 markets
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { MARKETS } from './markets.mjs';
import { loadCurated, isCurated } from './curated.mjs';
import { UA } from './svg-utils.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LOGOS_DIR = path.join(ROOT, 'logos');
const DATA_DIR = path.join(ROOT, 'data');
const CATALOG_FILE = path.join(DATA_DIR, 'catalog.tsv');
const FEATURED_FILE = path.join(DATA_DIR, 'featured.json');
const META_FILE = path.join(DATA_DIR, 'meta.json');

const fullMode = process.argv.includes('--full');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const cleanField = (s) => String(s || '').replace(/[\t\r\n]+/g, ' ').replace(/\u3000+/g, ' ').trim();

async function tvScanNames(region, filter, limit, lang = 'en') {
  const map = new Map(); // sym -> { desc, exchange }
  const PAGE = 5000;
  for (let start = 0; start < limit; start += PAGE) {
    const end = Math.min(start + PAGE, limit);
    let ok = false;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const res = await fetch(`https://scanner.tradingview.com/${region}/scan`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'User-Agent': UA },
          body: JSON.stringify({
            options: { lang },
            filter,
            columns: ['name', 'description', 'exchange', 'subtype'],
            sort: { sortBy: 'market_cap_basic', sortOrder: 'desc' },
            range: [start, end],
          }),
          signal: AbortSignal.timeout(45000),
        });
        if (res.ok) {
          const data = (await res.json()).data || [];
          for (const row of data) {
            const [rawName, desc, exchange] = row.d;
            if (!rawName) continue;
            let sym = rawName.toUpperCase().trim().replace(/[^A-Z0-9_.-]/g, '');
            if (region === 'hongkong') sym = sym.replace(/^0+/, '') || '0';
            if (!sym || map.has(sym)) continue;
            map.set(sym, { desc: cleanField(desc), exchange: cleanField(exchange) });
          }
          ok = true;
          if (data.length < end - start) return map;
          break;
        }
      } catch {}
      await sleep(1200 * (attempt + 1));
    }
    if (!ok) break;
  }
  return map;
}

// 1. Load existing catalog.tsv as cache
const existing = new Map();
if (!fullMode && fs.existsSync(CATALOG_FILE)) {
  const lines = fs.readFileSync(CATALOG_FILE, 'utf8').split(/\r?\n/).slice(1);
  for (const line of lines) {
    if (!line) continue;
    const [market, symbol, ext, exchange, zh, en] = line.split('\t');
    if (market && symbol) existing.set(`${market}/${symbol}`, { ext, exchange: exchange || '', zh: zh || '', en: en || '' });
  }
}

// 2. Load curated featured metadata (simplified Chinese + clean English + category)
const featuredList = fs.existsSync(FEATURED_FILE) ? JSON.parse(fs.readFileSync(FEATURED_FILE, 'utf8')) : [];
const featuredByKey = new Map();
for (const item of featuredList) {
  featuredByKey.set(`${item.market}/${item.symbol}`, item);
}

// 3. Walk logos/ on disk to get authoritative list of files
const diskFiles = []; // { market, symbol, ext }
const countsByMarket = {};
for (const entry of fs.readdirSync(LOGOS_DIR, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
  if (!entry.isDirectory()) continue;
  const market = entry.name;
  const mdir = path.join(LOGOS_DIR, market);
  const bySym = new Map();
  for (const f of fs.readdirSync(mdir)) {
    const m = f.match(/^(.+)\.(svg|png)$/i);
    if (!m) continue;
    const [, symbol, extRaw] = m;
    const ext = extRaw.toLowerCase();
    // Prefer svg if both exist
    if (!bySym.has(symbol) || ext === 'svg') bySym.set(symbol, ext);
  }
  const syms = [...bySym.keys()].sort();
  countsByMarket[market] = syms.length;
  for (const symbol of syms) diskFiles.push({ market, symbol, ext: bySym.get(symbol) });
}

// 4. Identify which markets need TradingView name enrichment
const marketsNeedingNames = new Set();
if (fullMode) {
  for (const m of Object.keys(countsByMarket)) marketsNeedingNames.add(m);
} else {
  for (const f of diskFiles) {
    const k = `${f.market}/${f.symbol}`;
    if (!existing.has(k) && !featuredByKey.has(k)) marketsNeedingNames.add(f.market);
  }
}

// 5. Fetch names for needed markets
const fetchedEn = new Map(); // market/symbol -> { desc, exchange }
const fetchedZh = new Map(); // market/symbol -> zhDesc
if (marketsNeedingNames.size > 0) {
  console.log(`Fetching company names for ${marketsNeedingNames.size} market(s) (mode=${fullMode ? 'full' : 'incremental'})...`);
  for (const [key, cfg] of Object.entries(MARKETS)) {
    const dir = cfg.dir || key;
    if (!marketsNeedingNames.has(dir)) continue;
    const enMap = await tvScanNames(cfg.scanner, cfg.filter, cfg.limit, 'en');
    for (const [sym, info] of enMap) {
      const k = `${dir}/${sym}`;
      if (!fetchedEn.has(k)) fetchedEn.set(k, info);
    }
    if (dir === 'china') {
      const zhMap = await tvScanNames('china', cfg.filter, cfg.limit, 'zh');
      for (const [sym, info] of zhMap) fetchedZh.set(`china/${sym}`, info.desc);
    } else if (dir === 'hongkong' || dir === 'taiwan') {
      const zhMap = await tvScanNames(cfg.scanner, cfg.filter, cfg.limit, 'zh_TW');
      for (const [sym, info] of zhMap) fetchedZh.set(`${dir}/${sym}`, info.desc);
    }
    console.log(`  [${key.padEnd(11)}] en=${enMap.size}`);
    await sleep(150);
  }
}

// 6. Assemble sorted catalog.tsv
const defaultEx = {
  us: 'US', china: 'CN', hongkong: 'HKEX', taiwan: 'TWSE', japan: 'TSE', korea: 'KRX',
  uk: 'LSE', germany: 'XETR', france: 'EURONEXT', netherlands: 'EURONEXT', switzerland: 'SIX',
  denmark: 'OMXCOP', finland: 'OMXHEX', sweden: 'OMXSTO', italy: 'MIL', spain: 'BME',
  canada: 'TSX', australia: 'ASX', singapore: 'SGX', in: 'NSE',
};

const tsvLines = ['market\tsymbol\text\texchange\tzh\ten'];
let withEn = 0;
let withZh = 0;

for (const { market, symbol, ext } of diskFiles) {
  const k = `${market}/${symbol}`;
  const prev = existing.get(k);
  const feat = featuredByKey.get(k);
  const tvEn = fetchedEn.get(k);
  const tvZh = fetchedZh.get(k);

  let exchange = tvEn?.exchange || prev?.exchange || '';
  if (!exchange && feat?.code?.includes(':')) exchange = feat.code.split(':')[0];
  if (!exchange) {
    if (market === 'china') exchange = '69'.includes(symbol[0]) ? 'SSE' : 'SZSE';
    else exchange = defaultEx[market] || market.toUpperCase();
  }

  // Featured curated Chinese name takes priority (simplified Chinese), else TradingView zh/zh_TW, else cached
  const zh = cleanField(feat?.zh || tvZh || prev?.zh || '');
  const en = cleanField(feat?.en || tvEn?.desc || prev?.en || '');
  if (en) withEn++;
  if (zh) withZh++;

  tsvLines.push([market, symbol, ext, cleanField(exchange), zh, en].join('\t'));
}

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.writeFileSync(CATALOG_FILE, tsvLines.join('\n') + '\n', 'utf8');

// 7. Write compact meta.json
const curatedSet = loadCurated();
const curatedPaths = [...curatedSet].filter((k) => /\.(svg|png)$/i.test(k)).sort();
const featuredUpdated = featuredList.map((item) => {
  const hasSvg = fs.existsSync(path.join(LOGOS_DIR, item.market, `${item.symbol}.svg`));
  const hasPng = fs.existsSync(path.join(LOGOS_DIR, item.market, `${item.symbol}.png`));
  return {
    ...item,
    ext: hasSvg ? 'svg' : hasPng ? 'png' : null,
    curated: isCurated(curatedSet, item.market, item.symbol),
  };
});
fs.writeFileSync(FEATURED_FILE, JSON.stringify(featuredUpdated, null, 2) + '\n', 'utf8');

const meta = {
  repo: 'wenjinliuu/global-stock-logos',
  updatedAt: new Date().toISOString().slice(0, 10),
  total: diskFiles.length,
  featuredCount: featuredUpdated.filter((x) => x.ext).length,
  marketsCount: Object.keys(countsByMarket).length,
  countsByMarket,
  curated: curatedPaths,
};
fs.writeFileSync(META_FILE, JSON.stringify(meta, null, 2) + '\n', 'utf8');

const tsvKB = (fs.statSync(CATALOG_FILE).size / 1024).toFixed(1);
console.log(`Built data/catalog.tsv (${tsvKB} KB, ${diskFiles.length} rows, en=${withEn}, zh=${withZh}) & data/meta.json`);
