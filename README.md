<p align="right">
  <strong>简体中文</strong> | <a href="./README.en.md">English</a>
</p>

# Global Stock Logos · 全球股票、ETF 与加密货币矢量图标库

覆盖全球 **20 个核心股票市场**、**美/A/港/台高流动性 ETF** 与 **全量主流加密货币**，共 **39,680+ 纯矢量 SVG 图标**（约 83 MiB），直接通过 **GitHub Raw** 与 **GitHub Pages** 提供静态托管与直链调用。

- **在线可视化图标库（浏览 / 搜索 / ETF 分类筛选 / 下载 SVG & PNG / 一键反馈）**：https://wenjinliuu.github.io/global-stock-logos/

## 图片直链规则

```text
# GitHub Raw（提交即生效，适合后端代理、自动化脚本与研报生成）
https://raw.githubusercontent.com/wenjinliuu/global-stock-logos/main/logos/{market}/{TICKER}.svg

# GitHub Pages（Fastly CDN 静态托管，适合前端网页直接引用）
https://wenjinliuu.github.io/global-stock-logos/logos/{market}/{TICKER}.svg
```

### 常见资产路径示例

| 资产 / 市场 | 代码示例 | 仓库路径 |
| :--- | :--- | :--- |
| 美股主板 / OTC ADR / ETF | `NASDAQ:NVDA`、`OTC:TCEHY`、`NASDAQ:QQQ`、`AMEX:SPY` | `logos/us/NVDA.svg`、`logos/us/TCEHY.svg`、`logos/us/QQQ.svg` |
| 中国 A 股 & 沪深 ETF | `SZSE:300308`、`SSE:600519`、`SSE:510300` | `logos/china/300308.svg`、`logos/china/510300.svg` |
| 港股 & 港股 ETF（去前导 0） | `HKEX:700`、`HKEX:2800`、`HKEX:3033` | `logos/hongkong/700.svg`、`logos/hongkong/2800.svg` |
| 台股 & 台股 ETF | `TWSE:2330`、`TWSE:0050` | `logos/taiwan/2330.svg`、`logos/taiwan/0050.svg` |
| 加密货币（全量 ~2,000 币种） | `CRYPTO:BTC`、`CRYPTO:ETH`、`CRYPTO:SOL` | `logos/crypto/BTC.svg`、`logos/crypto/ETH.svg`、`logos/crypto/SOL.svg` |
| 日股 / 韩股 / 欧洲 | `TSE:7203`、`KRX:005930`、`EURONEXT:ASML` | `logos/japan/7203.svg`、`logos/korea/005930.svg`、`logos/netherlands/ASML.svg` |

## 覆盖范围与收录边界

- **全球个股（20 个核心市场，36,805 只）**
  - **美股（`us`）**：全量 NYSE / NASDAQ / AMEX 主板及 OTC ADR（主板与 OTC 分开扫描，自动过滤优先股重复项）
  - **亚太**：`china`、`hongkong`、`taiwan`、`japan`、`korea`、`australia`、`singapore` 主板全量 + `in`（印度 NSE Top 1,000）
  - **欧洲与加拿大**：`uk`、`germany`、`france`、`netherlands`、`switzerland`、`denmark`、`finland`、`sweden`、`italy`、`spain`、`canada`（本土主上市标的，去除跨市场重复挂牌）
- **高流动性 ETF（约 870 只，并入 `logos/{market}/{TICKER}.svg`）**
  - 按规模（AUM）覆盖美股 Top 500（含 NYSE/NASDAQ/AMEX/CBOE）、A 股 Top 200、港股 Top 50（已去重人民币/美元双柜台）及台股 Top 50，与股票代码 **0 冲突**，外部脚本可直接复用统一路径规则。
  - 在线网页与 `data/catalog.tsv` 自动划分为 **6 大类**：宽基与红利、行业与主题、债券与固收、大宗商品、加密与外汇、杠杆与反向。
  - **图标归属边界**：ETF 统一使用发行商/基金产品官方标；**默认过滤单股 2x/3x/反向等衍生 ETF**（如 `NVDL`、`TSLL`），避免与正股图标混淆。
- **加密货币（`logos/crypto/{SYMBOL}.svg`，约 2,000 币种）**
  - 覆盖 TradingView 全量带矢量图标的代币，按市值从高到低对同名代码去重（确保 `BTC`、`ETH`、`SOL`、`USDT`、`USDC`、`BNB`、`XRP`、`DOGE`、`HYPE` 等主流币准确唯一）。

所有 SVG 均已完成 `viewBox` 标准化（任意尺寸清晰缩放）、确定性 ID 命名空间隔离（多图标内联不冲突），并仅对超过 20 KB 的异常大图执行无损 SVGO 压缩。

## 自动化维护与本地脚本

- **双周增量同步（每月 1 日 / 15 日）**：`npm run sync` — 自动扫描 20 个股市、4 大市场高流动性 ETF 及全量加密货币，逐市场执行最低行数健康检查（异常直接报错），主板缺口支持多源兜底（`LogoAPI.sh` → `FMP`），美股另配有官方名录兜底（`npm run sync:sec`：NASDAQ Trader + SEC EDGAR）。
- **季度龙头换标巡检（1/4/7/10 月 1 日）**：`npm run refresh:top` — 基于精简 `top-logoids.json` 追踪约 1,000 家全球龙头与 Top 50 加密货币，换标或代码复用时自动更新，同时严格保护 `curated.txt` 中的手工精修图标。
- **按需单标补录 / 官网高标导入**：可在 GitHub Actions 手动触发 `Sync Stock Logos`（`workflow_dispatch`），或在本地运行：
  ```bash
  npm ci
  npm run add -- NASDAQ:CRWV
  npm run add -- CRYPTO:BTC
  npm run add -- NASDAQ:NVDA --url https://upload.wikimedia.org/.../Nvidia.svg  # 自动写入 curated.txt 锁定
  npm run site:build   # 增量更新在线网页索引（data/catalog.tsv、featured.json、meta.json）
  npm run check        # 全库 SVG 安全校验、viewBox 检查与体量预算校验
  ```

## 商标与版权撤下声明

仓库中收录的公司徽标、基金发行商标及加密项目徽标均归各自权利人所有，仅用于图表、投研笔记、数据可视化及界面中的识别展示，不代表官方背书或任何商业关联。若发现图标有误、需替换新版，或权利人希望撤下特定商标，请直接提交 [GitHub Issue](https://github.com/wenjinliuu/global-stock-logos/issues/new)（或在[在线图标库](https://wenjinliuu.github.io/global-stock-logos/)中点开对应图标提交反馈），我们将及时处理。
