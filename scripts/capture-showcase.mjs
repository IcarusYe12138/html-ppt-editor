#!/usr/bin/env node
// capture-showcase.mjs — Reproducible Playwright screenshot generator for docs/showcase/.
// Captures 7 polished UI showcase PNGs from the bundled self-hosting demo (or any deck via --html).
// Also asserts zero horizontal/vertical overflow across every slide.
// Usage: node scripts/capture-showcase.mjs [--html examples/html-ppt-editor-demo.html] [--out docs/showcase]
import http from 'node:http';
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const args = process.argv.slice(2);
const opt = (name, fb = '') => {
  const inline = args.find((a) => a.startsWith(name + '='));
  if (inline) return inline.slice(name.length + 1);
  const idx = args.indexOf(name);
  return idx >= 0 && args[idx + 1] ? args[idx + 1] : fb;
};

const htmlPath = path.resolve(opt('--html', path.join(root, 'examples/html-ppt-editor-demo.html')));
const outDir = path.resolve(opt('--out', path.join(root, 'docs/showcase')));
if (!existsSync(htmlPath)) {
  console.error(`Showcase HTML not found: ${htmlPath}`);
  process.exit(1);
}
mkdirSync(outDir, { recursive: true });

const req = createRequire(import.meta.url);
const { chromium } = req('playwright-core');

const htmlBytes = readFileSync(htmlPath);
const srv = http.createServer((request, response) => {
  const pathname = new URL(request.url || '/', 'http://127.0.0.1').pathname;
  if (pathname === '/api/export/pdf' && request.url?.includes('probe')) {
    response.writeHead(200, { 'content-type': 'application/json' });
    response.end(JSON.stringify({ ok: true, pdf: true, reading: true }));
    return;
  }
  if (pathname === '/api/save/html' && request.url?.includes('probe')) {
    response.writeHead(200, { 'content-type': 'application/json' });
    response.end(JSON.stringify({ ok: true, save: true }));
    return;
  }
  response.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
  response.end(htmlBytes);
});
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const port = srv.address().port;
const baseUrl = `http://127.0.0.1:${port}/`;

async function waitSettled(page, ms = 450) {
  await page.waitForTimeout(ms);
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
}

async function clearTransientChrome(page) {
  await page.mouse.move(720, 450);
  await page.evaluate(() => {
    document.querySelectorAll('.dc-toast.is-open').forEach((n) => n.classList.remove('is-open'));
    document.querySelectorAll('.de-tip').forEach((n) => n.remove());
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  });
  await waitSettled(page, 280);
}

async function ensureHudOpen(page) {
  const open = await page.evaluate(() => Boolean(document.querySelector('.dc-hud.is-open, .fk-mode-bar.is-open')));
  if (!open) {
    await page.keyboard.press('h');
    await waitSettled(page, 260);
  }
}

async function setUiLangAndTheme(page, lang, theme) {
  await page.evaluate(({ l, th }) => {
    try {
      localStorage.setItem('deck-ui-language', l);
      localStorage.setItem('htmlppt-ui-lang', l);
      localStorage.setItem('htmlppt-chrome-theme', th);
    } catch (e) {}
  }, { l: lang, th: theme });
}

