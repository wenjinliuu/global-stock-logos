/**
 * 20 core global equity markets + 4 high-liquidity ETF markets (merged into logos/{market}/)
 * + full global Cryptocurrency coverage (logos/crypto/).
 *
 * Fields:
 *   dir                  - target directory under logos/ (defaults to key)
 *   asset                - 'stock' (default) | 'etf' | 'crypto'
 *   sortBy               - TradingView sort field (defaults to 'market_cap_basic')
 *   targetCap            - optional post-filter cap on accepted tickers per scan job
 *   excludeSingleStockLev - skip single-stock 2x/3x/inverse & option-income wrappers
 *   dedupeHkCounter      - skip HK 8xxxx/9xxxx RMB/USD duplicate counters on HK ETFs
 *   pinnedTickers        - high-importance tickers guaranteed even if AUM fluctuates
 *   minExpected          - health-check floor: fail loudly if TradingView returns fewer rows
 *   fallbackSources      - if true, try LogoAPI.sh / FMP when TradingView lacks a logoid
 *   topRefresh           - number of top leaders monitored quarterly for rebrands / recycled tickers
 */

const STOCK_DR = { left: 'type', operation: 'in_range', right: ['stock', 'dr'] };
const ETF_FUND = { left: 'type', operation: 'equal', right: 'fund' };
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

  // High-liquidity ETFs (merged into logos/{market}/{TICKER}.svg, zero ticker collision with stocks)
  us_etf: {
    dir: 'us',
    asset: 'etf',
    label: 'United States High-Liquidity ETFs (Top 500 by AUM, excl. single-stock leveraged)',
    scanner: 'america',
    suffix: '',
    sortBy: 'aum',
    limit: 650,
    targetCap: 500,
    minExpected: 400,
    excludeSingleStockLev: true,
    fallbackSources: false,
    topRefresh: 0,
    exchanges: ['AMEX', 'NASDAQ', 'NYSE', 'CBOE'],
    filter: [
      ETF_FUND,
      { left: 'subtype', operation: 'in_range', right: ['etf', 'etn'] },
      { left: 'exchange', operation: 'in_range', right: ['NASDAQ', 'NYSE', 'AMEX', 'CBOE'] },
    ],
    pinnedTickers: [
      'AMEX:SPY', 'NASDAQ:QQQ', 'AMEX:VOO', 'AMEX:IVV', 'AMEX:VTI', 'NASDAQ:QQQM',
      'NASDAQ:SMH', 'NASDAQ:SOXX', 'AMEX:XLK', 'AMEX:XLF', 'AMEX:XLE', 'AMEX:XLV',
      'AMEX:XLI', 'AMEX:XLY', 'AMEX:XLP', 'AMEX:XLU', 'AMEX:XLB', 'AMEX:XLC', 'AMEX:XLRE',
      'AMEX:GLD', 'AMEX:IAU', 'AMEX:SLV', 'AMEX:USO', 'AMEX:UNG',
      'NASDAQ:TLT', 'AMEX:AGG', 'NASDAQ:BND', 'NASDAQ:SHV', 'AMEX:SGOV', 'AMEX:HYG',
      'NASDAQ:IBIT', 'CBOE:FBTC', 'CBOE:ARKB', 'AMEX:BITB', 'NASDAQ:ETHA', 'AMEX:BITO',
      'CBOE:ARKK', 'AMEX:KWEB', 'AMEX:FXI', 'AMEX:MCHI', 'AMEX:ASHR',
      'AMEX:JEPI', 'NASDAQ:JEPQ', 'AMEX:SCHD', 'AMEX:IWM', 'AMEX:DIA', 'AMEX:EEM', 'AMEX:EFA', 'AMEX:VNQ',
      'NASDAQ:TQQQ', 'NASDAQ:SQQQ', 'AMEX:SOXL', 'AMEX:SOXS', 'AMEX:UPRO', 'AMEX:SPXL', 'CBOE:UVXY',
    ],
  },
  china_etf: {
    dir: 'china',
    asset: 'etf',
    label: 'China A-Share High-Liquidity ETFs (Top 200 by AUM)',
    scanner: 'china',
    suffix: '.SS',
    sortBy: 'aum',
    limit: 260,
    targetCap: 200,
    minExpected: 150,
    fallbackSources: false,
    topRefresh: 0,
    exchanges: ['SSE', 'SZSE'],
    filter: [ETF_FUND, { left: 'subtype', operation: 'equal', right: 'etf' }],
    pinnedTickers: [
      'SSE:510300', 'SSE:510310', 'SSE:510330', 'SZSE:159919', 'SSE:588000', 'SSE:588080',
      'SZSE:159915', 'SSE:510050', 'SSE:510500', 'SSE:512100', 'SSE:512480', 'SSE:588200',
      'SSE:512880', 'SSE:518880', 'SZSE:159934', 'SSE:513050', 'SSE:513180', 'SSE:513100',
      'SSE:513500', 'SSE:512010', 'SSE:512690', 'SSE:512660', 'SSE:512800', 'SSE:511090',
    ],
  },
  hk_etf: {
    dir: 'hongkong',
    asset: 'etf',
    label: 'Hong Kong High-Liquidity ETFs (Top 50 distinct by AUM)',
    scanner: 'hongkong',
    suffix: '.HK',
    sortBy: 'aum',
    limit: 140,
    targetCap: 50,
    minExpected: 35,
    dedupeHkCounter: true,
    fallbackSources: false,
    topRefresh: 0,
    exchanges: ['HKEX'],
    filter: [ETF_FUND, { left: 'subtype', operation: 'equal', right: 'etf' }],
    pinnedTickers: [
      'HKEX:2800', 'HKEX:3033', 'HKEX:2828', 'HKEX:3067', 'HKEX:2840',
      'HKEX:3042', 'HKEX:3439', 'HKEX:3110', 'HKEX:3455',
    ],
  },
  tw_etf: {
    dir: 'taiwan',
    asset: 'etf',
    label: 'Taiwan High-Liquidity ETFs (Top 50 by AUM)',
    scanner: 'taiwan',
    suffix: '.TW',
    sortBy: 'aum',
    limit: 80,
    targetCap: 50,
    minExpected: 35,
    fallbackSources: false,
    topRefresh: 0,
    exchanges: ['TWSE', 'TPEX'],
    filter: [ETF_FUND, { left: 'subtype', operation: 'equal', right: 'etf' }],
    pinnedTickers: [
      'TWSE:0050', 'TWSE:0056', 'TWSE:00878', 'TWSE:00919', 'TWSE:006208',
      'TWSE:00679B', 'TWSE:0052', 'TWSE:00881', 'TWSE:00929', 'TWSE:00631L',
    ],
  },

  // Full Cryptocurrency coverage (logos/crypto/{SYMBOL}.svg, deduplicated by market cap)
  crypto: {
    dir: 'crypto',
    asset: 'crypto',
    label: 'Cryptocurrencies (Full TradingView Coin Universe)',
    scanner: 'coin',
    suffix: '-USD',
    sortBy: 'market_cap_calc',
    limit: 5000,
    minExpected: 1500,
    fallbackSources: false,
    topRefresh: 50,
    exchanges: ['CRYPTO'],
    filter: [],
  },
};

