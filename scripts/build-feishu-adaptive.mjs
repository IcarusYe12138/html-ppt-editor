#!/usr/bin/env node
// build-feishu-adaptive.mjs — 飞书双形态交付脚手架（单个 HTML）
//
// 事实（2026-12-25 实测）：飞书移动端 .html 文件预览跑在不信任沙箱里，CSP 拦 <script> 与
// <img>；飞书桌面端（登录态）才放行 JS。所以主结构必须是「无 JS 也能读的静态滚动」，
// 交互版只在桌面端条件满足时由 JS 接管。
//
// 规则见 references/飞书双形态交付-20261225.md。要点：
//   1. 默认 DOM = 静态滚动：17 页竖排，每页 .fkm-canvas 里放 960×540 的 slide。
//   2. 缩放必须用 CSS zoom + 媒体查询（飞书移动端不缩放 svg viewBox，会 1:1 裁切）。
//   3. <head> 小脚本：fine pointer 且 innerWidth≥900 → <html class="fkd"> → 删静态、跑 runtime。
//   4. 纯静态时不得有 <script>、<img>、data:image/base64、外链。
//
// 用法：
//   node build-feishu-adaptive.mjs --slides slides.json --css deck.css \
//     [--interactive interactive.html] [--runtime runtime.js] \
//     [--title "…"] [--description "…"] [--footer "…"] [--lang zh-CN] \
//     [--out dist/deck-feishu.html] [--max-kb 450]

import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const COMMON_WIDTHS = [360, 375, 390, 393, 430, 768, 820];

export function zoomTable(width = 960) {
  const widths = new Set();
  for (const w of COMMON_WIDTHS) widths.add(w);
  return [...widths]
    .sort((a, b) => a - b)
    .map((w) => `@media (min-width:${w}px){.fkm-canvas{zoom:${(w / width).toFixed(4)}}}`)
    .join('\n');
}

export function splitCssBlocks(css) {
  const blocks = [];
  let depth = 0;
  let start = 0;
  let quote = '';
  for (let i = 0; i < css.length; i++) {
    const c = css[i];
    if (quote) {
      if (c === '\\') i += 1;
      else if (c === quote) quote = '';
      continue;
    }
    if (c === '"' || c === "'") { quote = c; continue; }
    if (c === '{') depth += 1;
    else if (c === '}') {
      depth -= 1;
      if (depth === 0) {
        blocks.push(css.slice(start, i + 1));
        start = i + 1;
      }
    }
  }
  return blocks;
}

// 只读构建不含 PDF 导出面板：仅保留导出 FAB 自身规则（提示用户请使用编辑版/本地服务）。
export function readOnlyExportCss(css) {
  const keepsFab = (selector) => /\.fk-export-(root|fab)\b/.test(selector) && !/is-expanded|is-editor-anchor|:focus-visible|panel/.test(selector);
  const out = [];
  for (const block of splitCssBlocks(css)) {
    const open = block.indexOf('{');
    if (open < 0) continue;
    const prelude = block.slice(0, open).trim();
    const body = block.slice(open + 1, block.lastIndexOf('}'));
    if (prelude.startsWith('@media')) {
      const inner = readOnlyExportCss(body);
      if (inner.trim()) out.push(`${prelude}{${inner}}`);
      continue;
    }
    if (prelude.startsWith('@')) continue;
    if (keepsFab(prelude)) out.push(block.trim());
  }
  return out.join('\n');
}

