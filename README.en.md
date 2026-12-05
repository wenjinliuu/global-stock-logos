<p align="right">
  <a href="./README.md">简体中文</a> | <strong>English</strong>
</p>

# Global Stock Logos

A lean, clean SVG stock logo collection and searchable static web showcase covering **20 major global equity markets** (**36,800+ listed equities**, including US main-board + full OTC ADRs, Greater China, Japan, South Korea, Europe, Australia, Singapore, Canada, and India), served directly via **GitHub Raw** and **GitHub Pages**.

- **Interactive Web Catalog (Browse / Search / Download SVG & PNG / Report Issues)**: https://wenjinliuu.github.io/global-stock-logos/?lang=en

## Direct URLs

```text
# GitHub Raw (instant on commit, recommended for scripts & backend proxies)
https://raw.githubusercontent.com/wenjinliuu/global-stock-logos/main/logos/{market}/{TICKER}.svg

# GitHub Pages (Fastly CDN static URL, ideal for web frontends)
https://wenjinliuu.github.io/global-stock-logos/logos/{market}/{TICKER}.svg
```

### Path Examples

| Market | Ticker Example | Repository Path |
| :--- | :--- | :--- |
| US Main-Board / OTC ADR | `NASDAQ:NVDA`, `OTC:TCEHY` | `logos/us/NVDA.svg`, `logos/us/TCEHY.svg` |
| China A-Shares | `SZSE:300308`, `SSE:600519` | `logos/china/300308.svg`, `logos/china/600519.svg` |
| Hong Kong (no leading zeros) | `HKEX:700`, `HKEX:9988` | `logos/hongkong/700.svg`, `logos/hongkong/9988.svg` |
| Taiwan | `TWSE:2330` | `logos/taiwan/2330.svg` |
| Japan | `TSE:7203` | `logos/japan/7203.svg` |
| South Korea | `KRX:005930` | `logos/korea/005930.svg` |
| Europe (e.g. Netherlands) | `EURONEXT:ASML` | `logos/netherlands/ASML.svg` |

## Market Coverage (20 Markets)

- **United States (`us`)**: Full NYSE / NASDAQ / AMEX + OTC ADRs (scanned separately so new IPOs are never truncated; preferred duplicates excluded)
- **Asia-Pacific**: `china`, `hongkong`, `taiwan`, `japan`, `korea`, `australia`, `singapore` (full main-board) + `in` (NSE Primary Top 1,000)
- **Europe & Canada**: `uk`, `germany`, `france`, `netherlands`, `switzerland`, `denmark`, `finland`, `sweden`, `italy`, `spain`, `canada` (primary domestic listings, eliminating foreign cross-listing duplicates)

All SVGs have `viewBox` normalized for crisp scaling, deterministic namespaced IDs for safe multi-logo HTML inlining, and lossless SVGO optimization applied selectively to oversized files (> 20 KB).

## Maintenance & Automation

- **Biweekly incremental sync (`1st` & `15th` of each month)**: `npm run sync` — scans all 20 markets with per-market minimum-row health assertions (fails loudly instead of silent fake-green), polite multi-source fallback (`LogoAPI.sh` → `FMP`) for main-board gaps, and an independent US official ticker fallback (`npm run sync:sec`: NASDAQ Trader + SEC EDGAR).
- **Quarterly top-leader rebrand detection (`Jan/Apr/Jul/Oct 1st`)**: `npm run refresh:top` — tracks ~1,000 global leaders in compact `top-logoids.json` and updates logos automatically when a brand changes or ticker is reused, while strictly skipping protected marks in `curated.txt`.
- **On-demand single-ticker add / official URL import**: Trigger `Sync Stock Logos` via GitHub Actions (`workflow_dispatch`) or run locally:
  ```bash
  npm ci
  npm run add -- NASDAQ:CRWV
  npm run add -- NASDAQ:NVDA --url https://upload.wikimedia.org/.../Nvidia.svg  # auto-locks in curated.txt
  npm run site:build   # incrementally rebuild web catalog indexes (data/catalog.tsv, featured.json, meta.json)
  npm run check        # validate all SVGs, viewBox coverage, and size budget
  ```

## Trademarks & Removal

All logos and brand marks belong to their respective owners and are included strictly for company identification in charts, research notes, and editorial visuals. Their inclusion does not imply endorsement or affiliation. Rights holders requesting correction or removal may open a [GitHub Issue](https://github.com/wenjinliuu/global-stock-logos/issues/new) (or use the feedback button on any logo in the [web catalog](https://wenjinliuu.github.io/global-stock-logos/?lang=en)) for prompt action.
