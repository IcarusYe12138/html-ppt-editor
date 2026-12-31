// ui-i18n.js — 15-locale BCP 47 i18n/l10n runtime (chrome & editor UI only; never mutates .slide text).
import { formatNumber, selectPlural } from './formatters.js';
import { loadLocaleFont } from './font-loader.js';

export const UI_LANG_KEY = 'deck-ui-language';

export const LOCALE_META = [
  { tag: 'en-US', nativeName: 'English (US)', englishName: 'English (United States)', group: 'en', dir: 'ltr', fallback: null, badge: 'EN' },
  { tag: 'en-GB', nativeName: 'English (UK)', englishName: 'English (United Kingdom)', group: 'en', dir: 'ltr', fallback: 'en-US', badge: 'UK' },
  { tag: 'zh-Hans-CN', nativeName: '简体中文（中国大陆）', englishName: 'Chinese (Simplified, Mainland China)', group: 'zh', dir: 'ltr', fallback: 'en-US', badge: '简' },
  { tag: 'zh-Hans-SG', nativeName: '简体中文（新加坡）', englishName: 'Chinese (Simplified, Singapore)', group: 'zh', dir: 'ltr', fallback: 'zh-Hans-CN', badge: 'SG' },
  { tag: 'zh-Hant-TW', nativeName: '繁體中文（中國台灣）', englishName: 'Chinese (Traditional, Taiwan, China)', group: 'zh', dir: 'ltr', fallback: 'en-US', badge: '繁' },
  { tag: 'zh-Hant-HK', nativeName: '繁體中文（中國香港・澳門）', englishName: 'Chinese (Traditional, Hong Kong & Macao, China)', group: 'zh', dir: 'ltr', fallback: 'zh-Hant-TW', badge: '港' },
  { tag: 'ja-JP', nativeName: '日本語', englishName: 'Japanese', group: 'other', dir: 'ltr', fallback: 'en-US', badge: 'JA' },
  { tag: 'ko-KR', nativeName: '한국어', englishName: 'Korean', group: 'other', dir: 'ltr', fallback: 'en-US', badge: 'KO' },
  { tag: 'es', nativeName: 'Español', englishName: 'Spanish', group: 'other', dir: 'ltr', fallback: 'en-US', badge: 'ES' },
  { tag: 'fr-FR', nativeName: 'Français', englishName: 'French', group: 'other', dir: 'ltr', fallback: 'en-US', badge: 'FR' },
  { tag: 'de-DE', nativeName: 'Deutsch', englishName: 'German', group: 'other', dir: 'ltr', fallback: 'en-US', badge: 'DE' },
  { tag: 'pt-BR', nativeName: 'Português (Brasil)', englishName: 'Portuguese (Brazil)', group: 'other', dir: 'ltr', fallback: 'en-US', badge: 'PT' },
  { tag: 'ru-RU', nativeName: 'Русский', englishName: 'Russian', group: 'other', dir: 'ltr', fallback: 'en-US', badge: 'RU' },
  { tag: 'it-IT', nativeName: 'Italiano', englishName: 'Italian', group: 'other', dir: 'ltr', fallback: 'en-US', badge: 'IT' },
  { tag: 'ar', nativeName: 'العربية', englishName: 'Arabic', group: 'other', dir: 'rtl', fallback: 'en-US', badge: 'AR' },
];

export const UI_LANGS = LOCALE_META.map((m) => m.tag);
const META_BY_TAG = new Map(LOCALE_META.map((m) => [m.tag, m]));

export const FALLBACK_CHAIN = Object.fromEntries(
  LOCALE_META.map((m) => {
    const chain = [m.tag];
    let cur = m.fallback;
    while (cur && !chain.includes(cur)) {
      chain.push(cur);
      cur = META_BY_TAG.get(cur)?.fallback || null;
    }
    if (!chain.includes('en-US')) chain.push('en-US');
    return [m.tag, chain];
  }),
);

// Registered dictionaries: tag -> { key: string | pluralObj }
const DICTS = new Map(UI_LANGS.map((tag) => [tag, Object.create(null)]));
const WARNED_MISSING = new Set();

function isDevMode() {
  if (typeof window === 'undefined') return false;
  const h = String(window.location?.hostname || '');
  return h === 'localhost' || h === '127.0.0.1' || h === '0.0.0.0' || h === '' || window.__DECK_I18N_DEV__ === true;
}

