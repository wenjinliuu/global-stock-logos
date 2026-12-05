/**
 * 20 core global equity markets (Route 1 + 2: GitHub Raw + GitHub Pages, 1 GB limit).
 *
 * - US: Full NYSE / NASDAQ / AMEX main-board + full OTC (excludes preferred-share duplicates)
 * - East Asia & APAC: Full China A-shares, Hong Kong, Taiwan, Japan, South Korea, Australia, Singapore + India NSE Top 1,000
 * - Europe & Canada: Full primary domestic listings (UK, Germany, France, Netherlands, Switzerland,
 *   Denmark, Finland, Sweden, Italy, Spain, Canada TSX)
 */

const STOCK_DR = { left: 'type', operation: 'in_range', right: ['stock', 'dr'] };
const PRIMARY = { left: 'is_primary', operation: 'equal', right: true };

export const MARKETS = {
  // Americas (US full main-board + full OTC, excluding preferred-share duplicates)
  us: {
    label: 'United States (NYSE / NASDAQ / AMEX + OTC)',
    scanner: 'america',
    suffix: '',
    limit: 20000,
    excludePreferred: true,
    keepAllExisting: false,
    exchanges: ['NASDAQ', 'NYSE', 'AMEX', 'OTC'],
    filter: [
      STOCK_DR,
      { left: 'exchange', operation: 'in_range', right: ['NASDAQ', 'NYSE', 'AMEX', 'OTC'] },
    ],
  },
  canada: {
    label: 'Canada (TSX Primary)',
    scanner: 'canada',
    suffix: '.TO',
    limit: 2000,
    exchanges: ['TSX'],
    filter: [STOCK_DR, { left: 'exchange', operation: 'equal', right: 'TSX' }, PRIMARY],
  },

  // East Asia & APAC (Full coverage)
  china: {
    label: 'China A-Shares (SSE / SZSE / BSE)',
    scanner: 'china',
    suffix: '.SS',
    limit: 8000,
    keepAllExisting: true,
    exchanges: ['SSE', 'SZSE', 'BSE'],
    filter: [STOCK_DR],
  },
  hongkong: {
    label: 'Hong Kong (HKEX)',
    scanner: 'hongkong',
    suffix: '.HK',
    limit: 5000,
    keepAllExisting: true,
    exchanges: ['HKEX'],
    filter: [STOCK_DR],
  },
  taiwan: {
    label: 'Taiwan (TWSE / TPEx)',
    scanner: 'taiwan',
    suffix: '.TW',
    limit: 5000,
    keepAllExisting: true,
    exchanges: ['TWSE', 'TPEX'],
    filter: [STOCK_DR],
  },
  japan: {
    label: 'Japan (TSE Primary Full)',
    scanner: 'japan',
    suffix: '.T',
    limit: 5000,
    keepAllExisting: true,
    exchanges: ['TSE'],
    filter: [STOCK_DR, PRIMARY],
  },
  korea: {
    label: 'South Korea (KRX / KOSDAQ Primary Full)',
    scanner: 'korea',
    suffix: '.KS',
    limit: 4000,
    keepAllExisting: true,
    exchanges: ['KRX'],
    filter: [STOCK_DR, PRIMARY],
  },
  australia: {
    label: 'Australia (ASX Primary Full)',
    scanner: 'australia',
    suffix: '.AX',
    limit: 3000,
    exchanges: ['ASX'],
    filter: [STOCK_DR, { left: 'exchange', operation: 'equal', right: 'ASX' }, PRIMARY],
  },
  singapore: {
    label: 'Singapore (SGX Primary Full)',
    scanner: 'singapore',
    suffix: '.SI',
    limit: 1000,
    exchanges: ['SGX'],
    filter: [STOCK_DR, PRIMARY],
  },
  in: {
    label: 'India (NSE Primary Top 1,000)',
    scanner: 'india',
    suffix: '.NS',
    limit: 1000,
    exchanges: ['NSE'],
    filter: [STOCK_DR, { left: 'exchange', operation: 'equal', right: 'NSE' }, PRIMARY],
  },

  // Europe (Primary domestic listings, excluding foreign cross-listed shadows)
  uk: {
    label: 'United Kingdom (LSE Primary)',
    scanner: 'uk',
    suffix: '.L',
    limit: 2000,
    exchanges: ['LSE'],
    filter: [STOCK_DR, { left: 'exchange', operation: 'equal', right: 'LSE' }, PRIMARY],
  },
  germany: {
    label: 'Germany (XETR / FWB Primary)',
    scanner: 'germany',
    suffix: '.DE',
    limit: 1500,
    exchanges: ['XETR', 'FWB'],
    filter: [STOCK_DR, { left: 'exchange', operation: 'in_range', right: ['XETR', 'FWB'] }, PRIMARY],
  },
  france: {
    label: 'France (Euronext Paris Primary)',
    scanner: 'france',
    suffix: '.PA',
    limit: 1500,
    exchanges: ['EURONEXT'],
    filter: [STOCK_DR, PRIMARY],
  },
  netherlands: {
    label: 'Netherlands (Euronext Amsterdam Primary)',
    scanner: 'netherlands',
    suffix: '.AS',
    limit: 500,
    exchanges: ['EURONEXT'],
    filter: [STOCK_DR, PRIMARY],
  },
  switzerland: {
    label: 'Switzerland (SIX Primary)',
    scanner: 'switzerland',
    suffix: '.SW',
    limit: 800,
    exchanges: ['SIX'],
    filter: [STOCK_DR, { left: 'exchange', operation: 'equal', right: 'SIX' }, PRIMARY],
  },
  denmark: {
    label: 'Denmark (Nasdaq Copenhagen Primary)',
    scanner: 'denmark',
    suffix: '.CO',
    limit: 500,
    exchanges: ['OMXCOP'],
    filter: [STOCK_DR, PRIMARY],
  },
  finland: {
    label: 'Finland (Nasdaq Helsinki Primary)',
    scanner: 'finland',
    suffix: '.HE',
    limit: 500,
    exchanges: ['OMXHEX'],
    filter: [STOCK_DR, PRIMARY],
  },
  sweden: {
    label: 'Sweden (Nasdaq Stockholm Primary)',
    scanner: 'sweden',
    suffix: '.ST',
    limit: 1200,
    exchanges: ['OMXSTO'],
    filter: [STOCK_DR, { left: 'exchange', operation: 'equal', right: 'OMXSTO' }, PRIMARY],
  },
  italy: {
    label: 'Italy (Borsa Italiana Primary)',
    scanner: 'italy',
    suffix: '.MI',
    limit: 1000,
    exchanges: ['MIL'],
    filter: [STOCK_DR, { left: 'exchange', operation: 'equal', right: 'MIL' }, PRIMARY],
  },
  spain: {
    label: 'Spain (BME Primary)',
    scanner: 'spain',
    suffix: '.MC',
    limit: 600,
    exchanges: ['BME'],
    filter: [STOCK_DR, PRIMARY],
  },
};

export const EXCHANGE_TO_MARKET = {
  NASDAQ: 'us', NYSE: 'us', AMEX: 'us', ARCA: 'us', NYSEARCA: 'us', OTC: 'us', CBOE: 'us',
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

/** Parse "NASDAQ:NVDA", "us:NVDA", "300308.SZ", "0700.HK", "NVDA" -> { market, exchange, symbol, yahooTicker } */
export function parseTicker(raw) {
  const s = String(raw || '').trim();
  const up = s.toUpperCase();
  let market, exchange = null, symbol;

  if (s.includes(':')) {
    const [prefix, code] = s.split(':', 2);
    symbol = code.trim().toUpperCase();
    const low = prefix.trim().toLowerCase();
    if (MARKETS[low]) {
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

  let yahooSuffix = MARKETS[market]?.suffix || '';
  if (market === 'china') yahooSuffix = '69'.includes(symbol[0]) ? '.SS' : '.SZ';
  const yahooSym = market === 'hongkong' ? symbol.padStart(4, '0') : symbol;
  return { market, exchange, symbol, yahooTicker: `${yahooSym}${yahooSuffix}` };
}
