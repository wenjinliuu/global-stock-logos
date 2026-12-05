/**
 * 20 core global equity markets (21 scan jobs: US main-board and US OTC scanned separately
 * so newly listed IPOs with null market_cap are never truncated by OTC rows).
 *
 * Fields:
 *   dir             - target directory under logos/ (defaults to key)
 *   minExpected     - health-check floor: fail loudly if TradingView returns fewer rows (no silent fake-green!)
 *   fallbackSources - if true, try LogoAPI.sh / FMP when TradingView lacks a logoid
 *   topRefresh      - number of top market-cap leaders monitored quarterly for rebrands / recycled tickers
 */

const STOCK_DR = { left: 'type', operation: 'in_range', right: ['stock', 'dr'] };
const PRIMARY = { left: 'is_primary', operation: 'equal', right: true };

export const MARKETS = {
  // US split into main-board & OTC so new IPOs on NYSE/NASDAQ/AMEX are never squeezed by OTC
  us: {
    dir: 'us',
    label: 'United States Main-Board (NYSE / NASDAQ / AMEX)',
    scanner: 'america',
    suffix: '',
    limit: 10000,
    minExpected: 4500,
    excludePreferred: true,
    fallbackSources: true,
    topRefresh: 250,
    exchanges: ['NASDAQ', 'NYSE', 'AMEX'],
    filter: [
      STOCK_DR,
      { left: 'exchange', operation: 'in_range', right: ['NASDAQ', 'NYSE', 'AMEX'] },
    ],
  },
  us_otc: {
    dir: 'us',
    label: 'United States OTC / Foreign ADRs',
    scanner: 'america',
    suffix: '',
    limit: 12000,
    minExpected: 5000,
    excludePreferred: true,
    fallbackSources: false,
    topRefresh: 80,
    exchanges: ['OTC'],
    filter: [
      STOCK_DR,
      { left: 'exchange', operation: 'equal', right: 'OTC' },
    ],
  },

  // APAC full markets
  china: {
    dir: 'china',
    label: 'China A-Shares (SSE / SZSE / BSE)',
    scanner: 'china',
    suffix: '.SS',
    limit: 8000,
    minExpected: 4500,
    fallbackSources: true,
    topRefresh: 120,
    exchanges: ['SSE', 'SZSE', 'BSE'],
    filter: [STOCK_DR],
  },
  hongkong: {
    dir: 'hongkong',
    label: 'Hong Kong (HKEX)',
    scanner: 'hongkong',
    suffix: '.HK',
    limit: 4000,
    minExpected: 2000,
    fallbackSources: true,
    topRefresh: 80,
    exchanges: ['HKEX'],
    filter: [STOCK_DR],
  },
  taiwan: {
    dir: 'taiwan',
    label: 'Taiwan (TWSE / TPEx)',
    scanner: 'taiwan',
    suffix: '.TW',
    limit: 4000,
    minExpected: 1800,
    fallbackSources: true,
    topRefresh: 60,
    exchanges: ['TWSE', 'TPEX'],
    filter: [STOCK_DR],
  },
  japan: {
    dir: 'japan',
    label: 'Japan (TSE)',
    scanner: 'japan',
    suffix: '.T',
    limit: 5000,
    minExpected: 3000,
    fallbackSources: false,
    topRefresh: 60,
    exchanges: ['TSE'],
    filter: [STOCK_DR, PRIMARY],
  },
  korea: {
    dir: 'korea',
    label: 'South Korea (KRX / KOSDAQ)',
    scanner: 'korea',
    suffix: '.KS',
    limit: 4000,
    minExpected: 2000,
    fallbackSources: false,
    topRefresh: 50,
    exchanges: ['KRX'],
    filter: [STOCK_DR, PRIMARY],
  },
  australia: {
    dir: 'australia',
    label: 'Australia (ASX)',
    scanner: 'australia',
    suffix: '.AX',
    limit: 3000,
    minExpected: 1000,
    fallbackSources: false,
    topRefresh: 25,
    exchanges: ['ASX'],
    filter: [STOCK_DR, { left: 'exchange', operation: 'equal', right: 'ASX' }, PRIMARY],
  },
  singapore: {
    dir: 'singapore',
    label: 'Singapore (SGX)',
    scanner: 'singapore',
    suffix: '.SI',
    limit: 1000,
    minExpected: 300,
    fallbackSources: false,
    topRefresh: 20,
    exchanges: ['SGX'],
    filter: [STOCK_DR, PRIMARY],
  },
  in: {
    dir: 'in',
    label: 'India (NSE Primary Top 1,000)',
    scanner: 'india',
    suffix: '.NS',
    limit: 1000,
    minExpected: 800,
    fallbackSources: false,
    topRefresh: 30,
    exchanges: ['NSE'],
    filter: [STOCK_DR, { left: 'exchange', operation: 'equal', right: 'NSE' }, PRIMARY],
  },

  // Europe & Canada: full primary domestic listings
  uk: {
    dir: 'uk',
    label: 'United Kingdom (LSE Primary)',
    scanner: 'uk',
    suffix: '.L',
    limit: 2000,
    minExpected: 700,
    fallbackSources: false,
    topRefresh: 35,
    exchanges: ['LSE'],
    filter: [STOCK_DR, { left: 'exchange', operation: 'equal', right: 'LSE' }, PRIMARY],
  },
  germany: {
    dir: 'germany',
    label: 'Germany (XETR / FWB Primary)',
    scanner: 'germany',
    suffix: '.DE',
    limit: 1500,
    minExpected: 300,
    fallbackSources: false,
    topRefresh: 35,
    exchanges: ['XETR', 'FWB'],
    filter: [STOCK_DR, { left: 'exchange', operation: 'in_range', right: ['XETR', 'FWB'] }, PRIMARY],
  },
  france: {
    dir: 'france',
    label: 'France (Euronext Paris Primary)',
    scanner: 'france',
    suffix: '.PA',
    limit: 1000,
    minExpected: 400,
    fallbackSources: false,
    topRefresh: 30,
    exchanges: ['EURONEXT'],
    filter: [STOCK_DR, PRIMARY],
  },
  netherlands: {
    dir: 'netherlands',
    label: 'Netherlands (Euronext Amsterdam Primary)',
    scanner: 'netherlands',
    suffix: '.AS',
    limit: 500,
    minExpected: 60,
    fallbackSources: false,
    topRefresh: 20,
    exchanges: ['EURONEXT'],
    filter: [STOCK_DR, PRIMARY],
  },
  switzerland: {
    dir: 'switzerland',
    label: 'Switzerland (SIX Primary)',
    scanner: 'switzerland',
    suffix: '.SW',
    limit: 500,
    minExpected: 150,
    fallbackSources: false,
    topRefresh: 25,
    exchanges: ['SIX'],
    filter: [STOCK_DR, { left: 'exchange', operation: 'equal', right: 'SIX' }, PRIMARY],
  },
  denmark: {
    dir: 'denmark',
    label: 'Denmark (Nasdaq Copenhagen Primary)',
    scanner: 'denmark',
    suffix: '.CO',
    limit: 500,
    minExpected: 80,
    fallbackSources: false,
    topRefresh: 15,
    exchanges: ['OMXCOP'],
    filter: [STOCK_DR, PRIMARY],
  },
  finland: {
    dir: 'finland',
    label: 'Finland (Nasdaq Helsinki Primary)',
    scanner: 'finland',
    suffix: '.HE',
    limit: 500,
    minExpected: 100,
    fallbackSources: false,
    topRefresh: 15,
    exchanges: ['OMXHEX'],
    filter: [STOCK_DR, PRIMARY],
  },
  sweden: {
    dir: 'sweden',
    label: 'Sweden (Nasdaq Stockholm Primary)',
    scanner: 'sweden',
    suffix: '.ST',
    limit: 1200,
    minExpected: 400,
    fallbackSources: false,
    topRefresh: 20,
    exchanges: ['OMXSTO'],
    filter: [STOCK_DR, { left: 'exchange', operation: 'equal', right: 'OMXSTO' }, PRIMARY],
  },
  italy: {
    dir: 'italy',
    label: 'Italy (Borsa Italiana Primary)',
    scanner: 'italy',
    suffix: '.MI',
    limit: 800,
    minExpected: 250,
    fallbackSources: false,
    topRefresh: 20,
    exchanges: ['MIL'],
    filter: [STOCK_DR, { left: 'exchange', operation: 'equal', right: 'MIL' }, PRIMARY],
  },
  spain: {
    dir: 'spain',
    label: 'Spain (BME Primary)',
    scanner: 'spain',
    suffix: '.MC',
    limit: 500,
    minExpected: 150,
    fallbackSources: false,
    topRefresh: 15,
    exchanges: ['BME'],
    filter: [STOCK_DR, PRIMARY],
  },
  canada: {
    dir: 'canada',
    label: 'Canada (TSX Primary)',
    scanner: 'canada',
    suffix: '.TO',
    limit: 1200,
    minExpected: 400,
    fallbackSources: false,
    topRefresh: 25,
    exchanges: ['TSX'],
    filter: [STOCK_DR, { left: 'exchange', operation: 'equal', right: 'TSX' }, PRIMARY],
  },
};

