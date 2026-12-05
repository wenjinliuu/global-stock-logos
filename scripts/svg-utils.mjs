import crypto from 'crypto';
import { optimize } from 'svgo';

export const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
export const SVGO_THRESHOLD_BYTES = 10 * 1024; // Only run SVGO on bloated SVGs (> 10 KB); keep normal small SVGs untouched
export const MAX_SVG_BYTES = 100 * 1024;       // Reject malformed/extreme > 100 KB vectors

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
  return shapes.length > 1;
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
 * Clean and validate SVG:
 * - Strip comments, ensure viewBox, namespace IDs, check security & visible art.
 * - Only invoke lossless SVGO on oversized SVGs (> 10 KB) to tame outliers while keeping normal vectors untouched.
 */
export function cleanSvg(raw) {
  if (!isSafeSvg(raw) || isProcedural(raw) || !hasVisibleArt(raw)) return null;
  let cleaned = raw.replace(/<!--[\s\S]*?-->/g, '').trim();
  if (Buffer.byteLength(cleaned, 'utf8') > SVGO_THRESHOLD_BYTES) {
    try {
      const res = optimize(cleaned, SVGO_CONFIG);
      if (res?.data && isSafeSvg(res.data)) cleaned = res.data;
    } catch {}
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
