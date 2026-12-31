import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { loadChromium, startStaticServer, SKILL_ROOT } from './lib/test-env.mjs';

const chromium = loadChromium();
const srv = await startStaticServer(SKILL_ROOT);
const tmpDir = mkdtempSync(path.join(os.tmpdir(), 'fixture-deck-'));
const browser = await chromium.launch({ channel: 'chrome' });
const results = [];
const errors = [];
const check = (n, ok, d = '') => {
  results.push({ n, ok: Boolean(ok), d });
  console.log((ok ? 'PASS ' : 'FAIL ') + n + (d ? ' :: ' + d : ''));
};

const relPath = existsSync(path.join(SKILL_ROOT, 'shell/fixtures/fixture-deck.html'))
  ? 'shell/fixtures/fixture-deck.html'
  : '03-shell/fixtures/fixture-deck.html';

try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => {
    if (m.type() === 'error' && !/api\/export\/pdf/.test(m.location()?.url || '')) errors.push('console: ' + m.text());
  });
  await page.goto(`${srv.baseUrl}/${relPath}`, { waitUntil: 'load' });
  await page.waitForTimeout(600);

  const boot = await page.evaluate(() => ({
    hud: !!document.querySelector('.dc-hud'),
    slides: document.querySelectorAll('#fk-track > .slide').length,
    labels: [...document.querySelectorAll('.dc-hud .dc-lbl')].map((e) => e.textContent.trim()),
  }));
  check('fixture boots with shared HUD', boot.hud && boot.slides === 3, JSON.stringify(boot));

  await page.keyboard.press('e');
  await page.waitForSelector('#deck-editor.is-open', { timeout: 4000 });
  await page.waitForTimeout(350);
  const opened = await page.evaluate(() => ({
    open: document.getElementById('deck-editor').classList.contains('is-open'),
    pages: document.querySelectorAll('.de-page').length,
    name: document.getElementById('deck-editor').querySelector('[data-el="deck-name"]').textContent,
  }));
  check('editor opens on a non-H deck', opened.open && opened.pages === 3 && opened.name === 'Fixture deck', JSON.stringify(opened));

  await page.click('[data-act="selection-tool"]');
  await page.waitForTimeout(100);
  const pt = await page.evaluate(() => {
    const h1 = document.querySelector('#fk-track > .slide:nth-child(1) h1');
    const r = h1.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  });
  await page.mouse.click(pt.x, pt.y);
  await page.waitForTimeout(250);
  const sel = await page.evaluate(() => ({
    name: document.querySelector('[data-el="sel-name"]')?.textContent,
    kind: document.querySelector('[data-el="sel-kind"]')?.textContent,
    x: document.querySelector('[data-field="x"]')?.value,
  }));
  check('adapter labels drive the inspector', sel.name === 'Title' && !!sel.x, JSON.stringify(sel));

  const before = await page.evaluate(() => document.querySelector('#fk-track > .slide:nth-child(1) h1').style.translate || '');
  await page.mouse.move(pt.x, pt.y);
  await page.mouse.down();
  await page.mouse.move(pt.x + 40, pt.y + 20, { steps: 6 });
  await page.mouse.up();
  await page.waitForTimeout(200);
  const after = await page.evaluate(() => ({
    tr: document.querySelector('#fk-track > .slide:nth-child(1) h1').style.translate || '',
    undo: !document.querySelector('[data-act="undo"]').disabled,
  }));
  check('drag works with adapter selectors', after.tr !== before && after.undo, JSON.stringify({ before, after }));

  const saved = await page.evaluate(() => {
    const html = window.__fixture.editor.buildSavedHtml ? window.__fixture.editor.buildSavedHtml() : '';
    return { len: html.length, hasTitle: html.includes('Shared chrome, no deck-specific CSS') };
  });
  check('single-HTML save output is produced', saved.len > 5000 && saved.hasTitle, JSON.stringify(saved));

  const iconOpts = await page.evaluate(() => {
    const sel = document.querySelector('select[data-pref="iconLibrary"]');
    return sel ? [...sel.options].map((o) => o.textContent.trim()) : [];
  });
  check('injected iconRegistry populates icon dropdown', iconOpts.some((t) => /IconPark/i.test(t)) && iconOpts.some((t) => /TDesign/i.test(t)), JSON.stringify(iconOpts));

  await page.screenshot({ path: path.join(tmpDir, 'fixture-deck-editor.png') });
} finally {
  await browser.close();
  await srv.close();
  rmSync(tmpDir, { recursive: true, force: true });
}

console.log('\nERRORS:', errors.length ? errors.join('\n') : 'none');
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} passed`);
process.exit(failed.length || errors.length ? 1 : 0);