export const MARKET_DIRS = new Set(Object.values(MARKETS).map((m) => m.dir));

export const EXCHANGE_TO_MARKET = {
  NASDAQ: 'us', NYSE: 'us', AMEX: 'us', ARCA: 'us', NYSEARCA: 'us', OTC: 'us',
  SSE: 'china', SZSE: 'china', BSE: 'china',
  HKEX: 'hongkong',
  TWSE: 'taiwan', TPEX: 'taiwan',
  TSE: 'japan', TYO: 'japan',
  KRX: 'korea', KOSDAQ: 'korea',
  LSE: 'uk',
  XETR: 'germany', FWB: 'germany',
  EURONEXT: 'france',
  SIX: 'switzerland',
  OMXCOP: 'denmark',
  OMXHEX: 'finland',
  OMXSTO: 'sweden',
  MIL: 'italy',
  BME: 'spain',
  TSX: 'canada',
  ASX: 'australia',
  SGX: 'singapore',
  NSE: 'in',
};

export const SUFFIX_TO_MARKET = {
  SS: ['china', 'SSE'], SH: ['china', 'SSE'], SZ: ['china', 'SZSE'],
  HK: ['hongkong', 'HKEX'],
  TW: ['taiwan', 'TWSE'], TWO: ['taiwan', 'TPEX'],
  T: ['japan', 'TSE'],
  KS: ['korea', 'KRX'], KQ: ['korea', 'KRX'],
  L: ['uk', 'LSE'],
  DE: ['germany', 'XETR'], F: ['germany', 'FWB'],
  PA: ['france', 'EURONEXT'], AS: ['netherlands', 'EURONEXT'],
  SW: ['switzerland', 'SIX'], S: ['switzerland', 'SIX'],
  CO: ['denmark', 'OMXCOP'], HE: ['finland', 'OMXHEX'], ST: ['sweden', 'OMXSTO'],
  MI: ['italy', 'MIL'], MC: ['spain', 'BME'],
  TO: ['canada', 'TSX'], AX: ['australia', 'ASX'], SI: ['singapore', 'SGX'],
  NS: ['in', 'NSE'],
};

