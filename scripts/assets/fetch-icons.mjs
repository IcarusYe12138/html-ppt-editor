#!/usr/bin/env node
// fetch-icons.mjs — On-demand Iconify fetcher + shared cache + build-time tree-shaking.
// Usage:
//   node scripts/assets/fetch-icons.mjs --family lucide [--icons building,chart,users] [--tree-shake deck.html]
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getCachePath, readJsonCache, writeJsonCache, sanitizeSvg } from './cache-dir.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const skillRoot = path.resolve(here, '../..');
const semanticsPath = path.join(skillRoot, 'registries/icon-semantics.json');

const FAMILY_META = {
  'ant-design': { label: 'Ant Design', license: 'MIT', prefix: 'ant-design', stroke: false },
  'material-symbols': { label: 'Material Symbols', license: 'Apache-2.0', prefix: 'material-symbols', stroke: false },
  lucide: { label: 'Lucide', license: 'ISC', prefix: 'lucide', stroke: true },
  'icon-park': { label: 'IconPark', license: 'Apache-2.0', prefix: 'icon-park-outline', stroke: true },
  tdesign: { label: 'TDesign', license: 'MIT', prefix: 'tdesign', stroke: false },
  phosphor: { label: 'Phosphor', license: 'MIT', prefix: 'ph', stroke: false },
  iconoir: { label: 'Iconoir', license: 'MIT', prefix: 'iconoir', stroke: true },
};

async function loadSemantics() {
  return JSON.parse(await readFile(semanticsPath, 'utf8'));
}

export function extractUsedIconSemantics(html) {
  const names = new Set();
  const re = /data-icon-name=["']([a-z0-9-]+)["']/gi;
  let m;
  while ((m = re.exec(String(html || '')))) names.add(m[1]);
  return [...names];
}

export async function fetchIconFamily({ familyId, semantics = null, force = false } = {}) {
  const meta = FAMILY_META[familyId];
  if (!meta) throw new Error(`Unknown icon family: ${familyId}`);
  const catalog = await loadSemantics();
  const targetSemantics = Array.isArray(semantics) && semantics.length
    ? [...new Set(semantics.filter((s) => catalog.semantics[s]))]
    : Object.keys(catalog.semantics);

  const cacheFile = getCachePath('icons', `${familyId}.json`);
  const cachedData = (!force && (await readJsonCache(cacheFile))) || { familyId, license: meta.license, icons: {} };
  const resultIcons = { ...(cachedData.icons || {}) };
  const missing = targetSemantics.filter((sem) => !resultIcons[sem]);

  let fetchedCount = 0;
  if (missing.length) {
    const iconNames = [...new Set(missing.map((sem) => catalog.semantics[sem].map[familyId]).filter(Boolean))];
    if (iconNames.length) {
      const url = `https://api.iconify.design/${meta.prefix}.json?icons=${encodeURIComponent(iconNames.join(','))}`;
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 12000);
      try {
        const res = await fetch(url, { signal: controller.signal });
        if (!res.ok) throw new Error(`Iconify HTTP ${res.status} for ${familyId}`);
        const payload = await res.json();
        const defW = payload.width || 24;
        const defH = payload.height || 24;
        for (const sem of missing) {
          const entry = catalog.semantics[sem];
          const iconName = entry.map[familyId];
          const data = iconName && payload.icons && payload.icons[iconName];
          if (!data || !data.body) continue;
          const w = data.width || defW;
          const h = data.height || defH;
          resultIcons[sem] = {
            name: iconName,
            label: entry.label,
            viewBox: `0 0 ${w} ${h}`,
            body: sanitizeSvg(data.body),
          };
          fetchedCount += 1;
        }
        await writeJsonCache(cacheFile, {
          familyId,
          label: meta.label,
          license: meta.license,
          prefix: meta.prefix,
          stroke: meta.stroke,
          updatedAt: new Date().toISOString(),
          icons: resultIcons,
        });
      } finally {
        clearTimeout(timer);
      }
    }
  }

  const picked = {};
  for (const sem of targetSemantics) {
    if (resultIcons[sem]) picked[sem] = resultIcons[sem];
  }

  return {
    familyId,
    label: meta.label,
    license: meta.license,
    stroke: meta.stroke,
    icons: picked,
    requested: targetSemantics.length,
    returned: Object.keys(picked).length,
    fetched: fetchedCount,
    cached: targetSemantics.length - fetchedCount,
    cacheFile,
  };
}

export async function treeShakeIcons(html, familyId) {
  const used = extractUsedIconSemantics(html);
  return fetchIconFamily({ familyId, semantics: used });
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  const args = process.argv.slice(2);
  const opt = (name, fb = '') => {
    const inline = args.find((a) => a.startsWith(name + '='));
    if (inline) return inline.slice(name.length + 1);
    const idx = args.indexOf(name);
    return idx >= 0 && idx + 1 < args.length ? args[idx + 1] : fb;
  };
  const familyId = opt('--family');
  const treeFile = opt('--tree-shake');
  const iconsArg = opt('--icons');
  if (!familyId || args.includes('--help') || args.includes('-h')) {
    console.log('Usage: node scripts/assets/fetch-icons.mjs --family <lucide|icon-park|tdesign|phosphor|iconoir|material-symbols|ant-design> [--icons a,b,c] [--tree-shake deck.html] [--force]');
    process.exit(familyId ? 0 : 2);
  }
  let semantics = null;
  if (treeFile) {
    if (!existsSync(treeFile)) {
      console.error(`File not found: ${treeFile}`);
      process.exit(2);
    }
    semantics = extractUsedIconSemantics(await readFile(treeFile, 'utf8'));
  } else if (iconsArg) {
    semantics = iconsArg.split(',').map((s) => s.trim()).filter(Boolean);
  }
  fetchIconFamily({ familyId, semantics, force: args.includes('--force') })
    .then((res) => {
      console.log(JSON.stringify({
        ok: true,
        familyId: res.familyId,
        license: res.license,
        requested: res.requested,
        returned: res.returned,
        fetched: res.fetched,
        cached: res.cached,
        cacheFile: res.cacheFile,
      }, null, 2));
    })
    .catch((err) => {
      console.error(err?.message || String(err));
      process.exit(1);
    });
}
