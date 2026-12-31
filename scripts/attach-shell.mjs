#!/usr/bin/env node
// attach-shell.mjs — Attach the frozen Material 3 Expressive HUD, Tier A non-16:9 full-bleed
// backdrop, in-browser visual editor, 15-locale/RTL UI, and vector PDF exporter to ANY
// standalone HTML slide deck — producing one offline-ready single HTML file.
//
// Usage:
//   node scripts/attach-shell.mjs --in <any-deck.html> --out <deck-editable.html>
//     [--readonly] [--slide-selector "section.slide"] [--size auto|960x540|1280x720|1920x1080]
//     [--title "Deck Title"] [--lang en] [--config editorConfig.mjs] [--json]
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, transform } from 'esbuild';
import { buildFeishuAdaptive, readOnlyExportCss } from './build-feishu-adaptive.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const skillRoot = path.resolve(here, '..');

function stripTags(html) {
  return String(html || '')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

function escAttr(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function getAttr(tagStr, name) {
  const re = new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i');
  const m = tagStr.match(re);
  return m ? (m[1] ?? m[2] ?? m[3] ?? '') : '';
}

function findBalancedElementEnd(html, openStart, tagName) {
  const re = new RegExp(`<(\\/)?${tagName}\\b[^>]*>`, 'gi');
  re.lastIndex = openStart;
  let depth = 0;
  let m;
  while ((m = re.exec(html))) {
    const token = m[0];
    const isClose = Boolean(m[1]);
    const selfClose = !isClose && /\/\s*>$/.test(token);
    if (isClose) {
      depth -= 1;
      if (depth === 0) return re.lastIndex;
    } else if (!selfClose) {
      depth += 1;
    }
  }
  return -1;
}

function extractTopLevelMatches(html, tagName, predicate) {
  const results = [];
  const openRe = new RegExp(`<${tagName}\\b([^>]*)>`, 'gi');
  let cursor = 0;
  let m;
  while ((m = openRe.exec(html))) {
    if (m.index < cursor) continue;
    const attrs = m[1] || '';
    if (!predicate(attrs)) continue;
    const end = findBalancedElementEnd(html, m.index, tagName);
    if (end > m.index) {
      results.push({ start: m.index, end, openTag: m[0], attrs, html: html.slice(m.index, end) });
      cursor = end;
      openRe.lastIndex = end;
    }
  }
  return results;
}

function extractBodyContent(rawHtml) {
  // Prefer existing #fkm-static or #fk-track slides if input is already wrapped
  const bodyMatch = rawHtml.match(/<body\b[^>]*>([\s\S]*?)<\/body>/i);
  const body = bodyMatch ? bodyMatch[1] : rawHtml;
  const cleaned = body.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
  return cleaned;
}

function extractSlides(rawHtml, slideSelector = '') {
  const body = extractBodyContent(rawHtml);
  const hasClass = (attrs, cls) => new RegExp(`(?:^|\\s)${cls}(?:\\s|$)`).test(getAttr(attrs, 'class'));

  let matches = [];
  if (slideSelector) {
    const m = slideSelector.trim().match(/^([a-z0-9]+)?(?:\.([a-zA-Z0-9_-]+))?(?:\[([a-zA-Z0-9_-]+)(?:=["']?([^"'\]]+)["']?)?\])?$/i);
    if (m) {
      const tag = (m[1] || 'section').toLowerCase();
      const cls = m[2] || '';
      const attrName = m[3] || '';
      const attrVal = m[4] || '';
      matches = extractTopLevelMatches(body, tag, (attrs) => {
        if (cls && !hasClass(attrs, cls)) return false;
        if (attrName) {
          const val = getAttr(attrs, attrName);
          if (attrVal ? val !== attrVal : !new RegExp(`\\b${attrName}\\b`, 'i').test(attrs)) return false;
        }
        return true;
      });
    }
  }

  if (!matches.length) {
    matches = extractTopLevelMatches(body, 'section', (attrs) => hasClass(attrs, 'slide'));
  }
  if (!matches.length) {
    matches = extractTopLevelMatches(body, 'div', (attrs) => hasClass(attrs, 'slide'));
  }
  if (!matches.length) {
    matches = extractTopLevelMatches(body, 'section', (attrs) => /\bdata-slide\b/i.test(attrs));
  }
  if (!matches.length) {
    matches = extractTopLevelMatches(body, 'section', () => true);
  }
  if (!matches.length) {
    matches = extractTopLevelMatches(body, 'article', () => true);
  }

  return matches.map((entry, idx) => {
    const pad = String(idx + 1).padStart(2, '0');
    const headingMatch = entry.html.match(/<h([1-3])\b[^>]*>([\s\S]*?)<\/h\1>/i);
    const detectedTitle = getAttr(entry.attrs, 'data-title')
      || (headingMatch ? stripTags(headingMatch[2]).slice(0, 80) : '')
      || `Slide ${pad}`;
    const pageId = getAttr(entry.attrs, 'data-t') || `P${pad}`;

    let openTag = entry.openTag;
    const cls = getAttr(entry.attrs, 'class');
    if (!/\bslide\b/.test(cls)) {
      if (/\bclass\s*=/i.test(openTag)) {
        openTag = openTag.replace(/\bclass\s*=\s*(["'])([\s\S]*?)\1/i, (_, q, val) => `class=${q}${val.trim()} slide${q}`);
      } else {
        openTag = openTag.replace(/>$/, ' class="slide">');
      }
    }
    if (!/\bdata-t\s*=/i.test(openTag)) {
      openTag = openTag.replace(/>$/, ` data-t="${escAttr(pageId)}">`);
    }
    if (!/\bdata-title\s*=/i.test(openTag)) {
      openTag = openTag.replace(/>$/, ` data-title="${escAttr(detectedTitle)}">`);
    }

    return {
      id: pageId,
      title: detectedTitle,
      html: openTag + entry.html.slice(entry.openTag.length),
    };
  });
}

function extractDeckCss(rawHtml) {
  const headStyles = [];
  const re = /<style\b[^>]*>([\s\S]*?)<\/style>/gi;
  let m;
  while ((m = re.exec(rawHtml))) {
    const chunk = m[1] || '';
    if (!chunk.trim()) continue;
    headStyles.push(chunk);
  }
  return headStyles.join('\n');
}

function detectCanvasSize(rawCss, sizeArg = 'auto') {
  if (sizeArg && sizeArg !== 'auto') {
    const m = String(sizeArg).match(/^(\d{3,4})[x×](\d{3,4})$/i);
    if (!m) throw new Error(`Invalid --size "${sizeArg}". Expected auto or WxH (e.g. 960x540, 1280x720).`);
    return { width: Number(m[1]), height: Number(m[2]) };
  }
  const blockRe = /(?:^|[\s,}])(?:\.slide|section(?:\.slide)?)\s*\{([^}]*)\}/gi;
  let m;
  while ((m = blockRe.exec(rawCss))) {
    const body = m[1] || '';
    const wm = body.match(/\bwidth\s*:\s*(\d{3,4})px/i);
    const hm = body.match(/\bheight\s*:\s*(\d{3,4})px/i);
    if (wm && hm) {
      const w = Number(wm[1]);
      const h = Number(hm[1]);
      if (w >= 640 && w <= 2560 && h >= 360 && h <= 1440) {
        return { width: w, height: h };
      }
    }
  }
  return { width: 960, height: 540 };
}

function stageFramingCss(width, height) {
  return `
html.fkd, html.fkd body { margin: 0; height: 100%; overflow: hidden; background: #0B1017; }
#fk-viewport { position: fixed; inset: 0; overflow: hidden; }
#fk-stage {
  position: absolute; left: 0; top: 0;
  width: ${width}px; height: ${height}px;
  transform-origin: 0 0; overflow: hidden;
  background: #FFFFFF;
}
#fk-track { display: flex; width: max-content; height: ${height}px; }
#fk-track > .slide, .fkm-canvas > .slide {
  position: relative;
  flex: 0 0 ${width}px;
  width: ${width}px;
  height: ${height}px;
  box-sizing: border-box;
  overflow: hidden;
}`;
}

function buildRuntimeEntrySource({ title, saveName, width, height, customConfigAbs }) {
  const configSetup = customConfigAbs
    ? `const cfgMod = await import(${JSON.stringify(customConfigAbs)});`
    : `
    const [fontMod, specMod, palMod, colorMod] = await Promise.all([
      import('./registries/font-schemes.js'),
      import('./registries/design-specs.js'),
      import('./registries/palettes.js'),
      import('./registries/deck-theme-colors.js'),
    ]);
    const { FONT_SCHEMES, resolveFontScheme } = fontMod;
    const { DESIGN_SPECS, buildDesignSpecCss } = specMod;
    const { createDeckPalettes, resolvePalette } = palMod;
    const { replacePaletteColors } = colorMod;

    const PALETTES = createDeckPalettes();
    const paletteColors = (settings = {}) => ({ ...resolvePalette(settings.palette, settings.accent, PALETTES).colors });
    function applyTheme(doc, prev, next) {
      const specId = next.designSpec || 'material';
      doc.documentElement.dataset.designSpec = specId;
      const p = resolvePalette(next.palette, next.accent, PALETTES);
      const f = resolveFontScheme(next.font);
      const css = buildDesignSpecCss(specId, p, f);
      const old = doc.getElementById('deck-editor-theme');
      if (old) old.remove();
      const style = doc.createElement('style');
      style.id = 'deck-editor-theme';
      style.textContent = css;
      doc.head.appendChild(style);
      if (prev && (prev.palette !== next.palette || prev.accent !== next.accent)) {
        const fromMap = paletteColors(prev);
        const toMap = p.colors;
        const opts = { fromMap, toMap, fromAccent: prev.accent || fromMap.blue, toAccent: next.accent || toMap.blue };
        const root = doc.querySelector('#fk-track') || doc.body;
        if (root) {
          root.querySelectorAll('[style]').forEach((el) => {
            const raw = el.getAttribute('style');
            if (!raw) return;
            const val = replacePaletteColors(raw, opts);
            if (val !== raw) el.setAttribute('style', val);
          });
          root.querySelectorAll('[fill],[stroke],[stop-color]').forEach((el) => {
            for (const attr of ['fill', 'stroke', 'stop-color']) {
              const raw = el.getAttribute(attr);
              if (!raw || raw === 'none' || raw === 'currentColor' || raw.startsWith('url(')) continue;
              const val = replacePaletteColors(raw, opts);
              if (val !== raw) el.setAttribute(attr, val);
            }
          });
        }
      }
    }
    const cfgMod = {
      EDITOR_THEME: {
        palettes: PALETTES,
        fonts: FONT_SCHEMES.map((s) => ({ ...s, serif: s.titleStack, sans: s.bodyStack, number: s.numberStack })),
        designSpecs: DESIGN_SPECS,
        defaultDesignSpec: 'material',
        paletteColors,
        apply: applyTheme,
      },
      EDITOR_SELECTORS: {
        groups: ['[data-block]', '.card', '.grid', '.cards', 'figure', '.steps', '.columns', '.row'],
        text: ['h1', 'h2', 'h3', 'h4', 'p', 'li', 'blockquote', 'figcaption', '.title', '.subtitle', '.lead', '.kicker', '.eyebrow'],
        fixedText: ['footer span', '.foot span', '.footer span', '.cover-foot span'],
        fontOnly: [],
        media: ['img', 'video', 'picture'],
        lock: [],
        labels: [
          { labelKey: 'editor.role.heading', selectors: ['h1', 'h2', '.title'] },
          { labelKey: 'editor.role.body', selectors: ['h3', 'p', 'li', '.lead', '.subtitle'] },
          { labelKey: 'editor.role.block', selectors: ['.card', '[data-block]', 'figure'] },
        ],
        pageTitle: ['h1', 'h2', '.title'],
        icons: ['[data-icon]', '.icon'],
        pageNumber: 'footer span:last-child, .foot span:last-child, .page-number',
        slideRoot: '#fk-track > .slide',
      },
    };
`;

  return `/* global __DECK_READONLY__ */
import { initDeckHost } from './shell/host/deck-host.js';

async function boot() {
  let editorCfg = {};
  let pdfExportFactory = null;
  if (!__DECK_READONLY__) {
    const [editorMod, iconMod, pdfMod] = await Promise.all([
      import('./shell/editor/deck-editor.js'),
      import('./registries/icon-families.js'),
      import('./shell/simple/deck-pdf-export.js'),
    ]);
    ${configSetup}
    pdfExportFactory = pdfMod.initDeckPdfExport;
    editorCfg = {
      factory: editorMod.initDeckEditor,
      selectors: cfgMod.EDITOR_SELECTORS,
      theme: cfgMod.EDITOR_THEME,
      iconRegistry: iconMod,
      layoutMode: 'flow',
    };
  }
  initDeckHost({
    width: ${width},
    height: ${height},
    deckTitle: ${JSON.stringify(title)},
    saveName: ${JSON.stringify(saveName)},
    layoutMode: 'flow',
    enablePdfExport: !__DECK_READONLY__,
    pdfExportFactory,
    editor: editorCfg,
  });
}
boot();
`;
}

export async function attachShell({
  inputPath,
  outputPath,
  readonly = false,
  slideSelector = '',
  size = 'auto',
  title = '',
  lang = '',
  configPath = '',
} = {}) {
  if (!inputPath || !existsSync(inputPath)) {
    throw new Error(`Input HTML not found: ${inputPath}`);
  }
  const absIn = path.resolve(inputPath);
  const absOut = path.resolve(outputPath || absIn.replace(/\.html?$/i, readonly ? '-readonly.html' : '-editable.html'));
  if (absOut === absIn) {
    throw new Error('Refusing to overwrite input HTML directly; specify a different --out path.');
  }

  const rawHtml = readFileSync(absIn, 'utf8');
  const slides = extractSlides(rawHtml, slideSelector);
  if (!slides.length) {
    throw new Error('No slide elements detected. Try passing --slide-selector "section.slide" (or wrapping slides in <section>).');
  }

  const titleMatch = rawHtml.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
  const resolvedTitle = title || (titleMatch ? stripTags(titleMatch[1]) : '') || path.basename(absIn, path.extname(absIn));
  const langMatch = rawHtml.match(/<html\b[^>]*\blang\s*=\s*["']([^"']+)["']/i);
  const resolvedLang = lang || (langMatch ? langMatch[1] : 'en');
  const deckCss = extractDeckCss(rawHtml);
  const { width, height } = detectCanvasSize(deckCss, size);

  const cssParts = [
    deckCss,
    stageFramingCss(width, height),
    readFileSync(path.join(skillRoot, 'shell/simple/deck-chrome.css'), 'utf8'),
  ];
  const pdfExportCss = readFileSync(path.join(skillRoot, 'shell/simple/deck-pdf-export.css'), 'utf8');
  if (readonly) {
    cssParts.push(readOnlyExportCss(pdfExportCss));
  } else {
    cssParts.push(
      pdfExportCss,
      readFileSync(path.join(skillRoot, 'shell/editor/deck-editor.css'), 'utf8'),
    );
  }
  const css = (await transform(cssParts.join('\n'), {
    loader: 'css',
    minify: true,
    legalComments: 'none',
  })).code;

  const customConfigAbs = configPath ? path.resolve(configPath) : '';
  if (customConfigAbs && !existsSync(customConfigAbs)) {
    throw new Error(`Config file not found: ${customConfigAbs}`);
  }
  const saveName = path.basename(absOut, path.extname(absOut)) + '-edited.html';
  const entrySource = buildRuntimeEntrySource({
    title: resolvedTitle,
    saveName,
    width,
    height,
    customConfigAbs,
  });

  const bundled = await build({
    stdin: {
      contents: entrySource,
      resolveDir: skillRoot,
      sourcefile: 'attach-entry.mjs',
      loader: 'js',
    },
    bundle: true,
    minify: true,
    format: 'iife',
    platform: 'browser',
    target: ['es2020'],
    charset: 'utf8',
    write: false,
    legalComments: 'none',
    define: { __DECK_READONLY__: readonly ? 'true' : 'false' },
  });
  const runtime = bundled.outputFiles[0].text;
  const interactiveHtml = '<div id="fk-viewport"><div id="fk-stage"><div id="fk-track"></div></div></div>';

  const res = buildFeishuAdaptive({
    slides: slides.map((s) => ({ title: s.title, html: s.html })),
    css,
    interactiveHtml,
    runtime,
    title: resolvedTitle,
    description: resolvedTitle,
    footerText: `${resolvedTitle} · static scroll view`,
    lang: resolvedLang,
    width,
    height,
  });

  mkdirSync(path.dirname(absOut), { recursive: true });
  writeFileSync(absOut, res.html, 'utf8');

  return {
    input: absIn,
    output: absOut,
    title: resolvedTitle,
    lang: resolvedLang,
    readonly,
    width,
    height,
    slides: slides.length,
    bytes: res.bytes,
    kb: Number((res.bytes / 1024).toFixed(1)),
    warnings: res.warnings,
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  const args = process.argv.slice(2);
  if (!args.length || args.includes('--help') || args.includes('-h')) {
    console.log('Usage: node scripts/attach-shell.mjs --in <deck.html> --out <deck-editable.html> [--readonly] [--slide-selector "..."] [--size auto|960x540|1280x720] [--title "..."] [--lang en] [--config editorConfig.mjs] [--json]');
    process.exit(args.length ? 0 : 2);
  }
  const opt = (name, fb = '') => {
    const inline = args.find((a) => a.startsWith(name + '='));
    if (inline) return inline.slice(name.length + 1);
    const idx = args.indexOf(name);
    return idx >= 0 && args[idx + 1] ? args[idx + 1] : fb;
  };
  try {
    const result = await attachShell({
      inputPath: opt('--in'),
      outputPath: opt('--out'),
      readonly: args.includes('--readonly'),
      slideSelector: opt('--slide-selector'),
      size: opt('--size', 'auto'),
      title: opt('--title'),
      lang: opt('--lang'),
      configPath: opt('--config'),
    });
    if (args.includes('--json')) {
      console.log(JSON.stringify(result, null, 2));
    } else {
      console.log(`Attached ${result.readonly ? 'readonly' : 'full'} shell to ${result.slides} slide(s) (${result.width}x${result.height}) -> ${result.output} (${result.kb} KB)`);
      for (const w of result.warnings) console.warn('warn:', w);
    }
  } catch (err) {
    console.error(err?.message || String(err));
    process.exit(1);
  }
}
