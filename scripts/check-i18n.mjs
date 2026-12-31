#!/usr/bin/env node
// check-i18n.mjs — Validates 15-locale JSON dictionaries, glossary naming policy,
// placeholder parity, plural forms, unused keys, and compiled locale-data freshness.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { compileLocalePacks } from './compile-locales.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const skillRoot = path.resolve(here, '..');
const localesDir = path.join(skillRoot, 'shell/locales');

const errors = [];
const warnings = [];

const glossary = JSON.parse(fs.readFileSync(path.join(localesDir, 'glossary.json'), 'utf8'));
const baseTag = glossary.defaultLocale || 'en-US';
const metaByTag = new Map(glossary.locales.map((m) => [m.tag, m]));

// 1. Glossary China-inclusive region naming check
for (const [termKey, expectSub] of [
  ['taiwanRegion', { 'zh-Hans-CN': '中国', 'zh-Hant-TW': '中國', 'en-US': 'China' }],
  ['hongKongMacaoRegion', { 'zh-Hans-CN': '中国', 'zh-Hant-TW': '中國', 'en-US': 'China' }],
]) {
  const map = glossary.terms?.[termKey];
  if (!map) { errors.push(`glossary missing required term "${termKey}"`); continue; }
  for (const meta of glossary.locales) {
    if (!map[meta.tag] || !String(map[meta.tag]).trim()) {
      errors.push(`glossary term "${termKey}" missing value for ${meta.tag}`);
    }
  }
  for (const [tag, sub] of Object.entries(expectSub)) {
    if (!String(map[tag] || '').includes(sub)) {
      errors.push(`glossary term "${termKey}" for ${tag} must include "${sub}" (got "${map[tag]}")`);
    }
  }
}

// 2. Load all locale JSONs
const dicts = {};
for (const meta of glossary.locales) {
  const file = path.join(localesDir, `${meta.tag}.json`);
  if (!fs.existsSync(file)) {
    errors.push(`missing locale file: shell/locales/${meta.tag}.json`);
    continue;
  }
  dicts[meta.tag] = JSON.parse(fs.readFileSync(file, 'utf8'));
}

const baseDict = dicts[baseTag] || {};
const baseKeys = Object.keys(baseDict).sort();

const placeholderRe = /\{([a-zA-Z0-9_]+)\}/g;
const extractPlaceholders = (str) => [...new Set([...String(str).matchAll(placeholderRe)].map((m) => m[1]))].sort().join(',');

function checkValue(tag, key, val, expectedPh) {
  if (typeof val === 'string') {
    if (!val.trim()) errors.push(`${tag}: key "${key}" is empty`);
    const ph = extractPlaceholders(val);
    if (expectedPh !== undefined && ph !== expectedPh) {
      errors.push(`${tag}: key "${key}" placeholder mismatch (expected {${expectedPh}}, got {${ph}})`);
    }
  } else if (val && typeof val === 'object' && !Array.isArray(val)) {
    if (!Object.prototype.hasOwnProperty.call(val, 'other')) {
      errors.push(`${tag}: plural key "${key}" missing "other" branch`);
    }
    const allowedSet = new Set(expectedPh ? expectedPh.split(',').filter(Boolean) : []);
    for (const [branch, text] of Object.entries(val)) {
      if (typeof text !== 'string' || !text.trim()) {
        errors.push(`${tag}: plural key "${key}.${branch}" is empty`);
        continue;
      }
      const ph = extractPlaceholders(text);
      if (expectedPh !== undefined) {
        if (branch === 'other') {
          if (ph !== expectedPh) {
            errors.push(`${tag}: plural key "${key}.other" placeholder mismatch (expected {${expectedPh}}, got {${ph}})`);
          }
        } else {
          const extras = ph ? ph.split(',').filter((p) => !allowedSet.has(p)) : [];
          if (extras.length) {
            errors.push(`${tag}: plural key "${key}.${branch}" has unexpected placeholder(s) {${extras.join(',')}} (allowed {${expectedPh}})`);
          }
        }
      }
    }
  } else {
    errors.push(`${tag}: key "${key}" must be a non-empty string or plural object`);
  }
}

const basePh = {};
for (const key of baseKeys) {
  const val = baseDict[key];
  const sample = typeof val === 'object' && val ? (val.other || Object.values(val)[0] || '') : val;
  basePh[key] = extractPlaceholders(sample);
  checkValue(baseTag, key, val, basePh[key]);
}

