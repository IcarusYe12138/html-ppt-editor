// locale-picker.js — Shared M3 searchable + grouped 15-locale UI language popover (Browse HUD & Edit topbar).
import {
  LOCALE_META,
  getUiLanguage,
  getUiLanguagePref,
  setUiLanguagePref,
  t,
} from './ui-i18n.js';

const GROUPS = [
  { id: 'zh', labelKey: 'lang.group.zh' },
  { id: 'en', labelKey: 'lang.group.en' },
  { id: 'other', labelKey: 'lang.group.other' },
];

const CHECK_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 4.2 4.2L19 6.5"/></svg>';
const SEARCH_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>';

let activePicker = null;

export function closeLocalePicker() {
  if (activePicker) activePicker.close(false);
}

export function isLocalePickerOpen() {
  return Boolean(activePicker && activePicker.isOpen());
}

export function createLocalePicker({ onSelect, onClose = null } = {}) {
  let el = null;
  let triggerEl = null;
  let open = false;
  let query = '';
  let searchInput = null;
  let listEl = null;

  function ensureEl() {
    if (el) return el;
    el = document.createElement('div');
    el.className = 'dc-locale-popover';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'false');
    el.hidden = true;
    el.innerHTML =
      `<div class="dc-lp-head">` +
        `<div class="dc-lp-search">` +
          SEARCH_SVG +
          `<input type="search" data-lp-search autocomplete="off" spellcheck="false" />` +
        `</div>` +
      `</div>` +
      `<div class="dc-lp-list" data-lp-list role="menu"></div>`;
    searchInput = el.querySelector('[data-lp-search]');
    listEl = el.querySelector('[data-lp-list]');

    searchInput.addEventListener('input', () => {
      query = searchInput.value.trim().toLowerCase();
      renderList();
    });
    searchInput.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        const first = listEl.querySelector('button[role="menuitemradio"]:not([hidden])');
        if (first) first.focus();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        close(true);
      } else if (e.key === 'Enter') {
        const first = listEl.querySelector('button[role="menuitemradio"]:not([hidden])');
        if (first) {
          e.preventDefault();
          first.click();
        }
      }
    });

    el.addEventListener('click', (e) => {
      const uiBtn = e.target.closest('[data-lp-lang]');
      if (!uiBtn) return;
      const id = uiBtn.dataset.lpLang;
      const res = setUiLanguagePref(id);
      close(true);
      if (onSelect) onSelect(res.language, res.pref);
    });

    el.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        close(true);
        return;
      }
      const items = [...el.querySelectorAll('button[role="menuitemradio"]:not([hidden])')];
      if (!items.length) return;
      const idx = items.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        items[(idx + 1 + items.length) % items.length].focus();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (idx <= 0) searchInput.focus();
        else items[idx - 1].focus();
      } else if (e.key === 'Home') {
        e.preventDefault();
        items[0].focus();
      } else if (e.key === 'End') {
        e.preventDefault();
        items[items.length - 1].focus();
      }
    });

    document.body.appendChild(el);
    return el;
  }

  function renderList() {
    const lang = getUiLanguage();
    const pref = getUiLanguagePref();
    el.setAttribute('aria-label', t('lang.pickerTitle', undefined, lang));
    searchInput.placeholder = t('lang.searchPlaceholder', undefined, lang);
    searchInput.setAttribute('aria-label', t('lang.searchPlaceholder', undefined, lang));

    const match = (m) => {
      if (!query) return true;
      return m.nativeName.toLowerCase().includes(query)
        || m.englishName.toLowerCase().includes(query)
        || m.tag.toLowerCase().includes(query);
    };

    const parts = [];
    if (!query) {
      const checked = pref === 'auto' ? 'true' : 'false';
      parts.push(
        `<button type="button" class="dc-lp-item dc-lp-auto" role="menuitemradio" data-lp-lang="auto" aria-checked="${checked}">` +
          `<span class="dc-lp-name">${t('lang.auto', undefined, lang)}</span>` +
          `<span class="dc-lp-check" aria-hidden="true">${CHECK_SVG}</span>` +
        `</button>`,
      );
    }

    let totalMatches = 0;
    for (const grp of GROUPS) {
      const items = LOCALE_META.filter((m) => m.group === grp.id && match(m));
      if (!items.length) continue;
      totalMatches += items.length;
      parts.push(`<div class="dc-lp-group" role="presentation">${t(grp.labelKey, undefined, lang)}</div>`);
      for (const m of items) {
        const checked = pref === m.tag ? 'true' : 'false';
        parts.push(
          `<button type="button" class="dc-lp-item" role="menuitemradio" data-lp-lang="${m.tag}" aria-checked="${checked}" lang="${m.tag}" dir="${m.dir}">` +
            `<span class="dc-lp-name">${m.nativeName}</span>` +
            `<bdi class="dc-lp-tag">${m.tag}</bdi>` +
            `<span class="dc-lp-check" aria-hidden="true">${CHECK_SVG}</span>` +
          `</button>`,
        );
      }
    }

    if (!totalMatches && query) {
      parts.push(`<div class="dc-lp-empty">${t('lang.noResults', undefined, lang)}</div>`);
    }
    listEl.innerHTML = parts.join('');
  }

  function position() {
    if (!el || !triggerEl) return;
    const r = triggerEl.getBoundingClientRect();
    const isRtl = document.documentElement.dir === 'rtl';
    el.style.top = Math.min(window.innerHeight - 240, Math.round(r.bottom + 8)) + 'px';
    el.style.insetInlineStart = '';
    el.style.insetInlineEnd = '';
    const popW = el.offsetWidth || 300;
    if (isRtl) {
      const left = Math.max(12, Math.min(window.innerWidth - popW - 12, Math.round(r.left)));
      el.style.left = left + 'px';
      el.style.right = 'auto';
    } else {
      const right = Math.max(12, Math.min(window.innerWidth - popW - 12, Math.round(window.innerWidth - r.right)));
      el.style.right = right + 'px';
      el.style.left = 'auto';
    }
  }

  function onOutside(e) {
    if (!open) return;
    if (el && el.contains(e.target)) return;
    if (triggerEl && triggerEl.contains(e.target)) return;
    close(false);
  }

  function openFor(trigger) {
    if (activePicker && activePicker !== api) activePicker.close(false);
    ensureEl();
    triggerEl = trigger;
    query = '';
    searchInput.value = '';
    open = true;
    activePicker = api;
    renderList();
    el.hidden = false;
    position();
    if (triggerEl) triggerEl.setAttribute('aria-expanded', 'true');
    document.addEventListener('pointerdown', onOutside, true);
    window.addEventListener('resize', position);
    requestAnimationFrame(() => {
      if (open && searchInput) searchInput.focus({ preventScroll: true });
    });
  }

  function close(returnFocus = false) {
    if (!open) return;
    open = false;
    if (activePicker === api) activePicker = null;
    if (el) el.hidden = true;
    if (triggerEl) {
      triggerEl.setAttribute('aria-expanded', 'false');
      if (returnFocus && triggerEl.isConnected) triggerEl.focus({ preventScroll: true });
    }
    document.removeEventListener('pointerdown', onOutside, true);
    window.removeEventListener('resize', position);
    if (onClose) onClose();
  }

  function toggle(trigger) {
    if (open && triggerEl === trigger) close(true);
    else openFor(trigger);
  }

  const api = {
    open: openFor,
    close,
    toggle,
    isOpen: () => open,
    refresh: () => { if (open) renderList(); },
    destroy: () => {
      close(false);
      if (el) { el.remove(); el = null; }
      triggerEl = null;
      searchInput = null;
      listEl = null;
    },
  };
  return api;
}
