import crypto from 'crypto';
import { optimize } from 'svgo';

export const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
export const SVGO_THRESHOLD_BYTES = 20 * 1024; // Only run SVGO on bloated SVGs > 20 KB; keep normal vectors untouched
export const MAX_SVG_BYTES = 150 * 1024;       // Reject malformed/excessively huge vectors > 150 KB
export const MAX_PNG_BYTES = 200 * 1024;       // Guard PNG size for direct official imports

const SVGO_CONFIG = {
  multipass: true,
  plugins: [
    {
      name: 'preset-default',
      params: {
        overrides: {
          cleanupIds: false,
        },
      },
    },
  ],
};

/** Reject generated initial-letter placeholders. */
export function isProcedural(svg) {
  return /id="grad-[^"]*"/.test(svg.slice(0, 800)) && /id="shadow-/.test(svg.slice(0, 1200));
}

/** Reject blank tiles with only a single background shape. */
export function hasVisibleArt(svg) {
  const body = svg.replace(/<!--[\s\S]*?-->/g, '').replace(/<defs[\s\S]*?<\/defs>/g, '');
  const shapes = body.match(/<(path|circle|ellipse|rect|polygon|polyline|image|text|line|use)\b/g) || [];
  return shapes.length > 0;
}

/** Reject dangerous active content inside SVG. */
export function isSafeSvg(svg) {
  if (!svg || !svg.includes('<svg') || !svg.includes('</svg>')) return false;
  if (/<script\b/i.test(svg)) return false;
  if (/\son[a-z]+\s*=/i.test(svg)) return false;
  if (/javascript:/i.test(svg)) return false;
  return true;
}

/** Prefix all SVG IDs with a short content hash so multiple SVGs can be inlined in one HTML page without collisions. */
export function namespaceIds(svg) {
  const ids = [...new Set([...svg.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]))];
  if (!ids.length) return svg;
  if (ids.every((i) => /-[0-9a-f]{6}$/.test(i))) return svg;
  const tag = crypto.createHash('md5').update(svg).digest('hex').slice(0, 6);
  let out = svg;
  for (const id of ids) {
    if (/-[0-9a-f]{6}$/.test(id)) continue;
    const esc = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const next = `${id}-${tag}`;
    out = out
      .replace(new RegExp(`\\bid="${esc}"`, 'g'), `id="${next}"`)
      .replace(new RegExp(`url\\(#${esc}\\)`, 'g'), `url(#${next})`)
      .replace(new RegExp(`((?:xlink:)?href)="#${esc}"`, 'g'), `$1="#${next}"`);
  }
  return out;
}

/** Ensure root <svg> always has a viewBox so scaling to any size (CSS / cairosvg) never clips. */
export function ensureViewBox(svg) {
  const m = svg.match(/^<svg\b[^>]*>/i);
  if (!m || /\bviewBox=/i.test(m[0])) return svg;
  const wm = m[0].match(/\bwidth="([0-9.]+)(?:px)?"/i);
  const hm = m[0].match(/\bheight="([0-9.]+)(?:px)?"/i);
  if (!wm || !hm) return svg;
  const fixedTag = m[0].replace(/>$/, ` viewBox="0 0 ${wm[1]} ${hm[1]}">`);
  return fixedTag + svg.slice(m[0].length);
}

/**
 * Clean an SVG safely:
 * - Strip XML declaration / comments (e.g. "<!-- by TradingView -->")
 * - Only run lossless SVGO on oversized files (> 20 KB); keep normal SVGs bit-faithful to original paths
 * - Guarantee viewBox & namespaced IDs & safety checks
 */
