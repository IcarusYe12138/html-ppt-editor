#!/usr/bin/env node
// sync-to-studio.mjs — One-way sync from html-ppt-editor (upstream source of truth)
// back into ../05-技能/03-shell/ and ../05-技能/02-design/registries/.
// Usage: node scripts/sync-to-studio.mjs [--studio <path>] [--dry-run]
import { cp, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const studioIdx = args.indexOf('--studio');
const studioRoot = path.resolve(
  args.find((a) => a.startsWith('--studio='))?.slice(9)
    || (studioIdx >= 0 && args[studioIdx + 1] ? args[studioIdx + 1] : path.resolve(root, '../05-技能')),
);

if (!existsSync(studioRoot)) {
  console.error(`Target studio repo not found: ${studioRoot}`);
  process.exit(1);
}

const pairs = [
  ['shell/simple', '03-shell/simple'],
  ['shell/host', '03-shell/host'],
  ['shell/editor', '03-shell/editor'],
  ['shell/locales', '03-shell/locales'],
  ['registries/deck-theme-colors.js', '02-design/registries/deck-theme-colors.js'],
  ['registries/palettes.js', '02-design/registries/palettes.js'],
  ['registries/design-specs.js', '02-design/registries/design-specs.js'],
  ['registries/font-schemes.js', '02-design/registries/font-schemes.js'],
  ['registries/icon-families.js', '02-design/registries/icon-families.js'],
  ['registries/icon-semantics.json', '02-design/registries/icon-semantics.json'],
];

for (const [srcRel, dstRel] of pairs) {
  const src = path.join(root, srcRel);
  const dst = path.join(studioRoot, dstRel);
  if (!existsSync(src)) throw new Error(`Missing source: ${src}`);
  console.log(`${dryRun ? '[dry-run] ' : ''}sync ${srcRel} -> ${dstRel}`);
  if (!dryRun) {
    await mkdir(path.dirname(dst), { recursive: true });
    await cp(src, dst, { recursive: true, force: true });
  }
}
console.log(dryRun ? 'Dry-run complete.' : 'Sync complete. Run `npm test` inside html-ppt-studio to verify.');
