// deck-chrome.js — chrome 公共逻辑：M3 Light/Dark OKLCH 配色派生、定时切换、toast、快捷键。

import { applyUiLanguage, getUiLanguage, t } from './ui-i18n.js';

const DEFAULT_HUE = 227;
const THEME_KEY = 'deck-chrome-theme';
const THEME_PREFS = ['auto', 'light', 'dark'];
let lastAccent = '';
let themeTimer = 0;
let visBound = false;

function parseColor(str) {
  const s = String(str || '').trim();
  let m = s.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (m) {
    let h = m[1];
    if (h.length === 3) h = h.split('').map((c) => c + c).join('');
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  m = s.match(/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i);
  if (m) return [Number(m[1]), Number(m[2]), Number(m[3])];
  return null;
}

function rgbToHsl([r, g, b]) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h *= 60;
  }
  return [h, s, l];
}

const hsl = (h, s, l) => `hsl(${Math.round(h)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%)`;
const oklch = (l, c, h) => `oklch(${l.toFixed(3)} ${c.toFixed(3)} ${Math.round(((h % 360) + 360) % 360)})`;
const supportsOklch = () => {
  try { return typeof CSS !== 'undefined' && CSS.supports && CSS.supports('color', 'oklch(0.5 0.1 240)'); } catch (e) { return false; }
};

export function getChromeThemePref() {
  try {
    const v = localStorage.getItem(THEME_KEY);
    if (THEME_PREFS.includes(v)) return v;
  } catch (e) {}
  return 'auto';
}

export function resolveChromeTheme(pref = getChromeThemePref()) {
  if (pref === 'light' || pref === 'dark') return pref;
  const d = new Date();
  const mins = d.getHours() * 60 + d.getMinutes();
  return mins >= 360 && mins < 1110 ? 'light' : 'dark';
}

export function getResolvedChromeTheme() {
  return resolveChromeTheme(getChromeThemePref());
}

function scheduleNextThemeTick() {
  clearTimeout(themeTimer);
  themeTimer = 0;
  if (getChromeThemePref() !== 'auto') return;
  const now = new Date();
  const next = new Date(now);
  const mins = now.getHours() * 60 + now.getMinutes();
  if (mins < 360) next.setHours(6, 0, 0, 500);
  else if (mins < 1110) next.setHours(18, 30, 0, 500);
  else { next.setDate(next.getDate() + 1); next.setHours(6, 0, 0, 500); }
  const wait = Math.max(1000, next.getTime() - now.getTime());
  themeTimer = setTimeout(() => {
    const resolved = getResolvedChromeTheme();
    deriveChromeTheme(document.documentElement, lastAccent, resolved);
    window.dispatchEvent(new CustomEvent('deck-chrome-theme', { detail: { pref: 'auto', resolved } }));
    scheduleNextThemeTick();
  }, wait);
}

export function initChromeThemeScheduler() {
  deriveChromeTheme(document.documentElement, lastAccent, getResolvedChromeTheme());
  scheduleNextThemeTick();
  if (!visBound) {
    visBound = true;
    document.addEventListener('visibilitychange', () => {
      if (document.hidden || getChromeThemePref() !== 'auto') return;
      const prev = document.documentElement.getAttribute('data-chrome-theme');
      const next = getResolvedChromeTheme();
      if (prev !== next) {
        deriveChromeTheme(document.documentElement, lastAccent, next);
        window.dispatchEvent(new CustomEvent('deck-chrome-theme', { detail: { pref: 'auto', resolved: next } }));
      }
      scheduleNextThemeTick();
    });
  }
}

export function setChromeThemePref(pref) {
  const nextPref = THEME_PREFS.includes(pref) ? pref : 'auto';
  try { localStorage.setItem(THEME_KEY, nextPref); } catch (e) {}
  const resolved = resolveChromeTheme(nextPref);
  deriveChromeTheme(document.documentElement, lastAccent, resolved);
  scheduleNextThemeTick();
  window.dispatchEvent(new CustomEvent('deck-chrome-theme', { detail: { pref: nextPref, resolved } }));
  return resolved;
}

export function toggleChromeTheme() {
  const next = getResolvedChromeTheme() === 'dark' ? 'light' : 'dark';
  return setChromeThemePref(next);
}

