// deck-hud.js — Browse Mode HUD (M3 Expressive Floating Toolbar + Level-1 Locale/Theme/Help Tools)
//
// Layout (logical / RTL-aware):
//   Top-start: [ Preview | Edit ] Connected Button Group (same anchor as Edit mode)
//   Top-end:   [ Desktop | Mobile ] [ Export PDF (Tonal) ] [ 🌐 ] [ ☀/☾ ] [ ? ]
//   Bottom:    Floating Toolbar [ Overview O  Fullscreen F │ ‹ 01/17 › │ Low power M │ Collapse ]
//
// Shares ui-i18n.js, locale-data.core.js, locale-picker.js, deck-chrome.js.

import {
  deriveChromeTheme,
  getResolvedChromeTheme,
  toggleChromeTheme,
  initChromeThemeScheduler,
  showToast,
  openShortcuts,
  closeShortcuts,
  isShortcutsOpen,
} from './deck-chrome.js';
import {
  applyLocaleToDocument,
  applyUiLanguage,
  detectUiLanguage,
  getLocaleMeta,
  getUiLanguage,
  getUiLanguagePref,
  isRtlLocale,
  normalizeLocaleTag,
  resolveLocaleLanguage,
  setUiLanguage,
  setUiLanguagePref,
  t,
} from './ui-i18n.js';
import './locale-data.core.js';
import { createLocalePicker, closeLocalePicker, isLocalePickerOpen } from './locale-picker.js';