export function cleanSvg(raw, { requireMultiShape = true } = {}) {
  if (!isSafeSvg(raw) || isProcedural(raw)) return null;
  if (requireMultiShape) {
    const body = raw.replace(/<!--[\s\S]*?-->/g, '').replace(/<defs[\s\S]*?<\/defs>/g, '');
    const shapes = body.match(/<(path|circle|ellipse|rect|polygon|polyline|image|text|line|use)\b/g) || [];
    if (shapes.length <= 1) return null;
  } else if (!hasVisibleArt(raw)) {
    return null;
  }
  let cleaned = raw
    .replace(/^\s*<\?xml[\s\S]*?\?>\s*/i, '')
    .replace(/<!DOCTYPE[^>]*>\s*/i, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .trim();
  if (Buffer.byteLength(cleaned, 'utf8') > SVGO_THRESHOLD_BYTES) {
    try {
      const res = optimize(cleaned, SVGO_CONFIG);
      if (res?.data && isSafeSvg(res.data)) cleaned = res.data.trim();
    } catch {
      // Keep comment-stripped original if SVGO balks
    }
  }
  cleaned = ensureViewBox(namespaceIds(cleaned).trim());
  if (!isSafeSvg(cleaned) || Buffer.byteLength(cleaned, 'utf8') > MAX_SVG_BYTES) return null;
  return cleaned;
}

/** Fetch real vector logo by TradingView logoid. */
export async function fetchTradingViewSvg(logoid) {
  if (!logoid) return null;
  for (const url of [
    `https://s3-symbol-logo.tradingview.com/${logoid}--big.svg`,
    `https://s3-symbol-logo.tradingview.com/${logoid}.svg`,
  ]) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const res = await fetch(url, {
          headers: { 'User-Agent': UA },
          signal: AbortSignal.timeout(15000),
        });
        if (res.status === 404) break;
        if (res.ok) {
          const text = await res.text();
          const cleaned = cleanSvg(text);
          if (cleaned) return cleaned;
          break;
        }
      } catch {}
      await new Promise((r) => setTimeout(r, 500));
    }
  }
  return null;
}

/** Fetch vector SVG from LogoAPI.sh (US / ADRs, free no-key). */
export async function fetchLogoApiSvg(market, symbol) {
  if (market !== 'us') return null;
  try {
    const res = await fetch(`https://logoapi.sh/ticker/${encodeURIComponent(symbol)}.svg?fallback=404`, {
      headers: { 'User-Agent': UA },
      signal: AbortSignal.timeout(12000),
    });
    if (!res.ok) return null;
    const ct = res.headers.get('content-type') || '';
    if (!ct.includes('svg')) return null;
    const cleaned = cleanSvg(await res.text(), { requireMultiShape: false });
    return cleaned ? { data: Buffer.from(cleaned, 'utf8'), ext: 'svg', source: 'logoapi' } : null;
  } catch {
    return null;
  }
}

/** Fetch 100x100 PNG fallback from FinancialModelingPrep. */
export async function fetchFmpPng(yahooTicker) {
  try {
    const res = await fetch(`https://images.financialmodelingprep.com/symbol/${encodeURIComponent(yahooTicker)}.png`, {
      headers: { 'User-Agent': UA },
      signal: AbortSignal.timeout(12000),
    });
    if (!res.ok) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length < 100 || buf.length > 60 * 1024 || buf.subarray(0, 4).toString('hex') !== '89504e47') {
      return null;
    }
    return { data: buf, ext: 'png', source: 'fmp' };
  } catch {
    return null;
  }
}

/** Fetch & clean a direct official SVG or PNG URL (e.g. Wikimedia Commons or company press kit). */
export async function fetchDirectUrl(url) {
  if (!/^https?:\/\//i.test(url)) throw new Error(`Invalid URL: ${url}`);
  const res = await fetch(url, {
    headers: { 'User-Agent': 'global-stock-logos/2.1 (https://github.com/wenjinliuu/global-stock-logos)' },
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${url}`);
  const ct = (res.headers.get('content-type') || '').toLowerCase();
  const buf = Buffer.from(await res.arrayBuffer());

  // PNG detection by magic bytes
  if (buf.length >= 8 && buf.subarray(0, 4).toString('hex') === '89504e47') {
    if (buf.length > MAX_PNG_BYTES) throw new Error(`PNG too large (${(buf.length / 1024).toFixed(1)} KB > ${MAX_PNG_BYTES / 1024} KB)`);
    return { data: buf, ext: 'png', source: 'url' };
  }

  // SVG detection
  const text = buf.toString('utf8');
  if (ct.includes('svg') || text.includes('<svg')) {
    // Official single-path logos (e.g. Apple, Nike) have only 1 <path>, so allow requireMultiShape=false!
    const cleaned = cleanSvg(text, { requireMultiShape: false });
    if (!cleaned) throw new Error(`Invalid, unsafe, or oversized SVG from ${url}`);
    return { data: Buffer.from(cleaned, 'utf8'), ext: 'svg', source: 'url' };
  }

  throw new Error(`Unsupported file type (${ct || 'unknown'}) from ${url}; expected SVG or PNG`);
}
