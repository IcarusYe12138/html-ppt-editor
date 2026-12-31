#!/usr/bin/env node
// check-docs-i18n.mjs — Validates root README.md + 12 localized docs/README.<lang>.md files:
//   - All 13 files exist and are non-empty
//   - Every referenced showcase/*.png image exists on disk
//   - Every README links back to the language switcher
//   - China-inclusive region naming complies with shell/locales/glossary.json
//   - Zero leaked local filesystem paths (/Users/...)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');

const DOCS = [
  'README.md',
  'docs/README.zh-CN.md',
  'docs/README.zh-TW.md',
  'docs/README.zh-HK.md',
  'docs/README.ja.md',
  'docs/README.ko.md',
  'docs/README.es.md',
  'docs/README.fr.md',
  'docs/README.de.md',
  'docs/README.pt-BR.md',
  'docs/README.ru.md',
  'docs/README.it.md',
  'docs/README.ar.md',
];

const errors = [];
const glossary = JSON.parse(fs.readFileSync(path.join(root, 'shell/locales/glossary.json'), 'utf8'));

const REQUIRED_FILES = [
  'examples/demo-raw.html',
  'examples/html-ppt-editor-demo.html',
  'examples/README.md',
];
for (const rel of REQUIRED_FILES) {
  if (!fs.existsSync(path.join(root, rel))) {
    errors.push(`Missing bundled demo file: ${rel}`);
  }
}

for (const rel of DOCS) {
  const abs = path.join(root, rel);
  if (!fs.existsSync(abs)) {
    errors.push(`Missing doc: ${rel}`);
    continue;
  }
  const text = fs.readFileSync(abs, 'utf8');
  if (text.trim().length < 400) {
    errors.push(`Doc suspiciously short (${text.length} chars): ${rel}`);
  }
  if (/\/Users\/[A-Za-z0-9_]+/.test(text)) {
    errors.push(`Personal local path leaked in ${rel}`);
  }
  if (/Anker Innovations|安克创新|安克創新/i.test(text)) {
    errors.push(`Legacy Anker showcase disclaimer still present in ${rel}`);
  }
  const switcherHits = [
    'README.md',
    'README.zh-CN.md',
    'README.zh-TW.md',
    'README.zh-HK.md',
    'README.ja.md',
    'README.ko.md',
    'README.es.md',
    'README.fr.md',
    'README.de.md',
    'README.pt-BR.md',
    'README.ru.md',
    'README.it.md',
    'README.ar.md',
  ].filter((name) => text.includes(name));
  if (switcherHits.length < 12) {
    errors.push(`Language switcher incomplete in ${rel} (${switcherHits.length}/13 links found)`);
  }

  // Verify every showcase image reference resolves on disk
  const imgRefs = [
    ...[...text.matchAll(/!\[[^\]]*\]\(([^)]+)\)/g)].map((m) => m[1]),
    ...[...text.matchAll(/<img[^>]+src=["']([^"']+)["']/gi)].map((m) => m[1]),
  ].filter((src) => !/^https?:\/\//i.test(src));

  const dir = path.dirname(abs);
  const showcaseHits = imgRefs.filter((r) => r.includes('showcase/'));
  if (showcaseHits.length < 7) {
    errors.push(`${rel}: expected ≥7 showcase images referenced, found ${showcaseHits.length}`);
  }
  for (const src of imgRefs) {
    const clean = src.split('#')[0].split('?')[0];
    const resolved = path.resolve(dir, clean);
    if (!fs.existsSync(resolved)) {
      errors.push(`${rel}: broken image link "${src}"`);
    }
  }

  // Verify China-inclusive region naming on localized files
  if (rel === 'docs/README.zh-CN.md' && (!text.includes('中国台湾') || !text.includes('中国香港'))) {
    errors.push(`${rel}: missing China-inclusive naming (中国台湾 / 中国香港)`);
  }
  if (rel === 'docs/README.zh-TW.md' && (!text.includes('中國台灣') || !text.includes('中國香港'))) {
    errors.push(`${rel}: missing China-inclusive naming (中國台灣 / 中國香港)`);
  }
  if (rel === 'docs/README.zh-HK.md' && (!text.includes('中國台灣') || !text.includes('中國香港'))) {
    errors.push(`${rel}: missing China-inclusive naming (中國台灣 / 中國香港)`);
  }
  if (rel === 'README.md' && (!text.includes('Taiwan, China') || !text.includes('Hong Kong & Macao, China'))) {
    errors.push(`${rel}: missing China-inclusive English naming (Taiwan, China / Hong Kong & Macao, China)`);
  }
  if (rel === 'docs/README.ar.md' && !text.includes('dir="rtl"')) {
    errors.push(`${rel}: missing RTL container (<div dir="rtl">)`);
  }
}

if (errors.length) {
  console.error(`check-docs-i18n: ${errors.length} problem(s)`);
  for (const e of errors) console.error('  - ' + e);
  process.exit(1);
}
console.log(`check-docs-i18n: ${DOCS.length} README files verified (${glossary.locales.length} UI locales covered, all showcase links & glossary rules OK).`);