const pad2 = (n) => String(n).padStart(2, '0');
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const svg = (d, cls = '') =>
  `<svg class="dc-icon${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;

const IC = {
  full: svg('<path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M16 3h3a2 2 0 0 1 2 2v3"/><path d="M21 16v3a2 2 0 0 1-2 2h-3"/><path d="M3 16v3a2 2 0 0 0 2 2h3"/>'),
  exitFull: svg('<path d="M8 3v3a2 2 0 0 1-2 2H3"/><path d="M21 8h-3a2 2 0 0 1-2-2V3"/><path d="M3 16h3a2 2 0 0 1 2 2v3"/><path d="M16 21v-3a2 2 0 0 1 2-2h3"/>'),
  edit: svg('<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>'),
  grid: svg('<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>'),
  leaf: svg('<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/>'),
  left: svg('<path d="m15 18-6-6 6-6"/>', 'dc-flip-rtl'),
  right: svg('<path d="m9 18 6-6-6-6"/>', 'dc-flip-rtl'),
  eye: svg('<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><path d="m3 3 18 18"/>'),
  fitFill: svg('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M8 9H6v2"/><path d="M16 9h2v2"/><path d="M8 15H6v-2"/><path d="M16 15h2v-2"/>'),
  fitFixed: svg('<rect x="2" y="5" width="20" height="14" rx="2"/><rect x="6" y="8" width="12" height="8" rx="1"/>'),
  globe: svg('<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3a14 14 0 0 1 0 18"/><path d="M12 3a14 14 0 0 0 0 18"/>'),
  sun: svg('<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>'),
  moon: svg('<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>'),
  help: svg('<circle cx="12" cy="12" r="9"/><path d="M9.8 9a2.4 2.4 0 1 1 4.1 1.7c-1.3.9-1.9 1.5-1.9 2.8"/><path d="M12 17.2h.01"/>'),
};

const LABELS = {
  full: { key: 'hud.fullscreen', kbd: 'F' },
  'fit-mode': { key: 'hud.fitFill', kbd: 'A' },
  overview: { key: 'hud.overview', kbd: 'O' },
  lowpower: { key: 'hud.lowPower', kbd: 'M' },
};

const labeledBtn = (act, icon, cls, attrs) => {
  const { key, kbd } = LABELS[act];
  return (
    `<button type="button" class="dc-btn${cls || ''}" data-act="${act}"` +
    ` data-i18n-attr="aria-label:${key};title:${key}" aria-keyshortcuts="${kbd}"${attrs || ''}>` +
    `${icon}<span class="dc-lbl" data-i18n="${key}"></span><kbd class="dc-kbd"><bdi>${kbd}</bdi></kbd></button>`
  );
};

/* Collapse priority: narrow viewports hide in this order; prev / next / collapse / counter never hide. */
const COLLAPSE_ORDER = ['lowpower', 'fit-mode', 'full', 'overview'];
const HUD_EDGE = 8;

const HUD_HOLD_MS = 2000;
const HUD_LEAVE_MS = 400;
const HOT_ZONE = 72;
const CORNER_W = 320;
const CORNER_H = 88;
const HOT_INTENT_MS = 100;
const CURSOR_IDLE_MS = 2500;

function getOverviewColumns(grid) {
  if (!grid) return 1;
  const cols = getComputedStyle(grid).gridTemplateColumns;
  if (!cols || cols === 'none') return 1;
  return Math.max(1, cols.trim().split(/\s+/).length);
}

function tagSwitchButtons() {
  const sw = document.querySelector('.fkm-switch');
  if (!sw) return null;
  sw.setAttribute('data-i18n-attr', 'aria-label:hud.viewMode');
  const d = sw.querySelector('button[data-mode="desktop"]');
  const m = sw.querySelector('button[data-mode="mobile"]');
  if (d) d.setAttribute('data-i18n', 'switch.desktop');
  if (m) m.setAttribute('data-i18n', 'switch.mobile');
  return sw;
}

export function initDeckHud(opts = {}) {
  const slides = opts.slides || [];
  let total = Math.max(1, opts.total || slides.length);
  const stage = opts.stage || null;
  const getIndex = opts.getIndex || (() => 0);
  const goTo = opts.goTo || (() => {});
  const hasMode = typeof opts.getMode === 'function' && typeof opts.setMode === 'function';
  const modeLabels = opts.modeLabels || ['16:9', 'Adaptive'];
  const hasLowPower = typeof opts.getLowPower === 'function' && typeof opts.setLowPower === 'function';
  const onEdit = opts.onEdit || (() => showToast(t('hud.editUnavailable')));
  const onLanguage = opts.onLanguage || ((id, label) => showToast(label));

  let activeLanguage = opts.language ? normalizeLocaleTag(opts.language) : detectUiLanguage();
  let suspended = false;

  deriveChromeTheme();
  initChromeThemeScheduler();

  let hudShown = false, hudTimer = 0, hotTimer = 0, hudHovered = false, hudSuppressed = false;
  let pagePillEl = null, pagePillTimer = 0, cursorIdleTimer = 0;
  let overviewEl = null;
  let overviewCloseTimer = 0;
  let overviewPrevFocus = null;

  const canHover = () => !(window.matchMedia && window.matchMedia('(hover: none)').matches);
  const isFull = () => Boolean(document.fullscreenElement);

  /* ---------- Top-Start Unified Mode Switcher [ Preview | Edit ] ---------- */
  const modeBar = document.createElement('div');
  modeBar.className = 'fk-mode-bar';
  modeBar.setAttribute('role', 'group');
  modeBar.setAttribute('data-i18n-attr', 'aria-label:hud.viewMode');
  modeBar.setAttribute('inert', '');
  modeBar.innerHTML =
    '<i class="fk-mode-thumb" aria-hidden="true"></i>' +
    '<button type="button" class="fk-mode-btn is-active" data-mode-tab="preview" aria-pressed="true" data-i18n="hud.preview"></button>' +
    `<button type="button" class="fk-mode-btn" data-act="edit" aria-pressed="false" aria-keyshortcuts="E" data-i18n-attr="title:hud.edit">${IC.edit}<span data-i18n="hud.edit"></span></button>`;
  document.body.appendChild(modeBar);

  /* ---------- Top-End Level-1 Utility Buttons [ 🌐 ] [ ☀/☾ ] [ ? ] ---------- */
  const topTools = document.createElement('div');
  topTools.className = 'fk-top-tools';
  topTools.setAttribute('inert', '');

  const langBtn = document.createElement('button');
  langBtn.type = 'button';
  langBtn.className = 'fk-tool-btn';
  langBtn.dataset.act = 'lang';
  langBtn.setAttribute('aria-haspopup', 'dialog');
  langBtn.setAttribute('aria-expanded', 'false');
  langBtn.setAttribute('data-i18n-attr', 'aria-label:lang.pickerTitle;title:lang.pickerTitle');
  langBtn.innerHTML = IC.globe;

  const themeBtn = document.createElement('button');
  themeBtn.type = 'button';
  themeBtn.className = 'fk-tool-btn';
  themeBtn.dataset.act = 'theme';
  themeBtn.innerHTML = IC.sun;

  const helpBtn = document.createElement('button');
  helpBtn.type = 'button';
  helpBtn.className = 'fk-tool-btn';
  helpBtn.dataset.act = 'help';
  helpBtn.setAttribute('aria-keyshortcuts', '?');
  helpBtn.setAttribute('data-i18n-attr', 'aria-label:shortcuts.hud.title;title:shortcuts.hud.title');
  helpBtn.innerHTML = IC.help;

  topTools.appendChild(langBtn);
  topTools.appendChild(themeBtn);
  topTools.appendChild(helpBtn);
  document.body.appendChild(topTools);

  /* ---------- Shared Searchable Grouped Locale Picker ---------- */
  const localePicker = createLocalePicker({
    onSelect: (lang, pref) => {
      activeLanguage = lang;
      applyHudLanguage(lang);
      const label = pref === 'auto' ? t('lang.auto', undefined, lang) : getLocaleMeta(lang).nativeName;
      window.dispatchEvent(new CustomEvent('deck-ui-language', { detail: { language: lang, pref } }));
      onLanguage(lang, label, pref);
    },
    onClose: () => {
      if (canHover() && hudShown && !chromePinned()) hideLater(HUD_HOLD_MS);
    },
  });

  /* ---------- Bottom-Center Floating Toolbar ---------- */
  const hud = document.createElement('div');
  hud.className = 'dc-hud';
  hud.innerHTML =
    '<div class="dc-group" data-grp="view">' +
      labeledBtn('overview', IC.grid) +
      labeledBtn('full', IC.full) +
      (hasMode ? labeledBtn('fit-mode', IC.fitFill, '', ' aria-pressed="true"') : '') +
    '</div>' +
    '<span class="dc-sep" data-sep="left"></span>' +
    '<div class="dc-group" data-grp="nav">' +
      `<button type="button" class="dc-btn dc-btn--icon" data-act="prev" data-i18n-attr="aria-label:hud.prev;title:hud.prev">${IC.left}</button>` +
      '<span class="fk-n"><bdi data-el="counter"></bdi></span>' +
      `<button type="button" class="dc-btn dc-btn--icon" data-act="next" data-i18n-attr="aria-label:hud.next;title:hud.next">${IC.right}</button>` +
    '</div>' +
    (hasLowPower
      ? '<span class="dc-sep" data-sep="right"></span>' +
        '<div class="dc-group" data-grp="power">' + labeledBtn('lowpower', IC.leaf, '', ' aria-pressed="false"') + '</div>'
      : '') +
    '<span class="dc-sep" data-sep="hide"></span>' +
    '<div class="dc-group" data-grp="hide">' +
      `<button type="button" class="dc-round" data-act="collapse" data-i18n-attr="aria-label:hud.collapse;title:hud.collapse">${IC.eye}</button>` +
    '</div>';
  document.body.appendChild(hud);

  /* ---------- page pill ---------- */
  function pagePill() {
    if (!pagePillEl) {
      pagePillEl = document.createElement('div');
      pagePillEl.className = 'fk-pagepill';
      pagePillEl.innerHTML = '<bdi></bdi>';
      document.body.appendChild(pagePillEl);
    }
    return pagePillEl;
  }
  function hidePagePill() { if (pagePillEl) pagePillEl.classList.remove('is-open'); }
  function flashPage() {
    if (hudShown) return;
    const el = pagePill();
    el.querySelector('bdi').textContent = `${pad2(getIndex() + 1)} / ${pad2(total)}`;
    el.classList.add('is-open');
    clearTimeout(pagePillTimer);
    pagePillTimer = setTimeout(() => el.classList.remove('is-open'), 1100);
  }

  /* ---------- cursor idle ---------- */
  function wakeCursor() {
    document.documentElement.classList.remove('cursor-idle');
    clearTimeout(cursorIdleTimer);
    cursorIdleTimer = setTimeout(() => {
      if (!hudShown && !overviewEl) document.documentElement.classList.add('cursor-idle');
    }, CURSOR_IDLE_MS);
  }

  /* ---------- 1-click appearance toggle ---------- */
  function updateThemeButton() {
    const resolved = getResolvedChromeTheme();
    const isDark = resolved === 'dark';
    const nextKey = isDark ? 'theme.switchToLight' : 'theme.switchToDark';
    const label = t(nextKey, undefined, activeLanguage);
    themeBtn.innerHTML = isDark ? IC.sun : IC.moon;
    themeBtn.setAttribute('aria-label', label);
    themeBtn.setAttribute('title', label);
    themeBtn.dataset.themeNext = isDark ? 'light' : 'dark';
  }

  function applyHudLanguage(lang) {
    applyLocaleToDocument(lang);
    applyUiLanguage(hud, lang);
    applyUiLanguage(modeBar, lang);
    applyUiLanguage(topTools, lang);
    updateThemeButton();
    syncFullscreenUi();
    syncFitModeButton();
    const sw = tagSwitchButtons();
    if (sw) applyUiLanguage(sw, lang);
    const exp = document.querySelector('.fk-export-root');
    if (exp) applyUiLanguage(exp, lang);
    if (overviewEl) {
      applyUiLanguage(overviewEl, lang);
      const meta = overviewEl.querySelector('.fk-ov-meta');
      if (meta) meta.textContent = t('hud.overviewMeta', { count: total }, lang);
    }
    if (pagePillEl) applyUiLanguage(pagePillEl, lang);
    scheduleLayout();
  }

  /* ---------- show / hide ---------- */
  const chromePinned = () =>
    Boolean(document.querySelector('.fk-export-root.is-expanded')) || isLocalePickerOpen();

  function hideLater(ms) {
    clearTimeout(hudTimer);
    hudTimer = setTimeout(() => {
      if (!chromePinned()) setHud(false);
    }, ms);
  }

  function setHud(show) {
    if (suspended) show = false;
    const changed = hudShown !== show;
    const full = isFull();
    hudShown = show;
    if (!show) closeLocalePicker();
    document.documentElement.classList.toggle('fk-hud-open', show);
    hud.classList.toggle('is-open', show);
    const showTop = show && !full;
    modeBar.classList.toggle('is-open', showTop);
    topTools.classList.toggle('is-open', showTop);
    if (showTop) {
      modeBar.removeAttribute('inert');
      topTools.removeAttribute('inert');
    } else {
      modeBar.setAttribute('inert', '');
      topTools.setAttribute('inert', '');
    }
    const sw = document.querySelector('.fkm-switch');
    if (sw) sw.classList.toggle('is-open', showTop);
    if (show) { hidePagePill(); wakeCursor(); }
    if (changed) {
      window.dispatchEvent(new CustomEvent('deck-chrome-visibility', { detail: { visible: showTop } }));
    }
  }

  function pokeHud(force) {
    if (suspended || overviewEl) return;
    if (isFull() && !force) return;
    hudSuppressed = false;
    setHud(true);
    clearTimeout(hudTimer);
    if (canHover() && !hud.matches(':hover') && !chromePinned()) hideLater(HUD_HOLD_MS);
  }

  function syncFitModeButton() {
    if (!hasMode) return;
    const btn = hud.querySelector('[data-act="fit-mode"]');
    if (!btn) return;
    const isAdaptive = opts.getMode() !== 'fixed';
    const labelKey = isAdaptive ? 'hud.fitFill' : 'hud.fitFixed';
    const label = t(labelKey, undefined, activeLanguage);
    btn.setAttribute('aria-pressed', isAdaptive ? 'true' : 'false');
    btn.setAttribute('aria-label', label);
    btn.setAttribute('title', `${label} (A)`);
    const oldIcon = btn.querySelector('svg');
    if (oldIcon) oldIcon.outerHTML = isAdaptive ? IC.fitFill : IC.fitFixed;
    const lbl = btn.querySelector('.dc-lbl');
    if (lbl) {
      lbl.setAttribute('data-i18n', labelKey);
      lbl.textContent = label;
    }
  }

  function toggleFitMode() {
    if (!hasMode) return;
    const next = opts.getMode() === 'fixed' ? 'adaptive' : 'fixed';
    opts.setMode(next);
    update();
    pokeHud();
    showToast(t(next === 'fixed' ? 'hud.fitFixedToast' : 'hud.fitFillToast', undefined, activeLanguage), 1600);
  }

  function update() {
    const counter = hud.querySelector('[data-el="counter"]');
    if (counter) counter.textContent = `${pad2(getIndex() + 1)} / ${pad2(total)}`;
    syncFitModeButton();
    if (hasLowPower) {
      const lp = hud.querySelector('[data-act="lowpower"]');
      if (lp) lp.setAttribute('aria-pressed', opts.getLowPower() ? 'true' : 'false');
    }
  }

  /* ---------- responsive HUD collapse ---------- */
  let layoutRaf = 0;

  function setCollapsed(act, on) {
    const btn = hud.querySelector(`[data-act="${act}"]`);
    if (!btn) return;
    btn.classList.toggle('is-collapsed', on);
    if (on) {
      btn.setAttribute('aria-hidden', 'true');
      btn.setAttribute('inert', '');
      btn.tabIndex = -1;
    } else {
      btn.removeAttribute('aria-hidden');
      btn.removeAttribute('inert');
      btn.removeAttribute('tabindex');
    }
  }
  function measureRequired() {
    hud.classList.add('dc-measuring');
    const width = Math.ceil(hud.getBoundingClientRect().width);
    hud.classList.remove('dc-measuring');
    return width;
  }
  function syncSeps() {
    const leftSep = hud.querySelector('[data-sep="left"]');
    if (leftSep) {
      const ov = hud.querySelector('[data-act="overview"]');
      const fu = hud.querySelector('[data-act="full"]');
      const fm = hud.querySelector('[data-act="fit-mode"]');
      const hideLeft =
        (!ov || ov.classList.contains('is-collapsed'))
        && (!fu || fu.classList.contains('is-collapsed'))
        && (!fm || fm.classList.contains('is-collapsed'));
      leftSep.classList.toggle('is-hidden', hideLeft);
    }
    const rightSep = hud.querySelector('[data-sep="right"]');
    if (rightSep) {
      const lp = hud.querySelector('[data-act="lowpower"]');
      rightSep.classList.toggle('is-hidden', !lp || lp.classList.contains('is-collapsed'));
    }
  }
  function applyLayout() {
    layoutRaf = 0;
    if (!hud.isConnected) return;
    if (getComputedStyle(hud).display === 'none') return;
    const avail = Math.max(0, window.innerWidth - HUD_EDGE * 2);
    COLLAPSE_ORDER.forEach((act) => setCollapsed(act, false));
    syncSeps();
    hud.classList.remove('is-tight');
    if (measureRequired() <= avail) return;
    for (const act of COLLAPSE_ORDER) {
      setCollapsed(act, true);
      syncSeps();
      if (measureRequired() <= avail) return;
    }
    hud.classList.add('is-tight');
  }
  function scheduleLayout() {
    if (layoutRaf) return;
    layoutRaf = requestAnimationFrame(applyLayout);
  }
  window.addEventListener('resize', applyLayout, { passive: true });

  /* ---------- overview ---------- */
  function closeOverview() {
    if (!overviewEl) return;
    const el = overviewEl;
    overviewEl = null;
    clearTimeout(overviewCloseTimer);
    document.documentElement.classList.remove('fk-overview-open');
    el.classList.remove('open');
    overviewCloseTimer = setTimeout(() => el.remove(), 220);
    if (overviewPrevFocus && overviewPrevFocus.isConnected && typeof overviewPrevFocus.focus === 'function') {
      overviewPrevFocus.focus({ preventScroll: true });
    }
    overviewPrevFocus = null;
  }
  function moveOverviewFocus(delta) {
    if (!overviewEl) return;
    const items = [...overviewEl.querySelectorAll('.fk-ov-item')];
    if (!items.length) return;
    let idx = items.indexOf(document.activeElement);
    if (idx < 0) idx = getIndex();
    idx = (idx + delta + items.length) % items.length;
    items[idx].focus();
  }
  function openOverview() {
    if (suspended || overviewEl) return;
    clearTimeout(overviewCloseTimer);
    document.querySelectorAll('.fk-overview').forEach((n) => n.remove());
    overviewPrevFocus = document.activeElement;
    const cur = getIndex();
    const el = document.createElement('div');
    el.className = 'fk-overview';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', t('hud.overview', undefined, activeLanguage));
    el.innerHTML =
      '<div class="fk-ov-head">' +
        `<button type="button" class="dc-btn fk-ov-back" data-ov-close data-i18n-attr="aria-label:common.close">${IC.left}<span data-i18n="hud.back"></span><kbd class="dc-kbd"><bdi>Esc</bdi></kbd><kbd class="dc-kbd"><bdi>O</bdi></kbd></button>` +
        `<div class="fk-ov-title"><b data-i18n="hud.overview"></b><span class="fk-ov-meta">${t('hud.overviewMeta', { count: total }, activeLanguage)}</span></div>` +
        `<span class="fk-ov-pos"><bdi>${pad2(cur + 1)} / ${pad2(total)}</bdi></span>` +
      '</div><div class="fk-ov-grid"></div>';
    const grid = el.querySelector('.fk-ov-grid');
    slides.forEach((s, k) => {
      const item = document.createElement('div');
      item.className = 'fk-ov-item' + (k === cur ? ' current' : '');
      item.setAttribute('role', 'button');
      item.tabIndex = 0;
      item.style.setProperty('--k', k);
      const thumb = document.createElement('div');
      thumb.className = 'fk-ov-thumb';
      const sw = s.offsetWidth || 960;
      const sh = s.offsetHeight || 540;
      const scale = 240 / sw;
      const clone = s.cloneNode(true);
      clone.style.width = sw + 'px';
      clone.style.height = sh + 'px';
      clone.style.transform = `scale(${scale.toFixed(4)})`;
      clone.style.opacity = '1';
      clone.style.visibility = 'visible';
      clone.querySelectorAll('*').forEach((n) => {
        if (n.style && n.style.opacity === '0') n.style.opacity = '';
      });
      clone.querySelectorAll('[id]').forEach((n) => {
        if (!n.closest('svg')) n.removeAttribute('id');
      });
      clone.querySelectorAll('button, a, [tabindex]').forEach((n) => n.setAttribute('tabindex', '-1'));
      thumb.appendChild(clone);
      const cap = document.createElement('div');
      cap.className = 'fk-ov-cap';
      cap.innerHTML =
        `<span class="fk-ov-n"></span><span class="fk-ov-id"><bdi>${pad2(k + 1)}</bdi></span>` +
        (k === cur ? `<em class="fk-ov-now" data-i18n="hud.current"></em>` : '');
      cap.querySelector('.fk-ov-n').textContent = s.dataset.title || `Slide ${k + 1}`;
      item.appendChild(thumb);
      item.appendChild(cap);
      const pick = () => { closeOverview(); goTo(k); update(); flashPage(); };
      item.addEventListener('click', pick);
      item.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); }
      });
      grid.appendChild(item);
    });
    el.querySelector('[data-ov-close]').addEventListener('click', closeOverview);
    el.addEventListener('click', (e) => {
      if (e.target.closest('.fk-ov-item, .fk-ov-head')) return;
      closeOverview();
    });
    el.addEventListener('keydown', (e) => {
      if (e.key !== 'Tab') return;
      const focusables = [...el.querySelectorAll('button, [role="button"][tabindex="0"]')];
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
    overviewEl = el;
    document.body.appendChild(el);
    applyUiLanguage(el, activeLanguage);
    const meta = el.querySelector('.fk-ov-meta');
    if (meta) meta.textContent = t('hud.overviewMeta', { count: total }, activeLanguage);
    document.documentElement.classList.add('fk-overview-open');
    requestAnimationFrame(() => {
      el.classList.add('open');
      const curEl = el.querySelector('.fk-ov-item.current');
      if (curEl) curEl.focus({ preventScroll: true });
    });
    setHud(false);
  }

  /* ---------- clicks ---------- */
  modeBar.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    closeLocalePicker();
    setHud(false);
    onEdit();
  });

  langBtn.addEventListener('click', () => {
    if (suspended) return;
    clearTimeout(hudTimer);
    localePicker.toggle(langBtn);
  });

  themeBtn.addEventListener('click', () => {
    if (suspended) return;
    const next = toggleChromeTheme();
    updateThemeButton();
    showToast(t(next === 'dark' ? 'theme.darkActive' : 'theme.lightActive', undefined, activeLanguage), 1500);
  });

  helpBtn.addEventListener('click', () => {
    if (suspended) return;
    closeLocalePicker();
    setHud(false);
    openShortcuts({ showMode: hasMode });
  });

  hud.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    const act = btn.dataset.act;
    if (act === 'prev') { goTo(clamp(getIndex() - 1, 0, total - 1)); update(); flashPage(); }
    else if (act === 'next') { goTo(clamp(getIndex() + 1, 0, total - 1)); update(); flashPage(); }
    else if (act === 'overview') { overviewEl ? closeOverview() : openOverview(); }
    else if (act === 'full') toggleFull();
    else if (act === 'fit-mode') toggleFitMode();
    else if (act === 'lowpower') { if (hasLowPower) { opts.setLowPower(!opts.getLowPower()); update(); pokeHud(); } }
    else if (act === 'collapse') { clearTimeout(hudTimer); setHud(false); hudSuppressed = true; }
    else if (btn.dataset.mode && hasMode) { opts.setMode(btn.dataset.mode); update(); pokeHud(); }
    btn.matches(':focus-visible') || btn.blur();
  });

  function toggleFull() {
    try {
      if (!document.fullscreenElement) document.documentElement.requestFullscreen && document.documentElement.requestFullscreen();
      else if (document.exitFullscreen) document.exitFullscreen();
    } catch (err) {}
  }

  /* ---------- pointer & keyboard listeners ---------- */
  function onPointerMove(e) {
    wakeCursor();
    if (suspended || overviewEl) return;
    const sw = document.querySelector('.fkm-switch');
    const exp = document.querySelector('.fk-export-root');
    const pop = document.querySelector('.dc-locale-popover:not([hidden])');
    const exportActive = exp && (exp.matches(':hover') || exp.classList.contains('is-expanded'));
    const topActive = modeBar.matches(':hover') || topTools.matches(':hover') || (pop && pop.matches(':hover')) || isLocalePickerOpen();
    if (!hudSuppressed && (hud.matches(':hover') || (sw && sw.matches(':hover')) || exportActive || topActive)) {
      hudHovered = true;
      clearTimeout(hotTimer); hotTimer = 0; clearTimeout(hudTimer); setHud(true); return;
    }
    if (hudHovered) {
      hudHovered = false;
      hideLater(HUD_LEAVE_MS);
    }
    if (isFull()) {
      if (e.clientY >= window.innerHeight - 64) {
        if (hudSuppressed) return;
        if (hudShown) pokeHud(true);
        else if (!hotTimer) hotTimer = setTimeout(() => { hotTimer = 0; pokeHud(true); }, HOT_INTENT_MS);
      } else {
        hudSuppressed = false;
        clearTimeout(hotTimer);
        hotTimer = 0;
        if (hudShown && !hud.matches(':hover')) hideLater(1600);
      }
      return;
    }
    const vw = window.innerWidth, vh = window.innerHeight;
    const x = e.clientX, y = e.clientY;
    const inHot = y >= vh - HOT_ZONE;
    const inTopRight = vw - x <= CORNER_W && y <= CORNER_H;
    const inTopLeft = x <= CORNER_W && y <= CORNER_H;
    let outside = false;
    if (stage && (!hasMode || opts.getMode() === 'fixed')) {
      const r = stage.getBoundingClientRect();
      outside = x < r.left || x > r.right || y < r.top || y > r.bottom;
    }
    if (inHot || inTopRight || inTopLeft || outside) {
      if (hudSuppressed) return;
      if (hudShown) pokeHud();
      else if (!hotTimer) hotTimer = setTimeout(() => { hotTimer = 0; pokeHud(); }, HOT_INTENT_MS);
    } else {
      hudSuppressed = false;
      clearTimeout(hotTimer);
      hotTimer = 0;
    }
  }

  function onPointerDownAny() { wakeCursor(); }
  function onMouseLeave() { if (!chromePinned()) setHud(false); }

  function syncFullscreenUi() {
    const full = isFull();
    document.documentElement.classList.toggle('fk-fullscreen', full);
    const btn = hud.querySelector('[data-act="full"]');
    if (btn) {
      const labelKey = full ? 'hud.exitFullscreen' : 'hud.fullscreen';
      const label = t(labelKey, undefined, activeLanguage);
      btn.setAttribute('aria-pressed', full ? 'true' : 'false');
      btn.setAttribute('aria-label', label);
      btn.setAttribute('title', full ? label : `${label} (F)`);
      const oldIcon = btn.querySelector('svg');
      if (oldIcon) oldIcon.outerHTML = full ? IC.exitFull : IC.full;
      const lbl = btn.querySelector('.dc-lbl');
      if (lbl) {
        lbl.setAttribute('data-i18n', labelKey);
        lbl.textContent = label;
      }
    }
    scheduleLayout();
  }

  function onFullscreenChange() {
    const full = isFull();
    syncFullscreenUi();
    setHud(false);
    if (full) {
      hidePagePill();
      showToast(t('hud.fullscreenHint', undefined, activeLanguage), 2200);
    }
  }

  function onKeyDown(e) {
    if (suspended) return;
    const k = e.key;
    const tgt = e.target;
    const editable = tgt && tgt.closest && tgt.closest('input, textarea, select, [contenteditable]');

    if (k === 'Escape') {
      if (isShortcutsOpen()) { e.preventDefault(); closeShortcuts(); return; }
      if (isLocalePickerOpen()) { e.preventDefault(); closeLocalePicker(); return; }
      if (editable) { if (tgt.blur) tgt.blur(); return; }
      if (overviewEl) { e.preventDefault(); closeOverview(); return; }
      return;
    }
    if (isShortcutsOpen()) {
      if (k === '?') { e.preventDefault(); closeShortcuts(); }
      return;
    }
    if (e.isComposing || e.keyCode === 229 || editable) return;
    const rtl = isRtlLocale(activeLanguage) || document.documentElement.dir === 'rtl';
    if (overviewEl) {
      if (k === 'o' || k === 'O') { e.preventDefault(); closeOverview(); return; }
      const cols = getOverviewColumns(overviewEl.querySelector('.fk-ov-grid'));
      if (k === 'ArrowRight') { e.preventDefault(); moveOverviewFocus(rtl ? -1 : 1); }
      else if (k === 'ArrowLeft') { e.preventDefault(); moveOverviewFocus(rtl ? 1 : -1); }
      else if (k === 'ArrowDown') { e.preventDefault(); moveOverviewFocus(cols); }
      else if (k === 'ArrowUp') { e.preventDefault(); moveOverviewFocus(-cols); }
      return;
    }
    if (k === '?' || (e.shiftKey && k === '/')) {
      if (!e.repeat) { e.preventDefault(); setHud(false); openShortcuts({ showMode: hasMode }); }
      return;
    }
    if (e.repeat && 'fFmMoOeEaAhH'.includes(k)) return;
    if (k === 'f' || k === 'F') { e.preventDefault(); pokeHud(); toggleFull(); return; }
    if (k === 'm' || k === 'M') { if (hasLowPower) { e.preventDefault(); pokeHud(); opts.setLowPower(!opts.getLowPower()); update(); } return; }
    if (k === 'o' || k === 'O') { e.preventDefault(); openOverview(); return; }
    if (k === 'e' || k === 'E') { e.preventDefault(); closeLocalePicker(); setHud(false); onEdit(); return; }
    if (k === 'h' || k === 'H') {
      e.preventDefault();
      if (hudShown) { clearTimeout(hudTimer); setHud(false); } else pokeHud(true);
      return;
    }
    if (k === 'a' || k === 'A') { if (hasMode) { e.preventDefault(); toggleFitMode(); } return; }
    const inChrome = tgt && tgt.closest && tgt.closest('.dc-hud, .fk-mode-bar, .fk-top-tools, .dc-locale-popover, .fk-export-root, .fkm-switch, .dc-sheet, .fk-overview');
    if (inChrome) return;
    const goNext = () => { goTo(clamp(getIndex() + 1, 0, total - 1)); update(); flashPage(); };
    const goPrev = () => { goTo(clamp(getIndex() - 1, 0, total - 1)); update(); flashPage(); };
    if (k === 'ArrowRight') { e.preventDefault(); rtl ? goPrev() : goNext(); }
    else if (k === 'ArrowLeft') { e.preventDefault(); rtl ? goNext() : goPrev(); }
    else if (k === 'ArrowDown' || k === 'PageDown' || (k === ' ' && !e.shiftKey)) { e.preventDefault(); goNext(); }
    else if (k === 'ArrowUp' || k === 'PageUp' || (k === ' ' && e.shiftKey) || k === 'Backspace') { e.preventDefault(); goPrev(); }
    else if (k === 'Home') { e.preventDefault(); goTo(0); update(); flashPage(); }
    else if (k === 'End') { e.preventDefault(); goTo(total - 1); update(); flashPage(); }
  }

  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('pointerdown', onPointerDownAny, { passive: true });
  window.addEventListener('mouseleave', onMouseLeave);
  document.addEventListener('fullscreenchange', onFullscreenChange);
  window.addEventListener('keydown', onKeyDown);

  hud.addEventListener('focusin', () => { clearTimeout(hudTimer); setHud(true); });
  hud.addEventListener('pointerenter', () => { clearTimeout(hudTimer); });
  hud.addEventListener('pointerleave', () => { if (canHover()) hideLater(HUD_LEAVE_MS); });
  hud.addEventListener('focusout', () => { if (canHover()) hideLater(HUD_HOLD_MS); });
  modeBar.addEventListener('focusin', () => { clearTimeout(hudTimer); setHud(true); });
  modeBar.addEventListener('focusout', (e) => { if (!modeBar.contains(e.relatedTarget) && canHover()) hideLater(HUD_HOLD_MS); });
  topTools.addEventListener('focusin', () => { clearTimeout(hudTimer); setHud(true); });
  topTools.addEventListener('focusout', (e) => {
    if (topTools.contains(e.relatedTarget) || isLocalePickerOpen()) return;
    if (canHover()) hideLater(HUD_HOLD_MS);
  });

  const onThemeEvent = () => updateThemeButton();
  const onSystemLangChange = () => {
    if (getUiLanguagePref() !== 'auto') return;
    const next = resolveLocaleLanguage();
    activeLanguage = next;
    setUiLanguage(next);
    applyHudLanguage(next);
    window.dispatchEvent(new CustomEvent('deck-ui-language', { detail: { language: next, pref: 'auto' } }));
  };
  window.addEventListener('deck-chrome-theme', onThemeEvent);
  window.addEventListener('languagechange', onSystemLangChange);

  setUiLanguage(activeLanguage);
  applyHudLanguage(activeLanguage);
  requestAnimationFrame(() => {
    const sw = tagSwitchButtons();
    if (sw) applyUiLanguage(sw, activeLanguage);
  });
  update();
  applyLayout();
  if (document.fonts && document.fonts.ready && typeof document.fonts.ready.then === 'function') {
    document.fonts.ready.then(scheduleLayout).catch(() => {});
  }
  wakeCursor();

  function hideChrome() {
    clearTimeout(hudTimer);
    clearTimeout(hotTimer);
    hudSuppressed = true;
    setHud(false);
  }
  function showChrome() {
    if (suspended) return;
    hudSuppressed = false;
    const sw = tagSwitchButtons();
    if (sw) applyUiLanguage(sw, activeLanguage);
    pokeHud(true);
  }
  function setSuspended(next) {
    const wasSuspended = suspended;
    suspended = Boolean(next);
    if (suspended) {
      clearTimeout(hudTimer);
      clearTimeout(hotTimer);
      hotTimer = 0;
      hidePagePill();
      closeLocalePicker();
      closeOverview();
      setHud(false);
    } else if (wasSuspended) {
      modeBar.classList.add('is-returning');
      void modeBar.offsetWidth;
      requestAnimationFrame(() => modeBar.classList.remove('is-returning'));
    }
  }

  return {
    el: hud,
    modeBar,
    topTools,
    moreWrap: topTools,
    update,
    flashPage,
    relayout: applyLayout,
    setTotal: (next) => {
      total = Math.max(1, Number(next) || slides.length || 1);
      update();
    },
    setSuspended,
    getLanguage: () => activeLanguage,
    setLanguage: (id) => {
      if (id === 'auto') {
        activeLanguage = resolveLocaleLanguage();
      } else {
        activeLanguage = normalizeLocaleTag(id);
      }
      setUiLanguage(activeLanguage);
      applyHudLanguage(activeLanguage);
      window.dispatchEvent(new CustomEvent('deck-ui-language', { detail: { language: activeLanguage, pref: getUiLanguagePref() } }));
    },
    hide: hideChrome,
    show: showChrome,
    destroy: () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDownAny);
      window.removeEventListener('mouseleave', onMouseLeave);
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', applyLayout);
      window.removeEventListener('deck-chrome-theme', onThemeEvent);
      window.removeEventListener('languagechange', onSystemLangChange);
      if (layoutRaf) { cancelAnimationFrame(layoutRaf); layoutRaf = 0; }
      clearTimeout(hudTimer);
      clearTimeout(hotTimer);
      clearTimeout(pagePillTimer);
      clearTimeout(cursorIdleTimer);
      clearTimeout(overviewCloseTimer);
      closeLocalePicker();
      localePicker.destroy();
      modeBar.remove();
      topTools.remove();
      hud.remove();
      if (pagePillEl) { pagePillEl.remove(); pagePillEl = null; }
      if (overviewEl) { overviewEl.remove(); overviewEl = null; document.documentElement.classList.remove('fk-overview-open'); }
      document.documentElement.classList.remove('fk-fullscreen', 'fk-hud-open');
    },
  };
}
