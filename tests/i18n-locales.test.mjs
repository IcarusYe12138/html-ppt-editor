// i18n-locales.test.mjs — Standalone 15-locale & RTL verification:
//   - Unit: 15-locale fallback chains, Intl formatters, Russian/Arabic plurals, dev missing-key warn
//   - Chromium E2E across all 15 locales (Browse + Edit, lang/dir, 0 overflow, temp screenshots)
//   - UI language switch never mutates slide content
//   - Live mousedown + click border-radius stability + compact 36px add-page
//   - Refresh persistence + 100% offline single-HTML switching
//   - Mixed RTL: ar UI + en slides AND en UI + explicit ar slide
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { loadChromium, startStaticServer, SKILL_ROOT } from './lib/test-env.mjs';
import { attachShell } from '../scripts/attach-shell.mjs';
import {
  LOCALE_META,
  FALLBACK_CHAIN,
  t,
} from '../shell/simple/ui-i18n.js';
import '../shell/simple/locale-data.core.js';
import '../shell/simple/locale-data.pdf.js';
import '../shell/editor/locale-data.editor.js';
import {
  formatDate,
  formatNumber,
  formatRelativeTime,
  formatList,
} from '../shell/simple/formatters.js';

const tmpDir = mkdtempSync(path.join(os.tmpdir(), 'i18n-locales-test-'));
const SHOTS_DIR = path.join(tmpDir, 'locale-shots');
mkdirSync(SHOTS_DIR, { recursive: true });
const rawHtmlPath = path.join(tmpDir, 'i18n-raw.html');
const distDir = path.join(tmpDir, 'dist');
const results = [];
const errors = [];
const check = (name, ok, detail = '') => {
  results.push({ name, ok: Boolean(ok), detail });
  console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail ? ' :: ' + detail : ''));
};

let srv = null;
let browser = null;

