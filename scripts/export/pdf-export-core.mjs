import { existsSync } from 'node:fs';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { parsePageSelection, selectionFromNumbers } from '../../shell/simple/page-range.mjs';

function loadChromium(cwd = process.cwd()) {
  const require = createRequire(path.join(path.resolve(cwd), 'package.json'));
  for (const name of ['playwright-core', 'playwright']) {
    try {
      const module = require(name);
      if (module && module.chromium) return module.chromium;
    } catch (error) {}
  }
  throw new Error('Playwright not found. Install `playwright-core` or `playwright` in the project that runs this script.');
}

export async function renderDeckPdf({
  htmlPath,
  html = '',
  pages = '',
  pageIds = null,
  title = '',
  channel = '',
  cwd = process.cwd(),
} = {}) {
  let resolved;
  let tempDir = '';
  if (typeof html === 'string' && html.trim()) {
    tempDir = await mkdtemp(path.join(os.tmpdir(), 'html-ppt-pdf-'));
    resolved = path.join(tempDir, 'deck.html');
    await writeFile(resolved, html, 'utf8');
  } else {
    if (!htmlPath) throw new Error('htmlPath or html is required');
    resolved = path.resolve(htmlPath);
    if (!existsSync(resolved)) throw new Error('HTML file not found: ' + resolved);
  }

  let browser;
  try {
    const chromium = loadChromium(cwd);
    const launchOptions = { headless: true };
    const selectedChannel = channel || process.env.PLAYWRIGHT_CHANNEL || 'chrome';
    try {
      browser = await chromium.launch({ ...launchOptions, channel: selectedChannel });
    } catch (error) {
      if (channel || process.env.PLAYWRIGHT_CHANNEL) throw error;
      browser = await chromium.launch(launchOptions);
    }

    const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
    page.setDefaultTimeout(30000);
    const url = pathToFileURL(resolved);
    url.searchParams.set('fk-mode', 'desktop');
    await page.goto(url.href, { waitUntil: 'load' });
    await page.waitForFunction(
      () => window.__deckPdfExport && typeof window.__deckPdfExport.prepare === 'function',
      null,
      { timeout: 30000 }
    );

    const metadata = await page.evaluate(() => window.__deckPdfExport.getPages());
    let resolvedPageIds;
    let parsed;
    if (Array.isArray(pageIds)) {
      const known = new Map(metadata.map((item) => [item.id, item]));
      const unique = [...new Set(pageIds.map(String))];
      const missing = unique.filter((id) => !known.has(id));
      if (missing.length) throw new Error('Unknown pageIds: ' + missing.join(', '));
      const selected = unique.map((id) => known.get(id)).sort((a, b) => a.number - b.number);
      if (!selected.length) throw new Error('No pageIds selected');
      resolvedPageIds = selected.map((item) => item.id);
      parsed = selectionFromNumbers(
        selected.map((item) => item.number),
        metadata.length,
        { pageIds: metadata.map((item) => item.id) }
      );
    } else {
      const result = parsePageSelection(pages, metadata.length, {
        pageIds: metadata.map((item) => item.id),
      });
      if (!result.ok) throw new Error(result.error);
      resolvedPageIds = result.pageIds;
      parsed = result;
    }

    const documentTitle = title || await page.title() || path.basename(resolved, path.extname(resolved));
    const prepared = await page.evaluate(({ ids, docTitle }) => {
      const result = window.__deckPdfExport.prepare({ pageIds: ids, title: docTitle });
      return { pages: result.pages, pageIds: result.pageIds, count: result.count };
    }, { ids: resolvedPageIds, docTitle: documentTitle });

    await page.emulateMedia({ media: 'print' });
    await page.evaluate(async () => {
      if (document.fonts && document.fonts.ready) await document.fonts.ready.catch(() => {});
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    });

    const pdf = await page.pdf({
      printBackground: true,
      preferCSSPageSize: true,
      displayHeaderFooter: false,
      tagged: true,
      outline: true,
    });

    return {
      bytes: Buffer.from(pdf),
      pageIds: prepared.pageIds,
      pageNumbers: prepared.pages,
      count: prepared.count,
      title: documentTitle,
      selection: parsed,
    };
  } finally {
    if (browser) await browser.close().catch(() => {});
    if (tempDir) await rm(tempDir, { recursive: true, force: true }).catch(() => {});
  }
}