export function scaffoldCss(width = 960, height = 540) {
  const baseZoom = (320 / width).toFixed(4);
  return `#fk-app{display:none;}html.fkd #fk-app{display:block;}html.fkd #fkm-static{display:none;}html.fkd,html.fkd body{margin:0;height:100%;overflow:hidden;}html:not(.fkd),html:not(.fkd) body{margin:0;padding:0;width:100%;max-width:none;height:auto;min-height:100%;overflow-x:hidden;overflow-y:auto;background:#0b1017;}html:not(.fkd) body{-webkit-text-size-adjust:100%;text-size-adjust:100%;}.fkm{display:block;}.fkm-page{position:relative;margin:0;padding:0;background:#0b1017;}.fkm-page+.fkm-page{margin-top:10px;}.fkm-canvas{position:relative;width:${width}px;height:${height}px;overflow:hidden;zoom:${baseZoom};}${zoomTable(width)}.fkm-num{position:absolute;right:8px;bottom:4px;font:600 10px/1 Arial,Helvetica,sans-serif;color:#7f8ea0;letter-spacing:.08em;}.fkm-foot{max-width:${width}px;margin:0 auto;padding:18px 14px 28px;font:400 12px/1.5 Arial,Helvetica,sans-serif;color:#71808f;text-align:center;}@media print{.fkm-page+.fkm-page{margin-top:0;page-break-after:always;}.fkm-num{display:none;}}.fkm-switch{position:fixed;inset-inline-end:64px;top:12px;z-index:141;height:40px;display:inline-grid;grid-template-columns:1fr 1fr;align-items:center;gap:2px;padding:3px;border-radius:9999px;background:color-mix(in srgb,var(--dc-surface-container,#1C1C22) 92%,transparent);-webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px);border:1px solid color-mix(in srgb,var(--dc-outline-variant,#444552) 48%,transparent);box-shadow:var(--dc-shadow-sm,0 6px 20px rgba(0,0,0,.28));font:600 12.5px/1 var(--dc-font,system-ui);opacity:0;pointer-events:none;transform:translateY(-6px);transition:opacity .16s var(--dc-ease,cubic-bezier(.2,0,0,1)),transform .2s var(--dc-ease-emph,cubic-bezier(.05,.7,.1,1));box-sizing:border-box;}.fkm-switch.is-open,.fkm-switch:focus-within{opacity:1;pointer-events:auto;transform:none;}.fkm-switch button{appearance:none;border:0;border-radius:9999px;background:transparent;color:var(--dc-on-surface-variant,#AEAEC0);height:32px;min-width:58px;padding:0 12px;display:inline-flex;align-items:center;justify-content:center;white-space:nowrap;cursor:pointer;font:inherit;transition:background .14s var(--dc-ease,cubic-bezier(.2,0,0,1)),color .14s var(--dc-ease,cubic-bezier(.2,0,0,1));}.fkm-switch button:not(.on):hover{color:var(--dc-on-surface,#E7E6EB);background:color-mix(in srgb,var(--dc-on-surface,#E7E6EB) 8%,transparent);}.fkm-switch button.on{background:var(--dc-secondary-container,#2E3446);color:var(--dc-on-secondary-container,#E0E5F5);}@media (hover:none){.fkm-switch{opacity:1;pointer-events:auto;transform:none;}}@media (prefers-reduced-motion:reduce){.fkm-switch,.fkm-switch button{transition:none;}}`;
}

export const BOOT_SCRIPT =
  "(function(){try{var q=null;" +
  "try{q=new URLSearchParams(location.search);}catch(e){}" +
  "var p=q&&q.get('fk-mode');" +
  "var fine=!(window.matchMedia&&window.matchMedia('(hover: none)').matches);" +
  "if(p!=='desktop'&&p!=='mobile')p=(fine&&window.innerWidth>=900)?'desktop':'mobile';" +
  "try{document.documentElement.dataset.fkMode=p;}catch(e){}" +
  "if(p==='desktop')document.documentElement.classList.add('fkd');" +
  "try{if(q&&q.has('fk-mode')){q.delete('fk-mode');history.replaceState(null,'',location.pathname+(q.toString()?'?'+q.toString():'')+(location.hash||''));}}catch(e){}" +
  "try{localStorage.removeItem('fk-deck-mode');}catch(e){}" +
  "}catch(e){}})();";

