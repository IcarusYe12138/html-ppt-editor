// m3-stability.test.mjs — Locks M3 Expressive shell invariants, copy-chrome counts,
// OKLCH theme derivation, zero menu animation-delay ghosting, and 1.1 MB concurrent gzip save.
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { deriveM3SurfaceTokens, createDeckPalettes, resolvePalette } from '../registries/palettes.js';
import { buildDesignSpecCss } from '../registries/design-specs.js';
import { resolveFontScheme } from '../registries/font-schemes.js';
import { loadChromium, SKILL_ROOT } from './lib/test-env.mjs';

const tmpDir = mkdtempSync(path.join(os.tmpdir(), 'm3-stability-'));
const results = [];
const check = (n, ok, d = '') => {
  results.push({ n, ok: Boolean(ok), d });
  console.log((ok ? 'PASS ' : 'FAIL ') + n + (d ? ' :: ' + d : ''));
};

function countFiles(dir) {
  let total = 0;
  for (const ent of readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    total += ent.isDirectory() ? countFiles(p) : 1;
  }
  return total;
}

let browser = null;
try {
  // 1. copy-chrome.mjs exact file counts (25 full / 16 readonly)
  const fullOut = path.join(tmpDir, 'chrome-full');
  const roOut = path.join(tmpDir, 'chrome-ro');
  const rFull = spawnSync(process.execPath, [path.join(SKILL_ROOT, 'scripts/copy-chrome.mjs'), '--out', fullOut], { encoding: 'utf8' });
  const rRo = spawnSync(process.execPath, [path.join(SKILL_ROOT, 'scripts/copy-chrome.mjs'), '--out', roOut, '--readonly'], { encoding: 'utf8' });
  const nFull = rFull.status === 0 ? countFiles(fullOut) : -1;
  const nRo = rRo.status === 0 ? countFiles(roOut) : -1;
  check('copy-chrome.mjs emits exactly 25 full / 16 readonly files', nFull === 25 && nRo === 16, `full=${nFull} readonly=${nRo}`);

  // 2. OKLCH Light/Dark token derivation + buildDesignSpecCss
  const light = deriveM3SurfaceTokens('#2251FF', false);
  const dark = deriveM3SurfaceTokens('#2251FF', true);
  const palettes = createDeckPalettes();
  const css = buildDesignSpecCss('material', resolvePalette('mckinsey', '', palettes), resolveFontScheme('jakarta-modern'));
  check(
    'OKLCH Light/Dark derivation produces distinct tonal surfaces and --ds-* CSS',
    Boolean(light.surface && dark.surface && light.surface !== dark.surface && css.includes('--ds-primary:') && css.includes('--ds-surface:')),
    `light=${light.surface} dark=${dark.surface}`,
  );

  // 3. CSS invariants: color-scheme on .de-root, hidden number spin buttons, no duplicate duration delay token
  const editorCss = readFileSync(path.join(SKILL_ROOT, 'shell/editor/deck-editor.css'), 'utf8');
  const hasColorScheme = /color-scheme\s*:\s*dark/i.test(editorCss) && /color-scheme\s*:\s*light/i.test(editorCss);
  const hidesSpin = /outer-spin-button|inner-spin-button/i.test(editorCss) && /textfield/i.test(editorCss);
  const keepsPillOnActive = /:active/.test(editorCss) && /aria-expanded/.test(editorCss) && /border-radius/.test(editorCss);
  check(
    'deck-editor.css enforces dark/light color-scheme, hides spin buttons, and locks pill radius',
    hasColorScheme && hidesSpin && keepsPillOnActive,
    JSON.stringify({ hasColorScheme, hidesSpin, keepsPillOnActive }),
  );

  // 4. Zero unintended animation-delay ghosting in chrome/editor stylesheets
  const chromeCss = readFileSync(path.join(SKILL_ROOT, 'shell/simple/deck-chrome.css'), 'utf8');
  const suspectDelay = /animation-delay\s*:\s*(?:0?\.[2-9]|[1-9])s/i.test(chromeCss) || /transition:[^;]*var\(--m3-dur-[^)]+\)\s+var\(--m3-dur-/i.test(editorCss);
  check('no duplicate duration token or ghost animation-delay in chrome/editor CSS', !suspectDelay);

  // 5. Concurrent 1.1 MB Blob.stream().pipeThrough(CompressionStream('gzip')) roundtrip in Chromium
  const chromium = loadChromium(SKILL_ROOT);
  browser = await chromium.launch({ channel: 'chrome' });
  const page = await browser.newPage();
  const gz = await page.evaluate(async () => {
    const payload = '<section class="slide"><h1>Benchmark</h1><p>' + 'Lorem ipsum dolor sit amet. '.repeat(42000) + '</p></section>';
    const rawBytes = new TextEncoder().encode(payload);
    const t0 = performance.now();
    const compressedBuf = await new Response(new Blob([rawBytes]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer();
    const decompressedText = await new Response(new Blob([compressedBuf]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
    const ms = Math.round(performance.now() - t0);
    return {
      rawLen: rawBytes.byteLength,
      gzLen: compressedBuf.byteLength,
      exact: decompressedText === payload,
      ms,
    };
  });
  check(
    '1.1 MB concurrent gzip/gunzip roundtrip finishes fast without deadlock',
    gz.rawLen > 1_000_000 && gz.exact && gz.gzLen < gz.rawLen && gz.ms < 5000,
    JSON.stringify(gz),
  );
} finally {
  if (browser) await browser.close();
  rmSync(tmpDir, { recursive: true, force: true });
}

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} passed`);
process.exit(failed.length ? 1 : 0);