/**
 * Filter out single-stock leveraged / inverse / synthetic option-income wrappers
 * (e.g. NVDL 2x NVDA, TSLL 2x TSLA, CONL 2x COIN, MSTU/MSTX 2x MSTR, YieldMax NVDY/TSLY)
 * while keeping broad/sector leveraged index ETFs like TQQQ, SQQQ, SOXL, SOXS, UPRO, SPXL.
 */
const SINGLE_STOCK_LEV_SYMS = new Set([
  'NVDL', 'NVDX', 'NVDU', 'NVDD', 'NVD', 'NVDQ', 'NVDY',
  'TSLL', 'TSLT', 'TSLQ', 'TSLZ', 'TSDD', 'TSLY',
  'CONL', 'CONY', 'MSTU', 'MSTX', 'MSTZ', 'MSTY',
  'PLTU', 'PLTD', 'PLTY', 'AMDL', 'AMDD', 'METU', 'MUU', 'AAPU', 'AAPD',
  'MSFU', 'MSFD', 'GGLL', 'GGLS', 'AMZU', 'AMZD', 'BABX', 'SMCX', 'NFLX2', 'ARMU',
]);

export function isSingleStockLeveragedEtf(symbol, desc = '') {
  const sym = String(symbol || '').toUpperCase();
  if (SINGLE_STOCK_LEV_SYMS.has(sym)) return true;
  const d = String(desc || '');
  if (/yieldmax\b.*option income/i.test(d)) return true;
  if (/roundhill\b.*weeklypay/i.test(d)) return true;
  if (/(graniteshares|t-rex|tradr|defiance\s+daily\s+target)\b.*\b(1\.5x|1\.75x|2x|3x|-1x|-2x|long|short|inverse)\b/i.test(d)) {
    // Allow if explicitly tracking a multi-stock index/sector rather than a single company ticker
    if (!/\b(index|nasdaq|s&p|semiconductor|gold|silver|oil|bitcoin|ether|crypto|treasury)\b/i.test(d)) return true;
  }
  if (/direxion\s+daily\s+[A-Z]{2,5}\s+(bull|bear)\s+[123]x/i.test(d)) return true;
  if (/\b(1\.5x|1\.75x|2x|3x|-1x|-2x)\s+(long|short|inverse)\s+(NVDA|TSLA|AAPL|MSFT|AMZN|GOOGL|META|AMD|COIN|MSTR|PLTR|NFLX|MU|AVGO|ARM|BABA|SMCI|INTC|ORCL|UBER|TSM)\b/i.test(d)) {
    return true;
  }
  return false;
}

/**
 * Classify an ETF into 6 clean canonical categories:
 *   broad | sector | bond | commodity | crypto_fx | leveraged
 */
