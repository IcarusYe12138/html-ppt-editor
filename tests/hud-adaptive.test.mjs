import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { loadChromium, startStaticServer, SKILL_ROOT } from './lib/test-env.mjs';

const chromium = loadChromium();
const srv = await startStaticServer(SKILL_ROOT);
const tmpDir = mkdtempSync(path.join(os.tmpdir(), 'hud-adaptive-'));
const browser = await chromium.launch({ channel: 'chrome' });
const results = [];
const errors = [];
const check = (n, ok, d = '') => {
  results.push({ n, ok: Boolean(ok), d });
  console.log((ok ? 'PASS ' : 'FAIL ') + n + (d ? ' :: ' + d : ''));
};

const relPath = existsSync(path.join(SKILL_ROOT, 'shell/fixtures/hud-demo.html'))
  ? 'shell/fixtures/hud-demo.html'
  : '03-shell/fixtures/hud-demo.html';

try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push('console: ' + m.text());
  });
  await page.goto(`${srv.baseUrl}/${relPath}`, { waitUntil: 'load' });
  await page.waitForTimeout(600);
  await page.mouse.move(700, 500);
  await page.waitForTimeout(500);

  const widths = [1440, 1100, 900, 800, 700, 640, 560, 420];
  for (const w of widths) {
    await page.setViewportSize({ width: w, height: 760 });
    await page.waitForTimeout(380);
    await page.mouse.move(Math.round(w / 2), 300);
    await page.waitForTimeout(160);
    const state = await page.evaluate(() => {
      const hud = document.querySelector('.dc-hud');
      if (!hud) return null;
      const r = hud.getBoundingClientRect();
      const vis = (el) => el && el.getBoundingClientRect().width > 0 && el.getBoundingClientRect().height > 0;
      const btn = (act) => hud.querySelector(`[data-act="${act}"]`) || document.querySelector(`.fk-mode-bar [data-act="${act}"]`);
      const acts = [...hud.querySelectorAll('[data-act]')].map((b) => b.dataset.act);
      const kbds = [...hud.querySelectorAll('.dc-kbd')].filter(vis).length;
      const labels = [...hud.querySelectorAll('.dc-lbl')].filter(vis).length;
      const collapsed = [...hud.querySelectorAll('.is-collapsed')].map((b) => b.dataset.act);
      const visibleSeps = [...hud.querySelectorAll('.dc-sep')].filter((s) => !s.classList.contains('is-hidden')).length;
      return {
        rect: { l: Math.round(r.left), r: Math.round(r.right), w: Math.round(r.width) },
        inView: r.left >= -1 && r.right <= window.innerWidth + 1,
        acts, visibleSeps,
        kbds, labels, collapsed,
        must: ['prev', 'next', 'edit', 'collapse'].map((a) => [a, vis(btn(a))]),
        pageNo: vis(hud.querySelector('.fk-n')),
        full: vis(btn('full')), overview: vis(btn('overview')), lowpower: vis(btn('lowpower')),
      };
    });
    await page.screenshot({ path: path.join(tmpDir, `hud-adaptive-${w}.png`), clip: { x: 0, y: 560, width: w, height: 200 } });
    if (!state) { check(`hud exists @${w}`, false); continue; }
    check(`hud fits viewport @${w}`, state.inView, JSON.stringify(state.rect));
    check(`core buttons (prev/next/edit/collapse/page) always visible @${w}`, state.must.every(([, v]) => v) && state.pageNo, JSON.stringify(state.must));
    if (w >= 900) {
      check(`@${w}: full labels + kbd`, state.labels > 0 && state.kbds > 0 && state.collapsed.length === 0, `labels=${state.labels} kbd=${state.kbds} collapsed=${state.collapsed}`);
      check(`@${w}: bottom bar order (overview→full→prev→next→lowpower→collapse)`, JSON.stringify(state.acts) === JSON.stringify(['overview', 'full', 'prev', 'next', 'lowpower', 'collapse']), JSON.stringify(state.acts));
    }
    else if (w >= 640) check(`@${w}: labels, no kbd`, state.labels > 0 && state.kbds === 0, `labels=${state.labels} kbd=${state.kbds}`);
    else check(`@${w}: icon-only`, state.labels === 0, `labels=${state.labels} kbd=${state.kbds}`);
  }

  await page.setViewportSize({ width: 700, height: 760 });
  await page.waitForTimeout(350);
  const coll = await page.evaluate(() => {
    const hud = document.querySelector('.dc-hud');
    const collapsed = [...hud.querySelectorAll('.is-collapsed')].map((b) => b.dataset.act);
    return { collapsed, order: ['lowpower', 'full', 'overview'] };
  });
  check('collapse follows fixed priority (lowpower→full→overview)', coll.collapsed.every((a, i) => a === coll.order[i]), JSON.stringify(coll));
} finally {
  await browser.close();
  await srv.close();
  rmSync(tmpDir, { recursive: true, force: true });
}

console.log('\nERRORS:', errors.length ? errors.join('\n') : 'none');
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} passed`);
process.exit(failed.length || errors.length ? 1 : 0);
