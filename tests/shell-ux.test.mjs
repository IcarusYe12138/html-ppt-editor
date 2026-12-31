import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { loadChromium, startStaticServer, SKILL_ROOT } from './lib/test-env.mjs';
import { attachShell } from '../scripts/attach-shell.mjs';
import { resolveLocaleLanguage } from '../shell/simple/ui-i18n.js';

const tmpDir = mkdtempSync(path.join(os.tmpdir(), 'shell-ux-test-'));
const rawHtmlPath = path.join(tmpDir, 'ux-raw.html');
const distDir = path.join(tmpDir, 'dist');
const results = [];
const errors = [];
const check = (n, ok, d = '') => {
  results.push({ n, ok: Boolean(ok), d });
  console.log((ok ? 'PASS ' : 'FAIL ') + n + (d ? ' :: ' + d : ''));
};

let srv = null;
let browser = null;

try {
  // 0. Unit check: canonical 15-locale BCP 47 resolver
  const localeMatrix = [
    ['zh-CN', 'zh-Hans-CN'],
    ['zh-Hans', 'zh-Hans-CN'],
    ['zh-Hans-CN', 'zh-Hans-CN'],
    ['zh-SG', 'zh-Hans-SG'],
    ['zh', 'zh-Hans-CN'],
    ['zh-TW', 'zh-Hant-TW'],
    ['zh-HK', 'zh-Hant-HK'],
    ['zh-MO', 'zh-Hant-HK'],
    ['zh-Hant', 'zh-Hant-TW'],
    ['zh-Hant-HK', 'zh-Hant-HK'],
    ['zh-Hant-TW', 'zh-Hant-TW'],
    ['zh-Hant-MO', 'zh-Hant-HK'],
    ['zh_HK', 'zh-Hant-HK'],
    ['yue-Hant-HK', 'zh-Hant-HK'],
    ['en-US', 'en-US'],
    ['en-GB', 'en-GB'],
    ['ja-JP', 'ja-JP'],
    ['ko-KR', 'ko-KR'],
    ['fr-FR', 'fr-FR'],
    ['de-DE', 'de-DE'],
    ['es-ES', 'es'],
    ['pt-BR', 'pt-BR'],
    ['ru-RU', 'ru-RU'],
    ['it-IT', 'it-IT'],
    ['ar-SA', 'ar'],
    ['vi-VN', 'en-US'],
    ['', 'en-US'],
  ];
  const localeFails = localeMatrix
    .map(([input, expected]) => ({ input, expected, actual: resolveLocaleLanguage(input) }))
    .filter((row) => row.actual !== row.expected);
  check('resolveLocaleLanguage covers all 15 BCP 47 locales and EN fallback', localeFails.length === 0, localeFails.length ? JSON.stringify(localeFails) : `${localeMatrix.length} cases`);

  writeFileSync(rawHtmlPath, `<!doctype html>
<html lang="zh-CN">
<head><meta charset="utf-8"><title>Shell UX Deck</title>
<style>
  .slide { width: 960px; height: 540px; padding: 48px; background: #FFFFFF; color: #0C1626; font-family: system-ui, sans-serif; }
  .slide.dark { background: #051C2C; color: #FFFFFF; }
  h1 { margin: 0 0 16px; font-size: 40px; }
  p { margin: 0; font-size: 18px; }
</style>
</head>
<body>
  <section class="slide dark" data-t="P01" data-title="Cover"><h1>Shell UX Test Deck</h1><p>Slide one content stays untouched.</p></section>
  <section class="slide" data-t="P02" data-title="Overview"><h1>Second Slide</h1><p>Clean consulting layout.</p></section>
  <section class="slide" data-t="P03" data-title="Summary"><h1>Third Slide</h1><p>Final summary slide.</p></section>
</body>
</html>`, 'utf8');

  await attachShell({
    inputPath: rawHtmlPath,
    outputPath: path.join(distDir, 'ux-deck.html'),
    title: 'Shell UX Deck',
    lang: 'zh-CN',
  });
  await attachShell({
    inputPath: rawHtmlPath,
    outputPath: path.join(distDir, 'ux-deck-readonly.html'),
    readonly: true,
    title: 'Shell UX Deck',
    lang: 'zh-CN',
  });

  const chromium = loadChromium(SKILL_ROOT);
  srv = await startStaticServer(distDir);
  browser = await chromium.launch({ channel: 'chrome' });

  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'zh-CN' });
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => {
    if (m.type() === 'error' && !/api\/export\/pdf|api\/save\/html/.test(m.location()?.url || '') && !/Failed to load resource/.test(m.text())) {
      errors.push('console: ' + m.text());
    }
  });
  await page.goto(`${srv.baseUrl}/ux-deck.html`, { waitUntil: 'load' });
  await page.waitForTimeout(700);

  await page.keyboard.press('h');
  await page.waitForTimeout(450);

  const browseMode = await page.evaluate(() => {
    const bar = document.querySelector('.fk-mode-bar');
    const previewBtn = bar?.querySelector('[data-mode-tab="preview"]');
    const editBtn = bar?.querySelector('[data-act="edit"]');
    const r = bar?.getBoundingClientRect();
    return {
      rect: r ? { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) } : null,
      previewColor: previewBtn ? getComputedStyle(previewBtn).color : '',
      editColor: editBtn ? getComputedStyle(editBtn).color : '',
    };
  });
  const topRightZh = await page.evaluate(() => {
    const sw = document.querySelector('.fkm-switch')?.getBoundingClientRect();
    const exp = document.querySelector('.fk-export-root')?.getBoundingClientRect();
    const tools = document.querySelector('.fk-top-tools')?.getBoundingClientRect();
    if (!sw || !exp || !tools) return null;
    return { gap1: Math.round(exp.left - sw.right), gap2: Math.round(tools.left - exp.right) };
  });
  check(
    'top-right chrome symmetric 8px spacing (zh-Hans-CN)',
    Boolean(topRightZh && Math.abs(topRightZh.gap1 - 8) <= 1 && Math.abs(topRightZh.gap2 - 8) <= 1),
    JSON.stringify(topRightZh),
  );

  const initialTheme = await page.evaluate(() => document.documentElement.dataset.chromeTheme || '');
  const nextThemeTarget = initialTheme === 'dark' ? 'light' : 'dark';
  await page.click('.fk-top-tools [data-act="theme"]');
  await page.waitForTimeout(250);
  const afterTheme = await page.evaluate(() => document.documentElement.dataset.chromeTheme || '');
  check('1-click theme button toggles data-chrome-theme', afterTheme === nextThemeTarget, `${initialTheme} → ${afterTheme}`);

  await page.click('.fk-top-tools [data-act="lang"]');
  await page.waitForTimeout(200);
  await page.locator('.dc-locale-popover [data-lp-lang="en-US"]').first().click();
  await page.waitForTimeout(350);
  const topRightEn = await page.evaluate(() => {
    const sw = document.querySelector('.fkm-switch')?.getBoundingClientRect();
    const exp = document.querySelector('.fk-export-root')?.getBoundingClientRect();
    const tools = document.querySelector('.fk-top-tools')?.getBoundingClientRect();
    if (!sw || !exp || !tools) return null;
    return { gap1: Math.round(exp.left - sw.right), gap2: Math.round(tools.left - exp.right) };
  });
  check(
    'top-right chrome symmetric 8px spacing (en-US)',
    Boolean(topRightEn && Math.abs(topRightEn.gap1 - 8) <= 1 && Math.abs(topRightEn.gap2 - 8) <= 1),
    JSON.stringify(topRightEn),
  );

  await page.evaluate(() => {
    localStorage.setItem('deck-ui-language', 'zh-Hans-CN');
    document.documentElement.classList.add('fk-fullscreen');
  });
  await page.waitForTimeout(200);
  const fsState = await page.evaluate(() => {
    const vis = (sel) => {
      const el = document.querySelector(sel);
      if (!el) return false;
      const cs = getComputedStyle(el);
      return cs.display !== 'none' && cs.visibility !== 'hidden';
    };
    return {
      modeHidden: !vis('.fk-mode-bar'),
      moreHidden: !vis('.fk-top-tools'),
      exportHidden: !vis('.fk-export-root'),
      powerHidden: !vis('.dc-hud [data-grp="power"]'),
      hideHidden: !vis('.dc-hud [data-grp="hide"]'),
      overviewShown: vis('.dc-hud [data-act="overview"]'),
      fullShown: vis('.dc-hud [data-act="full"]'),
      fitModeShown: vis('.dc-hud [data-act="fit-mode"]'),
    };
  });
  check(
    'fullscreen minimal presenter HUD hides secondary chrome and keeps nav/overview/full/fit-mode',
    fsState.modeHidden && fsState.moreHidden && fsState.exportHidden && fsState.powerHidden && fsState.hideHidden && fsState.overviewShown && fsState.fullShown && fsState.fitModeShown,
    JSON.stringify(fsState),
  );

  await page.evaluate(() => document.documentElement.classList.remove('fk-fullscreen'));
  await page.waitForTimeout(150);
  const bleedInit = await page.evaluate(() => ({
    bleed: document.documentElement.classList.contains('fk-bleed'),
    backdropVis: Boolean(document.querySelector('#fk-backdrop') && getComputedStyle(document.querySelector('#fk-backdrop')).visibility === 'visible'),
    pressed: document.querySelector('.dc-hud [data-act="fit-mode"]')?.getAttribute('aria-pressed'),
  }));
  await page.click('.dc-hud [data-act="fit-mode"]');
  await page.waitForTimeout(250);
  const bleedOff = await page.evaluate(() => ({
    bleed: document.documentElement.classList.contains('fk-bleed'),
    pressed: document.querySelector('.dc-hud [data-act="fit-mode"]')?.getAttribute('aria-pressed'),
  }));
  await page.keyboard.press('a');
  await page.waitForTimeout(250);
  const bleedBack = await page.evaluate(() => ({
    bleed: document.documentElement.classList.contains('fk-bleed'),
    pressed: document.querySelector('.dc-hud [data-act="fit-mode"]')?.getAttribute('aria-pressed'),
  }));
  check(
    'preview adaptive bleed defaults ON and toggles cleanly via fit-mode button and A key',
    bleedInit.bleed && bleedInit.backdropVis && bleedInit.pressed === 'true'
      && !bleedOff.bleed && bleedOff.pressed === 'false'
      && bleedBack.bleed && bleedBack.pressed === 'true',
    JSON.stringify({ bleedInit, bleedOff, bleedBack }),
  );

  await page.goto(`${srv.baseUrl}/ux-deck.html`, { waitUntil: 'load' });
  await page.waitForTimeout(700);
  await page.keyboard.press('e');
  await page.waitForSelector('#deck-editor.is-open', { timeout: 5000 });
  await page.waitForTimeout(450);

  const editMode = await page.evaluate(() => {
    const sw = document.querySelector('.de-mode-switch');
    const r = sw?.getBoundingClientRect();
    return r ? { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) } : null;
  });
  const delta = browseMode.rect && editMode
    ? [editMode.x - browseMode.rect.x, editMode.y - browseMode.rect.y, editMode.w - browseMode.rect.w, editMode.h - browseMode.rect.h]
    : null;
  check(
    'mode switcher pixel-locked across browse <-> edit',
    Boolean(delta && delta.every((d) => Math.abs(d) <= 1)),
    JSON.stringify({ browse: browseMode.rect, edit: editMode, delta }),
  );
  check(
    'browse-mode edit label uses distinct primary highlight',
    Boolean(browseMode.editColor && browseMode.editColor !== browseMode.previewColor),
    JSON.stringify({ previewColor: browseMode.previewColor, editColor: browseMode.editColor }),
  );

  await page.evaluate(() => {
    const t = document.createElement('div');
    t.className = 'dc-toast is-open';
    t.textContent = 'Test toast';
    document.body.appendChild(t);
  });
  await page.click('.de-zoom-chip');
  await page.waitForTimeout(350);
  const zoomOpen = await page.evaluate(() => {
    const chip = document.querySelector('.de-zoom-chip');
    const menu = document.querySelector('.de-zoom-menu');
    const toastOn = Boolean(document.querySelector('.dc-toast.is-open'));
    const r = chip ? parseFloat(getComputedStyle(chip).borderTopLeftRadius) : 0;
    return { expanded: chip?.getAttribute('aria-expanded'), menuVisible: Boolean(menu && !menu.hidden), radius: r, toastOn };
  });
  check(
    'zoom chip stays pill when open, shows menu, and dismisses active toast',
    zoomOpen.expanded === 'true' && zoomOpen.menuVisible && zoomOpen.radius >= 18 && !zoomOpen.toastOn,
    JSON.stringify(zoomOpen),
  );
  await page.click('.de-zoom-menu [data-zoom-act="actual"]');
  await page.waitForTimeout(200);
  const zoomAfter = await page.evaluate(() => document.querySelector('.de-zoom-chip')?.textContent?.trim() || '');
  check('zoom menu preset updates chip readout to 100%', zoomAfter.includes('100%'), zoomAfter);

  await page.click('[data-page-tab="page"]');
  await page.waitForTimeout(150);
  await page.click('[data-act="open-page-color"]');
  await page.waitForSelector('[data-el="color-dialog"]:not([hidden])', { timeout: 3000 });
  await page.waitForTimeout(200);
  const applyBtn = await page.evaluate(() => {
    const b = document.querySelector('[data-act="color-apply"]');
    if (!b) return null;
    const cs = getComputedStyle(b);
    return {
      cls: b.className,
      tl: parseFloat(cs.borderTopLeftRadius),
      tr: parseFloat(cs.borderTopRightRadius),
      br: parseFloat(cs.borderBottomRightRadius),
      bl: parseFloat(cs.borderBottomLeftRadius),
    };
  });
  check(
    'color dialog apply button has symmetric pill border-radius',
    Boolean(applyBtn && applyBtn.tl >= 18 && applyBtn.tl === applyBtn.tr && applyBtn.tr === applyBtn.br && applyBtn.br === applyBtn.bl && !applyBtn.cls.includes('de-save')),
    JSON.stringify(applyBtn),
  );
  await page.click('[data-act="color-cancel"]');
  await page.waitForTimeout(150);

  const savedCheck = await page.evaluate(() => {
    const html = window.__deckEditor?.buildSavedHtml?.() || '';
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const badNodes = ['#fk-backdrop', '.fk-mode-bar', '.fk-top-tools', '.fk-more-wrap', '.dc-locale-popover', '.de-zoom-menu', '.dc-hud', '#deck-editor', '.de-tip']
      .filter((sel) => Boolean(doc.querySelector(sel)));
    const badClasses = ['fk-fullscreen', 'fk-hud-open', 'fk-min-window', 'fk-editing', 'fk-bleed', 'fk-bleed-wide', 'fk-bleed-tall', 'fk-bleed-framed']
      .filter((cls) => doc.documentElement.classList.contains(cls));
    const hasThemeAttr = doc.documentElement.hasAttribute('data-chrome-theme');
    return { len: html.length, badNodes, badClasses, hasThemeAttr };
  });
  check(
    'buildSavedHtml strips all chrome DOM and transient html classes/attrs',
    savedCheck.len > 10000 && savedCheck.badNodes.length === 0 && savedCheck.badClasses.length === 0 && !savedCheck.hasThemeAttr,
    JSON.stringify(savedCheck),
  );

  const numCheck = await page.evaluate(() => {
    const inp = document.querySelector('#deck-editor input[type="number"]');
    const root = document.querySelector('#deck-editor');
    if (!inp || !root) return null;
    const prev = document.documentElement.dataset.chromeTheme;
    document.documentElement.dataset.chromeTheme = 'dark';
    const darkScheme = getComputedStyle(root).colorScheme;
    const darkInpScheme = getComputedStyle(inp).colorScheme;
    document.documentElement.dataset.chromeTheme = 'light';
    const lightScheme = getComputedStyle(root).colorScheme;
    const cs = getComputedStyle(inp);
    if (prev) document.documentElement.dataset.chromeTheme = prev;
    else delete document.documentElement.dataset.chromeTheme;
    return { darkScheme, darkInpScheme, lightScheme, appearance: cs.appearance, webkitAppearance: cs.webkitAppearance };
  });
  check(
    'editor number inputs match dark/light color-scheme and suppress native spin buttons',
    Boolean(
      numCheck
      && numCheck.darkScheme === 'dark'
      && numCheck.darkInpScheme === 'dark'
      && numCheck.lightScheme === 'light'
      && (numCheck.appearance === 'textfield' || numCheck.webkitAppearance === 'textfield'),
    ),
    JSON.stringify(numCheck),
  );

  await page.click('.de-mode-btn.is-active');
  await page.waitForTimeout(350);
  const exitedByActiveEdit = await page.evaluate(() => ({
    editing: document.documentElement.classList.contains('fk-editing'),
    open: Boolean(document.querySelector('#deck-editor.is-open')),
  }));
  check('reclicking active Edit segment exits back to browse mode', !exitedByActiveEdit.editing && !exitedByActiveEdit.open, JSON.stringify(exitedByActiveEdit));
  const isModeBarOpen = await page.evaluate(() => Boolean(document.querySelector('.fk-mode-bar.is-open')));
  if (!isModeBarOpen) {
    await page.keyboard.press('h');
    await page.waitForTimeout(250);
  }
  await page.click('.fk-mode-bar [data-mode-tab="preview"]');
  await page.waitForSelector('#deck-editor.is-open', { timeout: 5000 });
  await page.waitForTimeout(250);
  const enteredByActivePreview = await page.evaluate(() => ({
    editing: document.documentElement.classList.contains('fk-editing'),
    open: Boolean(document.querySelector('#deck-editor.is-open')),
  }));
  check('reclicking active Preview segment enters edit mode', enteredByActivePreview.editing && enteredByActivePreview.open, JSON.stringify(enteredByActivePreview));

  await page.click('.de-mode-btn.is-active');
  await page.waitForTimeout(350);
  const isSwitchOpen = await page.evaluate(() => Boolean(document.querySelector('.fkm-switch.is-open')));
  if (!isSwitchOpen) {
    await page.keyboard.press('h');
    await page.waitForTimeout(250);
  }
  await Promise.all([
    page.waitForNavigation({ waitUntil: 'load' }),
    page.click('.fkm-switch button.on'),
  ]);
  await page.waitForTimeout(350);
  const afterDesktopReclick = await page.evaluate(() => ({ mode: document.documentElement.dataset.fkMode || '' }));
  await page.mouse.move(1380, 32);
  await page.waitForTimeout(250);
  await Promise.all([
    page.waitForNavigation({ waitUntil: 'load' }),
    page.click('.fkm-switch button.on'),
  ]);
  await page.waitForTimeout(350);
  const afterMobileReclick = await page.evaluate(() => ({ mode: document.documentElement.dataset.fkMode || '' }));
  check(
    'reclicking active Desktop/Mobile segment toggles fk-mode both ways',
    afterDesktopReclick.mode === 'mobile' && afterMobileReclick.mode === 'desktop',
    JSON.stringify({ afterDesktopReclick, afterMobileReclick }),
  );

  await page.keyboard.press('e');
  await page.waitForSelector('#deck-editor.is-open', { timeout: 5000 });
  await page.waitForTimeout(250);
  await page.setViewportSize({ width: 880, height: 560 });
  await page.waitForTimeout(450);
  const autoExit = await page.evaluate(() => ({
    editing: document.documentElement.classList.contains('fk-editing'),
    open: Boolean(document.querySelector('#deck-editor.is-open')),
  }));
  check('viewport below 960x600 auto-exits edit mode', !autoExit.editing && !autoExit.open, JSON.stringify(autoExit));

  const e2eLocales = [
    { locale: 'zh-HK', expectLang: 'zh-Hant-HK', expectHud: '總覽', expectSwitch: '流動', expectSave: '儲存 HTML', expectPages: '頁面' },
    { locale: 'zh-TW', expectLang: 'zh-Hant-TW', expectHud: '總覽', expectSwitch: '行動', expectSave: '儲存 HTML', expectPages: '頁面' },
    { locale: 'ja-JP', expectLang: 'ja-JP', expectHud: '一覧', expectSwitch: 'モバイル', expectSave: 'HTML を保存', expectPages: 'ページ' },
    { locale: 'fr-FR', expectLang: 'fr-FR', expectHud: 'Aperçu', expectSwitch: 'Mobile', expectSave: 'Enregistrer HTML', expectPages: 'Diapositives' },
    { locale: 'vi-VN', expectLang: 'en-US', expectHud: 'Overview', expectSwitch: 'Mobile', expectSave: 'Save HTML', expectPages: 'Slides' },
    { locale: 'zh-CN', expectLang: 'zh-Hans-CN', expectHud: '总览', expectSwitch: '移动', expectSave: '保存 HTML', expectPages: '页面' },
  ];
  for (const spec of e2eLocales) {
    const lCtx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: spec.locale });
    const lp = await lCtx.newPage();
    lp.on('pageerror', (e) => errors.push(`locale@${spec.locale} pageerror: ${e.message}`));
    await lp.goto(`${srv.baseUrl}/ux-deck.html`, { waitUntil: 'load' });
    await lp.waitForTimeout(600);
    await lp.keyboard.press('h');
    await lp.waitForTimeout(300);
    const browse = await lp.evaluate(() => ({
      lang: document.documentElement.dataset.uiLang || '',
      hudText: document.querySelector('.dc-hud')?.textContent || '',
      switchText: document.querySelector('.fkm-switch')?.textContent || '',
      slideH1: document.querySelector('#fk-track > .slide h1')?.textContent || '',
    }));
    await lp.keyboard.press('e');
    await lp.waitForSelector('#deck-editor.is-open', { timeout: 5000 });
    await lp.waitForTimeout(350);
    const edit = await lp.evaluate(() => ({
      lang: document.documentElement.dataset.uiLang || '',
      saveText: document.querySelector('[data-act="save"]')?.textContent?.trim() || '',
      pagesHead: document.querySelector('.de-pages .de-panel-head b')?.textContent?.trim() || '',
      slideH1: document.querySelector('#fk-track > .slide h1')?.textContent || '',
    }));
    const ok = browse.lang === spec.expectLang
      && browse.hudText.includes(spec.expectHud)
      && browse.switchText.includes(spec.expectSwitch)
      && edit.lang === spec.expectLang
      && edit.saveText.includes(spec.expectSave)
      && edit.pagesHead === spec.expectPages
      && edit.slideH1 === browse.slideH1;
    check(`auto UI language @${spec.locale} -> ${spec.expectLang} (slide content untouched)`, ok, JSON.stringify({ browse, edit }));

    if (spec.locale === 'vi-VN') {
      await lp.click('[data-act="lang-picker"]');
      await lp.waitForTimeout(150);
      await lp.click('.dc-locale-popover [data-lp-lang="zh-Hans-CN"]');
      await lp.waitForTimeout(250);
      await lp.reload({ waitUntil: 'load' });
      await lp.waitForSelector('#deck-editor.is-open', { timeout: 5000 });
      await lp.waitForTimeout(350);
      const afterOverride = await lp.evaluate(() => ({
        lang: document.documentElement.dataset.uiLang || '',
        saveText: document.querySelector('[data-act="save"]')?.textContent?.trim() || '',
      }));
      await lp.click('[data-act="lang-picker"]');
      await lp.waitForTimeout(150);
      await lp.click('.dc-locale-popover [data-lp-lang="auto"]');
      await lp.waitForTimeout(250);
      const afterReset = await lp.evaluate(() => ({
        lang: document.documentElement.dataset.uiLang || '',
        saveText: document.querySelector('[data-act="save"]')?.textContent?.trim() || '',
        pref: localStorage.getItem('deck-ui-language'),
      }));
      check(
        'manual override persists and "Auto (System)" resets back to locale default',
        afterOverride.lang === 'zh-Hans-CN' && afterOverride.saveText.includes('保存 HTML')
          && afterReset.lang === 'en-US' && afterReset.saveText.includes('Save HTML') && afterReset.pref === 'auto',
        JSON.stringify({ afterOverride, afterReset }),
      );
    }
    await lCtx.close();
  }

  for (const vp of [{ width: 390, height: 844 }, { width: 820, height: 1180 }]) {
    const mCtx = await browser.newContext({ viewport: vp, hasTouch: true, isMobile: vp.width < 500 });
    const mp = await mCtx.newPage();
    mp.on('pageerror', (e) => errors.push(`mobile@${vp.width} pageerror: ${e.message}`));
    await mp.goto(`${srv.baseUrl}/ux-deck.html?fk-mode=mobile`, { waitUntil: 'load' });
    await mp.waitForTimeout(450);
    const mState = await mp.evaluate(() => ({
      pages: document.querySelectorAll('.fkm-page').length,
      overflowX: document.documentElement.scrollWidth > window.innerWidth + 1,
      hud: Boolean(document.querySelector('.dc-hud')),
    }));
    check(`mobile static @${vp.width}x${vp.height} has 3 pages, zero overflowX, no HUD`, mState.pages === 3 && !mState.overflowX && !mState.hud, JSON.stringify(mState));
    await mCtx.close();
  }
} finally {
  if (browser) await browser.close();
  if (srv) await srv.close();
  rmSync(tmpDir, { recursive: true, force: true });
}

console.log('\nERRORS:', errors.length ? errors.join('\n') : 'none');
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} passed`);
process.exit(failed.length || errors.length ? 1 : 0);
