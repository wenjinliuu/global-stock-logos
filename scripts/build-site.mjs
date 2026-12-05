/**
 * Builds lightweight static data indexes for the GitHub Pages frontend showcase (index.html):
 *   - data/catalog.tsv  (1 sorted line per asset: market\tsymbol\text\texchange\tzh\ten\tasset\tetf_cat)
 *   - data/meta.json    (summary counts by market/asset/ETF category + top display orders + curated list)
 *
 * Modes:
 *   node scripts/build-site.mjs          # fast incremental update (preserves cached stock names; refreshes ETF & crypto metadata)
 *   node scripts/build-site.mjs --full   # full refresh of company names across all markets
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { MARKETS, classifyEtf, isSingleStockLeveragedEtf } from './markets.mjs';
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
const cleanField = (s) =>
  String(s || '')
    .replace(/[\uFF01-\uFF5E]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0))
    .replace(/[\t\r\n]+/g, ' ')
    .replace(/\u3000+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();

// Curated Simplified Chinese names for flagship US ETFs & Top Cryptocurrencies
const ETF_ZH = {
  'us/SPY': '标普500 ETF (SPDR)',
  'us/VOO': '标普500 ETF (先锋)',
  'us/IVV': '标普500 ETF (安硕)',
  'us/QQQ': '纳斯达克100 ETF',
  'us/QQQM': '纳斯达克100 迷你ETF',
  'us/VTI': '美股全市场 ETF',
  'us/IWM': '罗素2000 小盘股ETF',
  'us/DIA': '道琼斯工业指数 ETF',
  'us/VEA': '发达市场 ETF',
  'us/VWO': '新兴市场 ETF (先锋)',
  'us/EEM': '新兴市场 ETF (安硕)',
  'us/EFA': '欧澳远东发达市场 ETF',
  'us/VUG': '美国成长股 ETF',
  'us/VTV': '美国价值股 ETF',
  'us/VXUS': '除美国外全球股市 ETF',
  'us/SMH': '半导体 ETF (VanEck)',
  'us/SOXX': '半导体 ETF (安硕)',
  'us/XLK': '美股科技行业 ETF',
  'us/XLF': '美股金融行业 ETF',
  'us/XLE': '美股能源行业 ETF',
  'us/XLV': '美股医疗行业 ETF',
  'us/XLI': '美股工业行业 ETF',
  'us/XLY': '美股可选消费 ETF',
  'us/XLP': '美股必选消费 ETF',
  'us/XLU': '美股公用事业 ETF',
  'us/XLB': '美股原材料 ETF',
  'us/XLC': '美股通信服务 ETF',
  'us/XLRE': '美股房地产 ETF',
  'us/ARKK': '方舟创新 ETF',
  'us/KWEB': '中概互联网 ETF',
  'us/FXI': '中国大盘股 ETF',
  'us/MCHI': 'MSCI中国 ETF',
  'us/ASHR': '沪深300 A股 ETF',
  'us/VNQ': '美国房地产信托 ETF',
  'us/SCHD': '美国高股息红利 ETF',
  'us/JEPI': '摩根大通高股息收益 ETF',
  'us/JEPQ': '纳指高股息备兑收益 ETF',
  'us/GLD': '黄金现货 ETF (SPDR)',
  'us/IAU': '黄金现货 ETF (安硕)',
  'us/SLV': '白银现货 ETF',
  'us/USO': '美国原油 ETF',
  'us/UNG': '美国天然气 ETF',
  'us/TLT': '20年+长期美债 ETF',
  'us/IEF': '7-10年中期美债 ETF',
  'us/SHY': '1-3年短期美债 ETF',
  'us/SHV': '超短期美债 ETF',
  'us/SGOV': '0-3个月超短美债 ETF',
  'us/BIL': '1-3个月国库券 ETF',
  'us/BND': '美国全债券市场 ETF',
  'us/AGG': '美国综合债券 ETF',
  'us/HYG': '高收益企业债 ETF',
  'us/LQD': '投资级企业债 ETF',
  'us/IBIT': '比特币现货 ETF (贝莱德)',
  'us/FBTC': '比特币现货 ETF (富达)',
  'us/GBTC': '灰度比特币信托 ETF',
  'us/ETHA': '以太坊现货 ETF (贝莱德)',
  'us/TQQQ': '3倍做多纳指100 ETF',
  'us/SQQQ': '3倍做空纳指100 ETF',
  'us/SOXL': '3倍做多半导体 ETF',
  'us/SOXS': '3倍做空半导体 ETF',
  'us/UPRO': '3倍做多标普500 ETF',
  'us/SPXL': '3倍做多标普500 ETF (Direxion)',
  'us/QLD': '2倍做多纳指100 ETF',
  'us/SSO': '2倍做多标普500 ETF',
  'us/UVXY': '1.5倍做多恐慌指数 VIX',
  'us/TMF': '3倍做多20年美债 ETF',
  'us/FNGU': '3倍做多美股科技巨头 ETN',
  'hongkong/2800': '盈富基金',
  'hongkong/3033': '南方恒生科技 ETF',
  'hongkong/2828': '恒生中国企业 ETF',
  'hongkong/2840': 'SPDR 黄金 ETF',
  'hongkong/3067': '安硕恒生科技 ETF',
  'hongkong/3042': '华夏比特币现货 ETF',
  'taiwan/0050': '元大台湾50 ETF',
  'taiwan/0056': '元大高股息 ETF',
  'taiwan/00878': '国泰永续高股息 ETF',
  'taiwan/00919': '群益台湾精选高息 ETF',
  'taiwan/006208': '富邦台50 ETF',
  'taiwan/00679B': '元大美债20年 ETF',
  'taiwan/00631L': '元大台湾50正2 ETF',
};

const CRYPTO_ZH = {
  BTC: '比特币', ETH: '以太坊', USDT: '泰达币', USDC: 'USDC 稳定币', BNB: '币安币',
  XRP: '瑞波币', SOL: '索拉纳', TRX: '波场', DOGE: '狗狗币', ADA: '艾达币',
  AVAX: '雪崩', LINK: '链环', DOT: '波卡', LTC: '莱特币', BCH: '比特币现金',
  SHIB: '柴犬币', TON: '开放网络', SUI: 'Sui 公链', XLM: '恒星币', HYPE: 'Hyperliquid',
  UNI: 'Uniswap', AAVE: 'Aave', PEPE: '佩佩币', NEAR: 'Near 协议', APT: 'Aptos',
  ARB: 'Arbitrum', OP: 'Optimism', ATOM: '宇宙币', FIL: '文件币', ETC: '以太经典',
  XMR: '门罗币', ZEC: '大零币', STETH: '质押以太坊', WBTC: '包装比特币', DAI: 'Dai 稳定币',
  USDS: 'USDS 稳定币', USDE: 'Ethena 美元', PYUSD: 'PayPal 美元', FDUSD: 'FDUSD 稳定币',
  ICP: '互联网计算机', HBAR: 'Hedera', VET: '唯链', ALGO: 'Algorand', RENDER: 'Render',
  FET: '人工智能联盟', TAO: 'Bittensor', INJ: 'Injective', WLD: '世界币', ONDO: 'Ondo 金融',
  ENA: 'Ethena', MKR: 'Maker', LDO: 'Lido', CRV: 'Curve', SUSHI: '寿司币',
  COMP: 'Compound', SNX: 'Synthetix', SAND: '沙盒', MANA: '曼娜', AXS: 'Axie Infinity',
  GALA: 'Gala', CHZ: 'Chiliz', CRO: 'Cronos', OKB: 'OKB', LEO: 'LEO 代币',
  MNT: 'Mantle', KAS: 'Kaspa', SEI: 'Sei', TIA: 'Celestia', JUP: 'Jupiter',
  PYTH: 'Pyth 预言机', WIF: '狗帽币', BONK: 'Bonk', FLOKI: 'Floki', PENGU: '胖企鹅',
  TRUMP: '特朗普币', POL: 'Polygon', MATIC: 'Polygon', EIGEN: 'EigenLayer', PENDLE: 'Pendle',
  CAKE: 'PancakeSwap', RUNE: 'THORChain', GRT: 'The Graph', IMX: 'Immutable', STX: 'Stacks',
  FLOW: 'Flow', EOS: '柚子币', NEO: '小蚁币', QNT: 'Quant', XTZ: 'Tezos',
  DASH: '达世币', IOTA: '埃欧塔', BSV: '比特币SV', PAXG: 'PAX 黄金币', XAUT: '泰达黄金',
};

const FLAGSHIP_ETF_ORDER = [
  'us/SPY', 'us/QQQ', 'us/VOO', 'us/IVV', 'us/VTI', 'us/SMH', 'us/SOXX', 'us/XLK',
  'us/GLD', 'us/SLV', 'us/TLT', 'us/IBIT', 'us/FBTC', 'us/ETHA', 'us/ARKK', 'us/KWEB',
  'us/SCHD', 'us/JEPI', 'us/TQQQ', 'us/SQQQ', 'us/SOXL', 'us/IWM', 'us/DIA', 'us/BND',
  'china/510300', 'china/588000', 'china/159915', 'china/510050', 'china/510500', 'china/512100',
  'china/512480', 'china/512880', 'china/518880', 'china/513180', 'china/513050', 'china/513100',
  'hongkong/2800', 'hongkong/3033', 'hongkong/2828', 'hongkong/2840', 'hongkong/3067', 'hongkong/3042',
  'taiwan/0050', 'taiwan/0056', 'taiwan/00878', 'taiwan/00919', 'taiwan/006208', 'taiwan/00679B',
];

async function tvScanGeneric(region, { filter, columns, sortBy = 'market_cap_basic', limit = 5000, lang = 'en', pinnedTickers = null }) {
  const rows = [];
  const PAGE = 5000;
  for (let start = 0; start < limit; start += PAGE) {
    const end = Math.min(start + PAGE, limit);
    const body = {
      options: { lang },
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
          const data = (await res.json()).data || [];
          rows.push(...data);
          ok = true;
          if (data.length < end - start) break;
          break;
        }
      } catch {}
      await sleep(1200 * (attempt + 1));
    }
    if (!ok || rows.length < end) break;
  }

  if (pinnedTickers?.length) {
    try {
      const res = await fetch(`https://scanner.tradingview.com/${region}/scan`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'User-Agent': UA },
        body: JSON.stringify({ options: { lang }, symbols: { tickers: pinnedTickers }, columns }),
        signal: AbortSignal.timeout(30000),
      });
      if (res.ok) rows.push(...((await res.json()).data || []));
    } catch {}
  }
  return rows;
}

function normSym(dir, raw) {
  let sym = String(raw || '').toUpperCase().trim().replace(/[^A-Z0-9_.-]/g, '');
  if (dir === 'hongkong') sym = sym.replace(/^0+/, '') || '0';
  return sym;
}

// 1. Load existing catalog.tsv as cache (supports both 6-col legacy & 8-col schema)
const existing = new Map();
if (!fullMode && fs.existsSync(CATALOG_FILE)) {
  const lines = fs.readFileSync(CATALOG_FILE, 'utf8').split(/\r?\n/).slice(1);
  for (const line of lines) {
    if (!line) continue;
    const [market, symbol, ext, exchange, zh, en, asset, etfCat] = line.split('\t');
    if (market && symbol) {
      existing.set(`${market}/${symbol}`, {
        ext,
        exchange: exchange || '',
        zh: zh || '',
        en: en || '',
        asset: asset || (market === 'crypto' ? 'crypto' : 'stock'),
        etfCat: etfCat || '',
      });
    }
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
    if (!bySym.has(symbol) || ext === 'svg') bySym.set(symbol, ext);
  }
  const syms = [...bySym.keys()].sort();
  countsByMarket[market] = syms.length;
  for (const symbol of syms) diskFiles.push({ market, symbol, ext: bySym.get(symbol) });
}
const diskSet = new Set(diskFiles.map((f) => `${f.market}/${f.symbol}`));

// 4. Always refresh lightweight ETF metadata (4 small scans) & Crypto metadata (1 scan)
const etfInfo = new Map(); // key -> { exchange, en, zh, etfCat, rank }
const etfRankedKeys = [];
const etfKeys = ['us_etf', 'china_etf', 'hk_etf', 'tw_etf'];

for (const key of etfKeys) {
  const cfg = MARKETS[key];
  if (!cfg) continue;
  const dir = cfg.dir;
  const enRows = await tvScanGeneric(cfg.scanner, {
    filter: cfg.filter,
    columns: ['name', 'description', 'exchange', 'asset_class.tr', 'category.tr', 'focus.tr'],
    sortBy: cfg.sortBy || 'aum',
    limit: cfg.limit,
    lang: 'en',
    pinnedTickers: cfg.pinnedTickers,
  });

  const zhBySym = new Map();
  if (dir === 'china' || dir === 'hongkong' || dir === 'taiwan') {
    const zhRows = await tvScanGeneric(cfg.scanner, {
      filter: cfg.filter,
      columns: ['name', 'description'],
      sortBy: cfg.sortBy || 'aum',
      limit: cfg.limit,
      lang: dir === 'china' ? 'zh' : 'zh_TW',
      pinnedTickers: cfg.pinnedTickers,
    });
    for (const r of zhRows) {
      const s = normSym(dir, r.d[0]);
      if (s && !zhBySym.has(s)) zhBySym.set(s, cleanField(r.d[1]));
    }
  }

  for (const r of enRows) {
    const sym = normSym(dir, r.d[0]);
    const k = `${dir}/${sym}`;
    if (!sym || !diskSet.has(k) || etfInfo.has(k)) continue;
    const enDesc = cleanField(r.d[1]);
    if (cfg.excludeSingleStockLev && isSingleStockLeveragedEtf(sym, enDesc)) continue;
    const zhDesc = cleanField(ETF_ZH[k] || zhBySym.get(sym) || '');
    const etfCat = classifyEtf(sym, `${enDesc} ${zhDesc}`, r.d[3], r.d[4], r.d[5]);
    etfInfo.set(k, {
      exchange: cleanField(r.d[2]),
      en: enDesc,
      zh: zhDesc,
      etfCat,
    });
    etfRankedKeys.push(k);
  }
  await sleep(120);
}

const cryptoInfo = new Map(); // crypto/SYM -> { en, zh }
const cryptoRankedKeys = [];
if (countsByMarket.crypto) {
  const cRows = await tvScanGeneric('coin', {
    columns: ['base_currency', 'description', 'market_cap_calc'],
    sortBy: 'market_cap_calc',
    limit: 5000,
    lang: 'en',
  });
  for (const r of cRows) {
    const sym = normSym('crypto', r.d[0]);
    const k = `crypto/${sym}`;
    if (!sym || !diskSet.has(k) || cryptoInfo.has(k)) continue;
    cryptoInfo.set(k, {
      en: cleanField(r.d[1]),
      zh: cleanField(CRYPTO_ZH[sym] || ''),
    });
    cryptoRankedKeys.push(k);
  }
}

// 5. Identify which stock markets need TradingView name enrichment
const stockMarketsNeedingNames = new Set();
if (fullMode) {
  for (const m of Object.keys(countsByMarket)) {
    if (m !== 'crypto') stockMarketsNeedingNames.add(m);
  }
} else {
  for (const f of diskFiles) {
    if (f.market === 'crypto') continue;
    const k = `${f.market}/${f.symbol}`;
    if (!existing.has(k) && !featuredByKey.has(k) && !etfInfo.has(k)) {
      stockMarketsNeedingNames.add(f.market);
    }
  }
}

const fetchedEn = new Map();
const fetchedZh = new Map();
if (stockMarketsNeedingNames.size > 0) {
  console.log(`Fetching stock company names for ${stockMarketsNeedingNames.size} market(s) (mode=${fullMode ? 'full' : 'incremental'})...`);
  for (const [key, cfg] of Object.entries(MARKETS)) {
    if (cfg.asset === 'etf' || cfg.asset === 'crypto') continue;
    const dir = cfg.dir || key;
    if (!stockMarketsNeedingNames.has(dir)) continue;
    const enRows = await tvScanGeneric(cfg.scanner, {
      filter: cfg.filter,
      columns: ['name', 'description', 'exchange', 'subtype'],
      sortBy: 'market_cap_basic',
      limit: cfg.limit,
      lang: 'en',
    });
    for (const r of enRows) {
      const sym = normSym(dir, r.d[0]);
      const k = `${dir}/${sym}`;
      if (sym && !fetchedEn.has(k)) fetchedEn.set(k, { desc: cleanField(r.d[1]), exchange: cleanField(r.d[2]) });
    }
    if (dir === 'china' || dir === 'hongkong' || dir === 'taiwan') {
      const zhRows = await tvScanGeneric(cfg.scanner, {
        filter: cfg.filter,
        columns: ['name', 'description'],
        sortBy: 'market_cap_basic',
        limit: cfg.limit,
        lang: dir === 'china' ? 'zh' : 'zh_TW',
      });
      for (const r of zhRows) {
        const sym = normSym(dir, r.d[0]);
        if (sym) fetchedZh.set(`${dir}/${sym}`, cleanField(r.d[1]));
      }
    }
    console.log(`  [${key.padEnd(11)}] en=${enRows.length}`);
    await sleep(150);
  }
}

// 6. Assemble sorted 8-column catalog.tsv
const defaultEx = {
  us: 'US', china: 'CN', hongkong: 'HKEX', taiwan: 'TWSE', japan: 'TSE', korea: 'KRX',
  uk: 'LSE', germany: 'XETR', france: 'EURONEXT', netherlands: 'EURONEXT', switzerland: 'SIX',
  denmark: 'OMXCOP', finland: 'OMXHEX', sweden: 'OMXSTO', italy: 'MIL', spain: 'BME',
  canada: 'TSX', australia: 'ASX', singapore: 'SGX', in: 'NSE', crypto: 'CRYPTO',
};

const tsvLines = ['market\tsymbol\text\texchange\tzh\ten\tasset\tetf_cat'];
let withEn = 0;
let withZh = 0;
const countsByAsset = { stock: 0, etf: 0, crypto: 0 };
const countsByEtfCat = { broad: 0, sector: 0, bond: 0, commodity: 0, crypto_fx: 0, leveraged: 0 };

for (const { market, symbol, ext } of diskFiles) {
  const k = `${market}/${symbol}`;
  const prev = existing.get(k);
  const feat = featuredByKey.get(k);
  const etf = etfInfo.get(k);
  const cry = cryptoInfo.get(k);
  const tvEn = fetchedEn.get(k);
  const tvZh = fetchedZh.get(k);

  let asset = 'stock';
  let etfCat = '';
  if (market === 'crypto') {
    asset = 'crypto';
  } else if (etf) {
    asset = 'etf';
    etfCat = etf.etfCat || 'broad';
  } else if (prev?.asset === 'etf') {
    asset = 'etf';
    etfCat = prev.etfCat || 'broad';
  }
  countsByAsset[asset]++;
  if (asset === 'etf' && countsByEtfCat[etfCat] !== undefined) countsByEtfCat[etfCat]++;

  let exchange = '';
  if (asset === 'crypto') exchange = 'CRYPTO';
  else exchange = etf?.exchange || tvEn?.exchange || prev?.exchange || '';
  if (!exchange && feat?.code?.includes(':')) exchange = feat.code.split(':')[0];
  if (!exchange) {
    if (market === 'china') exchange = '695'.includes(symbol[0]) ? 'SSE' : 'SZSE';
    else exchange = defaultEx[market] || market.toUpperCase();
  }

  const zh = cleanField(
    asset === 'crypto'
      ? (cry?.zh || CRYPTO_ZH[symbol] || prev?.zh || '')
      : asset === 'etf'
        ? (ETF_ZH[k] || etf?.zh || prev?.zh || '')
        : (feat?.zh || tvZh || prev?.zh || '')
  );
  const en = cleanField(
    asset === 'crypto'
      ? (cry?.en || prev?.en || '')
      : asset === 'etf'
        ? (etf?.en || prev?.en || '')
        : (feat?.en || tvEn?.desc || prev?.en || '')
  );
  if (en) withEn++;
  if (zh) withZh++;

  tsvLines.push([market, symbol, ext, cleanField(exchange), zh, en, asset, etfCat].join('\t'));
}

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.writeFileSync(CATALOG_FILE, tsvLines.join('\n') + '\n', 'utf8');

// 7. Write updated featured.json & compact meta.json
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

// Build curated top display order for ETF & Crypto tabs
const etfOrder = [];
const etfSeen = new Set();
for (const k of [...FLAGSHIP_ETF_ORDER, ...etfRankedKeys]) {
  if (diskSet.has(k) && etfInfo.has(k) && !etfSeen.has(k)) {
    etfSeen.add(k);
    etfOrder.push(k);
    if (etfOrder.length >= 60) break;
  }
}
const cryptoOrder = cryptoRankedKeys.slice(0, 80);

const stockMarketsCount = Object.keys(countsByMarket).filter((m) => m !== 'crypto').length;
const meta = {
  repo: 'wenjinliuu/global-stock-logos',
  updatedAt: new Date().toISOString().slice(0, 10),
  total: diskFiles.length,
  featuredCount: featuredUpdated.filter((x) => x.ext).length,
  marketsCount: stockMarketsCount,
  countsByAsset,
  countsByEtfCat,
  countsByMarket,
  etfOrder,
  cryptoOrder,
  curated: curatedPaths,
};
fs.writeFileSync(META_FILE, JSON.stringify(meta, null, 2) + '\n', 'utf8');

const tsvKB = (fs.statSync(CATALOG_FILE).size / 1024).toFixed(1);
console.log(
  `Built data/catalog.tsv (${tsvKB} KB, ${diskFiles.length} rows: stocks=${countsByAsset.stock}, etfs=${countsByAsset.etf}, crypto=${countsByAsset.crypto}; en=${withEn}, zh=${withZh})`
);
console.log('ETF categories:', countsByEtfCat);
