import { showToast } from './deck-chrome.js';
import { applyUiLanguage, getUiLanguage, t } from './ui-i18n.js';
import './locale-data.pdf.js';
import { formatList, formatNumber } from './formatters.js';
import { pageId, parsePageSelection } from './page-range.mjs';
import { isDeckExportBlocked } from './export-guard.js';

export { isDeckExportBlocked };

const PDF_MIME = 'application/pdf';

function pageTitle(slide, index) {
  const raw = (slide && slide.dataset && slide.dataset.title)
    || (slide && slide.querySelector && slide.querySelector('h1, h2, h3, .t, .title'))
    || ('Slide ' + (index + 1));
  const text = raw && raw.textContent != null ? raw.textContent : raw;
  return String(text || ('Slide ' + (index + 1))).replace(/\s+/g, ' ').trim();
}

function normalizePages(pages, total) {
  return [...new Set((Array.isArray(pages) ? pages : []).map(Number))]
    .filter((n) => Number.isInteger(n) && n >= 1 && n <= total)
    .sort((a, b) => a - b);
}

function slideRecords(slides) {
  const used = new Set();
  return slides.map((slide, index) => {
    const supplied = slide.dataset && slide.dataset.pageId ? String(slide.dataset.pageId).trim() : '';
    let id = supplied || pageId(index + 1);
    if (used.has(id)) id = pageId(index + 1);
    while (used.has(id)) id = pageId(index + 1) + '-' + (used.size + 1);
    used.add(id);
    return { id, index, number: index + 1, title: pageTitle(slide, index) };
  });
}