// 预览切换器：出现在任何非飞书环境（Codex 右栏、本地浏览器，含被嵌进 iframe 的预览）。
// 飞书上下文（.html 预览 / html5-block）不显示：按 hostname、referrer、ancestorOrigins 判定，
// 而不是按「是否顶层」判定——Codex 右栏可能把预览放在 iframe 里。
// 点选后写 URL 参数重载；不持久化 localStorage。
export const SWITCH_SCRIPT =
  "(function(){try{var F=/(^|[.])(feishu[.]cn|larksuite[.]com|feishu[.]net|larksuite[.]net)$/i;" +
  "var bad=F.test(location.hostname||'');" +
  "try{if(document.referrer){var r=new URL(document.referrer);if(F.test(r.hostname))bad=true;}}catch(e){}" +
  "try{if(location.ancestorOrigins){for(var i=0;i<location.ancestorOrigins.length;i++){var a=location.ancestorOrigins[i]||'';if(/feishu[.]cn|larksuite[.]com|feishu[.]net|larksuite[.]net/i.test(a))bad=true;}}}catch(e){}" +
  "if(bad)return;" +
  "var mode=document.documentElement.dataset.fkMode||'desktop';" +
  "var bar=document.createElement('div');bar.className='fkm-switch';bar.setAttribute('role','group');bar.setAttribute('aria-label','预览模式');" +
  "var opts=[['desktop','Desktop','switch.desktop'],['mobile','Mobile','switch.mobile']];" +
  "opts.forEach(function(o){var b=document.createElement('button');b.type='button';b.textContent=o[1];b.dataset.mode=o[0];b.setAttribute('data-i18n',o[2]);" +
  "if(o[0]===mode)b.className='on';" +
  "b.addEventListener('click',function(){" +
  "var next=o[0]===mode?(mode==='desktop'?'mobile':'desktop'):o[0];" +
  "try{var u=new URL(location.href);u.searchParams.set('fk-mode',next);location.href=u.toString();}catch(e){location.reload();}" +
  "});bar.appendChild(b);});" +
  "document.body.appendChild(bar);" +
  "var t=0;function swShow(){clearTimeout(t);bar.classList.add('is-open');}" +
  "function swHide(d){clearTimeout(t);t=setTimeout(function(){bar.classList.remove('is-open');},d||0);}" +
  "window.addEventListener('pointermove',function(e){if(document.querySelector('.dc-hud'))return;var near=(window.innerWidth-e.clientX)<=280&&e.clientY<=88;var exp=document.querySelector('.fk-export-root.is-expanded');if(near||exp)swShow();else if(bar.classList.contains('is-open'))swHide(120);},{passive:true});" +
  "bar.addEventListener('pointerenter',function(){if(!document.querySelector('.dc-hud'))swShow();});" +
  "bar.addEventListener('pointerleave',function(){if(!document.querySelector('.dc-hud'))swHide(100);});" +
  "}catch(e){}})();";

const pad2 = (n) => String(n).padStart(2, '0');

export function staticPages(slides) {
  return slides
    .map((slide, i) => `<section class="fkm-page" data-index="${i + 1}">
<div class="fkm-canvas" role="img" aria-label="${esc(slide.title || `Slide ${i + 1}`)}">
${slide.html}
</div>
<div class="fkm-num" aria-hidden="true">${pad2(i + 1)} / ${pad2(slides.length)}</div>
</section>`)
    .join('\n');
}

