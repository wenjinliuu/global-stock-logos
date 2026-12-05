<p align="right">
  <strong>简体中文</strong> | <a href="./README.en.md">English</a>
</p>

# Global Stock Logos · 全球上市股票矢量图标库

覆盖全球 **20 个核心股票市场**、**36,800+ 上市公司纯矢量 SVG 图标**（涵盖美股主板与完整 OTC ADR、A 股、港股、台股、日股、韩股、欧洲与澳新加印），直接通过 **GitHub Raw** 与 **GitHub Pages** 提供静态托管与直链调用。

- **在线可视化图标库（浏览 / 搜索 / 下载 SVG & PNG / 一键反馈）**：https://wenjinliuu.github.io/global-stock-logos/

## 图片直链规则

```text
# GitHub Raw（提交即生效，适合后端代理、自动化脚本与研报生成）
https://raw.githubusercontent.com/wenjinliuu/global-stock-logos/main/logos/{market}/{TICKER}.svg

# GitHub Pages（Fastly CDN 静态托管，适合前端网页直接引用）
https://wenjinliuu.github.io/global-stock-logos/logos/{market}/{TICKER}.svg
```

### 常见市场路径示例

| 市场 | 代码示例 | 仓库路径 |
| :--- | :--- | :--- |
| 美股主板 / OTC ADR | `NASDAQ:NVDA`、`OTC:TCEHY` | `logos/us/NVDA.svg`、`logos/us/TCEHY.svg` |
| 中国 A 股 | `SZSE:300308`、`SSE:600519` | `logos/china/300308.svg`、`logos/china/600519.svg` |
| 港股（去前导 0） | `HKEX:700`、`HKEX:9988` | `logos/hongkong/700.svg`、`logos/hongkong/9988.svg` |
| 台股 | `TWSE:2330` | `logos/taiwan/2330.svg` |
| 日股 | `TSE:7203` | `logos/japan/7203.svg` |
| 韩股 | `KRX:005930` | `logos/korea/005930.svg` |
| 欧洲（如荷兰） | `EURONEXT:ASML` | `logos/netherlands/ASML.svg` |

## 覆盖范围（20 个核心市场）

- **美股（`us`）**：覆盖全量 NYSE / NASDAQ / AMEX 主板及 OTC ADR（主板与 OTC 分开扫描，避免新股被截断；自动过滤优先股重复项）
- **亚太市场**：`china`（A 股）、`hongkong`（港股）、`taiwan`（台股）、`japan`（日股）、`korea`（韩股）、`australia`（澳股）、`singapore`（新加坡）主板全量，以及 `in`（印度 NSE 核心 Top 1,000）
- **欧洲与加拿大**：`uk`、`germany`、`france`、`netherlands`、`switzerland`、`denmark`、`finland`、`sweden`、`italy`、`spain`、`canada`（仅收本土主上市标的，去除跨市场重复挂牌）

所有 SVG 均已完成 `viewBox` 标准化（保证任意尺寸清晰缩放）、确定性 ID 命名空间隔离（多图标内联至同一 HTML/SVG 不冲突），并仅对超过 20 KB 的异常大图执行无损 SVGO 压缩。

## 自动化维护与本地脚本

- **双周增量同步（每月 1 日 / 15 日）**：`npm run sync` — 扫描 20 个市场并校验各市场最低覆盖基线（异常直接报错，避免静默假绿），主板缺口支持多源兜底（`LogoAPI.sh` → `FMP`），美股另配有官方名录兜底脚本（`npm run sync:sec`：NASDAQ Trader + SEC EDGAR）。
- **季度龙头换标巡检（1/4/7/10 月 1 日）**：`npm run refresh:top` — 基于精简 `top-logoids.json` 追踪约 1,000 家全球龙头，发现官方换标或代码复用时自动更新，同时严格跳过 `curated.txt` 中手工精修锁定的图标。
- **按需单股补录 / 官网高标导入**：可在 GitHub Actions 手动触发 `Sync Stock Logos`（`workflow_dispatch`），或在本地运行：
  ```bash
  npm ci
  npm run add -- NASDAQ:CRWV
  npm run add -- NASDAQ:NVDA --url https://upload.wikimedia.org/.../Nvidia.svg  # 自动写入 curated.txt 锁定
  npm run site:build   # 增量更新在线网页索引（data/catalog.tsv、featured.json、meta.json）
  npm run check        # 全库 SVG 安全校验、viewBox 检查与体量预算校验
  ```

## 商标与版权撤下声明

仓库中收录的公司徽标与商标均归各自权利人所有，仅用于图表、投研笔记、数据可视化及界面中的公司识别，不代表官方背书或任何商业关联。若发现图标有误、需替换新版，或权利人希望撤下特定商标，请直接提交 [GitHub Issue](https://github.com/wenjinliuu/global-stock-logos/issues/new)（或在[在线图标库](https://wenjinliuu.github.io/global-stock-logos/)中点开对应图标提交反馈），我们将及时处理。