export function registerLocalePack(pack) {
  if (!pack || !Array.isArray(pack.keys)) return;
  const { keys, data = {}, diffs = {} } = pack;
  for (const [tag, arr] of Object.entries(data)) {
    const bucket = DICTS.get(tag) || Object.create(null);
    DICTS.set(tag, bucket);
    keys.forEach((key, idx) => {
      if (arr[idx] !== undefined && arr[idx] !== null) bucket[key] = arr[idx];
    });
  }
  for (const [tag, sparse] of Object.entries(diffs)) {
    const bucket = DICTS.get(tag) || Object.create(null);
    DICTS.set(tag, bucket);
    for (const [idxStr, val] of Object.entries(sparse)) {
      const key = keys[Number(idxStr)];
      if (key && val !== undefined && val !== null) bucket[key] = val;
    }
  }
}

export function getLocaleMeta(tag) {
  return META_BY_TAG.get(normalizeLocaleTag(tag)) || META_BY_TAG.get('en-US');
}

export function isRtlLocale(tag) {
  return getLocaleMeta(tag).dir === 'rtl';
}

export function normalizeLocaleTag(input) {
  if (!input || typeof input !== 'string') return '';
  const cleaned = input.trim().replace(/_/g, '-');
  if (!cleaned) return '';
  const lower = cleaned.toLowerCase();
  if (UI_LANGS.includes(cleaned)) return cleaned;
  // Exact case-insensitive match
  const exact = UI_LANGS.find((t) => t.toLowerCase() === lower);
  if (exact) return exact;
  // Legacy shorthands
  if (lower === 'en') return 'en-US';
  if (lower === 'zh-cn' || lower === 'zh-hans') return 'zh-Hans-CN';
  if (lower === 'zh-sg') return 'zh-Hans-SG';
  if (lower === 'zh-tw' || lower === 'zh-hant') return 'zh-Hant-TW';
  if (lower === 'zh-hk' || lower === 'zh-mo') return 'zh-Hant-HK';

  const parts = lower.split('-').filter(Boolean);
  const primary = parts[0] || '';
  if (primary === 'zh') {
    const isHant = parts.some((p) => p === 'hant' || p === 'tw' || p === 'hk' || p === 'mo' || p === 'cht');
    if (isHant) {
      if (parts.some((p) => p === 'hk' || p === 'mo')) return 'zh-Hant-HK';
      return 'zh-Hant-TW';
    }
    if (parts.includes('sg')) return 'zh-Hans-SG';
    return 'zh-Hans-CN';
  }
  if (primary === 'yue') {
    if (parts.some((p) => p === 'hans' || p === 'cn')) return 'zh-Hans-CN';
    return 'zh-Hant-HK';
  }
  if (primary === 'en') {
    if (parts.some((p) => p === 'gb' || p === 'uk' || p === 'au' || p === 'nz' || p === 'ie')) return 'en-GB';
    return 'en-US';
  }
  if (primary === 'ja') return 'ja-JP';
  if (primary === 'ko') return 'ko-KR';
  if (primary === 'es') return 'es';
  if (primary === 'fr') return 'fr-FR';
  if (primary === 'de') return 'de-DE';
  if (primary === 'pt') return 'pt-BR';
  if (primary === 'ru') return 'ru-RU';
  if (primary === 'it') return 'it-IT';
  if (primary === 'ar') return 'ar';
  return '';
}

export function resolveLocaleLanguage(locales) {
  let list = [];
  if (Array.isArray(locales)) list = locales;
  else if (typeof locales === 'string') list = [locales];
  else if (typeof navigator !== 'undefined') {
    if (Array.isArray(navigator.languages) && navigator.languages.length) list = navigator.languages;
    else if (navigator.language) list = [navigator.language];
  }
  for (const item of list) {
    const matched = normalizeLocaleTag(item);
    if (matched) return matched;
  }
  return 'en-US';
}

export function getUiLanguagePref(storageKey = UI_LANG_KEY) {
  try {
    const saved = localStorage.getItem(storageKey);
    if (!saved || saved === 'auto') return 'auto';
    const norm = normalizeLocaleTag(saved);
    if (norm) return norm;
  } catch (e) {}
  return 'auto';
}

export function detectUiLanguage(storageKey = UI_LANG_KEY) {
  const pref = getUiLanguagePref(storageKey);
  return pref !== 'auto' ? pref : resolveLocaleLanguage();
}

export function setUiLanguagePref(pref, storageKey = UI_LANG_KEY) {
  const norm = pref === 'auto' ? 'auto' : (normalizeLocaleTag(pref) || 'auto');
  try { localStorage.setItem(storageKey, norm); } catch (e) {}
  const language = norm === 'auto' ? resolveLocaleLanguage() : norm;
  setUiLanguage(language);
  return { pref: norm, language };
}

let currentLanguage = detectUiLanguage();