const browser = await chromium.launch({ channel: 'chrome' });
const saved = [];
try {
  // Desktop 1440×900 (16:10) context
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'en-US' });
  const page = await ctx.newPage();

  await page.goto(baseUrl, { waitUntil: 'load' });
  await setUiLangAndTheme(page, 'en-US', 'dark');
  await page.reload({ waitUntil: 'load' });
  await waitSettled(page, 600);

  // Automated overflow check across every slide
  const overflows = await page.evaluate(() => {
    const slides = [...document.querySelectorAll('#fk-track > .slide')];
    return slides.map((s, i) => ({
      idx: i + 1,
      id: s.dataset.t || `P${i + 1}`,
      sw: s.scrollWidth,
      cw: s.clientWidth,
      sh: s.scrollHeight,
      ch: s.clientHeight,
      bad: s.scrollWidth > s.clientWidth + 2 || s.scrollHeight > s.clientHeight + 2,
    })).filter((r) => r.bad);
  });
  if (overflows.length) {
    throw new Error(`Slide overflow detected: ${JSON.stringify(overflows)}`);
  }
  console.log('OVERFLOW CHECK: 0 issues across all slides');

  // 03. Browse mode + Tier A full-bleed on P01 + HUD visible
  await ensureHudOpen(page);
  await clearTransientChrome(page);
  const f03 = path.join(outDir, '03-browse-hud-adaptive.png');
  await page.screenshot({ path: f03 });
  saved.push(f03);

  // 04. Overview Grid (O key) — crisp 2×4 layout
  await page.keyboard.press('o');
  await waitSettled(page, 500);
  await clearTransientChrome(page);
  const f04 = path.join(outDir, '04-overview-grid.png');
  await page.screenshot({ path: f04 });
  saved.push(f04);
  await page.keyboard.press('Escape');
  await waitSettled(page, 350);

  // 07a. PDF export dialog screenshot (jump to P07 Delivery & Vector PDF if present)
  const slideCount = await page.evaluate(() => document.querySelectorAll('#fk-track > .slide').length);
  if (slideCount >= 7) {
    for (let i = 0; i < 6; i++) await page.keyboard.press('ArrowRight');
    await waitSettled(page, 400);
  }
  await ensureHudOpen(page);
  const pdfBtn = page.locator('.fk-export-root [data-act="export-pdf"], .fk-export-fab, [data-act="export-pdf"]').first();
  if (await pdfBtn.count()) {
    await pdfBtn.click();
    await waitSettled(page, 400);
  }
  await page.mouse.move(120, 450);
  await waitSettled(page, 200);
  const pdfShotBuf = await page.screenshot({ type: 'png' });
  const pdfShotUrl = `data:image/png;base64,${pdfShotBuf.toString('base64')}`;
  await page.keyboard.press('Escape');
  await waitSettled(page, 250);
  // Jump back to P01
  if (slideCount >= 7) {
    await page.keyboard.press('Home');
    await waitSettled(page, 400);
  }

  // 05. Locale Picker popover open (Browse Mode topbar)
  await ensureHudOpen(page);
  const langBtn = page.locator('.fk-top-tools [data-act="lang"], [data-act="lang-picker"], .fk-lang-btn').first();
  await langBtn.click();
  await page.waitForSelector('.dc-locale-popover', { state: 'visible', timeout: 5000 });
  await waitSettled(page, 380);
  await page.mouse.move(720, 450);
  await page.evaluate(() => document.querySelectorAll('.de-tip').forEach((n) => n.remove()));
  await waitSettled(page, 220);
  const f05 = path.join(outDir, '05-locale-picker.png');
  await page.screenshot({ path: f05 });
  saved.push(f05);
  await page.keyboard.press('Escape');
  await waitSettled(page, 250);

  // 01. Dark M3 Expressive Editor Workbench on P01 Cover
  await ensureHudOpen(page);
  await page.locator('.fk-mode-bar button').nth(1).click();
  await page.waitForSelector('#deck-editor.is-open', { timeout: 5000 });
  await waitSettled(page, 450);
  const p1Thumb = page.locator('#deck-editor .de-page').first();
  if (await p1Thumb.count()) {
    await p1Thumb.click();
    await waitSettled(page, 450);
  }
  await clearTransientChrome(page);
  const f01 = path.join(outDir, '01-editor-dark.png');
  await page.screenshot({ path: f01 });
  saved.push(f01);

  // 02. Light M3 Expressive Editor Workbench on P02 with heading selected in Element Inspector
  const themeBtn = page.locator('#deck-editor [data-act="theme"], #deck-editor [data-act="theme-toggle"]').first();
  if (await themeBtn.count()) {
    await themeBtn.click();
    await waitSettled(page, 350);
  }
  await page.evaluate(() => { document.documentElement.dataset.chromeTheme = 'light'; });
  await waitSettled(page, 250);
  const thumbs = page.locator('#deck-editor .de-page');
  if ((await thumbs.count()) >= 2) {
    await thumbs.nth(1).click();
    await waitSettled(page, 450);
  }
  const hPt = await page.evaluate(() => {
    const cur = document.querySelector('#fk-track > .slide.is-current') || document.querySelector('#fk-track > .slide:nth-child(2)');
    const h = cur?.querySelector('h2, h1');
    if (!h) return null;
    const r = h.getBoundingClientRect();
    return { x: r.left + Math.min(120, r.width / 2), y: r.top + r.height / 2 };
  });
  if (hPt) {
    await page.mouse.click(hPt.x, hPt.y);
    await waitSettled(page, 380);
  }
  await clearTransientChrome(page);
  const f02 = path.join(outDir, '02-editor-light.png');
  await page.screenshot({ path: f02 });
  saved.push(f02);

  // 06. Arabic (ar) Full RTL Editor Workbench (dark theme, English slide isolated LTR)
  await setUiLangAndTheme(page, 'ar', 'dark');
  await page.reload({ waitUntil: 'load' });
  await waitSettled(page, 550);
  await page.keyboard.press('e');
  await page.waitForSelector('#deck-editor.is-open', { timeout: 5000 }).catch(async () => {
    await ensureHudOpen(page);
    await page.evaluate(() => document.querySelector('.fk-mode-bar button[data-act="edit"]')?.click());
    await waitSettled(page, 650);
  });
  await page.evaluate(() => {
    document.documentElement.dataset.chromeTheme = 'dark';
    document.documentElement.dir = 'rtl';
    document.documentElement.lang = 'ar';
  });
  await waitSettled(page, 400);
  await clearTransientChrome(page);
  const f06 = path.join(outDir, '06-arabic-rtl.png');
  await page.screenshot({ path: f06 });
  saved.push(f06);
  await ctx.close();

  // 07b. Mobile 390×844 static vertical scroll screenshot
  const mCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const mPage = await mCtx.newPage();
  await mPage.goto(`${baseUrl}?fk-mode=mobile`, { waitUntil: 'load' });
  await waitSettled(mPage, 500);
  const mobileBuf = await mPage.screenshot({ type: 'png' });
  const mobileUrl = `data:image/png;base64,${mobileBuf.toString('base64')}`;
  await mCtx.close();

  // 07. Composite PDF Export + Mobile Static into sleek 1440×900 dark frame
  const cCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const cPage = await cCtx.newPage();
  const compUrl = await cPage.evaluate(async ({ leftUrl, rightUrl }) => {
    const W = 1440, H = 900;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#051C2C');
    bg.addColorStop(1, '#0C2438');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    const drawRound = (x, y, w, h, r) => {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    };
    const load = (src) => new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.src = src; });
    const [leftImg, rightImg] = await Promise.all([load(leftUrl), load(rightUrl)]);

    ctx.fillStyle = '#F2F5F9';
    ctx.font = '600 20px system-ui, -apple-system, sans-serif';
    ctx.fillText('Vector PDF Export (M3 3-Segment Range)', 56, 76);
    ctx.fillText('Mobile Static Scroll', 1020, 76);
    ctx.fillStyle = '#98A9BE';
    ctx.font = '400 13.5px system-ui, -apple-system, sans-serif';
    ctx.fillText('All / Current / Custom page ranges — zero external server required locally', 56, 102);
    ctx.fillText('390×844 · zero JS required', 1020, 102);

    const lx = 56, ly = 132, lw = 918, lh = 574;
    ctx.save();
    drawRound(lx, ly, lw, lh, 12);
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 32;
    ctx.shadowOffsetY = 14;
    ctx.fillStyle = '#0B1626';
    ctx.fill();
    ctx.restore();
    ctx.save();
    drawRound(lx, ly, lw, lh, 12);
    ctx.clip();
    ctx.drawImage(leftImg, lx, ly, lw, lh);
    ctx.restore();
    drawRound(lx, ly, lw, lh, 12);
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const px = 1024, py = 132, pw = 342, ph = 708;
    ctx.save();
    drawRound(px - 10, py - 10, pw + 20, ph + 20, 42);
    ctx.shadowColor = 'rgba(0,0,0,0.5)';
    ctx.shadowBlur = 36;
    ctx.shadowOffsetY = 16;
    ctx.fillStyle = '#13243A';
    ctx.fill();
    ctx.restore();
    drawRound(px - 10, py - 10, pw + 20, ph + 20, 42);
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.save();
    drawRound(px, py, pw, ph, 34);
    ctx.clip();
    ctx.drawImage(rightImg, px, py, pw, ph);
    ctx.restore();

    ctx.fillStyle = '#98A9BE';
    ctx.font = '500 13px system-ui, -apple-system, sans-serif';
    ctx.fillText('Single-file offline HTML · Desktop interactive ≥900px · Mobile CSS-zoom static fallback · Feishu / Tencent safe (--readonly)', 56, 764);

    return canvas.toDataURL('image/png');
  }, { leftUrl: pdfShotUrl, rightUrl: mobileUrl });
  await cCtx.close();

  const f07 = path.join(outDir, '07-pdf-and-mobile.png');
  writeFileSync(f07, Buffer.from(compUrl.replace(/^data:image\/png;base64,/, ''), 'base64'));
  saved.push(f07);

  for (const f of saved) {
    console.log(`SAVED ${path.basename(f)} (${(statSync(f).size / 1024).toFixed(1)} KB)`);
  }
} finally {
  await browser.close();
  srv.close();
}
