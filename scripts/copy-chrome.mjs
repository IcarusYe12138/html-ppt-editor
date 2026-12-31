#!/usr/bin/env node
import { copyFile, mkdir, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const skillRoot = path.resolve(here, '..');

const simpleFiles = [
  ['shell/simple/deck-chrome.css', 'simple/deck-chrome.css'],
  ['shell/simple/deck-chrome.js', 'simple/deck-chrome.js'],
  ['shell/simple/formatters.js', 'simple/formatters.js'],
  ['shell/simple/font-loader.js', 'simple/font-loader.js'],
  ['shell/simple/ui-i18n.js', 'simple/ui-i18n.js'],
  ['shell/simple/locale-data.core.js', 'simple/locale-data.core.js'],
  ['shell/simple/locale-picker.js', 'simple/locale-picker.js'],
  ['shell/simple/deck-hud.js', 'simple/deck-hud.js'],
  ['shell/simple/deck-bleed.js', 'simple/deck-bleed.js'],
  ['shell/simple/export-guard.js', 'simple/export-guard.js'],
  ['shell/simple/deck-pdf-export.css', 'simple/deck-pdf-export.css'],
  ['shell/simple/deck-pdf-export.js', 'simple/deck-pdf-export.js'],
  ['shell/simple/locale-data.pdf.js', 'simple/locale-data.pdf.js'],
  ['shell/simple/page-range.mjs', 'simple/page-range.mjs'],
  ['shell/simple/simple-chrome.js', 'simple/simple-chrome.js'],
  ['shell/host/deck-host.js', 'host/deck-host.js'],
];

const editorFiles = [
  ['shell/editor/locale-data.editor.js', 'editor/locale-data.editor.js'],
  ['shell/editor/deck-editor.css', 'editor/deck-editor.css'],
  ['shell/editor/deck-editor.js', 'editor/deck-editor.js'],
];

const registryFiles = [
  ['registries/deck-theme-colors.js', 'registries/deck-theme-colors.js'],
  ['registries/palettes.js', 'registries/palettes.js'],
  ['registries/design-specs.js', 'registries/design-specs.js'],
  ['registries/font-schemes.js', 'registries/font-schemes.js'],
  ['registries/icon-families.js', 'registries/icon-families.js'],
  ['registries/icon-semantics.json', 'registries/icon-semantics.json'],
];

const args = process.argv.slice(2);
if (args.includes('--help') || args.includes('-h') || !args.length) {
  console.log('Usage: node copy-chrome.mjs --out <deck-chrome-dir> [--force] [--readonly]');
  console.log('Copies the FULL frozen shell (simple HUD + editor + design registries) by default.');
  console.log('Pass --readonly only when the user explicitly requests read-only or a platform blocks editing (e.g. Feishu / Tencent Docs).');
  console.log('Note: --editor is accepted as a no-op compatibility alias.');
  process.exit(args.length ? 0 : 2);
}

const index = args.indexOf('--out');
const outArg = args.find((arg) => arg.startsWith('--out='))?.slice(6) || (index >= 0 ? args[index + 1] : '');
if (!outArg) {
  console.error('--out is required');
  process.exit(2);
}

const out = path.resolve(outArg);
const force = args.includes('--force');
const readonly = args.includes('--readonly');
const entries = readonly ? simpleFiles : [...simpleFiles, ...editorFiles, ...registryFiles];

try {
  if (!force) {
    const existing = entries.map(([, rel]) => path.join(out, rel)).filter((file) => existsSync(file));
    if (existing.length) {
      throw new Error('Refusing to overwrite existing files: ' + existing.join(', ') + ' (pass --force to replace)');
    }
  }

  let copiedBytes = 0;
  for (const [srcRel, dstRel] of entries) {
    const source = path.join(skillRoot, srcRel);
    const target = path.join(out, dstRel);
    if (!existsSync(source)) throw new Error('Missing canonical file: ' + source);
    await mkdir(path.dirname(target), { recursive: true });
    await copyFile(source, target);
    copiedBytes += (await stat(source)).size;
    console.log('copied ' + dstRel);
  }

  console.log('\nChrome package copied to ' + out + (readonly ? ` (readonly: ${simpleFiles.length} files)` : ` (full: ${entries.length} files)`));
  console.log('Import `initDeckHost` from `' + path.join(outArg, 'host/deck-host.js') + '` (or `mountSimpleChrome` from `' + path.join(outArg, 'simple/simple-chrome.js') + '`).');
  if (!readonly) {
    console.log('Import `initDeckEditor` from `' + path.join(outArg, 'editor/deck-editor.js') + '` and pass `iconRegistry` from `' + path.join(outArg, 'registries/icon-families.js') + '`.');
  } else {
    console.log('Read-only build: editor & registries omitted. Keep the HUD Edit button and explain that the user should ask AI to rebuild with editing.');
  }
  console.log('Copied bytes: ' + copiedBytes);
} catch (error) {
  console.error(error?.message || String(error));
  process.exit(1);
}
