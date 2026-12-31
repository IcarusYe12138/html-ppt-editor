// attach-any-html.test.mjs — Validates scripts/attach-shell.mjs on 4 distinct HTML decks:
//   1. Bundled 8-slide McKinsey-style examples/demo-raw.html (zero overflow, live palette swap, readonly <=450KB)
//   2. Plain <section class="slide"> 960x540 external deck
//   3. 1280x720 <main><section> external deck (verifies canvas auto-detection)
//   4. Inline SVG chart deck (verifies SVG preserved intact & editable)
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { attachShell } from '../scripts/attach-shell.mjs';
import { loadChromium, startStaticServer, SKILL_ROOT } from './lib/test-env.mjs';

const tmpDir = mkdtempSync(path.join(os.tmpdir(), 'attach-any-'));
const results = [];
const errors = [];
const check = (n, ok, d = '') => {
  results.push({ n, ok: Boolean(ok), d });
  console.log((ok ? 'PASS ' : 'FAIL ') + n + (d ? ' :: ' + d : ''));
};

let srv = null;
let browser = null;

try {
  // 1. Bundled examples/demo-raw.html (full + readonly)
  const demoFull = await attachShell({
    inputPath: path.join(SKILL_ROOT, 'examples/demo-raw.html'),
    outputPath: path.join(tmpDir, 'demo-full.html'),
    title: 'HTML PPT Editor — Interactive Showcase',
    lang: 'en',
  });
  const demoRo = await attachShell({
    inputPath: path.join(SKILL_ROOT, 'examples/demo-raw.html'),
    outputPath: path.join(tmpDir, 'demo-ro.html'),
    readonly: true,
    title: 'HTML PPT Editor — Interactive Showcase',
    lang: 'en',
  });
  check('demo-raw.html mounts 8 slides (960x540) full + readonly <=450KB', demoFull.slides === 8 && demoFull.width === 960 && demoRo.kb <= 450, `full=${demoFull.kb}KB ro=${demoRo.kb}KB`);

  // 2. Plain <section class="slide"> 960x540
  const plainIn = path.join(tmpDir, 'plain.html');
  writeFileSync(plainIn, `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Plain Deck</title>
<style>.slide{width:960px;height:540px;padding:40px;background:#fff;color:#111;}</style></head>
<body><section class="slide"><h1>Alpha</h1><p>One</p></section><section class="slide"><h1>Beta</h1><p>Two</p></section></body></html>`);
  const plainRes = await attachShell({ inputPath: plainIn, outputPath: path.join(tmpDir, 'plain-out.html') });
  check('plain section.slide 960x540 deck attaches cleanly', plainRes.slides === 2 && plainRes.width === 960 && plainRes.height === 540, JSON.stringify({ slides: plainRes.slides, kb: plainRes.kb }));

  // 3. 1280x720 <main><section> (no .slide class!)
  const hdIn = path.join(tmpDir, 'hd.html');
  writeFileSync(hdIn, `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>HD Deck</title>
<style>section{width:1280px;height:720px;padding:64px;background:#0F172A;color:#F8FAFC;}</style></head>
<body><main><section><h2>Wide Title</h2><p>Auto-detected 1280x720 canvas.</p></section><section><h2>Next</h2><p>Second page.</p></section></main></body></html>`);
  const hdRes = await attachShell({ inputPath: hdIn, outputPath: path.join(tmpDir, 'hd-out.html') });
  check('1280x720 <main><section> deck auto-detects canvas & slides', hdRes.slides === 2 && hdRes.width === 1280 && hdRes.height === 720, `${hdRes.width}x${hdRes.height}`);

  // 4. Inline SVG chart deck
  const svgIn = path.join(tmpDir, 'svg-deck.html');
  writeFileSync(svgIn, `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>SVG Chart</title>
<style>.slide{width:960px;height:540px;padding:40px;background:#fff;color:#0c1626;}</style></head>
<body><section class="slide"><h1>Revenue</h1><svg viewBox="0 0 400 160" width="400" height="160"><rect x="20" y="60" width="60" height="80" fill="#2251FF"/><rect x="110" y="30" width="60" height="110" fill="#061F79"/></svg></section></body></html>`);
  const svgRes = await attachShell({ inputPath: svgIn, outputPath: path.join(tmpDir, 'svg-out.html') });
  check('inline SVG chart deck attaches cleanly', svgRes.slides === 1 && svgRes.kb > 300, `${svgRes.kb}KB`);

  // Chromium runtime verification
  const chromium = loadChromium(SKILL_ROOT);
  srv = await startStaticServer(tmpDir);
  browser = await chromium.launch({ channel: 'chrome' });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => {
    if (m.type() === 'error' && !/api\/export\/pdf|api\/save\/html|Failed to load resource/.test(m.text())) {
      errors.push('console: ' + m.text());
    }
  });

  // Verify demo-full.html: zero overflow across all 8 slides, editor opens, palette swap updates --ds-primary, clean save
  await page.goto(`${srv.baseUrl}/demo-full.html`, { waitUntil: 'load' });
  await page.waitForTimeout(600);
  const demoCheck = await page.evaluate(() => {
    const slides = [...document.querySelectorAll('#fk-track > .slide')];
    const overflows = slides.filter((s) => s.scrollWidth > s.clientWidth + 2 || s.scrollHeight > s.clientHeight + 2).length;
    return { count: slides.length, overflows, hasHud: Boolean(document.querySelector('.dc-hud')) };
  });
  check('demo-full.html has 8 slides, HUD, and 0 overflow', demoCheck.count === 8 && demoCheck.hasHud && demoCheck.overflows === 0, JSON.stringify(demoCheck));

  await page.keyboard.press('e');
  await page.waitForSelector('#deck-editor.is-open', { timeout: 5000 });
  await page.waitForTimeout(350);
  const paletteBefore = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--ds-primary').trim());
  await page.evaluate(() => {
    const sel = document.querySelector('select[data-settings-field="palette"]');
    if (sel) {
      sel.value = 'bcg';
      sel.dispatchEvent(new Event('change', { bubbles: true }));
    }
  });
  await page.waitForTimeout(250);
  const paletteAfter = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--ds-primary').trim());
  const savedDemo = await page.evaluate(() => (window.__deckEditor?.buildSavedHtml?.() || '').length);
  check('demo-full.html supports live --ds-* palette swap (mckinsey -> bcg) & clean save', paletteAfter.toUpperCase() === '#147B58' && savedDemo > 10000, `${paletteBefore} -> ${paletteAfter} saved=${savedDemo}`);

  // Verify demo-ro.html boots without editor or interactive PDF export panel
  await page.goto(`${srv.baseUrl}/demo-ro.html`, { waitUntil: 'load' });
  await page.waitForTimeout(450);
  const roBoot = await page.evaluate(() => ({
    hud: Boolean(document.querySelector('.dc-hud')),
    editor: Boolean(document.querySelector('#deck-editor')),
    pdfPanel: Boolean(document.querySelector('.fk-export-panel, [data-pdf-range], .fk-export-dialog')),
    pdfFab: Boolean(document.querySelector('.fk-export-fab')),
  }));
  check('demo-ro.html omits editor & interactive PDF panel cleanly', roBoot.hud && !roBoot.editor && !roBoot.pdfPanel, JSON.stringify(roBoot));

  // Verify hd-out.html uses 1280x720 stage
  await page.goto(`${srv.baseUrl}/hd-out.html`, { waitUntil: 'load' });
  await page.waitForTimeout(400);
  const hdStage = await page.evaluate(() => {
    const st = document.getElementById('fk-stage');
    return st ? { w: st.offsetWidth, h: st.offsetHeight } : null;
  });
  check('hd-out.html stage mounts at 1280x720', Boolean(hdStage && hdStage.w === 1280 && hdStage.h === 720), JSON.stringify(hdStage));

  // Verify svg-out.html preserves inline SVG rects
  await page.goto(`${srv.baseUrl}/svg-out.html`, { waitUntil: 'load' });
  await page.waitForTimeout(400);
  const svgRects = await page.evaluate(() => document.querySelectorAll('#fk-track > .slide svg rect').length);
  check('svg-out.html preserves inline SVG chart geometry', svgRects === 2, `rects=${svgRects}`);

  check('zero runtime console/page errors across attached decks', errors.length === 0, errors.join(' | '));
} finally {
  if (browser) await browser.close();
  if (srv) await srv.close();
  rmSync(tmpDir, { recursive: true, force: true });
}

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} passed`);
process.exit(failed.length ? 1 : 0);
