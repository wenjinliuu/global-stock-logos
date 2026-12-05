/**
 * On-demand single-ticker fetcher & official brand-mark importer.
 *
 * Modes:
 *   1. Auto multi-source cascade: TradingView (SVG) -> LogoAPI.sh (US SVG) -> FMP (PNG)
 *        node scripts/add-one.mjs NASDAQ:CRWV
 *        node scripts/add-one.mjs NASDAQ:NVDA --force
 *   2. Direct official URL import (Wikimedia Commons / company press kit SVG or PNG):
 *        node scripts/add-one.mjs NASDAQ:NVDA --url https://upload.wikimedia.org/.../Nvidia.svg
 *      Automatically cleans SVG/PNG, overwrites existing file, and adds to curated.txt
 *      so automated sync/refresh never overwrites it (pass --no-curate to opt out).
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { MARKETS, MARKET_DIRS, parseTicker } from './markets.mjs';
import { loadCurated, isCurated, addCurated } from './curated.mjs';
import { UA, fetchTradingViewSvg, fetchLogoApiSvg, fetchFmpPng, fetchDirectUrl } from './svg-utils.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LOGOS_DIR = path.join(ROOT, 'logos');

const args = process.argv.slice(2);
const flagVal = (flag) => {
  const i = args.indexOf(flag);
  return i >= 0 && i + 1 < args.length ? args[i + 1] : null;
};
const directUrl = flagVal('--url');
const force = args.includes('--force') || Boolean(directUrl);
const shouldCurate = Boolean(directUrl) ? !args.includes('--no-curate') : args.includes('--curate');
const rawTicker = args.find((a, i) => !a.startsWith('--') && (i === 0 || args[i - 1] !== '--url'));

if (!rawTicker) {
  console.error('Usage: node scripts/add-one.mjs <TICKER> [--force] [--url <SVG/PNG URL>] [--curate|--no-curate]');
  process.exit(1);
}

async function lookupTradingView(market, exchange, symbol) {
  const cfg = MARKETS[market];
  if (!cfg) return null;
  try {
    if (market === 'crypto') {
      const res = await fetch('https://scanner.tradingview.com/coin/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'User-Agent': UA },
        body: JSON.stringify({
          filter: [{ left: 'base_currency', operation: 'equal', right: symbol }],
          columns: ['base_currency', 'base_currency_logoid'],
          sort: { sortBy: 'market_cap_calc', sortOrder: 'desc' },
          range: [0, 5],
        }),
        signal: AbortSignal.timeout(15000),
      });
      if (!res.ok) return null;
      const j = await res.json();
      const logoid = (j.data || []).map((r) => r.d?.[1]).find(Boolean);
      if (!logoid) return null;
      const svg = await fetchTradingViewSvg(logoid);
      return svg ? { data: Buffer.from(svg, 'utf8'), ext: 'svg', source: 'tradingview' } : null;
    }
    const exList = exchange
      ? [exchange]
      : market === 'us'
        ? ['NASDAQ', 'NYSE', 'AMEX', 'CBOE', 'OTC']
        : cfg.exchanges || [];
    const tickers = exList.map((ex) => `${ex}:${symbol}`);
    if (!tickers.length) return null;
    const res = await fetch(`https://scanner.tradingview.com/${cfg.scanner}/scan`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'User-Agent': UA },
      body: JSON.stringify({ symbols: { tickers }, columns: ['logoid'] }),
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) return null;
    const j = await res.json();
    const logoid = (j.data || []).map((r) => r.d?.[0]).find(Boolean);
    if (!logoid) return null;
    const svg = await fetchTradingViewSvg(logoid);
    return svg ? { data: Buffer.from(svg, 'utf8'), ext: 'svg', source: 'tradingview' } : null;
  } catch {
    return null;
  }
}

const { market, exchange, symbol, yahooTicker } = parseTicker(rawTicker);
if (!MARKET_DIRS.has(market) || !symbol) {
  console.error(`Unsupported market or invalid ticker: ${rawTicker}`);
  process.exit(1);
}

const dir = path.join(LOGOS_DIR, market);
fs.mkdirSync(dir, { recursive: true });
const existingSvg = path.join(dir, `${symbol}.svg`);
const existingPng = path.join(dir, `${symbol}.png`);
const curated = loadCurated();

if (!force && (fs.existsSync(existingSvg) || fs.existsSync(existingPng))) {
  console.log(`Already exists: logos/${market}/${symbol} (pass --force or --url to overwrite)`);
  process.exit(0);
}

if (!directUrl && isCurated(curated, market, symbol) && !args.includes('--force')) {
  console.log(`Protected in curated.txt: logos/${market}/${symbol} (pass --force or --url to replace)`);
  process.exit(0);
}

let hit;
if (directUrl) {
  hit = await fetchDirectUrl(directUrl);
} else {
  hit =
    (await lookupTradingView(market, exchange, symbol)) ||
    (await fetchLogoApiSvg(market, symbol)) ||
    (await fetchFmpPng(yahooTicker));
}

if (!hit) {
  console.error(`Not found across TradingView / LogoAPI / FMP: ${rawTicker} (${market}:${symbol})`);
  process.exit(1);
}

if (hit.ext === 'svg' && fs.existsSync(existingPng)) fs.unlinkSync(existingPng);
if (hit.ext === 'png' && fs.existsSync(existingSvg)) fs.unlinkSync(existingSvg);

const outFile = path.join(dir, `${symbol}.${hit.ext}`);
fs.writeFileSync(outFile, hit.data);

if (shouldCurate) {
  addCurated(market, symbol, hit.ext);
}

console.log(`Saved logos/${market}/${symbol}.${hit.ext} (${(hit.data.length / 1024).toFixed(1)} KB, source=${hit.source}${shouldCurate ? ', curated=yes' : ''})`);
