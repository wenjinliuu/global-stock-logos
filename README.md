# global-stock-logos

A clean, self-maintained SVG logo collection covering **20 major global equity markets** (~34,000+ listed equities, including full US main-board + OTC ADRs, China A-shares, Hong Kong, Taiwan, Japan, South Korea, Europe, Canada, Australia, Singapore, and India).

## Direct URLs

Both official GitHub endpoints work without authentication or API keys:

```text
# GitHub Raw (instant on commit)
https://raw.githubusercontent.com/wenjinliuu/global-stock-logos/main/logos/{market}/{TICKER}.svg

# GitHub Pages (Fastly CDN, CORS-enabled)
https://wenjinliuu.github.io/global-stock-logos/logos/{market}/{TICKER}.svg
```

Examples:
- US (`NASDAQ:NVDA`, `OTC:TCEHY`, `OTC:BYDDY`): `logos/us/NVDA.svg`, `logos/us/TCEHY.svg`
- China A-Shares (`SZSE:300308`): `logos/china/300308.svg`
- Hong Kong (`HKEX:700`, no leading zeros): `logos/hongkong/700.svg`
- Taiwan (`TWSE:2330`): `logos/taiwan/2330.svg`
- Japan (`TSE:7203`): `logos/japan/7203.svg`
- South Korea (`KRX:005930`): `logos/korea/005930.svg`
- Netherlands (`EURONEXT:ASML`): `logos/netherlands/ASML.svg`

## Market Coverage

- **Americas**: `us` (NYSE / NASDAQ / AMEX + OTC, excluding preferred-share duplicates), `canada` (TSX primary)
- **East Asia & APAC**: `china` (SSE / SZSE / BSE), `hongkong` (HKEX), `taiwan` (TWSE / TPEx), `japan` (TSE primary), `korea` (KRX / KOSDAQ primary), `australia` (ASX primary), `singapore` (SGX primary), `in` (NSE Top 1,000)
- **Europe (primary domestic listings)**: `uk`, `germany`, `france`, `netherlands`, `switzerland`, `denmark`, `finland`, `sweden`, `italy`, `spain`

All SVGs are validated for safety (no scripts or event handlers), guaranteed to carry a `viewBox` for clean scaling, and have their internal SVG IDs namespaced for safe inline embedding. Oversized outliers (> 10 KB) are losslessly optimized with SVGO.

## Maintenance

- **Automated biweekly sync**: GitHub Actions runs on the **1st and 15th** of each month (`scripts/sync-logos.mjs`) to incrementally add newly listed companies without rewriting existing files.
- **Manual single-ticker add/update**: Trigger `Sync Stock Logos` via Actions (`workflow_dispatch`) with a ticker (e.g. `us:CRWV`, `SZSE:300308`, `0700.HK`), or run locally:
  ```bash
  npm ci
  npm run add -- NASDAQ:CRWV --force
  npm run check
  ```

## Trademarks & Removal

All logos and brand marks belong to their respective owners and are used strictly for company identification in charts, research notes, and editorial visuals. Their inclusion does not imply endorsement or affiliation. Rights holders requesting correction or removal may open a GitHub issue for prompt action.
