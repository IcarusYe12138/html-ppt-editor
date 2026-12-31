// font-loader.js — On-demand Google Noto Sans loader + system fallback stacks per locale.
// Strictly avoids forbidden Inter / Roboto / Arial / Helvetica families.

const NOTO_LATIN = "'Noto Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Liberation Sans', system-ui, sans-serif";

export const LOCALE_FONT_CONFIG = {
  'en-US': {
    stack: NOTO_LATIN,
    googleFamily: 'Noto+Sans:wght@400;500;600;700',
  },
  'en-GB': {
    stack: NOTO_LATIN,
    googleFamily: 'Noto+Sans:wght@400;500;600;700',
  },
  'zh-Hans-CN': {
    stack: "'Noto Sans SC', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', 'Noto Sans', system-ui, sans-serif",
    googleFamily: 'Noto+Sans+SC:wght@400;500;600;700',
  },
  'zh-Hans-SG': {
    stack: "'Noto Sans SC', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', 'Noto Sans', system-ui, sans-serif",
    googleFamily: 'Noto+Sans+SC:wght@400;500;600;700',
  },
  'zh-Hant-TW': {
    stack: "'Noto Sans TC', 'PingFang TC', 'Microsoft JhengHei', 'Noto Sans', system-ui, sans-serif",
    googleFamily: 'Noto+Sans+TC:wght@400;500;600;700',
  },
  'zh-Hant-HK': {
    stack: "'Noto Sans HK', 'Noto Sans TC', 'PingFang HK', 'PingFang TC', 'Microsoft JhengHei', 'Noto Sans', system-ui, sans-serif",
    googleFamily: 'Noto+Sans+HK:wght@400;500;600;700',
  },
  'ja-JP': {
    stack: "'Noto Sans JP', 'Hiragino Sans', 'Yu Gothic UI', 'Meiryo', 'Noto Sans', system-ui, sans-serif",
    googleFamily: 'Noto+Sans+JP:wght@400;500;600;700',
  },
  'ko-KR': {
    stack: "'Noto Sans KR', 'Apple SD Gothic Neo', 'Malgun Gothic', 'Noto Sans', system-ui, sans-serif",
    googleFamily: 'Noto+Sans+KR:wght@400;500;600;700',
  },
  es: {
    stack: NOTO_LATIN,
    googleFamily: 'Noto+Sans:wght@400;500;600;700',
  },
  'fr-FR': {
    stack: NOTO_LATIN,
    googleFamily: 'Noto+Sans:wght@400;500;600;700',
  },
  'de-DE': {
    stack: NOTO_LATIN,
    googleFamily: 'Noto+Sans:wght@400;500;600;700',
  },
  'pt-BR': {
    stack: NOTO_LATIN,
    googleFamily: 'Noto+Sans:wght@400;500;600;700',
  },
  'ru-RU': {
    stack: NOTO_LATIN,
    googleFamily: 'Noto+Sans:wght@400;500;600;700',
  },
  'it-IT': {
    stack: NOTO_LATIN,
    googleFamily: 'Noto+Sans:wght@400;500;600;700',
  },
  ar: {
    stack: "'Noto Sans Arabic', 'Geeza Pro', 'Tahoma', 'Noto Sans', system-ui, sans-serif",
    googleFamily: 'Noto+Sans+Arabic:wght@400;500;600;700',
  },
};

const LOADED_FAMILIES = new Set();

function isNetworkFontAllowed() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;
  const proto = String(window.location?.protocol || '');
  if (proto !== 'http:' && proto !== 'https:') return false;
  // Never fire blocked external requests inside Feishu / Lark CSP sandboxes.
  const host = String(window.location?.hostname || '');
  if (/(^|\.)(feishu\.cn|larksuite\.com|feishu\.net|larksuite\.net)$/i.test(host)) return false;
  return true;
}

export function getLocaleFontStack(locale = 'en-US') {
  return (LOCALE_FONT_CONFIG[locale] || LOCALE_FONT_CONFIG['en-US']).stack;
}

export function loadLocaleFont(locale = 'en-US') {
  if (typeof document === 'undefined') return;
  const cfg = LOCALE_FONT_CONFIG[locale] || LOCALE_FONT_CONFIG['en-US'];
  document.documentElement.style.setProperty('--dc-font', cfg.stack);
  if (!isNetworkFontAllowed()) return;
  if (LOADED_FAMILIES.has(cfg.googleFamily)) return;
  LOADED_FAMILIES.add(cfg.googleFamily);
  try {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.dataset.deckLocaleFont = cfg.googleFamily;
    link.href = `https://fonts.googleapis.com/css2?family=${cfg.googleFamily}&display=swap`;
    link.onerror = () => { LOADED_FAMILIES.delete(cfg.googleFamily); };
    document.head.appendChild(link);
  } catch (e) {
    LOADED_FAMILIES.delete(cfg.googleFamily);
  }
}
