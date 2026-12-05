/**
 * On-demand single-ticker fetcher with multi-source cascade:
 *   1. TradingView (vector SVG across all 20 markets)
 *   2. LogoAPI.sh  (vector SVG fallback for US / ADRs)
 *   3. FMP         (100x100 PNG fallback when no vector SVG is available)
 *
 * Usage:
 *   node scripts/add-one.mjs NASDAQ:NVDA
 *   node scripts/add-one.mjs us:CRWV --force
 *   node scripts/add-one.mjs 300308.SZ
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { MARKETS, parseTicker } from './markets.mjs';
import { UA, cleanSvg, fetchTradingViewSvg } from './svg-utils.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LOGOS_DIR = path.join(ROOT, 'logos');

async function lookupTradingView(market, exchange, symbol) {
  const cfg = MARKETS[market];
  if (!cfg) return null;
  const exList = exchange ? [exchange] : cfg.exchanges || [];
  const tickers = exList.map((ex) => `${ex}:${symbol}`);
  if (!tickers.length) return null;
  try {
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

async function lookupLogoApi(market, symbol) {
  if (market !== 'us') return null;
  try {
    const res = await fetch(`https://logoapi.sh/ticker/${encodeURIComponent(symbol)}.svg?fallback=404`, {
      headers: { 'User-Agent': UA },
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) return null;
    const ct = res.headers.get('content-type') || '';
    if (!ct.includes('svg')) return null;
    const cleaned = cleanSvg(await res.text());
    return cleaned ? { data: Buffer.from(cleaned, 'utf8'), ext: 'svg', source: 'logoapi' } : null;
  } catch {
    return null;
  }
}

async function lookupFmp(yahooTicker) {
  try {
    const res = await fetch(`https://images.financialmodelingprep.com/symbol/${encodeURIComponent(yahooTicker)}.png`, {
      headers: { 'User-Agent': UA },
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    // Verify PNG magic bytes and reasonable size (<= 50 KB)
    if (buf.length < 100 || buf.length > 50 * 1024 || buf.subarray(0, 4).toString('hex') !== '89504e47') {
      return null;
    }
    return { data: buf, ext: 'png', source: 'fmp' };
  } catch {
    return null;
  }
}

const args = process.argv.slice(2);
const force = args.includes('--force');
const rawTicker = args.find((a) => !a.startsWith('--'));
if (!rawTicker) {
  console.error('Usage: node scripts/add-one.mjs <TICKER> [--force]  (e.g. NASDAQ:NVDA, us:CRWV, 300308.SZ, 0700.HK)');
  process.exit(1);
}

const { market, exchange, symbol, yahooTicker } = parseTicker(rawTicker);
if (!MARKETS[market] || !symbol) {
  console.error(`Unsupported market or invalid ticker: ${rawTicker}`);
  process.exit(1);
}

const dir = path.join(LOGOS_DIR, market);
fs.mkdirSync(dir, { recursive: true });
const existingSvg = path.join(dir, `${symbol}.svg`);
const existingPng = path.join(dir, `${symbol}.png`);

if (!force && (fs.existsSync(existingSvg) || fs.existsSync(existingPng))) {
  console.log(`Already exists: logos/${market}/${symbol} (pass --force to overwrite)`);
  process.exit(0);
}

const hit =
  (await lookupTradingView(market, exchange, symbol)) ||
  (await lookupLogoApi(market, symbol)) ||
  (await lookupFmp(yahooTicker));

if (!hit) {
  console.error(`Not found across TradingView / LogoAPI / FMP: ${rawTicker} (${market}:${symbol})`);
  process.exit(1);
}

// Clean opposite extension when replacing
if (hit.ext === 'svg' && fs.existsSync(existingPng)) fs.unlinkSync(existingPng);
if (hit.ext === 'png' && fs.existsSync(existingSvg)) fs.unlinkSync(existingSvg);

const outFile = path.join(dir, `${symbol}.${hit.ext}`);
fs.writeFileSync(outFile, hit.data);
console.log(`Saved logos/${market}/${symbol}.${hit.ext} (${(hit.data.length / 1024).toFixed(1)} KB, source=${hit.source})`);