export function classifyEtf(symbol, desc = '', assetClass = '', category = '', focus = '', zh = '') {
  const sym = String(symbol || '').toUpperCase();
  const text = `${desc} ${focus} ${zh}`;
  const cls = String(assetClass || '').toLowerCase();
  const cat = String(category || '').toLowerCase();

  // 1. Leveraged / Inverse (exclude "Ultra-Short" duration bond funds!)
  const isBondUltraShort = /ultra[- ]?short\s+(bond|income|treasury|duration|maturity|muni)/i.test(text) || cls.includes('fixed income');
  if (!isBondUltraShort && (
    /^(TQQQ|SQQQ|SOXL|SOXS|QLD|SSO|SPXL|SPXS|UPRO|SDOW|UDOW|TECL|TECS|FAS|FAZ|LABU|LABD|TMF|TMV|BOIL|KOLD|UVXY|SVXY|FNGU|BULZ|00631L|00632R|7200|7226|7500|7552)$/.test(sym) ||
    /\b(2x|3x|-1x|-2x|-3x|ultrapro|ultrashort|bull\s*[23]x|bear\s*[123]x|leveraged|inverse)\b/i.test(text) ||
    /(正2|反1|兩倍|两倍|反向|杠杆|槓桿)/.test(text)
  )) {
    return 'leveraged';
  }

  // 2. Crypto & FX
  if (
    cls.includes('currency') ||
    /^(IBIT|FBTC|GBTC|BITB|ARKB|HODL|ETHA|ETHE|FETH|BITO|UUP|FXE|FXY|3042|3439|3008|3046)$/.test(sym) ||
    /\b(bitcoin|ethereum|ether\b|solana|crypto|blockchain|digital asset|us dollar index|currency)\b/i.test(text) ||
    /(比特币|比特幣|以太坊|以太幣|虚拟资产|虛擬資產)/.test(text)
  ) {
    return 'crypto_fx';
  }

  // 3. Commodities
  if (
    cls.includes('commodit') ||
    /^(GLD|IAU|GLDM|SGOL|SLV|USO|UNG|DBC|PDBC|COPX|URA|518880|159934|159937|2840)$/.test(sym) ||
    /\b(gold|silver|precious metal|crude oil|natural gas|commodit|copper|uranium|agriculture)\b/i.test(text) ||
    /(黄金|黃金|白银|白銀|原油|豆粕|有色金属|商品)/.test(text)
  ) {
    return 'commodity';
  }

  // 4. Fixed Income & Bonds
  if (
    cls.includes('fixed income') ||
    /\b(treasury|bond|fixed income|municipal|muni|corporate credit|high yield|investment grade|aggregate|floating rate|tips|t-bill|short-term|ultra-short)\b/i.test(text) ||
    /(国债|國債|美债|美債|公司债|公司債|信用债|政金债|短融|城投债|可转债|可轉債|投等债|投等債|债券|債券|货币|貨幣|沛富)/.test(text)
  ) {
    return 'bond';
  }

  // 5. Broad Market & Dividend override (before Sector, so STAR 50 / ChiNext / CSI 300 / HSI / 0050 stay Broad)
  if (
    /^(SPY|VOO|IVV|VTI|QQQ|QQQM|IWM|DIA|VEA|VWO|IEFA|IEMG|EFA|EEM|VUG|VTV|SCHD|JEPI|JEPQ|VXUS|VT|RSP|MDY|IJH|IJR|ACWI|510300|510310|510330|159919|510050|510500|512100|588000|588080|159915|513100|513500|2800|2828|3455|0050|0056|00878|00919|006208)$/.test(sym) ||
    /(沪深300|中证500|中证1000|中证A500|上证50|科创50|科创板50|创业板|恒生指数|盈富基金|恒生中国企业|台湾50|台灣50|高股息|高息|红利|紅利)/.test(text)
  ) {
    return 'broad';
  }

  // 6. Sector & Thematic
  if (
    cat.includes('sector') ||
    /\b(semiconductor|technology|tech\b|health\s*care|biotech|pharma|financial|bank|energy|industrial|consumer|utility|utilities|real estate|reit|defense|aerospace|cyber|cloud|robotics|artificial intelligence|clean energy|solar|internet|software|telecom|materials|innovation|ark\b)\b/i.test(text) ||
    /(半导体|半導體|芯片|晶片|科技|人工智能|AI|医药|醫藥|医疗|醫療|证券|證券|券商|银行|銀行|军工|軍工|新能源|光伏|电池|電池|消费|消費|白酒|酒|传媒|傳媒|游戏|遊戲|通信|机器人|機器人|恒生科技|中概互联|互联网|互聯網|创新药|汽車|汽车|电力|電力|稀土|煤炭|钢铁|化工|地产|地產)/.test(text)
  ) {
    return 'sector';
  }

  return 'broad';
}

export const MARKET_DIRS = new Set(Object.values(MARKETS).map((m) => m.dir));

export const EXCHANGE_TO_MARKET = {
  NASDAQ: 'us', NYSE: 'us', AMEX: 'us', ARCA: 'us', NYSEARCA: 'us', CBOE: 'us', BATS: 'us', OTC: 'us',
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
  CRYPTO: 'crypto',
  BINANCE: 'crypto',
  COINBASE: 'crypto',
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
