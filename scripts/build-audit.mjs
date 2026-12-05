/**
 * Generates audit.html — interactive logo quality audit table for high-frequency companies.
 * Reads audit-companies.json, inspects logos/ & curated.txt, and outputs a self-contained static page
 * served on GitHub Pages at https://wenjinliuu.github.io/global-stock-logos/audit.html.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { loadCurated, isCurated } from './curated.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LOGOS_DIR = path.join(ROOT, 'logos');
const LIST_FILE = path.join(ROOT, 'audit-companies.json');
const OUT_FILE = path.join(ROOT, 'audit.html');

const MARKET_LABELS = {
  us: '美股',
  us_otc: '美股OTC',
  china: 'A股',
  hongkong: '港股',
  taiwan: '台股',
  japan: '日股',
  korea: '韩股',
  uk: '欧股',
  germany: '欧股',
  france: '欧股',
  netherlands: '欧股',
  switzerland: '欧股',
  denmark: '欧股',
  finland: '欧股',
  sweden: '欧股',
  italy: '欧股',
  spain: '欧股',
};

const rawList = JSON.parse(fs.readFileSync(LIST_FILE, 'utf8'));
const curated = loadCurated();

const rows = rawList.map((item) => {
  const svgRel = `logos/${item.market}/${item.symbol}.svg`;
  const pngRel = `logos/${item.market}/${item.symbol}.png`;
  const svgAbs = path.join(ROOT, svgRel);
  const pngAbs = path.join(ROOT, pngRel);

  let file = null;
  let ext = null;
  let bytes = 0;
  let dims = '';

  if (fs.existsSync(svgAbs)) {
    file = svgRel;
    ext = 'svg';
    bytes = fs.statSync(svgAbs).size;
    const head = fs.readFileSync(svgAbs, 'utf8').slice(0, 300);
    const vb = head.match(/viewBox="([^"]+)"/i);
    if (vb) dims = vb[1];
  } else if (fs.existsSync(pngAbs)) {
    file = pngRel;
    ext = 'png';
    bytes = fs.statSync(pngAbs).size;
    dims = 'PNG';
  }

  const isOtc = item.code.startsWith('OTC:');
  const mktGroup = isOtc ? '美股OTC' : (MARKET_LABELS[item.market] || item.market.toUpperCase());
  const locked = isCurated(curated, item.market, item.symbol);

  return {
    id: item.id,
    no: `#${String(item.id).padStart(3, '0')}`,
    code: item.code,
    market: item.market,
    mktGroup,
    symbol: item.symbol,
    zh: item.zh,
    en: item.en,
    layer: item.layer,
    category: item.category,
    file,
    ext,
    kb: bytes ? +(bytes / 1024).toFixed(1) : 0,
    dims,
    curated: locked,
    missing: !file,
  };
});

const builtAt = new Date().toISOString().slice(0, 10);
const stats = {
  total: rows.length,
  hit: rows.filter((r) => !r.missing).length,
  missing: rows.filter((r) => r.missing).length,
  curated: rows.filter((r) => r.curated).length,
  large: rows.filter((r) => r.kb >= 10).length,
};

const layers = [...new Set(rows.map((r) => r.layer))];
const mktGroups = ['全部', '美股', '美股OTC', 'A股', '港股', '台股', '日股', '韩股', '欧股'];

const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>股票图标颜值体检表 · Global Stock Logos Audit</title>
<style>
  :root {
    --bg: #f5f7fb;
    --card: #ffffff;
    --ink: #151926;
    --muted: #5d667a;
    --line: #e4e8f1;
    --accent: #2563eb;
    --accent-soft: #eff6ff;
    --warn-bg: #fff8e6;
    --warn-border: #f59e0b;
    --bad: #dc2626;
    --bad-soft: #fef2f2;
    --ok: #059669;
    --ok-soft: #ecfdf5;
    --curated: #7c3aed;
    --curated-soft: #f5f3ff;
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    padding: 0 0 92px;
    background: var(--bg);
    color: var(--ink);
    font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Noto Sans SC", "Segoe UI", Roboto, sans-serif;
    font-size: 14px;
    line-height: 1.45;
  }
  .wrap { max-width: 1440px; margin: 0 auto; padding: 20px 18px; }
  header {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 16px;
  }
  h1 { margin: 0; font-size: 22px; font-weight: 800; letter-spacing: -0.02em; }
  .sub { margin: 4px 0 0; color: var(--muted); font-size: 13px; }
  .stats { display: flex; flex-wrap: wrap; gap: 8px; }
  .pill {
    display: inline-flex; align-items: center; gap: 5px;
    padding: 5px 10px; border-radius: 999px;
    background: var(--card); border: 1px solid var(--line);
    font-size: 12px; color: var(--muted); font-weight: 600;
  }
  .pill b { color: var(--ink); font-variant-numeric: tabular-nums; }
  .pill.bad b { color: var(--bad); }
  .pill.sel { background: var(--warn-bg); border-color: #fcd34d; color: #92400e; }
  .pill.sel b { color: #b45309; }

  .toolbar {
    position: sticky; top: 0; z-index: 20;
    background: rgba(245, 247, 251, 0.94);
    backdrop-filter: blur(8px);
    padding: 10px 0 12px;
    border-bottom: 1px solid var(--line);
    margin-bottom: 14px;
    display: flex; flex-direction: column; gap: 10px;
  }
  .tool-row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
  input[type="search"], select {
    height: 36px; border: 1px solid #d5dce8; border-radius: 8px;
    padding: 0 12px; background: #fff; color: var(--ink); font-size: 13px;
    outline: none;
  }
  input[type="search"] { flex: 1 1 260px; min-width: 200px; }
  input[type="search"]:focus, select:focus { border-color: var(--accent); box-shadow: 0 0 0 3px rgba(37,99,235,0.12); }

  .mkt-tabs { display: flex; flex-wrap: wrap; gap: 6px; }
  .tab {
    border: 1px solid var(--line); background: #fff; color: var(--muted);
    padding: 5px 11px; border-radius: 999px; font-size: 12px; font-weight: 600;
    cursor: pointer; transition: all .12s;
  }
  .tab:hover { border-color: #b8c4d9; color: var(--ink); }
  .tab.active { background: var(--ink); color: #fff; border-color: var(--ink); }
  .toggle-btn {
    height: 36px; border: 1px solid #d5dce8; background: #fff; color: var(--ink);
    padding: 0 12px; border-radius: 8px; font-size: 12px; font-weight: 600; cursor: pointer;
  }
  .toggle-btn.active { background: var(--accent-soft); border-color: var(--accent); color: var(--accent); }

  .card {
    background: var(--card);
    border: 1px solid var(--line);
    border-radius: 12px;
    overflow-x: auto;
    box-shadow: 0 1px 3px rgba(15, 23, 42, 0.04);
  }
  table { width: 100%; border-collapse: collapse; min-width: 960px; }
  thead th {
    position: sticky; top: 0;
    text-align: left; font-size: 12px; font-weight: 700; color: var(--muted);
    background: #f8fafd; border-bottom: 1px solid var(--line);
    padding: 10px 10px; white-space: nowrap;
  }
  tbody tr { border-bottom: 1px solid #eef1f7; transition: background .1s; }
  tbody tr:hover { background: #f9fbff; }
  tbody tr.selected { background: var(--warn-bg); }
  tbody tr.selected:hover { background: #fef3c7; }
  td { padding: 9px 10px; vertical-align: middle; }

  .col-chk { width: 38px; text-align: center; }
  .col-chk input { width: 17px; height: 17px; accent-color: #d97706; cursor: pointer; }
  .col-no {
    width: 64px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-weight: 800; font-size: 13px; color: var(--accent); white-space: nowrap;
  }
  .col-prev { width: 162px; }
  .previews { display: inline-flex; align-items: center; gap: 8px; }
  .pv-sq, .pv-rd, .pv-dk {
    display: inline-flex; align-items: center; justify-content: center;
    overflow: hidden; flex-shrink: 0; text-decoration: none;
  }
  .pv-sq {
    width: 44px; height: 44px; border-radius: 8px;
    background: #fff; border: 1px solid #dfe5f0; padding: 2px;
  }
  .pv-rd {
    width: 38px; height: 38px; border-radius: 50%;
    background: #fff; border: 1.5px solid #cbd5e1;
  }
  .pv-dk {
    width: 38px; height: 38px; border-radius: 8px;
    background: #141824; border: 1px solid #2a3245; padding: 2px;
  }
  .pv-sq img, .pv-rd img, .pv-dk img {
    width: 100%; height: 100%; object-fit: contain; display: block;
  }
  .pv-rd img { object-fit: cover; }
  .miss-box {
    display: inline-flex; align-items: center; justify-content: center;
    width: 128px; height: 38px; border-radius: 8px;
    background: var(--bad-soft); border: 1px dashed #fca5a5;
    color: var(--bad); font-size: 12px; font-weight: 700;
  }

  .col-code { width: 165px; white-space: nowrap; }
  .code-main {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-weight: 700; font-size: 13px; color: var(--ink);
  }
  .code-sub { display: flex; align-items: center; gap: 5px; margin-top: 3px; font-size: 11px; color: var(--muted); }
  .mkt-tag {
    display: inline-block; padding: 1px 6px; border-radius: 4px;
    background: #eef2f9; color: #3b4a68; font-weight: 600; font-size: 11px;
  }

  .col-zh { width: 150px; font-weight: 700; font-size: 14px; color: var(--ink); }
  .col-en { width: 220px; font-size: 12.5px; color: #364154; }
  .col-cat { width: 155px; font-size: 12px; color: var(--muted); }
  .cat-chip {
    display: inline-block; padding: 2px 7px; border-radius: 6px;
    background: #f1f5f9; color: #334155; font-size: 11.5px; font-weight: 600;
  }

  .col-meta { width: 108px; white-space: nowrap; font-size: 12px; color: var(--muted); font-variant-numeric: tabular-nums; }
  .badge {
    display: inline-block; padding: 1px 6px; border-radius: 4px; font-size: 11px; font-weight: 700; margin-top: 2px;
  }
  .b-ok { background: var(--ok-soft); color: var(--ok); }
  .b-miss { background: var(--bad-soft); color: var(--bad); }
  .b-cur { background: var(--curated-soft); color: var(--curated); }
  .b-big { background: #fff7ed; color: #c2410c; }

  .col-note { min-width: 190px; }
  .note-in {
    width: 100%; height: 30px; padding: 0 8px;
    border: 1px solid #dbe2ee; border-radius: 6px; font-size: 12px; background: #fff;
  }
  .note-in:focus { border-color: var(--accent); outline: none; }
  .qtags { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 4px; }
  .qtag {
    font-size: 10.5px; padding: 1px 6px; border-radius: 4px;
    border: 1px solid #fcd34d; background: #fffbeb; color: #92400e; cursor: pointer;
  }
  .qtag:hover { background: #fde68a; }

  .bottom-bar {
    position: fixed; left: 0; right: 0; bottom: 0; z-index: 30;
    background: rgba(21, 25, 38, 0.96); color: #fff;
    padding: 12px 20px;
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
    box-shadow: 0 -4px 18px rgba(0, 0, 0, 0.16);
  }
  .bottom-left { display: flex; align-items: center; gap: 12px; font-size: 13px; }
  .bottom-left strong { color: #fbbf24; font-size: 16px; font-variant-numeric: tabular-nums; }
  .bottom-actions { display: flex; align-items: center; gap: 8px; }
  .btn {
    height: 36px; padding: 0 14px; border-radius: 8px; border: none;
    font-size: 13px; font-weight: 700; cursor: pointer;
  }
  .btn-primary { background: #3b82f6; color: #fff; }
  .btn-primary:hover { background: #2563eb; }
  .btn-ghost { background: rgba(255,255,255,0.12); color: #e2e8f0; }
  .btn-ghost:hover { background: rgba(255,255,255,0.2); }
  .btn-danger { background: rgba(239,68,68,0.2); color: #fca5a5; }
  .btn-danger:hover { background: rgba(239,68,68,0.35); }

  .modal-bg {
    display: none; position: fixed; inset: 0; z-index: 50;
    background: rgba(15, 23, 42, 0.55); align-items: center; justify-content: center; padding: 16px;
  }
  .modal-bg.open { display: flex; }
  .modal {
    background: #fff; border-radius: 14px; max-width: 720px; width: 100%;
    padding: 18px 20px; box-shadow: 0 20px 50px rgba(0,0,0,0.25);
  }
  .modal h2 { margin: 0 0 8px; font-size: 17px; }
  .modal p { margin: 0 0 10px; font-size: 12.5px; color: var(--muted); }
  .modal textarea {
    width: 100%; height: 260px; padding: 10px; border: 1px solid #cbd5e1; border-radius: 8px;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12.5px; line-height: 1.5;
  }
  .modal-foot { display: flex; justify-content: flex-end; gap: 8px; margin-top: 12px; }
  .empty { text-align: center; padding: 42px; color: var(--muted); }
</style>
</head>
<body>
<div class="wrap">
  <header>
    <div>
      <h1>股票图标颜值体检表</h1>
      <p class="sub">覆盖全部 AI 产业链、投行机构与全球高频蓝筹（共 ${stats.total} 家 · 生成于 ${builtAt}）。勾选需要更换的图标，底部一键复制编号清单发回即可逐个替换为官方高清标。</p>
    </div>
    <div class="stats">
      <span class="pill">总计 <b>${stats.total}</b></span>
      <span class="pill">已命中 <b>${stats.hit}</b></span>
      <span class="pill bad">缺失 <b>${stats.missing}</b></span>
      <span class="pill">精修锁定 <b>${stats.curated}</b></span>
      <span class="pill sel">已标记待换 <b id="stat-sel">0</b></span>
    </div>
  </header>

  <div class="toolbar">
    <div class="tool-row">
      <input id="q" type="search" placeholder="搜索编号 (#052)、代码 (NVDA / 300308 / 700)、中文名、英文名或板块...">
      <select id="layer">
        <option value="">全部板块 (${layers.length})</option>
        ${layers.map((l) => `<option value="${l}">${l}</option>`).join('')}
      </select>
      <button id="btn-only-sel" class="toggle-btn" type="button">仅看已勾选</button>
      <button id="btn-only-issue" class="toggle-btn" type="button">仅看缺失 / 大图(&ge;10KB)</button>
    </div>
    <div class="mkt-tabs" id="mkt-tabs">
      ${mktGroups.map((g, i) => `<button type="button" class="tab${i === 0 ? ' active' : ''}" data-mkt="${g}">${g}</button>`).join('')}
    </div>
  </div>

  <div class="card">
    <table>
      <thead>
        <tr>
          <th class="col-chk">勾</th>
          <th class="col-no">编号</th>
          <th class="col-prev">预览（原图 / 圆形 / 深底）</th>
          <th class="col-code">代码</th>
          <th class="col-zh">中文名称</th>
          <th class="col-en">英文名称</th>
          <th class="col-cat">板块 / 环节</th>
          <th class="col-meta">状态 / 体积</th>
          <th class="col-note">更换原因 / 备注</th>
        </tr>
      </thead>
      <tbody id="tbody"></tbody>
    </table>
    <div id="empty" class="empty" style="display:none">没有匹配筛选条件的公司。</div>
  </div>
</div>

<div class="bottom-bar">
  <div class="bottom-left">
    <span>当前显示 <span id="shown-count">0</span> / ${stats.total}</span>
    <span>|</span>
    <span>已标记待更换：<strong id="sel-count">0</strong> 家</span>
  </div>
  <div class="bottom-actions">
    <button id="btn-clear" class="btn btn-danger" type="button">清空勾选</button>
    <button id="btn-preview" class="btn btn-ghost" type="button">预览清单</button>
    <button id="btn-copy" class="btn btn-primary" type="button">一键复制反馈清单</button>
  </div>
</div>

<div id="modal-bg" class="modal-bg">
  <div class="modal">
    <h2>待更换图标反馈清单</h2>
    <p>可以直接复制下面这段文本发回，里面包含固定编号、股票代码、中英文名和你的备注。</p>
    <textarea id="export-text" readonly></textarea>
    <div class="modal-foot">
      <button id="modal-close" class="btn btn-ghost" style="color:#334155;background:#e2e8f0" type="button">关闭</button>
      <button id="modal-copy" class="btn btn-primary" type="button">复制到剪贴板</button>
    </div>
  </div>
</div>

<script>
const DATA = ${JSON.stringify(rows)};
const STORAGE_KEY = 'gsl_audit_state_v1';
const QUICK_TAGS = ['旧标', '偏糊', '圆裁切角', '留白不对', '深底看不清', '换官网标'];

let state = { selected: {}, notes: {} };
try {
  const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
  if (saved && typeof saved === 'object') {
    state.selected = saved.selected || {};
    state.notes = saved.notes || {};
  }
} catch {}

function saveState() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {}
}

let activeMkt = '全部';
let onlySel = false;
let onlyIssue = false;

const $q = document.getElementById('q');
const $layer = document.getElementById('layer');
const $tbody = document.getElementById('tbody');
const $empty = document.getElementById('empty');
const $shown = document.getElementById('shown-count');
const $selCount = document.getElementById('sel-count');
const $statSel = document.getElementById('stat-sel');

function esc(s) {
  return String(s || '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

function updateCounts() {
  const n = Object.keys(state.selected).filter(k => state.selected[k]).length;
  $selCount.textContent = n;
  $statSel.textContent = n;
}

function render() {
  const q = $q.value.trim().toLowerCase();
  const lay = $layer.value;
  const filtered = DATA.filter(r => {
    if (activeMkt !== '全部' && r.mktGroup !== activeMkt) return false;
    if (lay && r.layer !== lay) return false;
    if (onlySel && !state.selected[r.no]) return false;
    if (onlyIssue && !r.missing && r.kb < 10) return false;
    if (q) {
      const hay = (r.no + ' ' + r.id + ' ' + r.code + ' ' + r.symbol + ' ' + r.zh + ' ' + r.en + ' ' + r.category + ' ' + r.mktGroup).toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  $shown.textContent = filtered.length;
  if (!filtered.length) {
    $tbody.innerHTML = '';
    $empty.style.display = 'block';
    updateCounts();
    return;
  }
  $empty.style.display = 'none';

  const html = filtered.map(r => {
    const isSel = !!state.selected[r.no];
    const note = state.notes[r.no] || '';
    const previewHtml = r.missing
      ? '<span class="miss-box">仓库缺失</span>'
      : '<div class="previews">'
        + '<a class="pv-sq" href="' + esc(r.file) + '" target="_blank" title="点击新标签查看原图"><img loading="lazy" src="' + esc(r.file) + '" alt="' + esc(r.code) + '"></a>'
        + '<span class="pv-rd" title="海报圆形徽章效果"><img loading="lazy" src="' + esc(r.file) + '" alt=""></span>'
        + '<span class="pv-dk" title="深色底预览"><img loading="lazy" src="' + esc(r.file) + '" alt=""></span>'
        + '</div>';

    let badge = '<span class="badge b-ok">正常</span>';
    if (r.missing) badge = '<span class="badge b-miss">缺失</span>';
    else if (r.curated) badge = '<span class="badge b-cur">精修锁定</span>';
    else if (r.kb >= 10) badge = '<span class="badge b-big">较复杂</span>';

    const qtagsHtml = isSel
      ? '<div class="qtags">' + QUICK_TAGS.map(t => '<button type="button" class="qtag" data-no="' + r.no + '" data-tag="' + t + '">' + t + '</button>').join('') + '</div>'
      : '';

    return '<tr data-no="' + r.no + '" class="' + (isSel ? 'selected' : '') + '">'
      + '<td class="col-chk"><input type="checkbox" data-no="' + r.no + '"' + (isSel ? ' checked' : '') + '></td>'
      + '<td class="col-no">' + r.no + '</td>'
      + '<td class="col-prev">' + previewHtml + '</td>'
      + '<td class="col-code"><div class="code-main">' + esc(r.code) + '</div><div class="code-sub"><span class="mkt-tag">' + esc(r.mktGroup) + '</span><span>' + esc(r.market + '/' + r.symbol) + '</span></div></td>'
      + '<td class="col-zh">' + esc(r.zh) + '</td>'
      + '<td class="col-en">' + esc(r.en) + '</td>'
      + '<td class="col-cat"><span class="cat-chip">' + esc(r.category) + '</span></td>'
      + '<td class="col-meta"><div>' + (r.missing ? '—' : r.kb + ' KB · ' + r.ext.toUpperCase()) + '</div>' + badge + '</td>'
      + '<td class="col-note"><input class="note-in" data-no="' + r.no + '" value="' + esc(note) + '" placeholder="备注（如：旧标/糊了/圆裁切角）">' + qtagsHtml + '</td>'
      + '</tr>';
  }).join('');

  $tbody.innerHTML = html;
  updateCounts();
}

function buildFeedbackText() {
  const picked = DATA.filter(r => state.selected[r.no]);
  if (!picked.length) return '当前尚未勾选任何需要更换的图标。';
  const lines = ['需要更换/优化的图标清单（共 ' + picked.length + ' 家）：'];
  for (const r of picked) {
    const note = (state.notes[r.no] || '').trim();
    lines.push('- ' + r.no + ' | ' + r.code + ' | ' + r.zh + ' | ' + r.en + (note ? '（备注：' + note + '）' : ''));
  }
  return lines.join('\\n');
}

function toggleRow(no, checked) {
  if (checked) state.selected[no] = true;
  else delete state.selected[no];
  saveState();
  render();
}

$tbody.addEventListener('change', (e) => {
  if (e.target.matches('input[type="checkbox"]')) {
    toggleRow(e.target.dataset.no, e.target.checked);
  }
});

$tbody.addEventListener('input', (e) => {
  if (e.target.matches('.note-in')) {
    const no = e.target.dataset.no;
    state.notes[no] = e.target.value;
    if (e.target.value.trim() && !state.selected[no]) {
      state.selected[no] = true;
      const tr = e.target.closest('tr');
      tr.classList.add('selected');
      tr.querySelector('input[type="checkbox"]').checked = true;
      updateCounts();
    }
    saveState();
  }
});

$tbody.addEventListener('click', (e) => {
  if (e.target.matches('.qtag')) {
    const no = e.target.dataset.no;
    const tag = e.target.dataset.tag;
    const cur = (state.notes[no] || '').trim();
    const parts = cur ? cur.split(/[、,，\\s]+/).filter(Boolean) : [];
    if (!parts.includes(tag)) parts.push(tag);
    state.notes[no] = parts.join('、');
    saveState();
    render();
    return;
  }
  if (e.target.closest('a, input, button')) return;
  const tr = e.target.closest('tr[data-no]');
  if (tr) toggleRow(tr.dataset.no, !state.selected[tr.dataset.no]);
});

document.getElementById('mkt-tabs').addEventListener('click', (e) => {
  const btn = e.target.closest('.tab');
  if (!btn) return;
  activeMkt = btn.dataset.mkt;
  document.querySelectorAll('.tab').forEach(b => b.classList.toggle('active', b === btn));
  render();
});

$q.addEventListener('input', render);
$layer.addEventListener('change', render);

document.getElementById('btn-only-sel').addEventListener('click', function () {
  onlySel = !onlySel;
  this.classList.toggle('active', onlySel);
  render();
});

document.getElementById('btn-only-issue').addEventListener('click', function () {
  onlyIssue = !onlyIssue;
  this.classList.toggle('active', onlyIssue);
  render();
});

document.getElementById('btn-clear').addEventListener('click', () => {
  if (!Object.keys(state.selected).length) return;
  if (!confirm('确认清空全部已勾选记录和备注？')) return;
  state = { selected: {}, notes: {} };
  saveState();
  render();
});

const $modalBg = document.getElementById('modal-bg');
const $exportText = document.getElementById('export-text');

function openModal() {
  $exportText.value = buildFeedbackText();
  $modalBg.classList.add('open');
}

document.getElementById('btn-preview').addEventListener('click', openModal);
document.getElementById('modal-close').addEventListener('click', () => $modalBg.classList.remove('open'));
$modalBg.addEventListener('click', (e) => { if (e.target === $modalBg) $modalBg.classList.remove('open'); });

async function copyFeedback(btn) {
  const txt = buildFeedbackText();
  try {
    await navigator.clipboard.writeText(txt);
    const orig = btn.textContent;
    btn.textContent = '已复制！直接发回即可';
    setTimeout(() => { btn.textContent = orig; }, 1800);
  } catch {
    openModal();
    $exportText.select();
  }
}

document.getElementById('btn-copy').addEventListener('click', function () { copyFeedback(this); });
document.getElementById('modal-copy').addEventListener('click', function () { copyFeedback(this); });

render();
</script>
</body>
</html>
`;

fs.writeFileSync(OUT_FILE, html, 'utf8');
console.log(`Built audit.html (${(Buffer.byteLength(html, 'utf8') / 1024).toFixed(1)} KB): ${stats.total} companies (${stats.hit} hit, ${stats.missing} missing, ${stats.curated} curated)`);
