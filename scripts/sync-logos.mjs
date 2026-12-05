import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { MARKETS } from './markets.mjs';
import { UA, fetchTradingViewSvg } from './svg-utils.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LOGOS_DIR = path.join(ROOT, 'logos');
const PAGE = 5000;
const CONCURRENCY = 12;
const DEFAULT_MAX_MB = 500; // Well within GitHub / GitHub Pages 1 GB limit

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function dirBytes(dir) {
  if (!fs.existsSync(dir)) return 0;
  let total = 0;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    total += e.isDirectory() ? dirBytes(p) : fs.statSync(p).size;
  }
  return total;
}

async function tvScan(region, filter, limit) {
  const rows = [];
  for (let start = 0; start < limit; start += PAGE) {
    const end = Math.min(start + PAGE, limit);
    let pageData = null;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const res = await fetch(`https://scanner.tradingview.com/${region}/scan`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'User-Agent': UA },
          body: JSON.stringify({
            filter,
            columns: ['name', 'logoid', 'exchange', 'subtype'],
            sort: { sortBy: 'market_cap_basic', sortOrder: 'desc' },
            range: [start, end],
          }),
          signal: AbortSignal.timeout(45000),
        });
        if (res.ok) {
          const json = await res.json();
          pageData = json.data || [];
          break;
        }
      } catch {}
      await sleep(1500 * (attempt + 1));
    }
    if (!pageData) break;
    rows.push(...pageData);
    if (pageData.length < end - start) break;
    await sleep(300);
  }
  return rows;
}

async function pool(items, worker) {
  let i = 0;
  await Promise.all(
    Array.from({ length: CONCURRENCY }, async () => {
      while (i < items.length) {
        const idx = i++;
        await worker(items[idx]);
      }
    }),
  );
}

async function main() {
  const args = process.argv.slice(2);
  const opt = (flag) => {
    const i = args.indexOf(flag);
    return i >= 0 ? args[i + 1] : null;
  };
  const dryRun = args.includes('--dry-run');
  const maxMb = Number(opt('--max-mb') || DEFAULT_MAX_MB);
  const maxBytes = maxMb * 1024 * 1024;
  const selected = opt('--markets')
    ? opt('--markets').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean)
    : Object.keys(MARKETS);

  let currentBytes = dirBytes(LOGOS_DIR);
  let totalAdded = 0;
  console.log(`Starting incremental sync (${selected.length} markets, current=${(currentBytes / 1048576).toFixed(2)} MiB, cap=${maxMb} MiB${dryRun ? ', dry-run' : ''})`);

  for (const key of selected) {
    const cfg = MARKETS[key];
    if (!cfg) {
      console.warn(`Unknown market: ${key}`);
      continue;
    }
    const dir = path.join(LOGOS_DIR, key);
    fs.mkdirSync(dir, { recursive: true });

    const rows = await tvScan(cfg.scanner, cfg.filter, cfg.limit);
    const seen = new Set();
    const todo = [];

    for (const row of rows) {
      const [rawName, logoid, _exch, subtype] = row.d;
      if (!rawName || !logoid) continue;
      if (cfg.excludePreferred && subtype === 'preferred') continue;
      let sym = rawName.toUpperCase().trim().replace(/[^A-Z0-9_.-]/g, '');
      if (key === 'hongkong') sym = sym.replace(/^0+/, '') || '0';
      if (!sym || seen.has(sym)) continue;
      seen.add(sym);
      if (fs.existsSync(path.join(dir, `${sym}.svg`)) || fs.existsSync(path.join(dir, `${sym}.png`))) continue;
      todo.push({ sym, logoid });
    }

    if (dryRun) {
      console.log(`[${key.padEnd(11)}] scanned=${String(rows.length).padStart(5)} missing=${String(todo.length).padStart(4)}`);
      continue;
    }

    let added = 0;
    let skipped = 0;
    let budgetHit = false;

    await pool(todo, async ({ sym, logoid }) => {
      if (budgetHit) return;
      const svg = await fetchTradingViewSvg(logoid);
      if (!svg) {
        skipped++;
        return;
      }
      const bytes = Buffer.byteLength(svg, 'utf8');
      if (currentBytes + bytes > maxBytes) {
        budgetHit = true;
        return;
      }
      fs.writeFileSync(path.join(dir, `${sym}.svg`), svg, 'utf8');
      currentBytes += bytes;
      added++;
      totalAdded++;
    });

    console.log(
      `[${key.padEnd(11)}] scanned=${String(rows.length).padStart(5)} added=${String(added).padStart(4)} skipped=${String(skipped).padStart(3)} total=${(currentBytes / 1048576).toFixed(2)} MiB${budgetHit ? ' (CAP HIT)' : ''}`,
    );
    await sleep(300);
  }

  console.log(`Done. Added ${totalAdded} logos. Total logos/: ${(currentBytes / 1048576).toFixed(2)} MiB.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