export function buildFeishuAdaptive({
  slides,
  css = '',
  interactiveHtml = null,
  runtime = null,
  title = 'Deck',
  description = '',
  footer = '',
  lang = 'en',
  footerText = '',
  width = 960,
  height = 540,
}) {
  if (!Array.isArray(slides) || !slides.length) throw new Error('slides must be a non-empty array');
  const hasInteractive = Boolean(interactiveHtml && runtime);
  const safeRuntime = runtime ? String(runtime).replace(/<\/script/gi, '<\\/script') : '';
  const pages = staticPages(slides);
  const foot = footerText ? `\n<p class="fkm-foot">${esc(footerText)}</p>` : '';

  const html = `<!doctype html>
<html lang="${esc(lang)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="use-iframe" content="true">
<meta name="html-box-height-mode" content="viewport">
<meta name="description" content="${esc(description)}">
<link rel="icon" href="data:,">
<title>${esc(title)}</title>
<style>${css}
${scaffoldCss(width, height)}</style>
${hasInteractive ? `<script>${BOOT_SCRIPT}</script>` : ''}
</head>
<body>
${hasInteractive ? `<div id="fk-app">${interactiveHtml}</div>` : ''}
<main id="fkm-static" class="fkm">
${pages}${foot}
</main>
${hasInteractive ? `<script>
if (document.documentElement.classList.contains('fkd')) {
  var st = document.getElementById('fkm-static');
  if (st) {
    window.__FKM_STATIC_HTML = st.outerHTML;
    var ff = st.querySelector('.fkm-foot');
    if (ff) window.__FKM_STATIC_FOOT = ff.outerHTML;
    var tr = document.getElementById('fk-track');
    if (tr && !tr.children.length) {
      var cs = st.querySelectorAll('.fkm-canvas');
      for (var ci = 0; ci < cs.length; ci++) {
        var els = cs[ci].children;
        while (els.length) tr.appendChild(els[0]);
      }
    }
    st.parentNode.removeChild(st);
  }
  ${safeRuntime}
}
</script>` : ''}
${hasInteractive ? `<script>${SWITCH_SCRIPT}</script>` : ''}
</body>
</html>`;

  const bytes = Buffer.byteLength(html, 'utf8');
  const warnings = [];
  for (const [i, s] of slides.entries()) {
    const h = s.html || '';
    if (/<script/i.test(h)) warnings.push(`slide ${i + 1} contains <script> — blocked in Feishu mobile preview`);
    if (/<img/i.test(h)) warnings.push(`slide ${i + 1} contains <img> — blocked by CSP img-src 'none' in Feishu mobile preview`);
    if (/data:image|base64,/i.test(h)) warnings.push(`slide ${i + 1} contains data:image/base64 — strip before shipping`);
  }
  return { html, bytes, warnings, footer };
}

async function cli() {
  const args = process.argv.slice(2);
  if (!args.length || args.includes('--help')) {
    console.log('usage: build-feishu-adaptive.mjs --slides slides.json --css deck.css [--interactive interactive.html] [--runtime runtime.js] [--title T] [--description D] [--footer-text F] [--lang zh-CN] [--out dist/deck.html] [--max-kb 450]');
    process.exit(0);
  }
  const opt = (name, fallback) => {
    const i = args.indexOf(name);
    return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
  };
  const slidesPath = opt('--slides');
  const cssPath = opt('--css');
  if (!slidesPath || !cssPath) throw new Error('--slides and --css are required');

  const slides = JSON.parse(await readFile(path.resolve(slidesPath), 'utf8'));
  const css = await readFile(path.resolve(cssPath), 'utf8');
  const interactive = opt('--interactive') ? await readFile(path.resolve(opt('--interactive')), 'utf8') : null;
  const runtime = opt('--runtime') ? await readFile(path.resolve(opt('--runtime')), 'utf8') : null;

  const out = path.resolve(opt('--out', path.join(path.dirname(path.resolve(slidesPath)), 'dist', 'deck-feishu.html')));
  const maxKb = Number(opt('--max-kb', '450'));

  const res = buildFeishuAdaptive({
    slides,
    css,
    interactiveHtml: interactive,
    runtime,
    title: opt('--title', 'Deck'),
    description: opt('--description', ''),
    lang: opt('--lang', 'zh-CN'),
    footerText: opt('--footer-text', ''),
  });

  await mkdir(path.dirname(out), { recursive: true });
  await writeFile(out, res.html, 'utf8');
  console.log(`wrote ${out} — ${(res.bytes / 1024).toFixed(1)} KB${res.bytes > maxKb * 1024 ? ` (over ${maxKb} KB gate)` : ''}`);
  for (const w of res.warnings) console.warn('warn:', w);
  if (res.bytes > maxKb * 1024) process.exit(1);
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  cli().catch((e) => { console.error(e.message); process.exit(1); });
}