/** 从 deck accent 派生 chrome 的 M3 Light / Dark roles。 */
export function deriveChromeTheme(root = document.documentElement, overrideAccent = '', mode = '') {
  if (overrideAccent) lastAccent = overrideAccent;
  const accent = overrideAccent || lastAccent;
  const pref = getChromeThemePref();
  const resolved = (mode === 'light' || mode === 'dark') ? mode : resolveChromeTheme(pref);
  const isLight = resolved === 'light';
  root.setAttribute('data-chrome-theme', resolved);
  root.setAttribute('data-chrome-theme-pref', pref);

  let rgb = accent ? parseColor(accent) : null;
  if (!rgb) {
    try {
      const probe = document.createElement('span');
      probe.style.cssText = 'position:absolute;left:-9999px;visibility:hidden;color:var(--deck-accent, var(--kp-blue, #2251FF))';
      document.body.appendChild(probe);
      rgb = parseColor(getComputedStyle(probe).color);
      probe.remove();
    } catch (e) {}
  }
  let h = DEFAULT_HUE, s = 0.6;
  if (rgb) {
    const [hh, ss] = rgbToHsl(rgb);
    if (ss >= 0.08) { h = hh; s = Math.min(0.72, Math.max(0.34, ss * 0.62)); }
  }
  const set = (k, v) => root.style.setProperty(k, v);
  const ROLE_KEYS = ['primary','on-primary','primary-container','on-primary-container','secondary-container','on-secondary-container','surface','surface-container-lowest','surface-container-low','surface-container','surface-container-high','surface-container-highest','on-surface','on-surface-variant','outline','outline-variant','inverse-surface','inverse-on-surface','focus'];
  const EXTRA_KEYS = ['error','on-error','error-container','on-error-container','warning','on-warning-container','scrim','shadow-sm','shadow-md','shadow-lg'];
  const apply = (keys, vals) => keys.forEach((k, i) => set('--dc-' + k, vals[i]));
  if (supportsOklch()) {
    const okH = (h + 28) % 360;
    const ch = Math.min(0.115, Math.max(0.055, s * 0.16));
    const o = (l, c) => oklch(l, c, okH);
    const pr = isLight ? o(0.45, ch * 1.1) : o(0.80, ch * 0.85);
    apply(ROLE_KEYS, isLight ? [
      pr, '#FFF', o(0.89, ch * 0.52), o(0.21, ch * 0.75),
      o(0.89, ch * 0.28), o(0.22, ch * 0.38),
      o(0.980, 0.005), o(0.997, 0.002), o(0.962, 0.007),
      o(0.940, 0.009), o(0.916, 0.011), o(0.885, 0.013),
      o(0.19, 0.012), o(0.43, 0.016), o(0.56, 0.016), o(0.81, 0.012),
      o(0.24, 0.010), o(0.955, 0.006), pr,
    ] : [
      pr, o(0.24, ch * 0.68), o(0.35, ch * 0.78), o(0.93, ch * 0.36),
      o(0.33, ch * 0.34), o(0.92, ch * 0.22),
      o(0.155, 0.010), o(0.115, 0.008), o(0.185, 0.011),
      o(0.225, 0.012), o(0.270, 0.014), o(0.320, 0.015),
      o(0.925, 0.008), o(0.765, 0.014), o(0.585, 0.016), o(0.365, 0.014),
      o(0.915, 0.008), o(0.255, 0.010), pr,
    ]);
  } else {
    const hs = (ss, l) => hsl(h, ss, l);
    const pr = hs(s, isLight ? 0.40 : 0.80);
    apply(ROLE_KEYS, isLight ? [
      pr, '#FFF', hs(s * 0.64, 0.88), hs(s * 0.82, 0.19),
      hs(s * 0.32, 0.88), hs(s * 0.44, 0.20),
      hs(0.08, 0.975), '#FFF', hs(0.08, 0.955),
      hs(0.09, 0.930), hs(0.10, 0.900), hs(0.11, 0.865),
      hs(0.10, 0.12), hs(0.09, 0.36), hs(0.08, 0.48), hs(0.08, 0.78),
      hs(0.08, 0.18), hs(0.06, 0.95), pr,
    ] : [
      pr, hs(s * 0.9, 0.18), hs(s * 0.76, 0.31), hs(s * 0.82, 0.92),
      hs(s * 0.38, 0.28), hs(s * 0.42, 0.91),
      hs(0.10, 0.072), hs(0.10, 0.048), hs(0.10, 0.092),
      hs(0.10, 0.125), hs(0.11, 0.175), hs(0.11, 0.228),
      hs(0.08, 0.94), hs(0.10, 0.76), hs(0.10, 0.50), hs(0.10, 0.32),
      hs(0.06, 0.90), hs(0.08, 0.18), pr,
    ]);
  }
  apply(EXTRA_KEYS, isLight ? [
    '#B3261E', '#FFF', '#F9DEDC', '#410E0B',
    '#9A5B00', '#4E2A00', 'rgba(15,23,42,.28)',
    '0 4px 16px rgba(15,23,42,.12)', '0 10px 30px rgba(15,23,42,.16)', '0 16px 44px rgba(15,23,42,.18),0 2px 8px rgba(15,23,42,.08)',
  ] : [
    '#FFB4AB', '#690005', '#93000A', '#FFDAD6',
    '#F4B860', '#FFD8A8', 'rgba(6,6,8,.58)',
    '0 6px 20px rgba(0,0,0,.28)', '0 12px 32px rgba(0,0,0,.42),0 2px 8px rgba(0,0,0,.24)', '0 20px 56px rgba(0,0,0,.48),0 2px 8px rgba(0,0,0,.26)',
  ]);
}

