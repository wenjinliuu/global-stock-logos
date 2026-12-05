<p align="right">
  <a href="./README.md">简体中文</a> | <strong>English</strong>
</p>

# Global Stock Logos

A lean, clean vector SVG logo collection and bilingual static web catalog covering **20 major global equity markets**, **high-liquidity US / Greater China ETFs**, and **~2,000 cryptocurrencies** (**39,680+ SVGs**, ~83 MiB total), served directly via **GitHub Raw** and **GitHub Pages**.

- **Interactive Web Catalog (Browse / Search / ETF Categories / Download SVG & PNG / Report Issues)**: https://wenjinliuu.github.io/global-stock-logos/?lang=en

## Direct URLs

```text
# GitHub Raw (instant on commit, recommended for scripts & backend proxies)
https://raw.githubusercontent.com/wenjinliuu/global-stock-logos/main/logos/{market}/{TICKER}.svg

# GitHub Pages (Fastly CDN static URL, ideal for web frontends)
https://wenjinliuu.github.io/global-stock-logos/logos/{market}/{TICKER}.svg
```

### Path Examples

| Asset / Market | Ticker Example | Repository Path |
| :--- | :--- | :--- |
| US Stocks / OTC ADRs / ETFs | `NASDAQ:NVDA`, `OTC:TCEHY`, `NASDAQ:QQQ`, `AMEX:SPY` | `logos/us/NVDA.svg`, `logos/us/TCEHY.svg`, `logos/us/QQQ.svg` |
| China A-Shares & ETFs | `SZSE:300308`, `SSE:600519`, `SSE:510300` | `logos/china/300308.svg`, `logos/china/510300.svg` |
| Hong Kong Stocks & ETFs (no leading zeros) | `HKEX:700`, `HKEX:2800`, `HKEX:3033` | `logos/hongkong/700.svg`, `logos/hongkong/2800.svg` |
| Taiwan Stocks & ETFs | `TWSE:2330`, `TWSE:0050` | `logos/taiwan/2330.svg`, `logos/taiwan/0050.svg` |
| Cryptocurrencies (~2,000 coins) | `CRYPTO:BTC`, `CRYPTO:ETH`, `CRYPTO:SOL` | `logos/crypto/BTC.svg`, `logos/crypto/ETH.svg`, `logos/crypto/SOL.svg` |
| Japan / Korea / Europe | `TSE:7203`, `KRX:005930`, `EURONEXT:ASML` | `logos/japan/7203.svg`, `logos/korea/005930.svg`, `logos/netherlands/ASML.svg` |

## Coverage & Scope

- **Global Equities (20 Core Markets, 36,805 stocks)**
  - **United States (`us`)**: Full NYSE / NASDAQ / AMEX + OTC ADRs (scanned separately so new IPOs are never truncated; preferred duplicates excluded)
  - **Asia-Pacific**: Full `china`, `hongkong`, `taiwan`, `japan`, `korea`, `australia`, `singapore` main-board + `in` (NSE Primary Top 1,000)
  - **Europe & Canada**: Primary domestic listings across `uk`, `germany`, `france`, `netherlands`, `switzerland`, `denmark`, `finland`, `sweden`, `italy`, `spain`, `canada`
- **High-Liquidity ETFs (~870 ETFs, unified under `logos/{market}/{TICKER}.svg`)**
  - Covers top AUM ETFs across US (Top 500 across NYSE/NASDAQ/AMEX/CBOE), China A (Top 200), Hong Kong (Top 50, multi-currency counters deduplicated), and Taiwan (Top 50) with **zero ticker collisions** against equities.
  - Automatically classified into **6 categories** in `data/catalog.tsv` and the web UI: Broad & Dividend, Sector & Thematic, Fixed Income & Bonds, Commodities, Crypto & FX, and Leveraged & Inverse.
  - **Brand Boundary**: ETFs use their fund issuer marks; **single-stock leveraged/inverse ETFs** (e.g. `NVDL`, `TSLL`) are excluded by default to avoid confusion with the underlying stock's trademark.
- **Cryptocurrencies (`logos/crypto/{SYMBOL}.svg`, ~2,000 tokens)**
  - Full coverage of vector-backed tokens on TradingView, deduplicated by market cap so major tickers (`BTC`, `ETH`, `SOL`, `USDT`, `USDC`, `BNB`, `XRP`, `DOGE`, `HYPE`, etc.) always resolve to the canonical asset.

All SVGs have `viewBox` normalized for crisp scaling, deterministic namespaced IDs for safe multi-logo HTML inlining, and lossless SVGO optimization applied selectively to oversized files (> 20 KB).

## Maintenance & Automation

- **Biweekly incremental sync (`1st` & `15th` of each month)**: `npm run sync` — scans all 20 equity markets, 4 ETF markets, and full crypto with per-market minimum-row health assertions (fail-loud), polite multi-source fallback (`LogoAPI.sh` → `FMP`) for main-board gaps, and an independent US official ticker fallback (`npm run sync:sec`: NASDAQ Trader + SEC EDGAR).
- **Quarterly top-leader rebrand detection (`Jan/Apr/Jul/Oct 1st`)**: `npm run refresh:top` — tracks ~1,000 global equity leaders and top 50 cryptocurrencies in compact `top-logoids.json` while strictly skipping protected marks in `curated.txt`.
- **On-demand single-ticker add / official URL import**: Trigger `Sync Stock Logos` via GitHub Actions (`workflow_dispatch`) or run locally:
  ```bash
  npm ci
  npm run add -- NASDAQ:CRWV
  npm run add -- CRYPTO:BTC
  npm run add -- NASDAQ:NVDA --url https://upload.wikimedia.org/.../Nvidia.svg  # auto-locks in curated.txt
  npm run site:build   # incrementally rebuild web catalog indexes (data/catalog.tsv, featured.json, meta.json)
  npm run check        # validate all SVGs, viewBox coverage, and size budget
  ```

## Trademarks & Removal

All company, fund issuer, and crypto project marks belong to their respective owners and are included strictly for identification in charts, research notes, and editorial visuals. Their inclusion does not imply endorsement or affiliation. Rights holders requesting correction or removal may open a [GitHub Issue](https://github.com/wenjinliuu/global-stock-logos/issues/new) (or use the feedback button on any logo in the [web catalog](https://wenjinliuu.github.io/global-stock-logos/?lang=en)) for prompt action.