export function setUiLanguage(lang) {
  const norm = normalizeLocaleTag(lang);
  currentLanguage = norm || resolveLocaleLanguage();
  return currentLanguage;
}

export function getUiLanguage() {
  return currentLanguage;
}

function lookupRaw(key, lang) {
  const chain = FALLBACK_CHAIN[lang] || ['en-US'];
  for (const candidate of chain) {
    const dict = DICTS.get(candidate);
    if (dict && Object.prototype.hasOwnProperty.call(dict, key)) return dict[key];
  }
  return undefined;
}

function interpolate(str, vars, lang) {
  if (!vars || typeof vars !== 'object') return str;
  const rawSet = new Set(Array.isArray(vars._raw) ? vars._raw : []);
  return str.replace(/\{([a-zA-Z0-9_]+)\}/g, (match, name) => {
    if (!Object.prototype.hasOwnProperty.call(vars, name)) return match;
    const val = vars[name];
    if (typeof val === 'number' && !rawSet.has(name)) return formatNumber(val, lang);
    return String(val ?? '');
  });
}

export function t(key, vars = undefined, lang = currentLanguage) {
  if (!key) return '';
  let actualVars = vars;
  let actualLang = lang;
  // Backwards-compat: if 2nd arg is a locale string, treat it as lang (no vars).
  if (typeof vars === 'string') {
    actualLang = normalizeLocaleTag(vars) || currentLanguage;
    actualVars = undefined;
  } else if (actualLang) {
    actualLang = normalizeLocaleTag(actualLang) || currentLanguage;
  } else {
    actualLang = currentLanguage;
  }

  const raw = lookupRaw(key, actualLang);
  if (raw === undefined) {
    if (isDevMode()) {
      const warnId = `${actualLang}:${key}`;
      if (!WARNED_MISSING.has(warnId)) {
        WARNED_MISSING.add(warnId);
        console.warn(`[i18n] Missing translation key "${key}" for locale "${actualLang}"`);
      }
    }
    return '';
  }
  const str = typeof raw === 'object' ? selectPlural(actualVars?.count ?? 1, raw, actualLang) : String(raw);
  return interpolate(str, actualVars, actualLang);
}

export const translate = t;

export function applyLocaleToDocument(lang = currentLanguage) {
  if (typeof document === 'undefined') return;
  const target = normalizeLocaleTag(lang) || 'en-US';
  const meta = getLocaleMeta(target);
  const root = document.documentElement;
  root.setAttribute('lang', target);
  root.setAttribute('dir', meta.dir);
  root.setAttribute('data-ui-lang', target);
  loadLocaleFont(target);
}

export function applyUiLanguage(scope, lang = currentLanguage) {
  if (!scope) return;
  const targetLang = normalizeLocaleTag(lang) || currentLanguage;
  const root = scope.nodeType === 1 ? scope : document;
  const skip = (el) => Boolean(el.closest && el.closest('.slide, [data-i18n-skip]'));

  const textEls = root.matches && root.matches('[data-i18n]')
    ? [root, ...root.querySelectorAll('[data-i18n]')]
    : [...root.querySelectorAll('[data-i18n]')];
  for (const el of textEls) {
    if (skip(el)) continue;
    const key = el.getAttribute('data-i18n');
    let vars;
    const rawVars = el.getAttribute('data-i18n-vars');
    if (rawVars) {
      try { vars = JSON.parse(rawVars); } catch (e) {}
    }
    const val = t(key, vars, targetLang);
    if (val && el.textContent !== val) el.textContent = val;
  }

  const htmlEls = root.matches && root.matches('[data-i18n-html]')
    ? [root, ...root.querySelectorAll('[data-i18n-html]')]
    : [...root.querySelectorAll('[data-i18n-html]')];
  for (const el of htmlEls) {
    if (skip(el)) continue;
    const key = el.getAttribute('data-i18n-html');
    const val = t(key, undefined, targetLang);
    if (val && el.innerHTML !== val) el.innerHTML = val;
  }

  const attrEls = root.matches && root.matches('[data-i18n-attr]')
    ? [root, ...root.querySelectorAll('[data-i18n-attr]')]
    : [...root.querySelectorAll('[data-i18n-attr]')];
  for (const el of attrEls) {
    if (skip(el)) continue;
    const spec = el.getAttribute('data-i18n-attr') || '';
    for (const pair of spec.split(/[;,]/)) {
      const idx = pair.indexOf(':');
      if (idx <= 0) continue;
      const attr = pair.slice(0, idx).trim();
      const key = pair.slice(idx + 1).trim();
      if (!attr || !key) continue;
      const val = t(key, undefined, targetLang);
      if (val && el.getAttribute(attr) !== val) el.setAttribute(attr, val);
    }
  }
}