/* ---------- toast ---------- */
let toastEl = null, toastTimer = 0;
export function showToast(msg, ms = 2200) {
  if (!toastEl) {
    toastEl = document.createElement('div');
    toastEl.className = 'dc-toast';
    toastEl.setAttribute('role', 'status');
    toastEl.setAttribute('aria-live', 'polite');
    document.body.appendChild(toastEl);
  }
  toastEl.textContent = msg;
  toastEl.classList.add('is-open');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('is-open'), ms);
}

/* ---------- shortcuts sheet ---------- */
export const SHORTCUTS = [
  [['←', '→', '↑', '↓', 'Space'], 'shortcuts.hud.pageTurn'],
  [['Home', 'End'], 'shortcuts.hud.firstLast'],
  [['O'], 'hud.overview'],
  [['H'], 'shortcuts.hud.toggleHud'],
  [['F'], 'hud.fullscreen'],
  [['M'], 'hud.lowPower'],
  [['A'], 'shortcuts.hud.mode'],
  [['E'], 'hud.edit'],
  [['Esc'], 'shortcuts.hud.closeOverlay'],
];

function sheetHtml(showMode = true) {
  const rows = SHORTCUTS.filter(([keys]) => showMode || !keys.includes('A')).map(([keys, key]) =>
    `<li><span data-i18n="${key}">${t(key)}</span><span class="keys">${keys.map((k) => `<kbd><bdi>${k}</bdi></kbd>`).join('')}</span></li>`
  ).join('');
  return `<div class="dc-sheet-card" role="dialog" aria-modal="true" data-i18n-attr="aria-label:shortcuts.hud.title" aria-label="${t('shortcuts.hud.title')}" tabindex="-1">
    <div class="dc-sheet-head"><h2 data-i18n="shortcuts.hud.heading">${t('shortcuts.hud.heading')}</h2><span data-i18n="shortcuts.hud.closeHint">${t('shortcuts.hud.closeHint')}</span><button type="button" class="dc-btn dc-btn--icon dc-sheet-close" data-i18n-attr="aria-label:common.close;title:common.close" aria-label="${t('common.close')}" title="${t('common.close')}">×</button></div>
    <ul class="dc-sheet-list">${rows}</ul>
  </div>`;
}

let sheetEl = null;
let sheetShowMode = null;
let sheetPrevFocus = null;
function onSheetKey(e) {
  if (!isShortcutsOpen()) return;
  if (e.key !== 'Tab') return;
  const focusables = [...sheetEl.querySelectorAll('button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])')];
  if (!focusables.length) { e.preventDefault(); return; }
  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  if (e.shiftKey && (document.activeElement === first || !sheetEl.contains(document.activeElement))) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && document.activeElement === last) {
    e.preventDefault();
    first.focus();
  }
}
export function openShortcuts({ showMode = true } = {}) {
  sheetPrevFocus = document.activeElement;
  if (!sheetEl) {
    sheetEl = document.createElement('div');
    sheetEl.className = 'dc-sheet';
    sheetEl.innerHTML = sheetHtml(showMode);
    sheetEl.addEventListener('click', (e) => {
      if (e.target === sheetEl || e.target.closest('.dc-sheet-close')) closeShortcuts();
    });
    sheetEl.addEventListener('keydown', onSheetKey);
    document.body.appendChild(sheetEl);
    sheetShowMode = showMode;
  } else if (sheetShowMode !== showMode) {
    sheetEl.innerHTML = sheetHtml(showMode);
    sheetShowMode = showMode;
  }
  applyUiLanguage(sheetEl, getUiLanguage());
  requestAnimationFrame(() => {
    sheetEl.classList.add('is-open');
    const closeBtn = sheetEl.querySelector('.dc-sheet-close');
    if (closeBtn) closeBtn.focus({ preventScroll: true });
  });
}
export function closeShortcuts() {
  if (!sheetEl) return;
  sheetEl.classList.remove('is-open');
  if (sheetPrevFocus && sheetPrevFocus.isConnected && typeof sheetPrevFocus.focus === 'function') {
    sheetPrevFocus.focus({ preventScroll: true });
  }
  sheetPrevFocus = null;
}
export function isShortcutsOpen() {
  return Boolean(sheetEl && sheetEl.classList.contains('is-open'));
}
