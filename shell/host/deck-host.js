// deck-host.js — 共享宿主运行时（HUD + 编辑模式 + session/草稿 + 语言/低功耗持久化 + 翻页/动效/快照）。
// 只依赖 ../simple/*，不静态 import deck-editor.js 或 02-design/*，保证只读构建零编辑器死代码。
import { initDeckHud } from '../simple/deck-hud.js';
import { createDeckBleed } from '../simple/deck-bleed.js';
import { showToast } from '../simple/deck-chrome.js';
import { isDeckExportBlocked } from '../simple/export-guard.js';
import {
  applyLocaleToDocument,
  applyUiLanguage,
  detectUiLanguage,
  getUiLanguagePref,
  resolveLocaleLanguage,
  setUiLanguagePref,
  t,
} from '../simple/ui-i18n.js';
import '../simple/locale-data.core.js';

export { detectUiLanguage, resolveLocaleLanguage };

const EXPORT_ICON =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<path d="M12 3v12"/><path d="m7.5 10.5 4.5 4.5 4.5-4.5"/><path d="M5 20h14"/></svg>';

const clamp = (n, a, b) => Math.max(a, Math.min(b, n));

function readSaved(key, fallback) {
  try {
    const v = localStorage.getItem(key);
    return v == null ? fallback : v;
  } catch (e) {
    return fallback;
  }
}

function writeSaved(key, val) {
  try { localStorage.setItem(key, val); } catch (e) {}
}