try {
  // ── 1. Unit checks ──
  check(
    'fallback chains defined for diff-only sub-regions',
    FALLBACK_CHAIN['zh-Hant-HK'][1] === 'zh-Hant-TW'
      && FALLBACK_CHAIN['zh-Hans-SG'][1] === 'zh-Hans-CN'
      && FALLBACK_CHAIN['en-GB'][1] === 'en-US',
    JSON.stringify({ hk: FALLBACK_CHAIN['zh-Hant-HK'], sg: FALLBACK_CHAIN['zh-Hans-SG'], gb: FALLBACK_CHAIN['en-GB'] }),
  );

  check(
    'sub-region diff-only lookups inherit parent values',
    t('editor.palette', undefined, 'en-GB') === 'Colour theme'
      && t('hud.fullscreen', undefined, 'en-GB') === 'Fullscreen'
      && t('editor.fontSize', undefined, 'zh-Hant-HK') === '字體大小'
      && t('hud.overview', undefined, 'zh-Hant-HK') === '總覽'
      && t('hud.fullscreen', undefined, 'zh-Hans-SG') === '全荧幕'
      && t('hud.overview', undefined, 'zh-Hans-SG') === '总览',
  );

  const ru1 = t('editor.pagesCount', { count: 1 }, 'ru-RU');
  const ru2 = t('editor.pagesCount', { count: 2 }, 'ru-RU');
  const ru5 = t('editor.pagesCount', { count: 5 }, 'ru-RU');
  check('Russian Intl.PluralRules (1/2/5)', ru1.includes('слайд') && ru2.includes('слайда') && ru5.includes('слайдов'), `${ru1} | ${ru2} | ${ru5}`);

  const ar0 = t('editor.pagesCount', { count: 0 }, 'ar');
  const ar1 = t('editor.pagesCount', { count: 1 }, 'ar');
  const ar2 = t('editor.pagesCount', { count: 2 }, 'ar');
  const ar3 = t('editor.pagesCount', { count: 3 }, 'ar');
  const ar11 = t('editor.pagesCount', { count: 11 }, 'ar');
  check('Arabic Intl.PluralRules (0/1/2/3/11)', ar0 === 'لا شرائح' && ar1 === 'شريحة واحدة' && ar2 === 'شريحتان' && ar3.includes('شرائح') && ar11.includes('شريحة'), `${ar0} | ${ar1} | ${ar2} | ${ar3} | ${ar11}`);

  const dEn = formatDate(new Date('2026-12-27T12:00:00Z'), 'en-GB');
  const nDe = formatNumber(12345.6, 'de-DE');
  const rFr = formatRelativeTime(-2, 'day', 'fr-FR');
  const lJa = formatList(['1', '2', '3'], 'ja-JP', { style: 'short', type: 'unit' });
  check('Intl formatters return locale-formatted output', Boolean(dEn && nDe.includes(',') && rFr && lJa), `${dEn} | ${nDe} | ${rFr} | ${lJa}`);

  const origWarn = console.warn;
  const warned = [];
  console.warn = (...a) => warned.push(a.join(' '));
  globalThis.window = { location: { hostname: '127.0.0.1' } };
  const missingOut = t('no.such.key.xyz', undefined, 'en-US');
  console.warn = origWarn;
  delete globalThis.window;
  check('missing key returns empty (never raw key) and warns in dev mode', missingOut === '' && warned.some((w) => w.includes('no.such.key.xyz')), JSON.stringify({ missingOut, warned }));

  // ── 2. Build fresh editable deck via attach-shell.mjs ──
  writeFileSync(rawHtmlPath, `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>i18n Deck</title>
<style>
  .slide { width: 960px; height: 540px; padding: 48px; background: #FFFFFF; color: #0C1626; font-family: system-ui, sans-serif; }
  .slide.dark { background: #051C2C; color: #FFFFFF; }
  h1 { margin: 0 0 16px; font-size: 40px; }
</style>
</head>
<body>
  <section class="slide dark" data-t="P01" data-title="Cover"><h1>English Slide Heading</h1><p>UI translation must never alter this slide.</p></section>
  <section class="slide" data-t="P02" data-title="Details"><h1>Second Slide</h1><p>Declarative HTML content.</p></section>
  <section class="slide" data-t="P03" data-title="Close"><h1>Closing Slide</h1><p>End of deck.</p></section>
</body>
</html>`, 'utf8');

  await attachShell({
    inputPath: rawHtmlPath,
    outputPath: path.join(distDir, 'i18n-deck.html'),
    title: 'i18n Deck',
    lang: 'en-US',
  });

  const chromium = loadChromium(SKILL_ROOT);
  srv = await startStaticServer(distDir);
  browser = await chromium.launch({ channel: 'chrome' });

  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'en-US' });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => {
    if (m.type() === 'error' && !/api\/export\/pdf|api\/save\/html|Failed to load resource/.test(m.text()) && !/fonts\.googleapis|fonts\.gstatic/.test(m.location()?.url || '')) {
      errors.push('console: ' + m.text());
    }
  });

  await page.goto(`${srv.baseUrl}/i18n-deck.html`, { waitUntil: 'load' });
  await page.waitForTimeout(500);
  const initialSlideH1 = await page.evaluate(() => document.querySelector('#fk-track > .slide h1')?.textContent || '');

  await page.keyboard.press('e');
  await page.waitForSelector('#deck-editor.is-open', { timeout: 5000 });
  await page.waitForTimeout(350);

  const addPageMetrics = await page.evaluate(() => {
    const b = document.querySelector('.de-page-tools .de-add-page');
    if (!b) return null;
    const r = b.getBoundingClientRect();
    const cs = getComputedStyle(b);
    return { w: Math.round(r.width), h: Math.round(r.height), radius: parseFloat(cs.borderTopLeftRadius) };
  });
  check('compact .de-add-page height === 36px', Boolean(addPageMetrics && addPageMetrics.h === 36), JSON.stringify(addPageMetrics));

  const checkNoSquareFlash = async (selector, minRadius, closeAfter = true) => {
    const el = page.locator(selector).first();
    await el.hover();
    await page.waitForTimeout(100);
    const box = await el.boundingBox();
    if (!box) return { ok: false, reason: 'no box' };
    const readR = () => page.evaluate((sel) => {
      const n = document.querySelector(sel);
      return n ? parseFloat(getComputedStyle(n).borderTopLeftRadius) : 0;
    }, selector);
    const rest = await readR();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.waitForTimeout(60);
    const active = await readR();
    await page.mouse.up();
    await page.waitForTimeout(180);
    const after = await readR();
    if (closeAfter) {
      await page.keyboard.press('Escape');
      await page.waitForTimeout(100);
    }
    return { ok: rest >= minRadius && active >= minRadius && after >= minRadius, rest, active, after };
  };

  for (const [sel, minR, closeAfter] of [
    ['.de-zoom-chip', 18, true],
    ['.de-page-more', 14, true],
    ['.de-aids-btn', 18, true],
    ['.de-page-tools .de-add-page', 16, false],
    ['.de-icon-btn[data-act="lang-picker"]', 18, true],
  ]) {
    const res = await checkNoSquareFlash(sel, minR, closeAfter);
    check(`no click-to-square-box flash on ${sel}`, res.ok, JSON.stringify(res));
  }

  const overflowIssues = [];
  const slideMutated = [];
  for (const meta of LOCALE_META) {
    await page.click('[data-act="lang-picker"]');
    await page.waitForTimeout(120);
    await page.click(`.dc-locale-popover [data-lp-lang="${meta.tag}"]`);
    await page.waitForTimeout(260);
    const state = await page.evaluate(() => {
      const doc = document.documentElement;
      const top = document.querySelector('.de-top');
      const topOverflow = top ? top.scrollWidth > top.clientWidth + 2 : false;
      const bodyOverflow = doc.scrollWidth > window.innerWidth + 2;
      const slideH1 = document.querySelector('#fk-track > .slide h1')?.textContent || '';
      const slideDir = getComputedStyle(document.querySelector('#fk-stage')).direction;
      return { lang: doc.lang, uiLang: doc.dataset.uiLang, dir: doc.dir, topOverflow, bodyOverflow, slideH1, slideDir };
    });
    const dirOk = state.dir === meta.dir;
    const langOk = state.lang === meta.tag && state.uiLang === meta.tag;
    if (!dirOk || !langOk || state.topOverflow || state.bodyOverflow) {
      overflowIssues.push({ tag: meta.tag, ...state });
    }
    if (state.slideH1 !== initialSlideH1) slideMutated.push(meta.tag);
    await page.screenshot({ path: path.join(SHOTS_DIR, `${meta.tag}.png`) });
  }
  check('all 15 locales render cleanly with correct lang/dir and 0 overflow', overflowIssues.length === 0, overflowIssues.length ? JSON.stringify(overflowIssues) : `${LOCALE_META.length} locales`);
  check('switching across all 15 UI locales never mutates slide content', slideMutated.length === 0, slideMutated.join(','));

  await page.reload({ waitUntil: 'load' });
  await page.waitForSelector('#deck-editor.is-open', { timeout: 5000 });
  await page.waitForTimeout(300);
  const persisted = await page.evaluate(() => document.documentElement.dataset.uiLang);
  check('last selected locale (ar) persists across reload', persisted === 'ar', persisted);

  const mixedArUi = await page.evaluate(() => ({
    chromeDir: document.documentElement.dir,
    stageDir: getComputedStyle(document.querySelector('#fk-stage')).direction,
  }));
  await page.screenshot({ path: path.join(SHOTS_DIR, 'mixed-ar-ui-en-content.png') });
  check('mixed RTL: ar UI stays rtl while English slide stage stays ltr', mixedArUi.chromeDir === 'rtl' && mixedArUi.stageDir === 'ltr', JSON.stringify(mixedArUi));

  await page.route('**/*', (route) => {
    const u = route.request().url();
    if (u.startsWith(srv.baseUrl)) return route.continue();
    return route.abort();
  });
  await page.click('[data-act="lang-picker"]');
  await page.waitForTimeout(100);
  await page.click('.dc-locale-popover [data-lp-lang="de-DE"]');
  await page.waitForTimeout(200);
  const offlineLang = await page.evaluate(() => ({
    lang: document.documentElement.dataset.uiLang,
    dir: document.documentElement.dir,
    save: document.querySelector('[data-act="save"]')?.textContent?.trim(),
  }));
  check('offline single-HTML locale switch works with zero network', offlineLang.lang === 'de-DE' && offlineLang.dir === 'ltr' && offlineLang.save?.includes('HTML speichern'), JSON.stringify(offlineLang));

  await page.click('[data-act="lang-picker"]');
  await page.waitForTimeout(100);
  await page.click('.dc-locale-popover [data-lp-lang="en-US"]');
  await page.waitForTimeout(200);
  const mixedEnUi = await page.evaluate(() => {
    const s = document.querySelector('#fk-track > .slide');
    s.setAttribute('dir', 'rtl');
    s.setAttribute('lang', 'ar');
    return { chromeDir: document.documentElement.dir, slideDir: getComputedStyle(s).direction };
  });
  await page.screenshot({ path: path.join(SHOTS_DIR, 'mixed-en-ui-ar-content.png') });
  check('mixed RTL: en-US UI stays ltr while explicit ar slide renders rtl', mixedEnUi.chromeDir === 'ltr' && mixedEnUi.slideDir === 'rtl', JSON.stringify(mixedEnUi));

  await page.click('[data-act="lang-picker"]');
  await page.waitForTimeout(120);
  await page.fill('.dc-locale-popover [data-lp-search]', 'hong kong');
  await page.waitForTimeout(100);
  const hkFound = await page.evaluate(() => [...document.querySelectorAll('.dc-locale-popover [data-lp-lang]')].map((b) => b.dataset.lpLang));
  check('locale picker search matches Hong Kong & Macao, China', hkFound.includes('zh-Hant-HK'), JSON.stringify(hkFound));

  await ctx.close();
  check('zero unexpected pageerror / console errors', errors.length === 0, errors.join(' | '));
} catch (err) {
  check('test execution', false, err.message);
} finally {
  if (browser) await browser.close();
  if (srv) await srv.close();
  rmSync(tmpDir, { recursive: true, force: true });
}

const failed = results.filter((r) => !r.ok);
console.log(`\nSummary: ${results.length - failed.length}/${results.length} passed`);
if (failed.length) process.exit(1);
