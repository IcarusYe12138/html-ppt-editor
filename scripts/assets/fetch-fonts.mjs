#!/usr/bin/env node
// fetch-fonts.mjs — On-demand open-source font pack downloader & local cache manifest.
// Strictly SIL OFL 1.1 / Apache-2.0 fonts via Google Fonts CSS2. Commercial fonts (e.g. Mont) are never fetched.
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FONT_SCHEMES, resolveFontScheme } from '../../registries/font-schemes.js';
import { getCachePath, writeJsonCache } from './cache-dir.mjs';

export async function fetchFontPack({ packId, downloadCss = true } = {}) {
  const scheme = resolveFontScheme(packId);
  if (!scheme) throw new Error(`Unknown font pack: ${packId}`);
  const dir = getCachePath('fonts', scheme.id);
  await mkdir(dir, { recursive: true });
  let cssSaved = false;
  if (downloadCss && scheme.googleFontsUrl) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
      const res = await fetch(scheme.googleFontsUrl, {
        headers: { 'user-agent': 'Mozilla/5.0 (compatible; html-ppt-studio/0.6)' },
        signal: controller.signal,
      });
      if (res.ok) {
        const css = await res.text();
        await writeFile(path.join(dir, 'fonts.css'), css, 'utf8');
        cssSaved = true;
      }
    } finally {
      clearTimeout(timer);
    }
  }
  const manifest = {
    id: scheme.id,
    label: scheme.label,
    license: scheme.license,
    rfn: scheme.rfn || '',
    googleFontsUrl: scheme.googleFontsUrl,
    cssSaved,
    updatedAt: new Date().toISOString(),
  };
  await writeJsonCache(path.join(dir, 'manifest.json'), manifest);
  return { ...manifest, cacheDir: dir };
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  const args = process.argv.slice(2);
  const packId = args.find((a) => a.startsWith('--pack='))?.slice(7)
    || (args.includes('--pack') ? args[args.indexOf('--pack') + 1] : '');
  if (!packId || args.includes('--help') || args.includes('-h')) {
    console.log('Usage: node scripts/assets/fetch-fonts.mjs --pack <id>');
    console.log('Available packs:', FONT_SCHEMES.map((s) => `${s.id} (${s.tier})`).join(', '));
    process.exit(packId ? 0 : 2);
  }
  fetchFontPack({ packId })
    .then((res) => console.log(JSON.stringify(res, null, 2)))
    .catch((err) => {
      console.error(err?.message || String(err));
      process.exit(1);
    });
}