export function initDeckHost(options = {}) {
  const W = Number(options.width) || 960;
  const H = Number(options.height) || 540;
  const stage = options.stage || document.getElementById('fk-stage');
  const track = options.track || document.getElementById('fk-track');
  const slides = options.slides || (track ? [...track.children].filter((el) => el.classList.contains('slide')) : []);
  const deckTitle = options.deckTitle || document.title || 'Deck';
  const saveName = options.saveName || 'deck-edited.html';
  const layoutMode = options.layoutMode === 'flow' ? 'flow' : 'absolute';
  const enablePdfExport = options.enablePdfExport !== false;
  const readOnlyPdfMessage = options.readOnlyPdfMessage || '';
  const readOnlyEditMessage = options.readOnlyEditMessage || '';

  const storageKeys = {
    language: 'deck-ui-language',
    motion: 'htmlppt-motion',
    motionStyle: 'htmlppt-motion-style',
    session: 'htmlppt-session:' + location.pathname,
    draft: 'htmlppt-draft:' + location.pathname,
    ...(options.storageKeys || {}),
  };

  const hooks = {
    playMotion: null,
    stopMotion: null,
    resetInteractionState: null,
    afterRebuild: null,
    prepareStaticForExport: null,
    ...(options.hooks || {}),
  };

  const editorConfig = options.editor || {};
  const editorFactory = typeof editorConfig.factory === 'function' ? editorConfig.factory : null;
  const pdfExportFactory = typeof options.pdfExportFactory === 'function' ? options.pdfExportFactory : null;

  let i = 0;
  let deckLanguage = options.language || detectUiLanguage(storageKeys.language);
  let motionOn = readSaved(storageKeys.motion, '1') !== '0';
  let motionStyle = readSaved(storageKeys.motionStyle, 'slide');
  if (!['slide', 'push', 'fade', 'dissolve', 'curtain', 'morph', 'none'].includes(motionStyle)) motionStyle = 'push';
  let motionCleanup = null;
  let morphCleanup = null;
  let stepIndex = 0;
  let hud = null;
  let bleed = null;
  let pdf = null;
  let editing = false;
  let editor = null;
  let editorView = { zoom: 1, panX: 0, panY: 0 };
  let draftReady = false;
  let motionPreviewSeq = 0;
  let baseHtml = '';
  const baseVisualStyles = new WeakMap();
  const reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let reduce = reduceQuery.matches;

  const isFullscreen = () => Boolean(document.fullscreenElement);
  const motionEnabled = () => !editing && motionOn && !reduce;

  /* ---------- session + IndexedDB draft ---------- */
  function readSession() {
    try {
      const value = JSON.parse(sessionStorage.getItem(storageKeys.session) || 'null');
      return value && typeof value === 'object' ? value : null;
    } catch (error) {
      return null;
    }
  }

  function writeSession(value) {
    try { sessionStorage.setItem(storageKeys.session, JSON.stringify(value)); } catch (error) {}
  }

  let draftDbPromise = null;
  function draftDb() {
    if (draftDbPromise) return draftDbPromise;
    draftDbPromise = new Promise((resolve, reject) => {
      if (!('indexedDB' in window)) {
        reject(new Error('IndexedDB unavailable'));
        return;
      }
      const request = indexedDB.open('html-ppt-editor', 1);
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains('drafts')) {
          request.result.createObjectStore('drafts', { keyPath: 'key' });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error('IndexedDB failed'));
    });
    return draftDbPromise;
  }

  async function saveDraft(value) {
    try {
      const db = await draftDb();
      await new Promise((resolve, reject) => {
        const tx = db.transaction('drafts', 'readwrite');
        tx.objectStore('drafts').put({ key: storageKeys.draft, value, savedAt: Date.now() });
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch (error) {}
  }

  async function loadDraft() {
    try {
      const db = await draftDb();
      return await new Promise((resolve, reject) => {
        const request = db.transaction('drafts', 'readonly').objectStore('drafts').get(storageKeys.draft);
        request.onsuccess = () => resolve(request.result ? request.result.value : null);
        request.onerror = () => reject(request.error);
      });
    } catch (error) {
      return null;
    }
  }

  async function clearDraft() {
    try {
      const db = await draftDb();
      await new Promise((resolve, reject) => {
        const tx = db.transaction('drafts', 'readwrite');
        tx.objectStore('drafts').delete(storageKeys.draft);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch (error) {}
  }

  /* ---------- layout ---------- */
  function fit() {
    if (!stage) return;
    const de = document.getElementById('deck-editor');
    if (de && de.classList.contains('is-open')) {
      const slot = de.querySelector('.de-canvas-slot');
      if (slot) {
        const r = slot.getBoundingClientRect();
        const base = Math.min(r.width / W, r.height / H);
        const view = editorView || { zoom: 1, panX: 0, panY: 0 };
        const s = base * (Number(view.zoom) || 1);
        const cx = r.left + r.width / 2 + (Number(view.panX) || 0);
        const cy = r.top + r.height / 2 + (Number(view.panY) || 0);
        stage.style.transform = `translate3d(${cx - (W * s) / 2}px, ${cy - (H * s) / 2}px, 0) scale(${s})`;
        return;
      }
    }
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const s = Math.min(vw / W, vh / H);
    const stageLeft = (vw - W * s) / 2;
    const stageTop = (vh - H * s) / 2;
    stage.style.transform = `translate3d(${stageLeft}px, ${stageTop}px, 0) scale(${s})`;
    if (bleed) bleed.updateGeometry({ stageLeft, stageTop, scale: s });
  }

  /* ---------- motion + navigation ---------- */
  function stopMotion() {
    if (morphCleanup) {
      try { morphCleanup.cancel && morphCleanup.cancel(); } catch (e) {}
      morphCleanup = null;
    }
    if (motionCleanup) {
      try {
        if (typeof motionCleanup === 'function') motionCleanup();
        else if (motionCleanup.stop) motionCleanup.stop();
      } catch (e) {}
      motionCleanup = null;
    }
    if (hooks.stopMotion) {
      try { hooks.stopMotion(); } catch (e) {}
    }
  }

  function stepOrderForSlide(slide) {
    if (!slide) return [];
    const vals = new Set();
    slide.querySelectorAll('[data-step]').forEach((el) => {
      const n = Number(el.getAttribute('data-step'));
      if (Number.isFinite(n)) vals.add(n);
    });
    return [...vals].sort((a, b) => a - b);
  }

  function applyStepState(slide, revealedCount) {
    if (!slide) return;
    const order = stepOrderForSlide(slide);
    if (!order.length) {
      slide.removeAttribute('data-step-active');
      return;
    }
    const mode = String(slide.dataset.density || '').toLowerCase();
    const disableSteps = mode === 'dense' || mode === 'report' || editing || reduce || !motionOn;
    if (disableSteps) {
      slide.removeAttribute('data-step-active');
      slide.querySelectorAll('[data-step]').forEach((el) => {
        el.classList.remove('kb-step-pending');
        el.classList.add('is-step-shown');
      });
      return;
    }
    slide.setAttribute('data-step-active', '1');
    const cutoff = revealedCount > 0 ? order[Math.min(order.length - 1, revealedCount - 1)] : -Infinity;
    slide.querySelectorAll('[data-step]').forEach((el) => {
      const n = Number(el.getAttribute('data-step'));
      const shown = n <= cutoff;
      el.classList.toggle('is-step-shown', shown);
      el.classList.toggle('kb-step-pending', !shown);
    });
  }

  function revealAllSteps(slide) {
    if (!slide) return;
    slide.removeAttribute('data-step-active');
    slide.querySelectorAll('[data-step]').forEach((el) => {
      el.classList.remove('kb-step-pending');
      el.classList.add('is-step-shown');
    });
  }

  function runSlideMotion(slide, animate) {
    if (!hooks.playMotion || !slide) return null;
    return hooks.playMotion(slide, animate, { motionStyle, reduce, editing, lowPower: !motionOn });
  }

  function apply(idx, initial = false) {
    if (!slides.length) return;
    idx = clamp(Number(idx) || 0, 0, Math.max(0, slides.length - 1));
    if (!initial && idx === i) return;
    const prevIdx = i;
    const prevSlide = slides[prevIdx];
    stopMotion();
    i = idx;
    stepIndex = 0;
    const nextSlide = slides[i];
    const dir = idx > prevIdx ? 1 : -1;
    const activeTrans = String(nextSlide?.dataset.transition || motionStyle || 'push').toLowerCase();
    const isPush = activeTrans === 'push' || activeTrans === 'slide';
    const isDissolve = activeTrans === 'dissolve' || activeTrans === 'fade';
    const isCurtain = activeTrans === 'curtain';
    const isMorph = activeTrans === 'morph';
    const animate = !initial && motionEnabled() && activeTrans !== 'none';
    const crossfade = !initial && animate && isPush && bleed && bleed.shouldCrossfade(prevSlide, nextSlide);
    if (animate && isMorph && window.HTMLPPMotion && window.HTMLPPMotion.morphTransition) {
      morphCleanup = window.HTMLPPMotion.morphTransition(prevSlide, nextSlide, { duration: 460 });
    }
    if (track) {
      if (initial || crossfade || isDissolve || isCurtain || isMorph) {
        track.style.transition = 'none';
      } else {
        track.style.transition = animate && isPush
          ? 'transform 560ms cubic-bezier(.22,.8,.24,1)'
          : 'none';
      }
      track.style.transform = `translate3d(${-i * W}px,0,0)`;
      if (initial || crossfade || isDissolve || isCurtain || isMorph) {
        void track.offsetWidth;
        requestAnimationFrame(() => { track.style.transition = ''; });
      }
    }
    slides.forEach((slide, idx2) => slide.classList.toggle('is-current', idx2 === i));
    if (crossfade && nextSlide && nextSlide.animate) {
      nextSlide.animate(
        [{ opacity: 0, transform: `translate3d(${dir * 24}px,0,0)` }, { opacity: 1, transform: 'translate3d(0,0,0)' }],
        { duration: 300, easing: 'cubic-bezier(.2,0,0,1)' },
      );
    } else if (!initial && animate && isDissolve && nextSlide && nextSlide.animate) {
      nextSlide.animate(
        [{ opacity: 0, transform: `translate3d(${dir * 12}px,0,0)` }, { opacity: 1, transform: 'translate3d(0,0,0)' }],
        { duration: 360, easing: 'cubic-bezier(.2,0,0,1)' },
      );
    } else if (!initial && animate && isCurtain && nextSlide && nextSlide.animate) {
      const fromClip = dir >= 0 ? 'inset(0% 0% 0% 100%)' : 'inset(0% 100% 0% 0%)';
      nextSlide.animate(
        [{ clipPath: fromClip }, { clipPath: 'inset(0% 0% 0% 0%)' }],
        { duration: 480, easing: 'cubic-bezier(.2,0,0,1)' },
      );
    }
    applyStepState(nextSlide, 0);
    if (bleed) bleed.sync(nextSlide, { immediate: initial || !animate });
    if (hud) hud.update();
    if (animate) motionCleanup = runSlideMotion(nextSlide, true);
    else runSlideMotion(nextSlide, false);
    if (!initial && hud && hud.flashPage) hud.flashPage();
    if (editing) writeSession({ mode: 'edit', pageIndex: i });
  }

  function navigateWithSteps(nextIdx) {
    const target = clamp(Number(nextIdx) || 0, 0, Math.max(0, slides.length - 1));
    const slide = slides[i];
    const order = stepOrderForSlide(slide);
    const mode = String(slide?.dataset.density || '').toLowerCase();
    const allowSteps = !editing && motionOn && !reduce && mode !== 'dense' && mode !== 'report' && !document.documentElement.classList.contains('fk-overview-open');
    if (allowSteps && order.length) {
      if (target === i + 1 && stepIndex < order.length) {
        stepIndex += 1;
        applyStepState(slide, stepIndex);
        return;
      }
      if (target === i - 1 && stepIndex > 0) {
        stepIndex -= 1;
        applyStepState(slide, stepIndex);
        return;
      }
    }
    apply(target);
  }

  /* ---------- visual baseline ---------- */
  function snapshotBaseVisualStyles() {
    for (const slide of slides) {
      for (const el of [slide, ...slide.querySelectorAll('*')]) {
        baseVisualStyles.set(el, {
          opacity: el.style.opacity,
          transform: el.style.transform,
          transformOrigin: el.style.transformOrigin,
        });
      }
    }
  }

  function restoreBaseVisualStyles() {
    for (const slide of slides) {
      for (const el of [slide, ...slide.querySelectorAll('*')]) {
        const base = baseVisualStyles.get(el);
        if (!base) continue;
        if (base.opacity) el.style.opacity = base.opacity;
        else el.style.removeProperty('opacity');
        if (base.transform) el.style.transform = base.transform;
        else el.style.removeProperty('transform');
        if (base.transformOrigin) el.style.transformOrigin = base.transformOrigin;
        else el.style.removeProperty('transform-origin');
      }
    }
  }

  function captureBaseSnapshot({ stripVersion = false } = {}) {
    const clone = document.documentElement.cloneNode(true);
    clone.querySelectorAll(
      '#fk-backdrop,.fkm-switch,#fkm-static,.dc-hud,.fk-mode-bar,.fk-top-tools,.fk-more-wrap,.fk-lang-wrap,.dc-locale-popover,.fk-export-root,.fk-overview,.fk-pagepill,.dc-toast,#fk-pdf-export-root,#deck-editor,.de-overlay,.de-zoom-bar,.de-aids-popover,.de-zoom-menu,.de-tip,link[data-deck-locale-font]'
    ).forEach((node) => node.remove());
    clone.classList.remove('fkd', 'fk-ready', 'fk-anim', 'fk-overview-open', 'fk-export-open', 'fk-editing', 'fk-fullscreen', 'fk-hud-open', 'fk-min-window', 'cursor-idle', 'a-motion-fade', 'a-lowpower', 'fk-bleed', 'fk-bleed-wide', 'fk-bleed-tall', 'fk-bleed-framed');
    clone.querySelectorAll('.fk-bleed-host-bg,.fk-bleed-host-layer').forEach((node) => {
      node.classList.remove('fk-bleed-host-bg', 'fk-bleed-host-layer');
    });
    clone.removeAttribute('data-fk-mode');
    clone.removeAttribute('data-chrome-theme');
    clone.removeAttribute('data-ui-lang');
    clone.removeAttribute('dir');
    clone.removeAttribute('style');
    const st = clone.querySelector('#fk-stage');
    if (st) st.removeAttribute('style');
    const tr = clone.querySelector('#fk-track');
    if (tr) tr.removeAttribute('style');
    clone.querySelectorAll('[data-edit-id]').forEach((node) => {
      node.removeAttribute('data-edit-id');
      node.removeAttribute('data-edit-kind');
    });
    clone.querySelectorAll('.is-current').forEach((node) => node.classList.remove('is-current'));
    if (stripVersion) clone.querySelectorAll('#deck-version-history').forEach((node) => node.remove());
    return '<!doctype html>\n' + clone.outerHTML;
  }

  function prepareStaticForExport() {
    stopMotion();
    slides.forEach((slide) => {
      revealAllSteps(slide);
      if (hooks.prepareStaticForExport) hooks.prepareStaticForExport(slide);
      if (slide.getAnimations) {
        slide.getAnimations({ subtree: true }).forEach((animation) => {
          try { animation.finish(); } catch (e) {}
        });
      }
    });
  }

  function getExportHtmlSnapshot() {
    if (editor && editor.buildSavedHtml) return editor.buildSavedHtml();
    try {
      prepareStaticForExport();
      return captureBaseSnapshot({ stripVersion: true });
    } catch (error) {
      return '';
    }
  }

  function rebuildDeckFromHtml(html, pageIndex = 0) {
    stopMotion();
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const next = [...doc.querySelectorAll('#fk-track > .slide')].map((slide) => document.importNode(slide, true));
    if (!next.length) throw new Error(t('host.emptyPage'));
    track.replaceChildren(...next);
    slides.splice(0, slides.length, ...next);
    if (hooks.afterRebuild) hooks.afterRebuild(slides, track);
    snapshotBaseVisualStyles();
    const safeIdx = clamp(pageIndex, 0, slides.length - 1);
    if (hud && hud.setTotal) hud.setTotal(slides.length);
    apply(safeIdx, true);
    if (hud) hud.update();
  }

  function toggleLowPower() {
    motionOn = !motionOn;
    document.documentElement.classList.toggle('low-power', !motionOn);
    writeSaved(storageKeys.motion, motionOn ? '1' : '0');
    if (hud) hud.update();
    if (isFullscreen()) showToast(t(motionOn ? 'host.lowPowerOff' : 'host.lowPowerOn'));
    stopMotion();
    if (motionEnabled()) motionCleanup = runSlideMotion(slides[i], true);
    else runSlideMotion(slides[i], false);
  }

  /* ---------- read-only export stub ---------- */
  function mountReadOnlyExport() {
    if (isDeckExportBlocked()) return null;
    let chromeVisible = false;
    const root = document.createElement('div');
    root.className = 'fk-export-root';
    root.setAttribute('inert', '');
    root.innerHTML =
      '<button type="button" class="fk-export-fab" data-i18n-attr="aria-label:hud.exportPdf;title:hud.exportPdf">' +
        EXPORT_ICON +
        '<span class="fk-export-fab-label" data-i18n="hud.exportPdf"></span>' +
      '</button>';
    document.body.appendChild(root);
    applyUiLanguage(root, deckLanguage);
    const syncPos = () => {
      const anchor = document.querySelector('.fk-top-tools') || document.querySelector('.fk-more-wrap');
      const anchorW = anchor ? Math.max(40, anchor.offsetWidth || 40) : 0;
      const endBase = anchor ? (16 + anchorW + 8) : 16;
      root.style.left = '';
      root.style.right = '';
      root.style.insetInlineEnd = Math.round(endBase) + 'px';
      root.style.top = '12px';
      const sw = document.querySelector('.fkm-switch');
      if (sw) {
        sw.style.left = '';
        sw.style.right = '';
        sw.style.insetInlineEnd = Math.round(endBase + (root.offsetWidth || 110) + 8) + 'px';
        sw.style.top = '12px';
      }
    };
    const onVisibility = (event) => {
      chromeVisible = Boolean(event.detail && event.detail.visible);
      root.classList.toggle('is-open', chromeVisible);
      if (chromeVisible) { root.removeAttribute('inert'); syncPos(); }
      else root.setAttribute('inert', '');
    };
    root.querySelector('.fk-export-fab').addEventListener('click', () => {
      showToast(readOnlyPdfMessage || t('host.readOnlyPdf'), 3200);
    });
    window.addEventListener('deck-chrome-visibility', onVisibility);
    window.addEventListener('deck-ui-language', () => { applyUiLanguage(root, deckLanguage); syncPos(); });
    window.addEventListener('resize', syncPos);
    requestAnimationFrame(syncPos);
    return { el: root };
  }

  /* ---------- editor lifecycle ---------- */
  function enterEditing() {
    editing = true;
    writeSession({ mode: 'edit', pageIndex: i });
    if (bleed) bleed.setSuspended(true);
    if (hud) {
      hud.setSuspended(true);
      hud.hide();
    }
    stopMotion();
    slides.forEach((slide) => {
      revealAllSteps(slide);
      if (hooks.resetInteractionState) {
        try { hooks.resetInteractionState(slide); } catch (e) {}
      }
      if (slide.getAnimations) {
        slide.getAnimations({ subtree: true }).forEach((animation) => {
          try { animation.cancel(); } catch (e) {}
        });
      }
    });
    restoreBaseVisualStyles();
    requestAnimationFrame(restoreBaseVisualStyles);
    fit();
  }

  function leaveEditing() {
    editing = false;
    writeSession({ mode: 'simple' });
    if (bleed) bleed.setSuspended(false);
    apply(i, true);
    if (hud) {
      hud.setSuspended(false);
      hud.show();
    }
    fit();
  }

  async function previewEditingMotion() {
    if (!editing) return;
    const seq = ++motionPreviewSeq;
    stopMotion();
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    if (seq !== motionPreviewSeq) return;
    const animate = motionOn && !reduce && motionStyle !== 'none';
    motionCleanup = animate ? runSlideMotion(slides[i], true) : runSlideMotion(slides[i], false);
    if (animate && motionStyle === 'fade' && slides[i] && slides[i].animate) {
      slides[i].animate([{ opacity: 0 }, { opacity: 1 }], { duration: 360, easing: 'cubic-bezier(.2,0,0,1)' });
    }
    await new Promise((resolve) => setTimeout(resolve, motionStyle === 'none' ? 900 : 1900));
    if (seq !== motionPreviewSeq) return;
    stopMotion();
    runSlideMotion(slides[i], false);
  }

  function openEditor() {
    if (editing) return;
    if (isDeckExportBlocked()) {
      showToast(t('host.readOnlyPlatform'));
      return;
    }
    if (!editorFactory || !editorConfig.selectors) {
      showToast(readOnlyEditMessage || t('host.readOnlyEdit'));
      return;
    }
    if (!baseHtml) {
      showToast(t('host.editorPreparing'));
      baseHtml = captureBaseSnapshot();
    }
    if (!editor) {
      editor = editorFactory({
        slides,
        stage,
        width: W,
        height: H,
        layoutMode: editorConfig.layoutMode || layoutMode,
        getIndex: () => i,
        goTo: (next) => apply(next),
        fit,
        getBaseHtml: () => baseHtml,
        getStaticFooterHtml: () => window.__FKM_STATIC_FOOT || '',
        rebuildDeck: rebuildDeckFromHtml,
        selectors: editorConfig.selectors,
        theme: editorConfig.theme,
        iconRegistry: editorConfig.iconRegistry || null,
        dataBridge: editorConfig.dataBridge || null,
        language: deckLanguage,
        getLanguage: () => deckLanguage,
        onLanguage: (id, label, pref) => {
          deckLanguage = id;
          setUiLanguagePref(pref || id, storageKeys.language);
          if (hud && hud.setLanguage) hud.setLanguage(id);
          showToast(label);
        },
        saveName,
        deckTitle,
        onEnter: enterEditing,
        onExit: leaveEditing,
        onExportPdf: enablePdfExport ? () => {
          const pdfTitle = editor && editor.getSettings ? editor.getSettings().deckTitle : '';
          if (pdfTitle && window.__deckPdfExport?.setTitle) window.__deckPdfExport.setTitle(pdfTitle);
          if (pdf && pdf.open) pdf.open();
          else if (window.__deckPdfExport?.open) window.__deckPdfExport.open();
        } : null,
        onPreviewMotion: previewEditingMotion,
        onViewChange: (view) => {
          editorView = { zoom: Number(view.zoom) || 1, panX: Number(view.panX) || 0, panY: Number(view.panY) || 0 };
        },
        onStateChange: (snapshot, pageIndex, dirty) => {
          writeSession({ mode: 'edit', pageIndex });
          if (!draftReady) return;
          if (dirty) saveDraft({ snapshot, pageIndex });
          else clearDraft();
        },
      });
      window.__deckEditor = editor;
    }
    const opened = editor.open();
    if (opened === false) return;
    writeSession({ mode: 'edit', pageIndex: i });
  }

  /* ---------- boot ---------- */
  document.documentElement.classList.toggle('low-power', !motionOn);
  const session = readSession();
  snapshotBaseVisualStyles();
  baseHtml = captureBaseSnapshot();
  applyLocaleToDocument(deckLanguage);
  bleed = createDeckBleed({
    viewport: document.getElementById('fk-viewport'),
    stage,
    track,
    width: W,
    height: H,
    isReducedMotion: () => !motionEnabled(),
    onModeChange: () => { if (hud) hud.update(); },
  });
  fit();

  hud = initDeckHud({
    slides,
    stage,
    getIndex: () => i,
    goTo: (n) => navigateWithSteps(n),
    getMode: () => bleed.getMode(),
    setMode: (next) => { bleed.setMode(next); fit(); },
    getLowPower: () => !motionOn,
    setLowPower: (low) => { if ((!low) !== motionOn) toggleLowPower(); },
    language: deckLanguage,
    onLanguage: (id, label, pref) => {
      deckLanguage = id;
      setUiLanguagePref(pref || id, storageKeys.language);
      if (editor && editor.setLanguage) editor.setLanguage(id);
      showToast(label);
    },
    onEdit: openEditor,
  });

  if (enablePdfExport && editorFactory && pdfExportFactory) {
    pdf = pdfExportFactory({
      slides,
      getIndex: () => i,
      beforePrepare: prepareStaticForExport,
      title: deckTitle,
      getHtml: getExportHtmlSnapshot,
    });
  } else {
    mountReadOnlyExport();
  }

  const restoreEdit = session && session.mode === 'edit' && !isDeckExportBlocked() && Boolean(editorFactory);
  if (restoreEdit) {
    apply(clamp(Number(session.pageIndex) || 0, 0, Math.max(0, slides.length - 1)), true);
    openEditor();
    loadDraft().then((draft) => {
      if (draft && draft.snapshot && editor) {
        const targetIdx = clamp(Number(draft.pageIndex) || 0, 0, Math.max(0, slides.length - 1));
        if (editor.restoreDraft) editor.restoreDraft(draft.snapshot, targetIdx);
        else if (editor.restoreState) {
          editor.restoreState(draft.snapshot);
          apply(targetIdx, true);
        }
      }
      draftReady = true;
    }).catch(() => { draftReady = true; });
  } else {
    draftReady = true;
    apply(0, true);
  }
  requestAnimationFrame(() => document.documentElement.classList.add('fk-ready'));

  window.addEventListener('resize', fit);
  window.addEventListener('languagechange', () => {
    if (getUiLanguagePref(storageKeys.language) !== 'auto') return;
    deckLanguage = resolveLocaleLanguage();
    if (hud && hud.setLanguage) hud.setLanguage(deckLanguage);
    if (editor && editor.setLanguage) editor.setLanguage(deckLanguage);
  });
  document.addEventListener('visibilitychange', () => {
    document.documentElement.classList.toggle('fk-doc-hidden', document.hidden);
  });
  reduceQuery.addEventListener('change', (event) => {
    reduce = event.matches;
    if (reduce) stopMotion();
  });

  let wheelAcc = 0;
  let wheelLock = 0;
  let wheelDecay = 0;
  window.addEventListener('wheel', (event) => {
    if (editing || document.documentElement.classList.contains('fk-editing')) return;
    if (document.documentElement.classList.contains('fk-overview-open')) return;
    if (document.documentElement.classList.contains('fk-export-open')) return;
    if (event.target.closest && event.target.closest('.dc-hud, .fk-mode-bar, .fk-top-tools, .fk-more-wrap, .dc-locale-popover, .fk-overview, .dc-sheet, .fk-export-root, #deck-editor')) return;
    event.preventDefault();
    if (Date.now() < wheelLock) return;
    wheelAcc += Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
    clearTimeout(wheelDecay);
    wheelDecay = setTimeout(() => { wheelAcc = 0; }, 180);
    if (Math.abs(wheelAcc) > 60) {
      navigateWithSteps(i + (wheelAcc > 0 ? 1 : -1));
      wheelAcc = 0;
      wheelLock = Date.now() + 850;
    }
  }, { passive: false });

  if (stage) {
    let swipe = null;
    stage.addEventListener('pointerdown', (event) => {
      if (editing || event.pointerType !== 'touch') return;
      if (event.target.closest && event.target.closest('button, a')) return;
      swipe = { x: event.clientX, y: event.clientY };
    });
    window.addEventListener('pointerup', (event) => {
      if (!swipe) return;
      const dx = event.clientX - swipe.x;
      const dy = event.clientY - swipe.y;
      swipe = null;
      if (editing) return;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.2) navigateWithSteps(i + (dx < 0 ? 1 : -1));
    });
  }

  return {
    get hud() { return hud; },
    get pdf() { return pdf; },
    get editor() { return editor; },
    getIndex: () => i,
    goTo: (n) => apply(n),
    next: () => navigateWithSteps(i + 1),
    prev: () => navigateWithSteps(i - 1),
    getStepIndex: () => stepIndex,
    openEditor,
    fit,
  };
}