export function toYahooTicker(market, symbol) {
  if (market === 'us') return symbol;
  if (market === 'china') return `${symbol}${'69'.includes(symbol[0]) ? '.SS' : '.SZ'}`;
  if (market === 'hongkong') return `${symbol.padStart(4, '0')}.HK`;
  const suf = MARKETS[market]?.suffix || '';
  return `${symbol}${suf}`;
}

/** Parse "NASDAQ:NVDA", "us:NVDA", "300308.SZ", "0700.HK", "NVDA" -> { market, exchange, symbol, yahooTicker } */
export function parseTicker(raw) {
  const s = String(raw || '').trim();
  const up = s.toUpperCase();
  let market, exchange = null, symbol;

  if (s.includes(':')) {
    const [prefix, code] = s.split(':', 2);
    symbol = code.trim().toUpperCase();
    const low = prefix.trim().toLowerCase();
    if (MARKET_DIRS.has(low)) {
      market = low;
    } else {
      exchange = prefix.trim().toUpperCase();
      market = EXCHANGE_TO_MARKET[exchange] || 'us';
    }
  } else if (/^[0-9A-Z.\-]+\.[A-Z]{1,3}$/.test(up) && SUFFIX_TO_MARKET[up.split('.').pop()]) {
    const suf = up.split('.').pop();
    symbol = up.slice(0, -suf.length - 1);
    [market, exchange] = SUFFIX_TO_MARKET[suf];
  } else {
    symbol = up;
    if (/^\d{6}$/.test(symbol)) {
      market = 'china';
      exchange = '69'.includes(symbol[0]) ? 'SSE' : 'SZSE';
    } else if (/^\d{1,5}$/.test(symbol)) {
      market = 'hongkong';
      exchange = 'HKEX';
    } else {
      market = 'us';
    }
  }

  symbol = symbol.replace(/[^A-Z0-9_.-]/g, '');
  if (market === 'hongkong') symbol = symbol.replace(/^0+/, '') || '0';

  return { market, exchange, symbol, yahooTicker: toYahooTicker(market, symbol) };
}