function fileBase(title, count) {
  const clean = String(title || 'presentation')
    .replace(/\.pdf$/i, '')
    .replace(/[\\/:*?"<>|]+/g, '-')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 74) || 'presentation';
  return clean + '-' + count + 'p';
}

function isMobileShareCandidate() {
  const ua = navigator.userAgent || '';
  return /HarmonyOS|OpenHarmony|Android|iPhone|iPad|iPod|Mobile/i.test(ua);
}

let cleanupState = null;

export function cleanupPdfExport() {
  const root = document.getElementById('fk-pdf-export-root');
  if (root) root.remove();
  document.documentElement.classList.remove('fk-pdf-exporting');
  if (cleanupState) {
    if (cleanupState.oldTitle != null) document.title = cleanupState.oldTitle;
    cleanupState = null;
  }
}

function scopeCloneIds(clone, prefix) {
  const svgElements = [...clone.querySelectorAll('svg [id]')];
  const idMap = new Map();
  svgElements.forEach((node, idx) => {
    const oldId = node.getAttribute('id');
    if (!oldId) return;
    const nextId = idMap.get(oldId) || `${prefix}-${idx}`;
    idMap.set(oldId, nextId);
    node.setAttribute('id', nextId);
  });
  if (idMap.size) {
    const rewriteRefs = (str) => str.replace(/url\(#([^)\s]+)\)/g, (m, ref) => (idMap.has(ref) ? `url(#${idMap.get(ref)})` : m));
    clone.querySelectorAll('*').forEach((node) => {
      for (const attr of [...node.attributes]) {
        const val = attr.value || '';
        if (val.includes('url(#')) {
          const next = rewriteRefs(val);
          if (next !== val) node.setAttribute(attr.name, next);
        }
        if ((attr.name === 'href' || attr.name === 'xlink:href') && val.startsWith('#')) {
          const ref = val.slice(1);
          if (idMap.has(ref)) node.setAttribute(attr.name, '#' + idMap.get(ref));
        }
      }
      if (node.tagName && node.tagName.toLowerCase() === 'style' && node.textContent && node.textContent.includes('url(#')) {
        node.textContent = rewriteRefs(node.textContent);
      }
    });
  }
  clone.querySelectorAll('[id]').forEach((node) => {
    if (!node.closest('svg')) node.removeAttribute('id');
  });
}

export function preparePdfExport({
  slides = [],
  pageIds = [],
  pages = [],
  beforePrepare = null,
  title = 'Deck PDF',
} = {}) {
  cleanupPdfExport();
  const records = slideRecords(slides);
  const byId = new Map(records.map((record) => [record.id, record]));
  let picked = [];
  if (Array.isArray(pageIds) && pageIds.length) {
    const seen = new Set();
    picked = pageIds
      .map((id) => byId.get(String(id)))
      .filter((record) => record && !seen.has(record.id) && seen.add(record.id))
      .sort((a, b) => a.index - b.index);
  } else {
    picked = normalizePages(pages, slides.length).map((page) => records[page - 1]).filter(Boolean);
  }
  if (!picked.length) throw new Error('No valid pages selected');
  if (typeof beforePrepare === 'function') beforePrepare();

  cleanupState = { oldTitle: document.title };
  if (title) document.title = String(title);

  const root = document.createElement('div');
  root.id = 'fk-pdf-export-root';
  root.dataset.mode = 'reading';
  root.dataset.title = String(title || 'Deck PDF');

  picked.forEach((record) => {
    const page = record.number;
    const source = slides[record.index];
    if (!source) return;

    const sheet = document.createElement('section');
    sheet.className = 'fk-pdf-sheet reading';
    sheet.dataset.page = String(page);
    sheet.dataset.pageId = record.id;

    const fit = document.createElement('div');
    fit.className = 'fk-pdf-fit';
    const canvas = document.createElement('div');
    canvas.className = 'fk-pdf-canvas';

    const clone = source.cloneNode(true);
    clone.removeAttribute('id');
    clone.classList.remove('is-current', 'is-active', 'is-leaving');
    scopeCloneIds(clone, 'pdf-' + record.id);
    clone.querySelectorAll('button, a, input, select, textarea, [tabindex]').forEach((node) => {
      node.setAttribute('tabindex', '-1');
    });
    clone.setAttribute('aria-hidden', 'true');

    canvas.appendChild(clone);
    fit.appendChild(canvas);
    sheet.appendChild(fit);
    root.appendChild(sheet);
  });

  document.body.appendChild(root);
  document.documentElement.classList.add('fk-pdf-exporting');
  return {
    mode: 'reading',
    pages: picked.map((record) => record.number),
    pageIds: picked.map((record) => record.id),
    count: picked.length,
    root,
  };
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 15000);
}

const ICON_DOWNLOAD =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<path d="M12 3v12"/><path d="m7.5 10.5 4.5 4.5 4.5-4.5"/><path d="M5 20h14"/></svg>';
const ICON_CHECK =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<path d="m5 12 4.2 4.2L19 6.5"/></svg>';
const ICON_INFO =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 7.5h.01"/></svg>';

function formatPageRangeResult(parsed, total, lang) {
  if (!parsed.ok) {
    const keyMap = {
      'empty-deck': 'pageRange.emptyDeck',
      'invalid-character': 'pageRange.invalidChar',
      'invalid-token': 'pageRange.invalidToken',
      'invalid-range': 'pageRange.invalidRange',
      'empty-range': 'pageRange.emptyRange',
      'reversed-range': 'pageRange.reversedRange',
      'out-of-range': 'pageRange.outOfRange',
    };
    const key = keyMap[parsed.code] || 'pageRange.invalidToken';
    return t(key, { max: total, ...(parsed.params || {}) }, lang);
  }
  const formattedNums = parsed.pageNumbers.map((n) => formatNumber(n, lang));
  const list = parsed.pageNumbers.length > 10
    ? `${parsed.pageNumbers.slice(0, 8).map((n) => formatNumber(n, lang)).join(', ')} … ${formatNumber(parsed.pageNumbers[parsed.pageNumbers.length - 1], lang)}`
    : formatList(formattedNums, lang, { style: 'narrow', type: 'unit' });
  return t('pageRange.summary', { count: parsed.count, total, list }, lang);
}

export function initDeckPdfExport({
  slides = [],
  getIndex = () => 0,
  beforePrepare = null,
  title = document.title || 'Deck PDF',
  endpoint = '/api/export/pdf',
  getHtml = null,
} = {}) {
  if (!slides.length || isDeckExportBlocked(window)) return null;

  const currentRecords = () => slideRecords(slides);
  const currentSuppliedIds = () => currentRecords().map((record) => record.id);
  const currentPage = () => Math.max(1, Math.min(slides.length, Number(getIndex()) + 1 || 1));
  let scopeMode = 'all';
  let expanded = false;
  let chromeVisible = false;
  let busy = false;
  let modalMode = false;
  let backendState = /^https?:$/.test(location.protocol) ? 'checking' : 'unavailable';
  let probePromise = null;
  let toolsEl = null;
  let toolsObserver = null;
  let toolsWatchFrame = 0;
  let toolsWatchStart = 0;

  const root = document.createElement('div');
  root.className = 'fk-export-root';
  root.setAttribute('inert', '');
  root.innerHTML =
    '<button type="button" class="fk-export-fab" aria-haspopup="dialog" aria-expanded="false" data-i18n-attr="aria-label:pdf.exportBtn;title:pdf.exportBtn">' +
      ICON_DOWNLOAD +
      '<span class="fk-export-fab-label" data-i18n="pdf.exportBtn"></span>' +
    '</button>' +
    '<div class="fk-export-scrim" aria-hidden="true"></div>' +
    '<div class="fk-export-panel" role="dialog" aria-modal="true" aria-hidden="true" inert data-i18n-attr="aria-label:pdf.exportBtn">' +
      '<div class="fk-export-head">' +
        '<div class="fk-export-heading">' +
          '<div><b data-i18n="pdf.exportBtn"></b><span data-i18n="pdf.subtitle"></span></div>' +
        '</div>' +
        '<button type="button" class="fk-export-x" data-i18n-attr="aria-label:common.close;title:common.close">×</button>' +
      '</div>' +
      '<div class="fk-export-body">' +
        '<div class="fk-export-edit-badge" hidden>' + ICON_INFO + '<span data-i18n="pdf.editBadge"></span></div>' +
        '<div class="fk-export-scope-head"><span data-i18n="pdf.scopeLabel"></span><small id="fkExportScopeHint"></small></div>' +
        '<div class="fk-export-segmented" role="radiogroup" data-i18n-attr="aria-label:pdf.scopeLabel">' +
          '<button type="button" role="radio" data-scope-mode="all" aria-checked="true" tabindex="0"><span class="fk-scope-check">' + ICON_CHECK + '</span><span data-i18n="pdf.scopeAll"></span></button>' +
          '<button type="button" role="radio" data-scope-mode="current" aria-checked="false" tabindex="-1"><span class="fk-scope-check">' + ICON_CHECK + '</span><span data-i18n="pdf.scopeCurrent"></span></button>' +
          '<button type="button" role="radio" data-scope-mode="custom" aria-checked="false" tabindex="-1"><span class="fk-scope-check">' + ICON_CHECK + '</span><span data-i18n="pdf.scopeCustom"></span></button>' +
        '</div>' +
        '<label class="fk-export-field" for="fkExportRange" hidden>' +
          '<span class="fk-export-field-label" data-i18n="pdf.customLabel"></span>' +
          '<input class="fk-export-range" id="fkExportRange" type="text" inputmode="text" autocomplete="off" spellcheck="false" data-i18n-attr="placeholder:pdf.rangePlaceholder" aria-describedby="fkExportFeedback">' +
        '</label>' +
        '<p class="fk-export-feedback" id="fkExportFeedback" role="status" aria-live="polite"></p>' +
      '</div>' +
      '<div class="fk-export-foot">' +
        '<div class="fk-export-note" id="fkExportNote">' + ICON_INFO + '<span></span></div>' +
        '<div class="fk-export-actions">' +
          '<button type="button" class="fk-export-cancel" data-i18n="common.cancel"></button>' +
          '<button type="button" class="fk-export-go" disabled>' +
            '<span class="fk-export-spinner" aria-hidden="true"></span>' +
            ICON_DOWNLOAD +
            '<span class="fk-export-go-label" data-i18n="pdf.exportBtn"></span>' +
          '</button>' +
        '</div>' +
      '</div>' +
    '</div>';
  document.body.appendChild(root);

  const fab = root.querySelector('.fk-export-fab');
  const scrim = root.querySelector('.fk-export-scrim');
  const panel = root.querySelector('.fk-export-panel');
  const closeX = root.querySelector('.fk-export-x');
  const editBadge = root.querySelector('.fk-export-edit-badge');
  const cancelBtn = root.querySelector('.fk-export-cancel');
  const goBtn = root.querySelector('.fk-export-go');
  const goLabel = root.querySelector('.fk-export-go-label');
  const rangeEl = root.querySelector('#fkExportRange');
  const fieldEl = root.querySelector('.fk-export-field');
  const feedbackEl = root.querySelector('#fkExportFeedback');
  const noteEl = root.querySelector('#fkExportNote');
  const noteCopy = noteEl.querySelector('span');
  const segmented = root.querySelector('.fk-export-segmented');
  const scopeButtons = [...segmented.querySelectorAll('[data-scope-mode]')];
  const scopeHint = root.querySelector('#fkExportScopeHint');

  function updateNote() {
    const lang = getUiLanguage();
    let key = 'pdf.noteFallbackDownload';
    let warn = false;
    if (backendState === 'checking') {
      key = 'pdf.noteChecking';
    } else if (backendState === 'unavailable') {
      key = 'pdf.noteUnavailable';
      warn = true;
    } else if (typeof window.showSaveFilePicker === 'function') {
      key = 'pdf.noteSavePicker';
    } else if (isMobileShareCandidate()) {
      key = 'pdf.noteMobileShare';
      warn = true;
    } else {
      key = 'pdf.noteFallbackDownload';
      warn = true;
    }
    noteCopy.textContent = t(key, undefined, lang);
    noteEl.classList.toggle('is-warn', warn);
  }

  function parseScopeSelection() {
    const value = scopeMode === 'all'
      ? ''
      : (scopeMode === 'current' ? String(currentPage()) : rangeEl.value);
    return parsePageSelection(value, slides.length, { pageIds: currentSuppliedIds() });
  }

  function updateRange() {
    const lang = getUiLanguage();
    const parsed = parseScopeSelection();
    const page = currentPage();
    scopeButtons.forEach((button) => {
      const active = button.dataset.scopeMode === scopeMode;
      button.setAttribute('aria-checked', active ? 'true' : 'false');
      button.tabIndex = active ? 0 : -1;
    });
    if (scopeMode === 'all') {
      scopeHint.textContent = t('pdf.scopeAllHint', { count: slides.length }, lang);
    } else if (scopeMode === 'current') {
      scopeHint.textContent = t('pdf.scopeCurrentHint', { page: String(page).padStart(2, '0') }, lang);
    } else {
      scopeHint.textContent = t('pdf.scopeCustomHint', undefined, lang);
    }
    fieldEl.hidden = scopeMode !== 'custom';
    feedbackEl.textContent = formatPageRangeResult(parsed, slides.length, lang);
    feedbackEl.classList.toggle('is-error', !parsed.ok);
    fieldEl.classList.toggle('is-invalid', !parsed.ok);
    rangeEl.setAttribute('aria-invalid', parsed.ok ? 'false' : 'true');
    goBtn.disabled = busy || !parsed.ok;
    if (busy) goLabel.textContent = t('pdf.generating', undefined, lang);
    else if (parsed.ok) goLabel.textContent = t('pdf.exportCount', { count: parsed.count }, lang);
    else goLabel.textContent = t('pdf.exportBtn', undefined, lang);
    return parsed;
  }

  function applyPdfLanguage() {
    applyUiLanguage(root, getUiLanguage());
    updateRange();
    updateNote();
    if (!modalMode) syncTopRightLayout();
  }

  function setBusy(next) {
    busy = Boolean(next);
    goBtn.classList.toggle('is-busy', busy);
    goBtn.setAttribute('aria-busy', busy ? 'true' : 'false');
    updateRange();
  }

  function setScopeMode(mode, focusInput = false) {
    if (!['all', 'current', 'custom'].includes(mode)) return;
    scopeMode = mode;
    updateRange();
    if (focusInput && scopeMode === 'custom') {
      requestAnimationFrame(() => {
        rangeEl.focus({ preventScroll: true });
        rangeEl.select();
      });
    }
  }

  function refreshVisibility() {
    const visible = chromeVisible || expanded;
    root.classList.toggle('is-open', visible);
    if (visible) root.removeAttribute('inert');
    else root.setAttribute('inert', '');
  }

  function syncTopRightLayout() {
    const rtl = document.documentElement.dir === 'rtl';
    if (modalMode) {
      const btn = document.querySelector('#deck-editor [data-act="pdf"]');
      root.style.insetInlineStart = '';
      root.style.left = '';
      root.style.right = '';
      if (btn) {
        const r = btn.getBoundingClientRect();
        root.style.top = Math.round(r.bottom + 8) + 'px';
        root.style.insetInlineEnd = Math.max(12, Math.round(rtl ? r.left : (window.innerWidth - r.right))) + 'px';
      } else {
        root.style.top = '68px';
        root.style.insetInlineEnd = '16px';
      }
      return;
    }
    const anchor = (toolsEl && toolsEl.isConnected)
      ? toolsEl
      : (document.querySelector('.fk-top-tools') || document.querySelector('.fk-more-wrap'));
    const anchorW = anchor ? Math.max(40, anchor.offsetWidth || 40) : 0;
    const endBase = anchor ? (16 + anchorW + 8) : 16;
    root.style.left = '';
    root.style.right = '';
    root.style.insetInlineStart = '';
    root.style.insetInlineEnd = Math.round(endBase) + 'px';
    root.style.top = '12px';
    const sw = document.querySelector('.fkm-switch');
    if (sw) {
      const fabW = root.offsetWidth || 110;
      sw.style.left = '';
      sw.style.right = '';
      sw.style.insetInlineStart = '';
      sw.style.insetInlineEnd = Math.round(endBase + fabW + 8) + 'px';
      sw.style.top = '12px';
    }
  }

  function watchSwitch() {
    const found = document.querySelector('.fk-top-tools') || document.querySelector('.fk-more-wrap');
    const sw = document.querySelector('.fkm-switch');
    if (found && (!toolsEl || !toolsEl.isConnected)) {
      toolsEl = found;
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(syncTopRightLayout).catch(() => {});
      if ('ResizeObserver' in window) {
        toolsObserver = new ResizeObserver(syncTopRightLayout);
        toolsObserver.observe(found);
        toolsObserver.observe(root);
      }
    }
    if (found) syncTopRightLayout();
    if (found && sw) return;
    if (performance.now() - toolsWatchStart < 3000) {
      toolsWatchFrame = requestAnimationFrame(watchSwitch);
    }
  }

  function focusableItems() {
    return [...panel.querySelectorAll('button:not([disabled]), input:not([disabled]), [href], [tabindex]:not([tabindex="-1"])')]
      .filter((el) => el.getClientRects().length > 0);
  }

  function openPanel() {
    if (expanded) return;
    expanded = true;
    modalMode = document.documentElement.classList.contains('fk-editing');
    root.classList.toggle('is-editor-anchor', modalMode);
    if (editBadge) editBadge.hidden = !modalMode;
    syncTopRightLayout();
    panel.removeAttribute('inert');
    panel.removeAttribute('aria-hidden');
    root.classList.add('is-expanded');
    fab.setAttribute('aria-expanded', 'true');
    document.documentElement.classList.add('fk-export-open');
    refreshVisibility();
    applyPdfLanguage();
    requestAnimationFrame(() => {
      if (scopeMode === 'custom') {
        rangeEl.focus({ preventScroll: true });
        rangeEl.select();
      } else {
        const active = scopeButtons.find((button) => button.dataset.scopeMode === scopeMode);
        if (active) active.focus({ preventScroll: true });
      }
    });
  }

  function closePanel(returnFocus = false) {
    if (!expanded) return;
    expanded = false;
    const wasModal = modalMode;
    modalMode = false;
    root.classList.remove('is-expanded', 'is-editor-anchor');
    if (editBadge) editBadge.hidden = true;
    panel.setAttribute('inert', '');
    panel.setAttribute('aria-hidden', 'true');
    fab.setAttribute('aria-expanded', 'false');
    document.documentElement.classList.remove('fk-export-open');
    syncTopRightLayout();
    refreshVisibility();
    if (!wasModal && returnFocus && root.classList.contains('is-open')) {
      fab.focus({ preventScroll: true });
    }
  }

  function onKeyCapture(event) {
    if (!expanded) return;
    const key = event.key;
    if (key === 'Escape') {
      event.preventDefault();
      event.stopImmediatePropagation();
      closePanel(true);
      return;
    }
    if (key === 'Tab') {
      const items = focusableItems();
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && (document.activeElement === first || !panel.contains(document.activeElement))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
      return;
    }
    const target = event.target;
    if (target && target.closest && target.closest('input, textarea, [contenteditable]')) return;
    if (key === 'h' || key === 'H') return;
    const shortcuts = ['?', 'o', 'O', 'm', 'M', 'f', 'F', 'e', 'E', 'a', 'A'];
    if (shortcuts.includes(key)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      return;
    }
    const navigation = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '];
    if (!navigation.includes(key)) return;
    if (target && target.closest && target.closest('select, button, a')) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }

  function onWheelCapture(event) {
    if (!expanded) return;
    if (root.contains(event.target)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }

  function onPointerDownCapture(event) {
    if (!expanded) return;
    if (panel.contains(event.target) || fab.contains(event.target)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    closePanel(false);
  }

  function printSelected(selection) {
    const pageIds = selection.pageIds.slice();
    const base = fileBase(title, pageIds.length);
    closePanel(false);
    preparePdfExport({ slides, pageIds, beforePrepare, title: base });
    const cleanup = () => cleanupPdfExport();
    window.addEventListener('afterprint', cleanup, { once: true });
    requestAnimationFrame(() => requestAnimationFrame(() => {
      try {
        window.print();
      } catch (error) {
        cleanupPdfExport();
        showToast(error && error.message ? error.message : t('pdf.printFailed'));
      }
    }));
  }

  async function generatePdf(selection) {
    const pageIds = selection.pageIds.slice();
    const html = typeof getHtml === 'function' ? getHtml() : '';
    const payload = {
      mode: 'reading',
      pageIds,
      title: fileBase(title, pageIds.length),
    };
    if (typeof html === 'string' && html) payload.html = html;
    let response;
    try {
      response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload),
      });
    } catch (error) {
      throw new Error(t('pdf.errConnect'));
    }
    if ([404, 405, 501].includes(response.status)) {
      throw new Error(t('pdf.errNoService'));
    }
    if (!response.ok) {
      let message = t('pdf.errFailed');
      try {
        const data = await response.json();
        if (data && data.error) message = data.error;
      } catch (e) {}
      throw new Error(message);
    }
    const type = response.headers.get('content-type') || '';
    if (!type.includes(PDF_MIME)) throw new Error(t('pdf.errNotPdf'));
    return response.blob();
  }

  async function exportSelected() {
    if (busy) return;
    const parsed = updateRange();
    if (!parsed.ok) return;
    const selection = { pageIds: parsed.pageIds.slice(), count: parsed.count };
    if (!selection.pageIds.length) return;

    setBusy(true);
    try {
      if (backendState === 'unavailable') {
        showToast(t('pdf.toastPrintFallback'), 2800);
        printSelected(selection);
        return;
      }
      if (backendState === 'checking' && probePromise) await probePromise;
      if (backendState === 'unavailable') {
        showToast(t('pdf.toastPrintFallback'), 2800);
        printSelected(selection);
        return;
      }
      if (typeof window.showSaveFilePicker === 'function') {
        const filename = fileBase(title, selection.count) + '.pdf';
        let handle;
        try {
          handle = await window.showSaveFilePicker({
            suggestedName: filename,
            types: [{ description: 'PDF', accept: { 'application/pdf': ['.pdf'] } }],
            excludeAcceptAllOption: true,
          });
        } catch (error) {
          if (error && error.name === 'AbortError') return;
          showToast(t('pdf.errPickerOpen'));
          return;
        }
        try {
          const blob = await generatePdf(selection);
          const writable = await handle.createWritable();
          await writable.write(blob);
          await writable.close();
          closePanel(false);
          showToast(t('pdf.toastSaved'));
        } catch (error) {
          if (handle && typeof handle.remove === 'function') {
            try { await handle.remove(); } catch (e) {}
          }
          throw error;
        }
        return;
      }

      const filename = fileBase(title, selection.count) + '.pdf';
      showToast(t(isMobileShareCandidate() ? 'pdf.toastMobileFallback' : 'pdf.toastDownloadFallback'), 2800);
      const blob = await generatePdf(selection);
      const file = typeof File === 'function' ? new File([blob], filename, { type: PDF_MIME }) : null;
      const canShare = isMobileShareCandidate() && file && navigator.share
        && typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] });
      if (canShare) {
        try {
          await navigator.share({ files: [file], title });
          closePanel(false);
          showToast(t('pdf.toastShared'));
          return;
        } catch (error) {
          if (error && error.name === 'AbortError') return;
        }
      }
      downloadBlob(blob, filename);
      closePanel(false);
      showToast(t('pdf.toastDownloaded'));
    } catch (error) {
      showToast(error && error.message ? error.message : t('pdf.errFailed'));
    } finally {
      setBusy(false);
    }
  }

  function probeBackend() {
    if (backendState === 'unavailable') {
      updateNote();
      return;
    }
    const probeUrl = endpoint + (endpoint.includes('?') ? '&' : '?') + 'probe=1';
    probePromise = fetch(probeUrl, { cache: 'no-store' })
      .then(async (response) => {
        let data = null;
        try { data = await response.json(); } catch (e) {}
        backendState = response.ok && data && data.ok && data.pdf ? 'ready' : 'unavailable';
      })
      .catch(() => { backendState = 'unavailable'; })
      .finally(updateNote);
  }

  fab.addEventListener('click', () => {
    if (expanded) closePanel(true);
    else openPanel();
  });
  closeX.addEventListener('click', () => closePanel(true));
  scrim.addEventListener('click', () => closePanel(false));
  cancelBtn.addEventListener('click', () => closePanel(true));
  goBtn.addEventListener('click', exportSelected);
  scopeButtons.forEach((button) => {
    button.addEventListener('click', () => setScopeMode(button.dataset.scopeMode, true));
  });
  segmented.addEventListener('keydown', (event) => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return;
    event.preventDefault();
    const current = scopeButtons.findIndex((button) => button.dataset.scopeMode === scopeMode);
    const rtl = document.documentElement.dir === 'rtl';
    let direction = event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 1;
    if (rtl && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) direction = -direction;
    const next = scopeButtons[(Math.max(0, current) + direction + scopeButtons.length) % scopeButtons.length];
    setScopeMode(next.dataset.scopeMode, false);
    next.focus({ preventScroll: true });
  });
  rangeEl.addEventListener('input', updateRange);
  rangeEl.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      exportSelected();
    }
  });

  function onVisibility(event) {
    chromeVisible = Boolean(event.detail && event.detail.visible);
    if (chromeVisible && !modalMode) syncTopRightLayout();
    if (!chromeVisible && expanded && !modalMode) closePanel(false);
    refreshVisibility();
  }
  function onFullscreenChange() {
    if (document.fullscreenElement) closePanel(false);
  }

  window.addEventListener('keydown', onKeyCapture, true);
  window.addEventListener('wheel', onWheelCapture, { passive: false, capture: true });
  window.addEventListener('pointerdown', onPointerDownCapture, true);
  window.addEventListener('deck-chrome-visibility', onVisibility);
  window.addEventListener('deck-ui-language', applyPdfLanguage);
  window.addEventListener('resize', syncTopRightLayout);
  document.addEventListener('fullscreenchange', onFullscreenChange);

  toolsWatchStart = performance.now();
  watchSwitch();
  probeBackend();
  applyPdfLanguage();
  refreshVisibility();

  const api = {
    prepare: (options = {}) => preparePdfExport({
      slides,
      pageIds: Array.isArray(options.pageIds)
        ? options.pageIds
        : (Array.isArray(options.pages)
          ? options.pages.map(Number).filter(Number.isInteger).map(pageId)
          : currentSuppliedIds()),
      pages: options.pages || [],
      beforePrepare,
      title: options.title || title,
    }),
    cleanup: cleanupPdfExport,
    export: exportSelected,
    setTitle: (next) => {
      if (typeof next === 'string' && next.trim()) title = next.trim();
    },
    getSlideCount: () => slides.length,
    getPages: () => currentRecords().map((record) => ({
      id: record.id,
      number: record.number,
      title: record.title,
    })),
    parse: (value) => parsePageSelection(value, slides.length, { pageIds: currentSuppliedIds() }),
    open: openPanel,
    close: () => closePanel(false),
  };
  window.__deckPdfExport = api;
  return {
    el: root,
    update: updateRange,
    open: openPanel,
    close: () => closePanel(false),
    destroy: () => {
      cancelAnimationFrame(toolsWatchFrame);
      if (toolsObserver) toolsObserver.disconnect();
      window.removeEventListener('keydown', onKeyCapture, true);
      window.removeEventListener('wheel', onWheelCapture, { passive: false, capture: true });
      window.removeEventListener('pointerdown', onPointerDownCapture, true);
      window.removeEventListener('deck-chrome-visibility', onVisibility);
      window.removeEventListener('deck-ui-language', applyPdfLanguage);
      window.removeEventListener('resize', syncTopRightLayout);
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      cleanupPdfExport();
      root.remove();
      if (window.__deckPdfExport === api) window.__deckPdfExport = null;
    },
  };
}