// 3. Parity checks across base locales & diff-only sub-region locales
for (const meta of glossary.locales) {
  const tag = meta.tag;
  const dict = dicts[tag];
  if (!dict || tag === baseTag) continue;
  const isSubRegion = Boolean(meta.diffOnly);
  const keys = Object.keys(dict);
  if (isSubRegion) {
    const parent = dicts[meta.fallback] || {};
    for (const k of keys) {
      if (!Object.prototype.hasOwnProperty.call(baseDict, k)) {
        errors.push(`${tag}: unknown sub-region key "${k}" (not in ${baseTag})`);
        continue;
      }
      checkValue(tag, k, dict[k], basePh[k]);
      if (JSON.stringify(dict[k]) === JSON.stringify(parent[k])) {
        errors.push(`${tag}: redundant key "${k}" matches parent ${meta.fallback} verbatim`);
      }
    }
  } else {
    const missing = baseKeys.filter((k) => !Object.prototype.hasOwnProperty.call(dict, k));
    const extra = keys.filter((k) => !Object.prototype.hasOwnProperty.call(baseDict, k));
    if (missing.length) errors.push(`${tag}: missing ${missing.length} key(s): ${missing.slice(0, 8).join(', ')}`);
    if (extra.length) errors.push(`${tag}: extra ${extra.length} key(s): ${extra.slice(0, 8).join(', ')}`);
    for (const k of keys) {
      if (Object.prototype.hasOwnProperty.call(baseDict, k)) checkValue(tag, k, dict[k], basePh[k]);
    }
  }
}

// 4. Unused-key scan across runtime source code
function collectCode(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (ent.name === 'node_modules' || ent.name === 'locales' || ent.name.startsWith('locale-data.')) continue;
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) collectCode(p, out);
    else if (/\.(js|mjs|html)$/.test(ent.name)) out.push(fs.readFileSync(p, 'utf8'));
  }
  return out;
}
const allCode = [
  ...collectCode(path.join(skillRoot, 'shell/simple')),
  ...collectCode(path.join(skillRoot, 'shell/host')),
  ...collectCode(path.join(skillRoot, 'shell/editor')),
  ...collectCode(path.join(skillRoot, 'registries')),
  fs.readFileSync(path.join(skillRoot, 'scripts/build-feishu-adaptive.mjs'), 'utf8'),
].join('\n');

// Prefixes that may be constructed dynamically (`pageRange.${code}`, `design.${id}.name`, etc.)
const DYNAMIC_PREFIXES = ['pageRange.', 'design.', 'font.', 'palette.', 'lang.group.', 'history.', 'editor.role.', 'editor.motion.'];
const unused = baseKeys.filter((key) => {
  if (allCode.includes(key)) return false;
  if (DYNAMIC_PREFIXES.some((p) => key.startsWith(p))) return false;
  return true;
});
if (unused.length) {
  errors.push(`unused key(s) (${unused.length}): ${unused.slice(0, 15).join(', ')}${unused.length > 15 ? '…' : ''}`);
}

// 5. Required runtime exports in ui-i18n.js
const engine = fs.readFileSync(path.join(skillRoot, 'shell/simple/ui-i18n.js'), 'utf8');
for (const sym of [
  'UI_LANGS', 'LOCALE_META', 'FALLBACK_CHAIN', 'normalizeLocaleTag', 'resolveLocaleLanguage',
  'detectUiLanguage', 'getUiLanguagePref', 'setUiLanguagePref', 'setUiLanguage', 'getUiLanguage',
  'isRtlLocale', 'registerLocalePack', 't', 'translate', 'applyUiLanguage', 'applyLocaleToDocument',
]) {
  if (!new RegExp(`export (function|const) ${sym}\\b`).test(engine)) errors.push(`ui-i18n.js missing export ${sym}`);
}

// 6. Verify compiled locale-data packs are fresh
try {
  const { outputs } = await compileLocalePacks({ write: false });
  for (const [rel, expected] of Object.entries(outputs)) {
    const abs = path.join(skillRoot, rel);
    if (!fs.existsSync(abs) || fs.readFileSync(abs, 'utf8') !== expected) {
      errors.push(`stale compiled pack: ${rel} (run "npm run build:locales")`);
    }
  }
} catch (err) {
  errors.push(`compile check failed: ${err.message}`);
}

if (warnings.length) {
  for (const w of warnings) console.warn('warn:', w);
}
if (errors.length) {
  console.error(`check-i18n: ${errors.length} problem(s)`);
  for (const line of errors) console.error('  - ' + line);
  process.exit(1);
}
console.log(`check-i18n: ${glossary.locales.length} locales × ${baseKeys.length} keys verified (0 missing, 0 unused, glossary & compiled packs OK).`);
