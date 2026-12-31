import { deriveChromeTheme, getResolvedChromeTheme, toggleChromeTheme, showToast } from '../simple/deck-chrome.js';
import {
  applyLocaleToDocument,
  applyUiLanguage,
  detectUiLanguage,
  getLocaleMeta,
  getUiLanguage,
  getUiLanguagePref,
  normalizeLocaleTag,
  resolveLocaleLanguage,
  setUiLanguage,
  t,
} from '../simple/ui-i18n.js';
import './locale-data.editor.js';
import { createLocalePicker, closeLocalePicker, isLocalePickerOpen } from '../simple/locale-picker.js';
import { formatDateTime, formatNumber, formatTime } from '../simple/formatters.js';

const DEFAULT_W = 960;
const DEFAULT_H = 540;
const pad2 = (n) => String(n).padStart(2, '0');
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
const escHtml = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const icon = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICON = {
  back: icon('<path d="m15 18-6-6 6-6"/>'),
  undo: icon('<path d="M9 14 4 9l5-5"/><path d="M4 9h9a7 7 0 0 1 7 7v3"/>'),
  redo: icon('<path d="m15 14 5-5-5-5"/><path d="M20 9h-9a7 7 0 0 0-7 7v3"/>'),
  save: icon('<path d="M5 3h12l4 4v14H3V3h2Z"/><path d="M7 3v6h10V3"/><path d="M7 21v-8h10v8"/>'),
  pdf: icon('<path d="M12 3v12"/><path d="m7.5 10.5 4.5 4.5 4.5-4.5"/><path d="M5 20h14"/>'),
  plus: icon('<path d="M12 5v14M5 12h14"/>'),
  minus: icon('<path d="M5 12h14"/>'),
  edit: icon('<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>'),
  copy: icon('<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>'),
  trash: icon('<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="m19 6-1 14H6L5 6"/><path d="M10 11v5M14 11v5"/>'),
  up: icon('<path d="m18 15-6-6-6 6"/>'),
  down: icon('<path d="m6 9 6 6 6-6"/>'),
  history: icon('<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/>'),
  agent: icon('<path d="M12 3a7 7 0 0 0-7 7c0 2.6 1.4 4.9 3.5 6.2V21h7v-4.8A7 7 0 0 0 12 3Z"/><path d="M9 10h.01M15 10h.01"/><path d="M9 15h6"/>'),
  image: icon('<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9" r="1.5"/><path d="m21 15-5-5L5 20"/>'),
  language: icon('<path d="m5 8 6 6"/><path d="m4 14 6-6 2-3"/><path d="M2 5h12"/><path d="m22 22-5-10-5 10"/><path d="M14 18h6"/>'),
  more: icon('<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>'),
  moreVert: icon('<circle cx="12" cy="5" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="12" cy="19" r="1.2"/>'),
  check: icon('<path d="m5 12 4.2 4.2L19 6.5"/>'),
  play: icon('<path d="m8 5 11 7-11 7Z"/>'),
  group: icon('<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>'),
  help: icon('<circle cx="12" cy="12" r="9"/><path d="M9.8 9a2.4 2.4 0 1 1 4.1 1.7c-1.3.9-1.9 1.5-1.9 2.8"/><path d="M12 17.2h.01"/>'),
  select: icon('<path d="m5 3 14 8-6 2-2 6Z"/><path d="m13 13 5 5"/>'),
  hand: icon('<path d="M18 11V6a2 2 0 0 0-4 0v4"/><path d="M14 10V4a2 2 0 0 0-4 0v6"/><path d="M10 10.5V6a2 2 0 0 0-4 0v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.9-5.9-2.3L3.3 16.9a2 2 0 0 1 2.8-2.8L7 15"/>'),
  gridSnap: icon('<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 12h18M12 3v18"/>'),
  moon: icon('<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>'),
  globe: icon('<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3a14 14 0 0 1 0 18"/><path d="M12 3a14 14 0 0 0 0 18"/>'),
  sun: icon('<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>'),
  caretDown: icon('<path d="m6 9 6 6 6-6"/>'),
  spinner: '<svg class="de-spinner" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="8" stroke="currentColor" stroke-opacity=".22" stroke-width="2"/><path d="M12 4a8 8 0 0 1 8 8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
};

const COLOR_SWATCHES = [
  '#FFFFFF', '#F7F7F5', '#ECEBE8', '#D8D7D3', '#97958F', '#5F5D58',
  '#222222', '#061F79', '#2251FF', '#00A9F4', '#99E6FF', '#CFE0FF',
  '#0F766E', '#14B8A6', '#15803D', '#B45309', '#C2410C', '#9F1239',
];

function pathInSlide(el, slide) {
  const parts = [];
  let node = el;
  while (node && node !== slide) {
    const parent = node.parentElement;
    if (!parent) break;
    parts.unshift([...parent.children].indexOf(node) + 1);
    node = parent;
  }
  return parts.join('-');
}

function translateOf(el) {
  const value = el.style.translate || '';
  const match = value.trim().match(/^(-?[\d.]+)px(?:\s+(-?[\d.]+)px)?$/);
  return match ? { x: Number(match[1]), y: Number(match[2] || 0) } : { x: 0, y: 0 };
}

function sameState(a, b) {
  return JSON.stringify(a) === JSON.stringify(b);
}

function sanitizeEditedHtml(el) {
  const allowed = new Set(['BR', 'B', 'STRONG', 'I', 'EM', 'U', 'SUP', 'SUB', 'SPAN']);
  const dropped = new Set(['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'NOSCRIPT']);
  const walk = (node) => {
    let html = '';
    for (const child of node.childNodes) {
      if (child.nodeType === 3) {
        html += escHtml(child.textContent);
        continue;
      }
      if (child.nodeType !== 1) continue;
      const tag = child.tagName;
      if (dropped.has(tag)) continue;
      const inner = walk(child);
      if (tag === 'BR') {
        html += '<br>';
      } else if (allowed.has(tag)) {
        const attrs = [];
        if (child.classList.length) attrs.push(`class="${escHtml([...child.classList].join(' '))}"`);
        const style = child.getAttribute('style');
        if (style && !/expression|url\s*\(/i.test(style)) attrs.push(`style="${escHtml(style)}"`);
        html += `<${tag.toLowerCase()}${attrs.length ? ' ' + attrs.join(' ') : ''}>${inner}</${tag.toLowerCase()}>`;
      } else if (['DIV', 'P', 'LI'].includes(tag)) {
        const next = child.nextElementSibling;
        html += inner + (next && inner !== '<br>' ? '<br>' : '');
      } else {
        html += inner;
      }
    }
    return html;
  };
  const tpl = document.createElement('template');
  tpl.innerHTML = el.innerHTML;
  return walk(tpl.content).replace(/(<br>\s*)+$/i, '').trim();
}

/* 语义标签与「页面标题 / 页码」判定全部由 adapter 提供（selectors.labels / pageTitle /
   pageNumber / icons），核心不写死任何具体 deck 的 class。 */
const DEFAULT_LABEL_RULES = [
  { labelKey: 'editor.role.heading', selectors: ['h1', 'h2', 'h3'] },
  { labelKey: 'editor.role.body', selectors: ['p', 'li'] },
];

function safeMatches(el, selector) {
  try { return Boolean(el && el.matches && el.matches(selector)); } catch (error) { return false; }
}

function labelForBlock(block, labelRules) {
  const el = block.el;
  const lang = getUiLanguage();
  if (block.kind === 'block') return t('editor.role.block', undefined, lang);
  const rules = labelRules && labelRules.length ? labelRules : DEFAULT_LABEL_RULES;
  for (const rule of rules) {
    if (!rule || (!rule.label && !rule.labelKey)) continue;
    const list = Array.isArray(rule.selectors) ? rule.selectors : [rule.selectors];
    if (list.some((selector) => safeMatches(el, selector))) return rule.labelKey ? t(rule.labelKey, undefined, lang) : rule.label;
  }
  if (el.matches('p, span, b, small')) return t('editor.role.text', undefined, lang);
  return t('editor.role.text', undefined, lang);
}

export function initDeckEditor(options = {}) {
  const W = Number(options.width) || DEFAULT_W;
  const H = Number(options.height) || DEFAULT_H;
  const slides = options.slides || [];
  const stage = options.stage || null;
  const selectors = options.selectors || {};
  const groupSelectors = selectors.groups || [];
  const textSelectors = selectors.text || [];
  const fixedTextSelectors = selectors.fixedText || [];
  const fontOnlySelectors = selectors.fontOnly || [];
  const mediaSelectors = selectors.media || [];
  const lockSelectors = selectors.lock || [];
  const labelRules = Array.isArray(selectors.labels) ? selectors.labels : null;
  const pageTitleSelectors = Array.isArray(selectors.pageTitle)
    ? selectors.pageTitle
    : (selectors.pageTitle ? [selectors.pageTitle] : ['h1']);
  const iconSelectors = Array.isArray(selectors.icons) ? selectors.icons : [];
  const pageNumberSelector = selectors.pageNumber || '';
  const slideRootSelector = selectors.slideRoot || '#fk-track > .slide';
  const isPageTitleEl = (el) => pageTitleSelectors.some((selector) => safeMatches(el, selector));
  const getIndex = options.getIndex || (() => 0);
  const goTo = options.goTo || (() => {});
  const getBaseHtml = options.getBaseHtml || (() => '');
  const getStaticFooterHtml = options.getStaticFooterHtml || (() => '');
  let saveName = options.saveName || 'deck-edited.html';
  let deckTitle = options.deckTitle || 'Deck';
  const onEnter = options.onEnter || (() => {});
  const onExit = options.onExit || (() => {});
  const onExportPdf = options.onExportPdf || null;
  const onPreviewMotion = options.onPreviewMotion || null;
  const onViewChange = options.onViewChange || null;
  const onStateChange = options.onStateChange || null;
  const dataBridge = options.dataBridge || null;
  const rebuildDeck = options.rebuildDeck || null;
  const iconRegistry = options.iconRegistry || (options.registries && options.registries.icons) || null;
  const fallbackFamilies = iconRegistry
    ? [...(iconRegistry.ICON_FAMILIES || []), ...(iconRegistry.OPTIONAL_ICON_FAMILIES || [])]
    : [];
  const iconLibraries = options.iconLibraries || fallbackFamilies;
  const resolveIconFamily = (id) => {
    if (iconRegistry && typeof iconRegistry.getIconFamily === 'function') return iconRegistry.getIconFamily(id);
    return iconLibraries.find((library) => library.id === id) || iconLibraries.find((library) => library.icons) || null;
  };
  const resolveIconSvg = (familyId, semantic) => {
    if (iconRegistry && typeof iconRegistry.iconSvgFor === 'function') return iconRegistry.iconSvgFor(familyId, semantic);
    const family = resolveIconFamily(familyId);
    const entry = family && family.icons ? family.icons[semantic] : null;
    if (!entry) return '';
    return `<svg viewBox="${entry.viewBox}" aria-hidden="true" data-icon-family="${family.id}" data-icon-name="${semantic}">${entry.body}</svg>`;
  };
  const defaultIconFamily = options.defaultIconFamily
    || (iconRegistry && iconRegistry.DEFAULT_ICON_FAMILY)
    || (iconLibraries[0] ? iconLibraries[0].id : '');
  const defaultFamily = resolveIconFamily(defaultIconFamily);
  const ICON_PREVIEW_SEMANTICS = ['building', 'chart', 'users', 'shield', 'globe', 'arrow'];
  const assetsEndpoint = options.assetsEndpoint || '/api/assets/fetch';
  let iconFetchInFlight = false;
  const onLanguage = options.onLanguage || null;
  const getLanguage = options.getLanguage || null;
  const themeConfig = options.theme || null;
  const designSpecs = options.designSpecs || (themeConfig && themeConfig.designSpecs) || [];
  const defaultDesignSpec = options.defaultDesignSpec
    || (themeConfig && themeConfig.defaultDesignSpec)
    || (designSpecs.find((spec) => spec.default) || designSpecs[0] || {}).id
    || 'custom';
  const defaultSpec = designSpecs.find((spec) => spec.id === defaultDesignSpec)
    || designSpecs.find((spec) => spec.default)
    || designSpecs[0]
    || null;
  const defaultSpecSettings = (defaultSpec && defaultSpec.settings) || {};
  const themePalettes = (themeConfig && themeConfig.palettes) || [];
  const defaultPalette = defaultSpecSettings.palette || 'material';
  const defaultPalettePreset = themePalettes.find((palette) => palette.id === defaultPalette)
    || themePalettes[0]
    || null;
  const defaultAccent = (defaultPalettePreset && defaultPalettePreset.accent) || '#415F91';
  const defaultFont = defaultSpecSettings.font || 'jakarta-modern';
  const specIconFamily = defaultSpecSettings.iconLibrary
    && iconLibraries.some((library) => library.id === defaultSpecSettings.iconLibrary)
    ? defaultSpecSettings.iconLibrary
    : defaultIconFamily;
  const saveEndpoint = options.saveEndpoint || '/api/save/html';
  const MAX_SAVED_VERSIONS = Number(options.maxSavedVersions) || 12;
  const colorSwatches = options.colorSwatches || COLOR_SWATCHES;

  let root = null;
  let overlay = null;
  let box = null;
  let tagEl = null;
  let guideX = null;
  let guideY = null;
  let panelEl = null;
  let pagesEl = null;
  let versionPanel = null;
  let agentPanel = null;
  let mediaInput = null;
  let editorLanguage = normalizeLocaleTag(options.language) || detectUiLanguage();
  let isOpen = false;
  let selected = null;
  let multiSelected = [];
  let editing = null;
  let gesture = null;
  let lastClick = null;
  let blocks = new Map();
  let bySlide = [];
  let history = [];
  let redo = [];
  let edits = new Map();
  let currentBaseHtml = '';
  let lastCleanHtml = '';
  let revision = 0;
  let revisionSeq = 0;
  let savedRevision = 0;
  let versions = [];
  let persistedVersions = [];
  let persistedManifest = null;
  let currentVersionSeq = 0;
  let saveHandle = null;
  let savedContentHash = '';
  let pageDrag = null;
  let marquee = null;
  let numberScrub = null;
  let fontScaleSession = null;
  let selectionFontScale = 1;
  let scaleLinkBox = null;
  let selectionTool = true;
  let panTool = false;
  let aidsPopOpen = false;
  let designMoreOpen = false;
  let advancedOpen = false;
  let aidOpen = true;
  let spaceDown = false;
  let logicalGroupSeq = 0;
  let colorDialogTarget = null;
  let draftTimer = 0;
  let previewTimer = 0;
  let previewSeq = 0;
  let editorView = { zoom: 1, panX: 0, panY: 0 };
  let editorZoomMode = 'fit';
  let zoomMenuOpen = false;
  let pageMenuEl = null;
  let pageMenuIndex = null;
  let pageMenuAnchor = null;
  let colorDialogReturnFocus = null;
  let shortcutsDialogReturnFocus = null;
  let onResizeBound = null;
  let onScrollBound = null;
  let onStageCtxBound = null;
  let onBlurBound = null;
  let onBeforeUnloadBound = null;
  let suppressPageClick = false;
  let lastSpacingInfo = null;
  let spacingDrag = null;
  let pagePanel = null;
  let pagePanelScrollTop = 0;
  let controlsScrollTop = 0;
  let saveInFlight = false;
  let saveButtonOriginal = '';
  let saveButtonAriaLabel = null;
  const defaultGlobalSettings = {
    palette: defaultPalette,
    accent: defaultAccent,
    font: defaultFont,
    deckTitle: deckTitle,
    saveName: saveName,
    designSpec: defaultDesignSpec,
    designCustomized: false,
  };
  let globalSettings = { ...defaultGlobalSettings };
  const layoutMode = options.layoutMode === 'flow' ? 'flow' : 'absolute';
  let editorPrefs = {
    smartSnap: layoutMode !== 'flow',
    autoSpacing: layoutMode !== 'flow',
    grid: 20,
    spacingBase: 'auto',
    showGrid: false,
    showSafe: false,
    showSpacing: true,
    iconLibrary: specIconFamily,
    iconLibraryTouched: false,
    advancedOpen: false,
    aidOpen: true,
  };
  let versionSeq = 0;
  let pageSeq = 0;
  let raf = 0;

  const qsa = (scope, list) => list.flatMap((selector) => [...scope.querySelectorAll(selector)]);

  function isLocked(el, slide) {
    if (!lockSelectors.length) return false;
    let node = el;
    while (node && node !== slide.parentElement) {
      if (lockSelectors.some((selector) => node.matches && node.matches(selector))) return true;
      node = node.parentElement;
    }
    return false;
  }

  function insideGroup(el, slide, groupSet) {
    let node = el.parentElement;
    while (node && node !== slide.parentElement) {
      if (groupSet.has(node)) return true;
      node = node.parentElement;
    }
    return false;
  }

  function mediaKind(el) {
    if (!el || !el.matches) return '';
    if (el.matches('[data-de-media="icon"], .de-inserted-icon')) return 'icon';
    if (iconSelectors.some((selector) => safeMatches(el, selector))) return 'icon';
    if (el.matches('img')) return 'image';
    if (el.matches('.cover')) return 'image';
    if (el.matches('svg')) return 'icon';
    return '';
  }

  function hasDirectMeaningfulText(el) {
    return [...el.childNodes].some((node) => node.nodeType === 3 && node.textContent.trim().length > 0);
  }

  function collectSlideBlocks(slide, slideIndex, annotate = false) {
    const groupEls = qsa(slide, groupSelectors);
    const groupSet = new Set(groupEls);
    const textEls = qsa(slide, textSelectors).filter((el) => !groupSet.has(el));
    const fontEls = qsa(slide, fontOnlySelectors).filter((el) => !groupSet.has(el) && !textEls.includes(el));
    const mediaEls = [...new Set([...qsa(slide, mediaSelectors), ...slide.querySelectorAll('[data-de-media]')])]
      .filter((el) => !groupSet.has(el) && !textEls.includes(el) && !fontEls.includes(el));
    const claimed = [...new Set([...groupEls, ...textEls, ...fontEls, ...mediaEls])]
      .filter((el) => !isLocked(el, slide));
    const fallback = [];
    const fallbackSet = new Set();
    const candidates = [...slide.querySelectorAll('*')]
      .filter((el) => {
        if (el.closest('svg,script,style')) return false;
        if (claimed.includes(el) || isLocked(el, slide)) return false;
        if (claimed.some((host) => host !== el && host.contains(el))) return false;
        if (el.closest('.kf,.ks,.km,.kviz,.kpie,.kcols,.kwf,.kfn,.khm,.kct,.kpie-legend')) return false;
        if (!hasDirectMeaningfulText(el)) return false;
        const style = getComputedStyle(el);
        if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) return false;
        if (!['absolute', 'fixed'].includes(style.position)) return false;
        const rect = el.getBoundingClientRect();
        return rect.width >= 3 && rect.height >= 3;
      })
      .sort((a, b) => {
        const depth = (node) => {
          let result = 0;
          let cursor = node;
          while (cursor && cursor !== slide) {
            result += 1;
            cursor = cursor.parentElement;
          }
          return result;
        };
        return depth(a) - depth(b);
      });
    for (const el of candidates) {
      if ([...fallbackSet].some((host) => host.contains(el))) continue;
      fallbackSet.add(el);
      fallback.push(el);
    }
    const all = [...new Set([...claimed, ...fallback])];
    const local = [];
    const localMap = new Map();
    for (const el of all) {
      const media = mediaKind(el);
      const isFallback = fallbackSet.has(el);
      const kind = groupSet.has(el)
        ? 'block'
        : (textEls.includes(el) || isFallback ? 'text' : (mediaEls.includes(el) ? 'media' : 'font'));
      const id = `p${pad2(slideIndex + 1)}-${pathInSlide(el, slide)}`;
      const block = {
        id,
        el,
        slide,
        slideIndex,
        kind,
        media,
        label: media ? t(media === 'icon' ? 'editor.role.icon' : 'editor.role.image', undefined, editorLanguage) : (kind === 'block' ? t('editor.role.block', undefined, editorLanguage) : labelForBlock({ el, kind }, labelRules)),
        parent: null,
        movable: false,
        resize: false,
        font: kind !== 'block',
        editText: kind === 'text',
        hasData: Boolean(dataBridge && kind === 'block' && dataBridge.read(el)),
      };
      local.push(block);
      localMap.set(id, block);
      if (annotate) {
        el.dataset.editId = id;
        el.dataset.editKind = kind;
      }
    }
    for (const block of local) {
      let parent = block.el.parentElement;
      while (parent && parent !== slide) {
        const id = parent.dataset && parent.dataset.editId;
        if (id && localMap.has(id)) {
          block.parent = localMap.get(id);
          break;
        }
        parent = parent.parentElement;
      }
      const within = insideGroup(block.el, slide, groupSet);
      const fixed = fixedTextSelectors.some((selector) => block.el.matches(selector));
      if (block.kind === 'block') {
        block.movable = true;
        block.resize = true;
      } else if (block.kind === 'text') {
        block.movable = !within && !fixed;
        block.resize = block.movable;
      } else if (block.kind === 'media') {
        block.movable = block.media !== 'image' || !block.el.matches('.cover');
        block.resize = block.movable;
      }
      if (block.resize && typeof window !== 'undefined' && block.el.isConnected) {
        const display = getComputedStyle(block.el).display;
        if (display === 'inline' || display === 'contents') {
          block.resize = false;
          block.inlineText = true;
        }
      }
      block.initial = null;
    }
    return local;
  }

  function ensureBlocks(annotate = true) {
    if (bySlide.length) return;
    bySlide = slides.map((slide, index) => collectSlideBlocks(slide, index, annotate));
    for (const list of bySlide) for (const block of list) {
      block.initial = captureState(block);
      blocks.set(block.id, block);
    }
  }

  function captureState(block) {
    const state = { style: block.el.getAttribute('style') || '' };
    if (block.editText || block.hasData || block.media === 'icon') state.html = block.el.innerHTML;
    if (block.media) {
      state.media = {
        src: block.el.getAttribute('src') || '',
        alt: block.el.getAttribute('alt') || '',
        credit: block.el.dataset.credit || '',
        title: block.el.getAttribute('title') || '',
        fit: block.media === 'image' && block.el.matches('.cover')
          ? (block.el.style.backgroundSize || 'cover')
          : (block.el.style.objectFit || getComputedStyle(block.el).objectFit || ''),
        position: block.media === 'image' && block.el.matches('.cover')
          ? (block.el.style.backgroundPosition || 'center')
          : (block.el.style.objectPosition || getComputedStyle(block.el).objectPosition || ''),
      };
    }
    if (block.hasData) {
      state.data = block.el.dataset.editData || '';
      state.chart = block.el.dataset.editChart || '';
    }
    if (isPageTitleEl(block.el)) state.pageTitle = block.slide.dataset.title || '';
    return state;
  }

  function applyState(block, state) {
    if (state.style) block.el.setAttribute('style', state.style);
    else block.el.removeAttribute('style');
    if (state.data !== undefined && dataBridge) {
      block.el.dataset.editChart = state.chart || '';
      block.el.dataset.editData = state.data;
      try { dataBridge.apply(block.el, JSON.parse(state.data)); } catch (e) { if (state.html !== undefined) block.el.innerHTML = state.html; }
    } else if (state.html !== undefined) {
      block.el.innerHTML = state.html;
    }
    if (state.media) {
      const media = state.media;
      if (media.src) block.el.setAttribute('src', media.src);
      else if (block.el.hasAttribute('src')) block.el.removeAttribute('src');
      if (media.alt) block.el.setAttribute('alt', media.alt);
      else if (block.el.hasAttribute('alt')) block.el.removeAttribute('alt');
      if (media.title) block.el.setAttribute('title', media.title);
      else if (block.el.hasAttribute('title')) block.el.removeAttribute('title');
      if (media.credit) block.el.dataset.credit = media.credit;
      else delete block.el.dataset.credit;
      if (block.el.matches('.cover')) {
        if (media.fit) block.el.style.backgroundSize = media.fit;
        if (media.position) block.el.style.backgroundPosition = media.position;
      } else {
        if (media.fit) block.el.style.objectFit = media.fit;
        if (media.position) block.el.style.objectPosition = media.position;
      }
    }
    if (state.pageTitle !== undefined) block.slide.dataset.title = state.pageTitle;
  }

  function refreshSlideBlocks(slideIndex, preserveId = '') {
    const slide = slides[slideIndex];
    if (!slide) return;
    const old = bySlide[slideIndex] || [];
    const initialById = new Map(old.map((b) => [b.id, clonePlain(b.initial)]));
    for (const block of old) blocks.delete(block.id);
    const fresh = collectSlideBlocks(slide, slideIndex, true);
    for (const block of fresh) {
      block.initial = initialById.has(block.id) ? initialById.get(block.id) : captureState(block);
      blocks.set(block.id, block);
    }
    bySlide[slideIndex] = fresh;
    if (selected && selected.slideIndex === slideIndex) {
      const next = blocks.get(preserveId || selected.id) || blocks.get(selected.id) || null;
      selected = next;
    }
    multiSelected = multiSelected.map((item) => (item.slideIndex === slideIndex ? blocks.get(item.id) : item)).filter(Boolean);
  }

  function currentPageBlocks() {
    return bySlide[getIndex()] || [];
  }

  function blockById(id) {
    return blocks.get(id) || null;
  }

  function elementByIdInSlide(slide, slideIndex) {
    const map = new Map();
    for (const block of collectSlideBlocks(slide, slideIndex, false)) map.set(block.id, block.el);
    return map;
  }

  function buildEditorDom() {
    if (root) return;
    root = document.createElement('div');
    root.id = 'deck-editor';
    root.className = 'de-root';
    root.tabIndex = -1;
    root.setAttribute('inert', '');
    root.innerHTML =
      '<header class="de-top">' +
        '<div class="de-mode-switch" role="group" data-i18n-attr="aria-label:hud.viewMode">' +
          '<i class="de-mode-thumb" aria-hidden="true"></i>' +
          '<button type="button" class="de-mode-btn" data-act="back" aria-pressed="false" data-i18n-attr="data-tip:editor.backPreview" data-i18n="hud.preview"></button>' +
          '<button type="button" class="de-mode-btn is-active" data-act="back" aria-pressed="true" data-i18n-attr="data-tip:editor.backPreview">' + ICON.edit + '<span data-i18n="hud.edit"></span></button>' +
        '</div>' +
        '<div class="de-tb-title">' +
          '<b class="de-tb-name" data-el="deck-name">' + escHtml(deckTitle) + '</b>' +
          '<span class="de-tb-status"><i class="de-tb-dot" aria-hidden="true"></i><span data-el="dirty" aria-live="polite" data-i18n="editor.saved"></span></span>' +
        '</div>' +
        '<span class="de-tb-spacer"></span>' +
        '<div class="de-tb-group" role="group" data-i18n-attr="aria-label:editor.tbHistory">' +
          '<button type="button" class="de-icon-btn" data-act="undo" data-i18n-attr="aria-label:editor.undo;data-tip:editor.undoTip">' + ICON.undo + '</button>' +
          '<button type="button" class="de-icon-btn" data-act="redo" data-i18n-attr="aria-label:editor.redo;data-tip:editor.redoTip">' + ICON.redo + '</button>' +
        '</div>' +
        '<span class="de-top-sep" aria-hidden="true"></span>' +
        '<div class="de-tb-group" role="group" data-i18n-attr="aria-label:editor.tbDoc">' +
          '<button type="button" class="de-icon-btn de-version-btn" data-act="versions" aria-haspopup="dialog" aria-expanded="false" data-i18n-attr="aria-label:version.title;data-tip:version.title">' + ICON.history + '<em data-el="version-count" hidden></em></button>' +
          '<button type="button" class="de-icon-btn" data-act="lang-picker" aria-haspopup="dialog" aria-expanded="false" data-i18n-attr="aria-label:lang.pickerTitle;data-tip:lang.pickerTitle">' + ICON.globe + '</button>' +
          '<button type="button" class="de-icon-btn" data-act="theme-toggle">' + ICON.sun + '</button>' +
          '<button type="button" class="de-icon-btn" data-act="overflow" aria-haspopup="menu" aria-expanded="false" data-i18n-attr="aria-label:editor.more;data-tip:editor.more">' + ICON.more + '</button>' +
        '</div>' +
        '<span class="de-top-sep" aria-hidden="true"></span>' +
        '<div class="de-tb-doc">' +
          (onExportPdf ? '<button type="button" class="de-btn de-export" data-act="pdf" data-i18n-attr="aria-label:hud.exportPdf;data-tip:hud.exportPdf">' + ICON.pdf + '<span data-i18n="hud.exportPdf"></span></button>' : '') +
          '<div class="de-split-save">' +
            '<button type="button" class="de-btn de-save" data-act="save">' + ICON.save + '<span data-i18n="save.saveHtml"></span></button>' +
            '<button type="button" class="de-btn de-save-caret" data-act="save-menu" aria-haspopup="menu" aria-expanded="false" data-i18n-attr="aria-label:save.options;data-tip:save.options">' + ICON.caretDown + '</button>' +
            '<div class="de-save-menu" data-el="save-menu" role="menu" hidden>' +
              '<button type="button" role="menuitem" data-act="save-as">' + ICON.copy + '<span data-i18n="save.saveAs"></span></button>' +
              '<button type="button" role="menuitem" data-act="version-initial">' + ICON.history + '<span data-i18n="save.restoreLast"></span></button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</header>' +
      '<aside class="de-pages">' +
        '<div class="de-panel-head"><b data-i18n="editor.pages"></b><span data-el="page-count-wrap"><bdi data-el="page-count">' + slides.length + '</bdi></span></div>' +
        '<div class="de-page-tools">' +
          '<button type="button" class="de-btn de-add-page" data-page-act="add" data-i18n-attr="title:editor.addPageTip">' + ICON.plus + '<span data-i18n="editor.addPage"></span></button>' +
        '</div>' +
        '<div class="de-pages-list"></div>' +
      '</aside>' +
      '<div class="de-canvas-slot"></div>' +
      '<aside class="de-inspector">' +
        '<div class="de-panel-head"><b data-i18n="editor.properties"></b><span data-el="sel-id"></span></div>' +
        '<div class="de-page-panel" data-el="page-panel">' +
          '<div class="de-tabs" data-tab="page" role="tablist" data-i18n-attr="aria-label:editor.globalProps">' +
            '<i class="de-tabs-thumb" aria-hidden="true"></i>' +
            '<button type="button" role="tab" id="deTabPage" class="is-active" data-page-tab="page" aria-controls="dePanelPage" aria-selected="true" tabindex="0" data-i18n="editor.tabPage"></button>' +
            '<button type="button" role="tab" id="deTabDeck" data-page-tab="deck" aria-controls="dePanelDeck" aria-selected="false" tabindex="-1" data-i18n="editor.tabDeck"></button>' +
          '</div>' +
          '<div class="de-tab-panel" id="dePanelPage" role="tabpanel" aria-labelledby="deTabPage" data-page-panel="page">' +
            '<label class="de-field"><span data-i18n="editor.pageTitle"></span><input data-page-field="title" type="text" autocomplete="off"></label>' +
            '<div class="de-field de-color-field"><span data-i18n="editor.pageBg"></span><button type="button" class="de-color-trigger" data-act="open-page-color"><i data-el="page-color-swatch"></i><span data-el="page-color-value">#FFFFFF</span></button><button type="button" class="de-mini" data-act="page-bg-reset" data-i18n="editor.resetDefault"></button></div>' +
            '<div class="de-section-label" data-i18n="editor.tabPage"></div>' +
            '<div class="de-action-grid">' +
              '<button type="button" class="de-mini" data-page-act="duplicate">' + ICON.copy + '<span data-i18n="editor.duplicatePage"></span></button>' +
              '<button type="button" class="de-mini de-danger" data-page-act="delete">' + ICON.trash + '<span data-i18n="editor.deletePage"></span></button>' +
            '</div>' +
          '</div>' +
          '<div class="de-tab-panel" id="dePanelDeck" role="tabpanel" aria-labelledby="deTabDeck" data-page-panel="deck" hidden>' +
            '<label class="de-field"><span data-i18n="editor.deckTitle"></span><input data-settings-field="deckTitle" type="text" autocomplete="off"></label>' +
            '<label class="de-field"><span data-i18n="editor.saveName"></span><input data-settings-field="saveName" type="text" autocomplete="off"></label>' +
            '<label class="de-field de-select-field"><span class="de-field-head"><span data-i18n="editor.designSpec"></span><em class="de-custom-badge" data-el="design-custom-badge" hidden data-i18n="editor.customized"></em></span><select data-settings-field="designSpec"></select></label>' +
            '<p class="de-field-hint" data-el="design-spec-desc"></p>' +
            '<button type="button" class="de-expander" data-act="toggle-design-more" aria-expanded="false"><span class="de-expander-copy"><b data-i18n="editor.styleComponents"></b><small data-i18n="editor.styleComponentsSub"></small></span><span class="de-expander-icon">' + ICON.down + '</span></button>' +
            '<div class="de-design-more" data-el="design-more" hidden>' +
              '<div class="de-design-group">' +
                '<label class="de-field de-select-field"><span data-i18n="editor.palette"></span><select data-settings-field="palette"></select></label>' +
                '<div class="de-pack-preview de-pack-palette" data-el="palette-preview"></div>' +
                '<div class="de-field de-color-field"><span data-i18n="editor.customAccent"></span><button type="button" class="de-color-trigger" data-act="open-accent-color"><i data-el="accent-color-swatch"></i><span data-el="accent-color-value">' + escHtml(defaultAccent) + '</span></button></div>' +
              '</div>' +
              '<div class="de-design-group">' +
                '<label class="de-field de-select-field"><span data-i18n="editor.fontScheme"></span><select data-settings-field="font"></select></label>' +
                '<div class="de-pack-preview de-font-scheme-preview" data-el="font-preview"></div>' +
              '</div>' +
              '<div class="de-design-group">' +
                '<label class="de-field de-select-field"><span data-i18n="editor.iconFamily"></span><select data-pref="iconLibrary"></select></label>' +
                '<p class="de-field-hint" data-el="icon-family-hint"></p>' +
                '<div class="de-icon-strip" data-el="icon-preview-strip" aria-hidden="true"></div>' +
                '<p class="de-note" data-el="icon-family-status" hidden></p>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="de-controls" hidden>' +
          '<div class="de-ctx-head">' +
            '<button type="button" class="de-icon-btn de-ctx-back" data-act="clear" data-i18n-attr="aria-label:editor.clearSel;data-tip:editor.clearSelTip">' + ICON.back + '</button>' +
            '<div class="de-ctx-copy"><b data-el="sel-name"></b><span data-el="sel-kind"></span></div>' +
          '</div>' +
          '<div class="de-multi" data-el="multi-panel" hidden>' +
            '<div class="de-section-label"><span data-i18n="editor.multiSelect"></span> <bdi data-el="multi-count"></bdi></div>' +
            '<div class="de-action-grid">' +
              '<button type="button" class="de-mini" data-act="align-left" data-i18n="editor.alignLeft"></button>' +
              '<button type="button" class="de-mini" data-act="align-hcenter" data-i18n="editor.alignHCenter"></button>' +
              '<button type="button" class="de-mini" data-act="align-right" data-i18n="editor.alignRight"></button>' +
              '<button type="button" class="de-mini" data-act="align-top" data-i18n="editor.alignTop"></button>' +
              '<button type="button" class="de-mini" data-act="align-vcenter" data-i18n="editor.alignVCenter"></button>' +
              '<button type="button" class="de-mini" data-act="align-bottom" data-i18n="editor.alignBottom"></button>' +
              '<button type="button" class="de-mini" data-act="distribute-h" data-i18n="editor.distributeH"></button>' +
              '<button type="button" class="de-mini" data-act="distribute-v" data-i18n="editor.distributeV"></button>' +
              '<button type="button" class="de-mini" data-act="front" data-i18n="editor.bringFront"></button>' +
              '<button type="button" class="de-mini" data-act="z-back" data-i18n="editor.sendBack"></button>' +
              '<button type="button" class="de-mini" data-act="copy" data-i18n="editor.duplicateSel"></button>' +
              '<button type="button" class="de-mini" data-act="delete" data-i18n="editor.deleteSel"></button>' +
            '</div>' +
          '</div>' +
          '<div class="de-single-controls" data-el="single-controls">' +
            '<div class="de-data de-top-context" data-el="data-editor" hidden></div>' +
            '<div class="de-media de-top-context" data-el="media-editor" hidden>' +
              '<div class="de-section-label" data-i18n="editor.mediaSection"></div>' +
              '<label class="de-file">' + ICON.image + '<span data-el="media-file-label" data-i18n="editor.replaceMedia"></span><input data-media-file type="file" accept="image/*,.svg"></label>' +
              '<div class="de-media-grid" data-el="image-fields">' +
                '<label><span data-i18n="editor.altText"></span><input data-field="alt" type="text"></label>' +
                '<label><span data-i18n="editor.credit"></span><input data-field="credit" type="text"></label>' +
                '<label class="de-select-field"><span data-i18n="editor.fit"></span><select data-field="fit"><option value="cover">Cover</option><option value="contain">Contain</option><option value="fill">Fill</option></select></label>' +
                '<label><span data-i18n="editor.position"></span><input data-field="position" type="text" placeholder="center"></label>' +
              '</div>' +
            '</div>' +
            '<div class="de-text-section" data-el="text-section">' +
              '<div class="de-section-label" data-i18n="editor.textSection"></div>' +
              '<div class="de-font">' +
                '<button type="button" data-act="font-down" data-i18n-attr="aria-label:editor.fontDown">' + ICON.minus + '</button>' +
                '<input data-field="font" type="number" step="0.5" data-i18n-attr="aria-label:editor.fontSize;title:editor.scrubHint">' +
                '<span>px</span>' +
                '<button type="button" data-act="font-up" data-i18n-attr="aria-label:editor.fontUp">' + ICON.plus + '</button>' +
              '</div>' +
              '<div class="de-text-style-row">' +
                '<button type="button" class="de-color-chip" data-act="open-text-color" data-i18n-attr="aria-label:editor.textColor;title:editor.textColor"><i data-el="text-color-swatch"></i><span data-el="text-color-value">#000000</span></button>' +
                '<div class="de-style-toggles" role="group" data-i18n-attr="aria-label:editor.textSection">' +
                  '<button type="button" class="de-style-btn" data-act="text-bold" data-i18n-attr="aria-label:editor.bold;title:editor.bold" aria-pressed="false"><b>B</b></button>' +
                  '<button type="button" class="de-style-btn" data-act="text-italic" data-i18n-attr="aria-label:editor.italic;title:editor.italic" aria-pressed="false"><i>I</i></button>' +
                  '<button type="button" class="de-style-btn" data-act="text-underline" data-i18n-attr="aria-label:editor.underline;title:editor.underline" aria-pressed="false"><u>U</u></button>' +
                '</div>' +
              '</div>' +
              '<div class="de-text-tools" role="group" data-i18n-attr="aria-label:editor.textAlign">' +
                '<button type="button" class="de-mini" data-act="text-left" data-i18n-attr="title:editor.textAlignLeft" data-i18n="editor.alignShortStart" aria-pressed="false"></button>' +
                '<button type="button" class="de-mini" data-act="text-center" data-i18n-attr="title:editor.textAlignCenter" data-i18n="editor.alignShortCenter" aria-pressed="false"></button>' +
                '<button type="button" class="de-mini" data-act="text-right" data-i18n-attr="title:editor.textAlignRight" data-i18n="editor.alignShortEnd" aria-pressed="false"></button>' +
              '</div>' +
            '</div>' +
            '<div class="de-section-label" data-i18n="editor.posSize"></div>' +
            '<div class="de-grid">' +
              '<label class="de-num-field">X<input data-field="x" type="number" step="1" data-i18n-attr="title:editor.scrubHint"></label>' +
              '<label class="de-num-field">Y<input data-field="y" type="number" step="1" data-i18n-attr="title:editor.scrubHint"></label>' +
              '<label class="de-num-field">W<input data-field="w" type="number" step="1" data-i18n-attr="title:editor.scrubHint"></label>' +
              '<label class="de-num-field">H<input data-field="h" type="number" step="1" data-i18n-attr="placeholder:editor.auto;title:editor.scrubHint"></label>' +
            '</div>' +
          '</div>' +
          '<div class="de-group-tools" data-el="group-tools">' +
            '<div class="de-scale-section" data-el="scale-section">' +
              '<div class="de-section-label" data-i18n="editor.scaleSection"></div>' +
              '<div class="de-scale-card">' +
                '<div class="de-scale-head"><span data-i18n="editor.fontScale"></span><b data-el="group-scale-value">100%</b></div>' +
                '<div class="de-scale-control">' +
                  '<button type="button" class="de-scale-step" data-act="group-font-down" data-i18n-attr="aria-label:editor.fontDown">' + ICON.minus + '</button>' +
                  '<input type="range" data-el="group-scale-slider" min="50" max="200" step="5" value="100" data-i18n-attr="aria-label:editor.fontScale">' +
                  '<button type="button" class="de-scale-step" data-act="group-font-up" data-i18n-attr="aria-label:editor.fontUp">' + ICON.plus + '</button>' +
                '</div>' +
                '<label class="de-scale-link"><input type="checkbox" data-el="scale-link-box"><span data-i18n="editor.scaleLinkBox"></span><i></i></label>' +
              '</div>' +
            '</div>' +
            '<div class="de-similar-row">' +
              '<span><span data-i18n="editor.similarObjects"></span> <bdi data-el="similar-count">1</bdi></span>' +
              '<button type="button" class="de-mini" data-act="select-similar" data-i18n="editor.selectSimilar"></button>' +
            '</div>' +
            '<div class="de-group-actions" data-el="group-actions" hidden>' +
              '<div class="de-section-label" data-i18n="editor.groupSection"></div>' +
              '<div class="de-action-grid">' +
                '<button type="button" class="de-mini" data-act="group">' + ICON.group + '<span data-i18n="editor.group"></span></button>' +
                '<button type="button" class="de-mini" data-act="ungroup" data-el="ungroup-btn" data-i18n="editor.ungroup"></button>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="de-advanced" data-el="advanced">' +
            '<button type="button" class="de-expander" data-act="toggle-advanced" aria-expanded="false"><span class="de-expander-copy"><b data-i18n="editor.advanced"></b><small data-i18n="editor.advancedSub"></small></span><span class="de-expander-icon">' + ICON.down + '</span></button>' +
            '<div class="de-advanced-body" data-el="advanced-body" hidden>' +
              '<div class="de-grid">' +
                '<label class="de-num-field">Z<input data-field="z" type="number" step="1" data-i18n-attr="title:editor.scrubSimple"></label>' +
                '<label class="de-num-field">LH<input data-field="lineHeight" type="number" step="0.05" data-i18n-attr="aria-label:editor.lineHeight;title:editor.scrubSimple"></label>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="de-single-tail" data-el="single-tail">' +
            '<div class="de-hint" data-el="hint" hidden></div>' +
            '<div class="de-warning" data-el="warning" hidden></div>' +
            '<div class="de-actions">' +
              '<button type="button" class="de-mini" data-act="parent" hidden data-i18n="editor.selectParent"></button>' +
              '<button type="button" class="de-mini" data-act="reset" data-i18n="editor.resetElement"></button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</aside>' +
      '<div class="de-top-menu" data-el="top-menu" role="menu" hidden>' +
        '<button type="button" role="menuitem" data-act="shortcuts">' + ICON.help + '<span data-i18n="editor.shortcuts"></span><em class="de-menu-value"><bdi>?</bdi></em></button>' +
        '<span class="de-menu-sep"></span>' +
        '<button type="button" role="menuitem" data-act="reset-element" data-i18n="editor.resetElement"></button>' +
        '<button type="button" role="menuitem" data-act="reset-page" data-i18n="editor.resetPage"></button>' +
        '<button type="button" role="menuitem" data-act="reset-all" data-i18n="editor.resetAll"></button>' +
      '</div>' +
      '<section class="de-version-panel" data-el="version-panel" tabindex="-1" role="dialog" data-i18n-attr="aria-label:version.title" hidden>' +
        '<div class="de-panel-head"><b data-i18n="version.title"></b><button type="button" class="de-icon-btn" data-act="versions-close" data-i18n-attr="aria-label:common.close">×</button></div>' +
        '<div class="de-version-current" data-el="version-current"></div>' +
        '<div class="de-version-actions"><button type="button" class="de-btn" data-act="version-save" data-i18n="version.saveSnapshot"></button><button type="button" class="de-btn" data-act="version-initial" data-i18n="version.restoreInitial"></button></div>' +
        '<div class="de-version-list" data-el="version-list"></div>' +
      '</section>' +
      '<div class="de-aids-popover" data-el="aids-popover" role="dialog" data-i18n-attr="aria-label:aids.title" hidden>' +
        '<div class="de-aids-head"><b data-i18n="aids.title"></b><span data-el="aid-summary"></span></div>' +
        (layoutMode === 'flow' ? '<p class="de-note" data-i18n="aids.flowNote"></p>' : '') +
        '<label class="de-switch-row"><span><b data-i18n="aids.smartSnap"></b><small data-i18n="aids.smartSnapSub"></small></span><span class="m3-switch"><input type="checkbox" role="switch" data-pref="smartSnap"><span class="m3-switch-track"><span class="m3-switch-handle"></span></span></span></label>' +
        '<label class="de-switch-row"><span><b data-i18n="aids.autoSpacing"></b><small data-i18n="aids.autoSpacingSub"></small></span><span class="m3-switch"><input type="checkbox" role="switch" data-pref="autoSpacing"><span class="m3-switch-track"><span class="m3-switch-handle"></span></span></span></label>' +
        '<label class="de-switch-row"><span><b data-i18n="aids.showGrid"></b><small data-i18n="aids.showGridSub"></small></span><span class="m3-switch"><input type="checkbox" role="switch" data-pref="showGrid"><span class="m3-switch-track"><span class="m3-switch-handle"></span></span></span></label>' +
        '<label class="de-switch-row"><span><b data-i18n="aids.showSafe"></b><small data-i18n="aids.showSafeSub"></small></span><span class="m3-switch"><input type="checkbox" role="switch" data-pref="showSafe"><span class="m3-switch-track"><span class="m3-switch-handle"></span></span></span></label>' +
        '<div class="de-pref-grid">' +
          '<label class="de-select-field"><span data-i18n="aids.gridSize"></span><select data-pref="grid"><option value="8">8 px</option><option value="16">16 px</option><option value="20">20 px</option><option value="24">24 px</option></select></label>' +
          '<label class="de-select-field"><span data-i18n="aids.spacingBase"></span><select data-pref="spacingBase"><option value="auto" data-i18n="editor.auto"></option><option value="8">8 px</option><option value="12">12 px</option><option value="16">16 px</option><option value="24">24 px</option></select></label>' +
        '</div>' +
      '</div>' +
      '<div class="de-zoom-menu" data-el="zoom-menu" role="menu" data-i18n-attr="aria-label:zoom.menuLabel" hidden>' +
        '<button type="button" role="menuitemradio" aria-checked="true" data-zoom-act="fit"><i class="de-zm-check" aria-hidden="true">' + ICON.check + '</i><span data-i18n="zoom.fit"></span><em data-el="zm-fit-pct"></em><kbd><bdi>⌘0</bdi></kbd></button>' +
        '<button type="button" role="menuitemradio" aria-checked="false" data-zoom-act="actual"><i class="de-zm-check" aria-hidden="true">' + ICON.check + '</i><span data-i18n="zoom.actual"></span><kbd><bdi>⌘1</bdi></kbd></button>' +
        '<span class="de-menu-sep"></span>' +
        [0.5, 0.75, 1.25, 1.5, 2].map((s) => `<button type="button" role="menuitemradio" aria-checked="false" data-zoom-preset="${s}"><i class="de-zm-check" aria-hidden="true">${ICON.check}</i><span>${Math.round(s * 100)}%</span></button>`).join('') +
      '</div>' +
      '<div class="de-zoom-bar" data-el="zoom-bar" role="toolbar" data-i18n-attr="aria-label:zoom.barLabel">' +
        '<div class="de-tool-seg" data-el="tool-seg" data-tool="select" role="group" data-i18n-attr="aria-label:hud.viewMode">' +
          '<i class="de-seg-thumb" aria-hidden="true"></i>' +
          '<button type="button" class="de-icon-btn de-selection-tool" data-act="selection-tool" data-i18n-attr="aria-label:zoom.selectTool;data-tip:zoom.selectToolTip" aria-pressed="true" aria-keyshortcuts="V">' + ICON.select + '</button>' +
          '<button type="button" class="de-icon-btn de-pan-tool" data-act="pan-tool" data-i18n-attr="aria-label:zoom.panTool;data-tip:zoom.panTool" aria-pressed="false">' + ICON.hand + '</button>' +
        '</div>' +
        '<span aria-hidden="true"></span>' +
        '<button type="button" class="de-icon-btn" data-act="zoom-out" data-i18n-attr="aria-label:zoom.out;data-tip:zoom.out">' + ICON.minus + '</button>' +
        '<button type="button" class="de-zoom-chip" data-act="toggle-zoom-menu" aria-haspopup="menu" aria-expanded="false" data-i18n-attr="aria-label:zoom.percent;data-tip:zoom.percentTip"><span data-el="zoom-pct">100%</span><i class="de-zoom-caret" aria-hidden="true">' + ICON.caretDown + '</i></button>' +
        '<button type="button" class="de-icon-btn" data-act="zoom-in" data-i18n-attr="aria-label:zoom.in;data-tip:zoom.in">' + ICON.plus + '</button>' +
        '<span aria-hidden="true"></span>' +
        '<button type="button" class="de-icon-btn de-aids-btn" data-act="toggle-aids-pop" aria-haspopup="dialog" aria-expanded="false" data-i18n-attr="aria-label:aids.title;data-tip:aids.title">' + ICON.gridSnap + '</button>' +
        '<button type="button" class="de-icon-btn de-preview-btn" data-act="preview-motion" data-i18n-attr="aria-label:zoom.previewMotion;data-tip:zoom.previewMotion">' + ICON.play + '</button>' +
      '</div>' +
      '<div class="de-dialog-scrim" data-el="color-dialog" hidden>' +
        '<section class="de-dialog" role="dialog" aria-modal="true" aria-labelledby="deColorTitle">' +
          '<header><h3 id="deColorTitle" data-i18n="editor.pickColor"></h3><button type="button" class="de-icon-btn" data-act="color-close" data-i18n-attr="aria-label:common.close">×</button></header>' +
          '<div class="de-color-current"><i data-el="color-dialog-swatch"></i><span data-el="color-dialog-value">#FFFFFF</span></div>' +
          '<div class="de-color-swatches" data-el="color-swatches"></div>' +
          '<label class="de-field"><span data-i18n="editor.customHex"></span><input data-el="color-hex" type="text" maxlength="7" placeholder="#RRGGBB" autocomplete="off"></label>' +
          '<footer><button type="button" class="de-btn" data-act="color-cancel" data-i18n="common.cancel"></button><button type="button" class="de-btn de-primary" data-act="color-apply" data-i18n="common.apply"></button></footer>' +
        '</section>' +
      '</div>' +
      '<div class="de-dialog-scrim" data-el="shortcuts-dialog" hidden>' +
        '<section class="de-dialog de-shortcuts-dialog" role="dialog" aria-modal="true" aria-labelledby="deShortcutsTitle">' +
          '<header><h3 id="deShortcutsTitle" data-i18n="shortcuts.editor.title"></h3><button type="button" class="de-icon-btn" data-act="shortcuts-close" data-i18n-attr="aria-label:common.close">×</button></header>' +
          '<div class="de-shortcuts-list" data-el="shortcuts-list"></div>' +
        '</section>' +
      '</div>' +
      '<div class="de-sr-only" data-el="aria-live" aria-live="polite"></div>';
    document.body.appendChild(root);
    pagesEl = root.querySelector('.de-pages-list');
    panelEl = root.querySelector('.de-inspector');

    overlay = document.createElement('div');
    overlay.className = 'de-overlay';
    overlay.innerHTML =
      '<div class="de-grid-layer"></div><div class="de-safe-layer"></div><div class="de-gap-layer"></div><div class="de-marquee"></div>' +
      '<div class="de-box"><span class="de-tag"></span>' +
        '<div class="de-ctx-float" role="toolbar" data-i18n-attr="aria-label:ctx.toolbar">' +
          '<button type="button" data-ctx-act="edit" data-i18n-attr="title:ctx.editText;aria-label:ctx.editText">' + ICON.edit + '</button>' +
          '<button type="button" data-ctx-act="copy" data-i18n-attr="title:ctx.duplicate;aria-label:ctx.duplicate">' + ICON.copy + '</button>' +
          '<button type="button" data-ctx-act="front" data-i18n-attr="title:editor.bringFront;aria-label:editor.bringFront">' + ICON.up + '</button>' +
          '<button type="button" data-ctx-act="z-back" data-i18n-attr="title:editor.sendBack;aria-label:editor.sendBack">' + ICON.down + '</button>' +
          '<button type="button" class="is-danger" data-ctx-act="delete" data-i18n-attr="title:ctx.delete;aria-label:ctx.delete">' + ICON.trash + '</button>' +
        '</div>' +
        '<button type="button" class="de-handle de-w" data-dir="w" data-i18n-attr="aria-label:ctx.resizeWidth"></button>' +
        '<button type="button" class="de-handle de-e" data-dir="e" data-i18n-attr="aria-label:ctx.resizeWidth"></button>' +
        '<button type="button" class="de-handle de-n" data-dir="n" data-i18n-attr="aria-label:ctx.resizeHeight"></button>' +
        '<button type="button" class="de-handle de-s" data-dir="s" data-i18n-attr="aria-label:ctx.resizeHeight"></button>' +
        '<button type="button" class="de-handle de-nw" data-dir="nw" data-i18n-attr="aria-label:ctx.resizeScale"></button>' +
        '<button type="button" class="de-handle de-ne" data-dir="ne" data-i18n-attr="aria-label:ctx.resizeScale"></button>' +
        '<button type="button" class="de-handle de-sw" data-dir="sw" data-i18n-attr="aria-label:ctx.resizeScale"></button>' +
        '<button type="button" class="de-handle de-se" data-dir="se" data-i18n-attr="aria-label:ctx.resizeScale"></button>' +
      '</div><div class="de-multi-boxes"></div><i class="de-guide de-guide-x"></i><i class="de-guide de-guide-y"></i>';
    stage.appendChild(overlay);
    box = overlay.querySelector('.de-box');
    tagEl = overlay.querySelector('.de-tag');
    guideX = overlay.querySelector('.de-guide-x');
    guideY = overlay.querySelector('.de-guide-y');
    versionPanel = root.querySelector('[data-el="version-panel"]');
    mediaInput = root.querySelector('[data-media-file]');
    pagePanel = root.querySelector('[data-el="page-panel"]');
    bindMenuNavigation(root.querySelector('[data-el="top-menu"]'), 'button:not(:disabled)');
    bindTooltips();
    enhanceSelects(root);

    root.addEventListener('click', (event) => {
      const zoomBtn = event.target.closest('[data-zoom-act], [data-zoom-preset]');
      if (zoomBtn) {
        const zAct = zoomBtn.dataset.zoomAct;
        const zPreset = zoomBtn.dataset.zoomPreset;
        if (zAct === 'fit') zoomFit();
        else if (zAct === 'actual') zoomActualSize();
        else if (zPreset) zoomToRealScale(Number(zPreset));
        toggleZoomMenu(false);
        return;
      }
      const btn = event.target.closest('button[data-act]');
      if (!btn) return;
      const act = btn.dataset.act;
      if (btn.closest('[data-el="top-menu"]')) {
        toggleTopMenu(false);
        const trigger = root.querySelector('[data-act="overflow"]');
        if (trigger) trigger.focus({ preventScroll: true });
      }
      if (btn.closest('[data-el="save-menu"]')) {
        toggleSaveMenu(false);
      }
      if (act === 'back') close();
      else if (act === 'undo') undo();
      else if (act === 'redo') redoAction();
      else if (act === 'preview-motion') previewMotion();
      else if (act === 'shortcuts') openShortcutsDialog();
      else if (act === 'toggle-design-more') toggleDesignMore();
      else if (act === 'toggle-advanced') toggleAdvanced();
      else if (act === 'toggle-aid') toggleAid();
      else if (act === 'toggle-aids-pop') toggleAidsPopover();
      else if (act === 'toggle-zoom-menu') toggleZoomMenu();
      else if (act === 'save-menu') toggleSaveMenu();
      else if (act === 'shortcuts-close') closeShortcutsDialog();
      else if (act === 'zoom-in') zoomBy(0.15);
      else if (act === 'zoom-out') zoomBy(-0.15);
      else if (act === 'zoom-reset' || act === 'zoom-fit') zoomFit();
      else if (act === 'zoom-100') zoomActualSize();
      else if (act === 'selection-tool') setSelectionTool(true, { silent: false, clear: false });
      else if (act === 'pan-tool') setPanTool(true);
      else if (act === 'open-page-color') openColorDialog('page', pageBackgroundColor());
      else if (act === 'open-accent-color') openColorDialog('accent', globalSettings.accent || defaultAccent);
      else if (act === 'open-text-color') openColorDialog('text', selected ? normalizeColorHex(getComputedStyle(selected.el).color) : '#000000');
      else if (act === 'text-bold') toggleTextStyle('bold');
      else if (act === 'text-italic') toggleTextStyle('italic');
      else if (act === 'text-underline') toggleTextStyle('underline');
      else if (act === 'color-close' || act === 'color-cancel') closeColorDialog();
      else if (act === 'color-apply') applyColorDialog();
      else if (act === 'group') groupSelection();
      else if (act === 'ungroup') ungroupSelection();
      else if (act === 'select-similar') selectSimilarBlocks();
      else if (act === 'group-font-down') scaleSelectionFont(0.95);
      else if (act === 'group-font-up') scaleSelectionFont(1.05);
      else if (act === 'lang-picker') {
        toggleTopMenu(false);
        toggleSaveMenu(false);
        toggleAidsPopover(false);
        toggleZoomMenu(false);
        toggleVersions(false);
        ensureEditorLocalePicker().toggle(btn);
      } else if (act === 'theme-toggle') {
        const next = toggleChromeTheme();
        paintEditorThemeButton();
        showToast(t(next === 'dark' ? 'theme.darkActive' : 'theme.lightActive', undefined, editorLanguage), 1500);
      } else if (act === 'overflow') toggleTopMenu();
      else if (act === 'reset-element') resetSelected();
      else if (act === 'reset-page') resetPage();
      else if (act === 'reset-all') resetAll();
      else if (act === 'save-as') saveHtml({ asCopy: true });
      else if (act === 'versions') toggleVersions();
      else if (act === 'versions-close') toggleVersions(false, true);
      else if (act === 'version-save') saveVersion();
      else if (act === 'version-initial') restoreInitialVersion();
      else if (act === 'editor-language') toggleEditorLanguage();
      else if (act === 'copy') duplicateSelectedBlocks();
      else if (act === 'delete') deleteSelectedBlocks();
      else if (act === 'align-left') alignSelection('left');
      else if (act === 'align-hcenter') alignSelection('hcenter');
      else if (act === 'align-right') alignSelection('right');
      else if (act === 'align-top') alignSelection('top');
      else if (act === 'align-vcenter') alignSelection('vcenter');
      else if (act === 'align-bottom') alignSelection('bottom');
      else if (act === 'distribute-h') distributeSelection('horizontal');
      else if (act === 'distribute-v') distributeSelection('vertical');
      else if (act === 'front') changeZOrder('front');
      else if (act === 'z-back') changeZOrder('back');
      else if (act === 'text-left') setTextAlign('left');
      else if (act === 'text-center') setTextAlign('center');
      else if (act === 'text-right') setTextAlign('right');
      else if (act === 'save') saveHtml();
      else if (act === 'pdf') {
        if (editing) commitText();
        toggleTopMenu(false);
        toggleSaveMenu(false);
        toggleAidsPopover(false);
        toggleZoomMenu(false);
        if (onExportPdf) onExportPdf();
      } else if (act === 'font-down') adjustFont(-1);
      else if (act === 'font-up') adjustFont(1);
      else if (act === 'parent') selected && selected.parent && selectBlock(selected.parent);
      else if (act === 'clear') clearSelection();
      else if (act === 'edit') selected && enterTextEdit(selected);
      else if (act === 'reset') resetSelected();
      else if (act === 'page-bg-reset') updatePageSetting('background', '');
      else {
        const tab = btn.dataset.pageTab;
        if (tab) setPagePanelTab(tab);
      }
    });
    root.addEventListener('dblclick', (event) => {
      if (event.target.closest('[data-act="toggle-zoom-menu"]')) {
        toggleZoomMenu(false);
        zoomFit();
      }
    });
    root.addEventListener('pointerdown', (event) => {
      const topMenu = root.querySelector('[data-el="top-menu"]');
      if (topMenu && !topMenu.hidden && !event.target.closest('[data-el="top-menu"]') && !event.target.closest('[data-act="overflow"]')) toggleTopMenu(false);
      const saveMenu = root.querySelector('[data-el="save-menu"]');
      if (saveMenu && !saveMenu.hidden && !event.target.closest('[data-el="save-menu"]') && !event.target.closest('[data-act="save-menu"]')) toggleSaveMenu(false);
      const aidsPop = root.querySelector('[data-el="aids-popover"]');
      if (aidsPop && !aidsPop.hidden && !event.target.closest('[data-el="aids-popover"]') && !event.target.closest('[data-act="toggle-aids-pop"]') && !event.target.closest('.de-select-list')) toggleAidsPopover(false);
      const zoomMenu = root.querySelector('[data-el="zoom-menu"]');
      if (zoomMenu && !zoomMenu.hidden && !event.target.closest('[data-el="zoom-menu"]') && !event.target.closest('[data-act="toggle-zoom-menu"]')) toggleZoomMenu(false);
      if (pageMenuEl && !event.target.closest('.de-page-menu-popup') && !event.target.closest('[data-page-menu]')) closePageMenu();
      if (versionPanel && !versionPanel.hidden && !event.target.closest('[data-el="version-panel"]') && !event.target.closest('[data-act="versions"]')) toggleVersions(false);
    });
    root.addEventListener('change', (event) => {
      if (numberScrub && numberScrub.started && event.target === numberScrub.input) return;
      if (event.target.matches && event.target.matches('[data-el="scale-link-box"]')) {
        scaleLinkBox = event.target.checked;
        fontScaleSession = null;
        return;
      }
      if (event.target.matches && event.target.matches('[data-el="group-scale-slider"]')) {
        commitFontScaleSession(Number(event.target.value) / 100);
        return;
      }
      if (event.target.matches('[data-media-file]')) {
        replaceMediaFromFile(event.target.files && event.target.files[0]);
        return;
      }
      if (event.target.dataset && event.target.dataset.dataField) {
        applyDataInput(event.target);
        return;
      }
      if (event.target.dataset.pageField) {
        updatePageSetting(event.target.dataset.pageField, event.target.value);
        return;
      }
      if (event.target.dataset.settingsField) {
        const field = event.target.dataset.settingsField;
        if (field === 'designSpec') applyDesignSpec(event.target.value);
        else if (field === 'font') applyFontTheme(event.target.value);
        else if (field === 'palette') applyPaletteTheme(event.target.value);
        else updateGlobalSetting(field, event.target.value);
        return;
      }
      if (event.target.dataset.pref) {
        updateEditorPref(event.target.dataset.pref, event.target);
        return;
      }
      const field = event.target.dataset && event.target.dataset.field;
      if (!field || !selected) return;
      if (field === 'x' || field === 'y') setPositionFromInput(field);
      else if (field === 'w') setWidthFromInput();
      else if (field === 'h') setHeightFromInput();
      else if (field === 'font') setFontFromInput();
      else if (field === 'z') setZFromInput();
      else if (field === 'lineHeight') setLineHeightFromInput();
      else if (field === 'alt' || field === 'credit' || field === 'fit' || field === 'position') setMediaField(field, event.target.value);
    });
    root.addEventListener('pointerdown', (event) => {
      if (event.target.matches('.de-dialog-scrim')) {
        if (event.target.dataset.el === 'color-dialog') closeColorDialog();
        else if (event.target.dataset.el === 'shortcuts-dialog') closeShortcutsDialog();
      }
    });
    root.addEventListener('input', (event) => {
      if (event.target.matches('[data-el="group-scale-slider"]')) {
        previewFontScaleSlider(Number(event.target.value) / 100);
      } else if (event.target.matches('[data-el="color-hex"]')) {
        const value = String(event.target.value || '').trim().toUpperCase();
        if (/^#[0-9A-F]{6}$/.test(value)) updateColorDialogPreview(value);
      }
    });
    overlay.addEventListener('pointerdown', onOverlayPointerDown);
    overlay.addEventListener('click', (event) => {
      const ctxBtn = event.target.closest('[data-ctx-act]');
      if (!ctxBtn) return;
      event.stopPropagation();
      const act = ctxBtn.dataset.ctxAct;
      if (act === 'edit' && selected) enterTextEdit(selected);
      else if (act === 'copy') duplicateSelectedBlocks();
      else if (act === 'front') changeZOrder('front');
      else if (act === 'z-back') changeZOrder('back');
      else if (act === 'delete') deleteSelectedBlocks();
    });
    overlay.addEventListener('contextmenu', (event) => {
      if (isOpen) event.preventDefault();
    });
    stage.addEventListener('click', onStageClick, true);
    stage.addEventListener('wheel', onEditorWheel, { passive: false });
    onStageCtxBound = (event) => { if (isOpen) event.preventDefault(); };
    stage.addEventListener('contextmenu', onStageCtxBound);
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('keyup', onKeyUp, true);
    window.addEventListener('pointerdown', onDocumentPointerDown, true);
    onResizeBound = () => {
      if (openSelectHost) closeSelect(false);
      if (aidsPopOpen) positionAidsPopover();
      if (zoomMenuOpen) positionZoomMenu();
      if (isOpen) {
        if (editorZoomMode === 'actual') {
          editorView.zoom = clamp(1 / canvasFitScale(), 0.25, 4);
          paintEditorView();
        } else {
          syncZoomUi();
        }
      }
      scheduleViewportGuard();
      queueOverlay();
    };
    onScrollBound = () => {
      if (!isOpen) return;
      if (openSelectHost) closeSelect(false);
      if (options.fit) options.fit();
      queueOverlay();
    };
    onBlurBound = () => { spaceDown = false; };
    onBeforeUnloadBound = (event) => {
      if (!isOpen || revision === savedRevision) return;
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('resize', onResizeBound);
    window.addEventListener('scroll', onScrollBound, { passive: true });
    window.addEventListener('blur', onBlurBound);
    window.addEventListener('beforeunload', onBeforeUnloadBound);
    if (panelEl) panelEl.addEventListener('scroll', () => { if (openSelectHost) closeSelect(false); }, { passive: true });
    pagesEl.addEventListener('click', (event) => {
      if (suppressPageClick) {
        suppressPageClick = false;
        return;
      }
      const menuBtn = event.target.closest('[data-page-menu]');
      if (menuBtn) {
        event.stopPropagation();
        const menuIndex = Number(menuBtn.dataset.pageMenu);
        if (pageMenuEl && pageMenuIndex === menuIndex) {
          closePageMenu();
          return;
        }
        openPageMenu(menuIndex, menuBtn);
        return;
      }
      const button = event.target.closest('[data-page]');
      if (!button) return;
      jumpTo(Number(button.dataset.page));
    });
    pagesEl.addEventListener('pointerdown', onPagePointerDown);
    pagesEl.addEventListener('keydown', (event) => {
      if (event.target.closest('[data-page-menu]')) return;
      const row = event.target.closest('[data-page]');
      if (!row) return;
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        jumpTo(Number(row.dataset.page));
      } else if (event.altKey && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) {
        event.preventDefault();
        const from = Number(row.dataset.page);
        movePageTo(from, from + (event.key === 'ArrowUp' ? -1 : 1));
      }
    });
    root.querySelector('.de-page-tools').addEventListener('click', (event) => {
      const button = event.target.closest('[data-page-act]');
      if (button) pageAction(button.dataset.pageAct);
    });
    root.querySelector('[data-el="version-list"]').addEventListener('click', (event) => {
      const persisted = event.target.closest('[data-persisted-version]');
      if (persisted) {
        restorePersistedVersion(persisted.dataset.persistedVersion);
        return;
      }
      const button = event.target.closest('[data-version]');
      if (button) restoreVersion(Number(button.dataset.version));
    });
    pagePanel.addEventListener('click', (event) => {
      const tab = event.target.closest('[data-page-tab]');
      if (tab) setPagePanelTab(tab.dataset.pageTab);
      const pageBtn = event.target.closest('[data-page-act]');
      if (pageBtn) pageAction(pageBtn.dataset.pageAct);
    });
    root.querySelector('[data-el="color-swatches"]').addEventListener('click', (event) => {
      const swatch = event.target.closest('[data-color-value]');
      if (swatch) {
        const val = swatch.dataset.colorValue;
        const input = root.querySelector('[data-el="color-hex"]');
        if (input) input.value = val;
        updateColorDialogPreview(val);
      }
    });
    const controls = root.querySelector('.de-controls');
    if (controls) controls.addEventListener('pointerdown', onNumberScrubDown);
    const canvasSlot = root.querySelector('.de-canvas-slot');
    if (canvasSlot) {
      canvasSlot.addEventListener('pointerdown', (event) => {
        if (!isOpen || editing || gesture) return;
        if (event.button === 1 || event.button === 2) {
          event.preventDefault();
          startPan(event);
          return;
        }
        if (spaceDown) {
          event.preventDefault();
          startPan(event);
          return;
        }
        if (event.target.closest('.de-overlay')) return;
        clearSelection();
      });
      canvasSlot.addEventListener('contextmenu', (event) => {
        if (isOpen) event.preventDefault();
      });
    }
  }

  let thumbHydrateRaf = 0;

  function cancelThumbHydrate() {
    if (thumbHydrateRaf) { cancelAnimationFrame(thumbHydrateRaf); thumbHydrateRaf = 0; }
  }

  function renderPages() {
    if (pageMenuEl) closePageMenu();
    cancelThumbHydrate();
    const current = getIndex();
    pagesEl.innerHTML = slides.map((slide, index) =>
      `<div class="de-page${index === current ? ' is-current' : ''}" data-page="${index}" role="button" tabindex="0" aria-current="${index === current ? 'page' : 'false'}" aria-label="${escHtml(pad2(index + 1) + ' ' + (slide.dataset.title || `Slide ${index + 1}`))}">` +
        `<span class="de-page-thumb" aria-hidden="true"></span>` +
        `<span class="de-page-meta">` +
          `<b class="de-page-num">${pad2(index + 1)}</b>` +
          `<span class="de-page-title">${escHtml(slide.dataset.title || `Slide ${index + 1}`)}</span>` +
          `<button type="button" class="de-page-more" data-page-menu="${index}" aria-label="${escHtml(t('pageMenu.label', { num: index + 1 }, editorLanguage))}" aria-haspopup="menu" aria-expanded="false">${ICON.moreVert}</button>` +
        `</span>` +
      `</div>`
    ).join('');
    const firstThumb = pagesEl.querySelector('.de-page-thumb');
    const thumbW = (firstThumb && firstThumb.clientWidth) || 200;
    pagesEl.style.setProperty('--thumb-scale', String(thumbW / W));
    const priorityStart = Math.max(0, current - 3);
    const priorityEnd = Math.min(slides.length - 1, current + 4);
    const queue = [];
    for (let idx = 0; idx < slides.length; idx += 1) {
      if (idx >= priorityStart && idx <= priorityEnd) renderThumbnail(idx, slides[idx]);
      else queue.push(idx);
    }
    const pump = () => {
      thumbHydrateRaf = 0;
      if (!isOpen || !pagesEl || !queue.length) return;
      const batch = queue.splice(0, 3);
      for (const idx of batch) {
        if (slides[idx]) renderThumbnail(idx, slides[idx]);
      }
      if (queue.length) thumbHydrateRaf = requestAnimationFrame(pump);
    };
    if (queue.length) thumbHydrateRaf = requestAnimationFrame(pump);
    root.querySelector('[data-el="page-count"]').textContent = String(slides.length);
    scheduleUiLanguage();
  }

  function renderThumbnail(index, slide = slides[index]) {
    if (!pagesEl || !slide) return;
    const host = pagesEl.querySelector(`.de-page[data-page="${index}"] .de-page-thumb`);
    if (!host) return;
    const source = cleanDocSlide(slide);
    source.querySelectorAll('[id]').forEach((node) => node.removeAttribute('id'));
    source.querySelectorAll('button, a, input, select, textarea, [tabindex]').forEach((node) => {
      node.setAttribute('tabindex', '-1');
      if (node.matches('button, a, input, select, textarea')) node.setAttribute('inert', '');
    });
    const canvas = document.createElement('div');
    canvas.className = 'de-page-canvas';
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    canvas.appendChild(document.importNode(source, true));
    host.replaceChildren(canvas);
  }

  function updatePageCaption(index, slide = slides[index]) {
    if (!pagesEl || !slide) return;
    const label = pagesEl.querySelector(`.de-page[data-page="${index}"] .de-page-meta span`);
    if (label) label.textContent = slide.dataset.title || `Slide ${index + 1}`;
  }

  function refreshPagePreview(index) {
    renderThumbnail(index);
    updatePageCaption(index);
  }

  function normalizeColorHex(value) {
    const text = String(value || '').trim();
    const hex = text.match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i);
    if (hex) {
      const raw = hex[1].length === 3 ? hex[1].split('').map((c) => c + c).join('') : hex[1];
      return '#' + raw.toUpperCase();
    }
    const match = text.match(/rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:\s*[,/]\s*([\d.]+))?\s*\)/i);
    if (!match) return '#FFFFFF';
    if (match[4] !== undefined && Number(match[4]) <= 0.01) return '';
    return '#' + [match[1], match[2], match[3]].map((part) => Math.round(Number(part)).toString(16).padStart(2, '0')).join('').toUpperCase();
  }

  function setPagePanelTab(tab) {
    if (!pagePanel) return;
    const next = tab === 'deck' ? 'deck' : 'page';
    const tabsWrap = pagePanel.querySelector('.de-tabs');
    if (tabsWrap) tabsWrap.dataset.tab = next;
    pagePanel.querySelectorAll('[data-page-tab]').forEach((button) => {
      const active = button.dataset.pageTab === next;
      button.setAttribute('aria-selected', active ? 'true' : 'false');
      button.classList.toggle('is-active', active);
      button.tabIndex = active ? 0 : -1;
    });
    pagePanel.querySelectorAll('[data-page-panel]').forEach((panel) => {
      panel.hidden = panel.dataset.pagePanel !== next;
    });
  }

  function localizeEntry(item, field = 'label', lang = editorLanguage) {
    if (!item || typeof item !== 'object') return '';
    const keyProp = field === 'cjkNote' ? 'noteKey' : (field === 'description' ? 'descKey' : field + 'Key');
    if (item[keyProp]) {
      const translated = t(item[keyProp], undefined, lang);
      if (translated) return translated;
    }
    const mapKey = field === 'label' ? 'labels' : (field === 'description' ? 'descriptions' : (field === 'cjkNote' ? 'cjkNotes' : field + 's'));
    const map = item[mapKey];
    if (map && typeof map === 'object') {
      if (map[lang]) return String(map[lang]);
      const base = String(lang || '').startsWith('zh-Hant') ? 'zh-TW' : (String(lang || '').startsWith('zh') ? 'zh-CN' : 'en');
      if (map[base]) return String(map[base]);
    }
    return item[field] != null ? String(item[field]) : '';
  }

  function renderPagePanel() {
    if (!pagePanel || selected) return;
    const slide = slides[getIndex()];
    if (!slide) return;
    const pNum = pad2(getIndex() + 1);
    const titleFmt = t('editor.slideLabel', { num: pNum }, editorLanguage);
    const selIdEl = root && root.querySelector('[data-el="sel-id"]');
    if (selIdEl) selIdEl.textContent = titleFmt;
    const deletePageButton = pagePanel.querySelector('[data-page-act="delete"]');
    if (deletePageButton) deletePageButton.disabled = slides.length <= 1;
    const set = (selector, value) => {
      const el = pagePanel.querySelector(selector);
      if (el && document.activeElement !== el) el.value = value;
    };
    set('[data-page-field="title"]', slide.dataset.title || '');
    set('[data-settings-field="deckTitle"]', globalSettings.deckTitle || deckTitle);
    set('[data-settings-field="saveName"]', globalSettings.saveName || saveName);
    const specSelect = pagePanel.querySelector('[data-settings-field="designSpec"]');
    if (specSelect) {
      specSelect.innerHTML = designSpecs.map((spec) =>
        '<option value="' + escHtml(spec.id) + '">' + escHtml(localizeEntry(spec, 'label')) + '</option>'
      ).join('') + '<option value="custom">' + escHtml(t('editor.custom', undefined, editorLanguage)) + '</option>';
      specSelect.value = designSpecs.some((spec) => spec.id === globalSettings.designSpec)
        ? globalSettings.designSpec
        : 'custom';
    }
    const customBadge = pagePanel.querySelector('[data-el="design-custom-badge"]');
    if (customBadge) customBadge.hidden = !globalSettings.designCustomized;
    const specDescEl = pagePanel.querySelector('[data-el="design-spec-desc"]');
    if (specDescEl) {
      const activeSpec = designSpecs.find((spec) => spec.id === globalSettings.designSpec);
      const desc = activeSpec ? localizeEntry(activeSpec, 'description') : '';
      const hint = t('editor.designSpecHint', undefined, editorLanguage);
      specDescEl.textContent = desc || hint;
      specDescEl.hidden = !specDescEl.textContent;
    }
    const designMore = pagePanel.querySelector('[data-el="design-more"]');
    if (designMore) designMore.hidden = !designMoreOpen;
    const designToggle = pagePanel.querySelector('[data-act="toggle-design-more"]');
    if (designToggle) designToggle.setAttribute('aria-expanded', designMoreOpen ? 'true' : 'false');

    const pageColor = pageBackgroundColor();
    const pageSwatch = pagePanel.querySelector('[data-el="page-color-swatch"]');
    const currentSlide = slides[getIndex()];
    const rawBgImg = currentSlide && !currentSlide.style.backgroundColor ? getComputedStyle(currentSlide).backgroundImage : '';
    const isGradBg = Boolean(rawBgImg && rawBgImg !== 'none' && /gradient/i.test(rawBgImg));
    if (pageSwatch) pageSwatch.style.background = isGradBg ? rawBgImg : pageColor;
    const pageValue = pagePanel.querySelector('[data-el="page-color-value"]');
    const gradWord = t('editor.gradient', undefined, editorLanguage);
    if (pageValue) pageValue.textContent = isGradBg ? (pageColor + ' · ' + gradWord) : pageColor;
    const accent = globalSettings.accent || defaultAccent;
    const accentSwatch = pagePanel.querySelector('[data-el="accent-color-swatch"]');
    if (accentSwatch) accentSwatch.style.background = accent;
    const accentValue = pagePanel.querySelector('[data-el="accent-color-value"]');
    if (accentValue) accentValue.textContent = accent;

    const theme = themeConfig || {};
    const fonts = theme.fonts || [];
    const palettes = theme.palettes || [];
    const fontSelect = pagePanel.querySelector('[data-settings-field="font"]');
    if (fontSelect) {
      fontSelect.innerHTML = fonts.map((font) =>
        '<option value="' + escHtml(font.id) + '">' + escHtml(localizeEntry(font, 'label')) + '</option>'
      ).join('');
      if (globalSettings.font && !fonts.some((font) => font.id === globalSettings.font)) {
        fontSelect.insertAdjacentHTML('beforeend', '<option value="' + escHtml(globalSettings.font) + '">Custom</option>');
      }
      fontSelect.value = globalSettings.font || (fonts[0] && fonts[0].id) || '';
    }
    const activeFont = fonts.find((font) => font.id === globalSettings.font) || fonts[0];
    const fontPreview = pagePanel.querySelector('[data-el="font-preview"]');
    if (fontPreview && activeFont) {
      const fTitleSample = t('editor.fontSampleTitle', undefined, editorLanguage);
      const fBodySample = t('editor.fontSampleBody', undefined, editorLanguage);
      const cjkNote = localizeEntry(activeFont, 'cjkNote');
      fontPreview.title = [localizeEntry(activeFont, 'label') || '', activeFont.license || 'system fallback', cjkNote].filter(Boolean).join(' · ');
      const metaNote = cjkNote || localizeEntry(activeFont, 'label') || '';
      const metaLic = activeFont.license || 'SIL OFL 1.1';
      const metaParts = [metaNote];
      if (metaLic && !metaNote.includes(metaLic)) metaParts.push(metaLic);
      fontPreview.innerHTML =
        '<b style="font-family:' + escHtml(activeFont.serif) + '">' + escHtml(fTitleSample) + '</b>' +
        '<span style="font-family:' + escHtml(activeFont.sans) + '">' + escHtml(fBodySample) + ' · Regular</span>' +
        '<em style="font-family:' + escHtml(activeFont.number || activeFont.sans) + '">0123456789 · tabular</em>' +
        '<small class="de-font-meta">' + escHtml(metaParts.filter(Boolean).join(' · ')) + '</small>';
    }

    const paletteSelect = pagePanel.querySelector('[data-settings-field="palette"]');
    if (paletteSelect) {
      paletteSelect.innerHTML = palettes.map((palette) =>
        '<option value="' + escHtml(palette.id) + '">' + escHtml(localizeEntry(palette, 'label')) + '</option>'
      ).join('');
      const custom = globalSettings.palette === 'custom' || !palettes.some((palette) => palette.id === globalSettings.palette);
      if (custom) paletteSelect.insertAdjacentHTML('beforeend', '<option value="custom">' + escHtml(t('editor.customAccent', undefined, editorLanguage)) + '</option>');
      paletteSelect.value = custom ? 'custom' : globalSettings.palette;
    }
    const activePalette = palettes.find((palette) => palette.id === globalSettings.palette);
    const palettePreview = pagePanel.querySelector('[data-el="palette-preview"]');
    if (palettePreview) {
      const colors = activePalette
        ? activePalette.preview
        : (theme.paletteColors ? Object.values(theme.paletteColors(globalSettings)) : [accent]);
      palettePreview.innerHTML = colors.map((color) => '<i style="background:' + escHtml(color) + '"></i>').join('');
    }

    const librarySelect = pagePanel.querySelector('[data-pref="iconLibrary"]');
    if (librarySelect) {
      const groups = [
        [t('editor.iconGroupBundled', undefined, editorLanguage), iconLibraries.filter((library) => library.tier === 'bundled')],
        [t('editor.iconGroupOptional', undefined, editorLanguage), iconLibraries.filter((library) => library.tier === 'optional')],
      ];
      const onDemand = t('editor.onDemand', undefined, editorLanguage);
      librarySelect.innerHTML = groups.map(([label, list]) => list.length
        ? '<optgroup label="' + escHtml(label) + '">' + list.map((library) => {
            const suffix = library.tier === 'optional' ? ' · ' + onDemand : (library.license ? ' · ' + library.license : '');
            return '<option value="' + escHtml(library.id) + '">' + escHtml(library.label + suffix) + '</option>';
          }).join('') + '</optgroup>'
        : '').join('');
      if (!iconLibraries.some((library) => library.id === editorPrefs.iconLibrary)) {
        editorPrefs.iconLibrary = defaultIconFamily;
      }
      librarySelect.value = editorPrefs.iconLibrary;
    }
    root.querySelectorAll('[data-pref]').forEach((input) => {
      const key = input.dataset.pref;
      if (input.type === 'checkbox') input.checked = Boolean(editorPrefs[key]);
      else input.value = String(editorPrefs[key]);
    });
    refreshSelects(root);
    renderIconLibrary();
    scheduleUiLanguage();
  }

  function renderIconLibrary() {
    if (!pagePanel) return;
    const status = pagePanel.querySelector('[data-el="icon-family-status"]');
    const hint = pagePanel.querySelector('[data-el="icon-family-hint"]');
    const strip = pagePanel.querySelector('[data-el="icon-preview-strip"]');
    const family = iconLibraries.find((item) => item.id === editorPrefs.iconLibrary);
    if (hint && family) {
      const tierLabel = t(family.tier === 'optional' ? 'editor.onDemand' : 'editor.iconTierBundled', undefined, editorLanguage);
      hint.textContent = [t('editor.iconFamilyHint', undefined, editorLanguage), tierLabel, family.license || ''].filter(Boolean).join(' · ');
    }
    if (strip) {
      if (family && family.icons) {
        const html = ICON_PREVIEW_SEMANTICS.map((sem) => {
          const svg = resolveIconSvg(family.id, sem);
          return svg ? '<span>' + svg + '</span>' : '';
        }).filter(Boolean).join('');
        strip.innerHTML = html;
        strip.hidden = !html;
      } else {
        strip.innerHTML = '';
        strip.hidden = true;
      }
    }
    if (!status) return;
    if (iconFetchInFlight) {
      status.hidden = false;
      status.textContent = t('editor.iconFetching', { name: family ? family.label : editorPrefs.iconLibrary }, editorLanguage);
      return;
    }
    if (!family || family.icons) {
      status.hidden = true;
      status.textContent = '';
      return;
    }
    status.hidden = false;
    status.textContent = t('editor.iconNotCached', undefined, editorLanguage);
  }

  function updatePageSetting(field, value) {
    if (!['title', 'notes', 'background'].includes(field)) return;
    applyStructuralMutation(t('history.pageProps', undefined, editorLanguage), ({ slides: docSlides, currentIndex }) => {
      const slide = docSlides[currentIndex];
      if (!slide) return { cancel: true };
      if (field === 'title') slide.dataset.title = String(value || '').trim() || `Slide ${currentIndex + 1}`;
      else if (field === 'notes') slide.dataset.note = String(value || '');
      else {
        if (value) {
          slide.style.backgroundImage = 'none';
          slide.style.backgroundColor = value;
        } else {
          slide.style.removeProperty('background-color');
          slide.style.removeProperty('background-image');
        }
      }
      return { pageIndex: currentIndex };
    });
    renderPagePanel();
  }

  function toggleDesignMore(force) {
    designMoreOpen = force === undefined ? !designMoreOpen : Boolean(force);
    renderPagePanel();
  }

  function paintAdvanced() {
    if (!root) return;
    const body = root.querySelector('[data-el="advanced-body"]');
    const toggle = root.querySelector('[data-act="toggle-advanced"]');
    if (body) body.hidden = !advancedOpen;
    if (toggle) toggle.setAttribute('aria-expanded', advancedOpen ? 'true' : 'false');
  }

  function toggleAdvanced(force) {
    advancedOpen = force === undefined ? !advancedOpen : Boolean(force);
    editorPrefs.advancedOpen = advancedOpen;
    persistEditorPrefs();
    paintAdvanced();
  }

  function paintAid() {
    if (!root) return;
    const summary = root.querySelector('[data-el="aid-summary"]');
    if (summary) {
      const on = [];
      if (editorPrefs.smartSnap) on.push(t('aids.chipSnap', undefined, editorLanguage));
      if (editorPrefs.autoSpacing) on.push(t('aids.chipSpacing', undefined, editorLanguage));
      if (editorPrefs.showGrid) on.push(t('aids.chipGrid', undefined, editorLanguage));
      if (editorPrefs.showSafe) on.push(t('aids.chipSafe', undefined, editorLanguage));
      summary.textContent = on.length ? on.join(' · ') : (editorLanguage === 'en' ? 'All off' : (t('aids.allOff', undefined, editorLanguage)));
    }
  }

  function positionAidsPopover() {
    if (!root) return;
    const pop = root.querySelector('[data-el="aids-popover"]');
    const btn = root.querySelector('[data-act="toggle-aids-pop"]');
    if (!pop || !btn) return;
    const br = btn.getBoundingClientRect();
    const popW = pop.offsetWidth || 296;
    const left = clamp(Math.round(br.left + br.width / 2 - popW / 2), 12, Math.max(12, window.innerWidth - popW - 12));
    const bar = root.querySelector('[data-el="zoom-bar"]');
    const barTop = bar ? bar.getBoundingClientRect().top : br.top;
    const bottom = Math.max(12, Math.round(window.innerHeight - barTop + 8));
    pop.style.left = left + 'px';
    pop.style.bottom = bottom + 'px';
  }

  function toggleAidsPopover(force) {
    if (!root) return;
    const pop = root.querySelector('[data-el="aids-popover"]');
    const btn = root.querySelector('[data-act="toggle-aids-pop"]');
    if (!pop) return;
    const next = force === undefined ? pop.hidden : Boolean(force);
    aidsPopOpen = next;
    if (next) {
      toggleTopMenu(false);
      toggleSaveMenu(false);
      toggleZoomMenu(false);
      toggleVersions(false);
      closePageMenu();
      paintAid();
    }
    pop.hidden = !next;
    if (next) {
      hideTip();
      const activeToast = document.querySelector('.dc-toast.is-open');
      if (activeToast) activeToast.classList.remove('is-open');
      positionAidsPopover();
    }
    if (btn) btn.setAttribute('aria-expanded', next ? 'true' : 'false');
    if (next) scheduleUiLanguage();
  }

  function positionZoomMenu() {
    if (!root) return;
    const menu = root.querySelector('[data-el="zoom-menu"]');
    const btn = root.querySelector('[data-act="toggle-zoom-menu"]');
    if (!menu || !btn) return;
    const br = btn.getBoundingClientRect();
    const mw = menu.offsetWidth || 224;
    const left = clamp(Math.round(br.left + br.width / 2 - mw / 2), 12, Math.max(12, window.innerWidth - mw - 12));
    const bar = root.querySelector('[data-el="zoom-bar"]');
    const barTop = bar ? bar.getBoundingClientRect().top : br.top;
    const bottom = Math.max(12, Math.round(window.innerHeight - barTop + 8));
    menu.style.left = left + 'px';
    menu.style.bottom = bottom + 'px';
  }

  function toggleZoomMenu(force) {
    if (!root) return;
    const menu = root.querySelector('[data-el="zoom-menu"]');
    const btn = root.querySelector('[data-act="toggle-zoom-menu"]');
    if (!menu) return;
    const next = force === undefined ? menu.hidden : Boolean(force);
    zoomMenuOpen = next;
    if (next) {
      toggleTopMenu(false);
      toggleSaveMenu(false);
      toggleAidsPopover(false);
      toggleVersions(false);
      closePageMenu();
      syncZoomUi();
    }
    menu.hidden = !next;
    if (next) {
      hideTip();
      const activeToast = document.querySelector('.dc-toast.is-open');
      if (activeToast) activeToast.classList.remove('is-open');
      positionZoomMenu();
      bindMenuNavigation(menu, 'button:not(:disabled)');
      scheduleUiLanguage();
    }
    if (btn) btn.setAttribute('aria-expanded', next ? 'true' : 'false');
  }

  function toggleSaveMenu(force) {
    if (!root) return;
    const menu = root.querySelector('[data-el="save-menu"]');
    const btn = root.querySelector('[data-act="save-menu"]');
    if (!menu) return;
    const next = force === undefined ? menu.hidden : Boolean(force);
    if (next) {
      hideTip();
      closeLocalePicker();
      toggleTopMenu(false);
      toggleAidsPopover(false);
      toggleZoomMenu(false);
      toggleVersions(false);
      closePageMenu();
    }
    menu.hidden = !next;
    if (btn) btn.setAttribute('aria-expanded', next ? 'true' : 'false');
    if (next) scheduleUiLanguage();
  }

  function setPanTool(active, silent = false) {
    panTool = Boolean(active);
    if (panTool) {
      selectionTool = false;
      clearSelection();
    } else {
      selectionTool = true;
    }
    if (root) {
      const selBtn = root.querySelector('[data-act="selection-tool"]');
      const panBtn = root.querySelector('[data-act="pan-tool"]');
      const seg = root.querySelector('[data-el="tool-seg"]');
      if (seg) seg.dataset.tool = panTool ? 'pan' : 'select';
      if (selBtn) selBtn.setAttribute('aria-pressed', selectionTool ? 'true' : 'false');
      if (panBtn) panBtn.setAttribute('aria-pressed', panTool ? 'true' : 'false');
      root.classList.toggle('is-selection-tool', selectionTool);
      root.classList.toggle('is-pan-tool', panTool);
    }
    if (overlay) {
      overlay.classList.toggle('is-selection-tool', selectionTool);
      overlay.classList.toggle('is-pan-tool', panTool);
    }
    if (!silent) showToast(t(panTool ? 'toast.panToolOn' : 'toast.selectToolOn', undefined, editorLanguage));
  }

  function toggleTextStyle(kind) {
    if (!selected || (!selected.font && !selected.editText)) return;
    const before = captureState(selected);
    const cs = getComputedStyle(selected.el);
    if (kind === 'bold') {
      const isBold = (parseInt(cs.fontWeight, 10) || 400) >= 600;
      selected.el.style.fontWeight = isBold ? '400' : '700';
    } else if (kind === 'italic') {
      selected.el.style.fontStyle = cs.fontStyle === 'italic' ? 'normal' : 'italic';
    } else if (kind === 'underline') {
      const cur = cs.textDecorationLine || cs.textDecoration || '';
      selected.el.style.textDecoration = cur.includes('underline') ? 'none' : 'underline';
    }
    record(t('history.textStyle', undefined, editorLanguage), [{ block: selected, before, after: captureState(selected) }]);
    syncInspector(true);
  }

  function toggleAid(force) {
    aidOpen = force === undefined ? !aidOpen : Boolean(force);
    editorPrefs.aidOpen = aidOpen;
    persistEditorPrefs();
    paintAid();
  }

  function applyDesignSpec(id) {
    if (id === 'custom') {
      if (!applyThemeSettings({ designSpec: 'custom', designCustomized: true }, t('history.customDesignSpec', undefined, editorLanguage))) return;
      renderPagePanel();
      return;
    }
    const spec = designSpecs.find((item) => item.id === id);
    if (!spec) return;
    const settings = {
      ...(spec.settings || {}),
      designSpec: spec.id,
      designCustomized: false,
    };
    const palettePreset = settings.palette
      && ((themeConfig && themeConfig.palettes) || []).find((palette) => palette.id === settings.palette);
    if (palettePreset && palettePreset.accent) settings.accent = palettePreset.accent;
    const nextIcon = settings.iconLibrary;
    const iconFamily = iconLibraries.find((library) => library.id === nextIcon);
    const canUseIcons = Boolean(iconFamily && iconFamily.icons);
    const iconChanged = canUseIcons && nextIcon !== editorPrefs.iconLibrary;
    const themeChanged = JSON.stringify(globalSettings) !== JSON.stringify({ ...globalSettings, ...settings });
    if (!themeChanged && !iconChanged) return;
    let applied = false;
    if (themeChanged) {
      applied = applyThemeSettings(settings, t('history.applyDesignSpec', { name: localizeEntry(spec, 'label') }, editorLanguage), iconChanged
        ? (doc) => { replaceIconFamilyInDoc(doc, nextIcon); }
        : null);
    } else if (document.querySelector('.slide [data-icon-name]')) {
      applied = applyStructuralMutation(t('history.applyDesignSpec', { name: localizeEntry(spec, 'label') }, editorLanguage), ({ doc, currentIndex }) => {
        if (!replaceIconFamilyInDoc(doc, nextIcon)) return { cancel: true };
        return { pageIndex: currentIndex };
      });
    } else {
      applied = true;
    }
    if (!applied) return;
    if (canUseIcons) {
      editorPrefs.iconLibrary = nextIcon;
      editorPrefs.iconLibraryTouched = true;
      persistEditorPrefs();
    }
    renderPagePanel();
    if (iconChanged && !themeChanged) showToast(t('toast.iconSwitched', { name: iconFamily.label }, editorLanguage));
  }

  function applyFontTheme(id) {
    if (!applyThemeSettings({ font: id, designCustomized: true }, t('history.fontChange', undefined, editorLanguage))) return;
    renderPagePanel();
  }

  function applyPaletteTheme(id) {
    const preset = themeConfig && (themeConfig.palettes || []).find((item) => item.id === id);
    if (!preset) return;
    if (!applyThemeSettings({ palette: id, accent: preset.accent, designCustomized: true }, t('history.paletteChange', undefined, editorLanguage))) return;
    renderPagePanel();
  }

  function applyAccentColor(value) {
    if (!/^#[0-9a-f]{6}$/i.test(String(value || ''))) return;
    if (!applyThemeSettings({ palette: 'custom', accent: String(value).toUpperCase(), designCustomized: true }, t('history.accentChange', undefined, editorLanguage))) return;
    renderPagePanel();
  }

  function pageBackgroundColor() {
    const slide = slides[getIndex()];
    if (!slide) return '#FFFFFF';
    if (slide.style.backgroundColor) return normalizeColorHex(slide.style.backgroundColor) || '#FFFFFF';
    const bgImg = getComputedStyle(slide).backgroundImage;
    if (bgImg && bgImg !== 'none' && /gradient/i.test(bgImg)) {
      const m = bgImg.match(/rgba?\(\s*[\d.]+\s*,\s*[\d.]+\s*,\s*[\d.]+/i) || bgImg.match(/#[0-9a-f]{3,6}/i);
      if (m) return normalizeColorHex(m[0]) || '#061F79';
    }
    return normalizeColorHex(getComputedStyle(slide).backgroundColor) || '#FFFFFF';
  }

  function updateColorDialogPreview(value) {
    if (!root) return;
    const normalized = normalizeColorHex(value);
    if (!normalized || !/^#[0-9A-F]{6}$/.test(normalized)) return;
    const swatch = root.querySelector('[data-el="color-dialog-swatch"]');
    const label = root.querySelector('[data-el="color-dialog-value"]');
    const input = root.querySelector('[data-el="color-hex"]');
    if (swatch) swatch.style.background = normalized;
    if (label) label.textContent = normalized;
    if (input && input !== document.activeElement) input.value = normalized;
  }

  function openColorDialog(target, value) {
    if (!root) return;
    toggleTopMenu(false);
    toggleSaveMenu(false);
    toggleAidsPopover(false);
    toggleZoomMenu(false);
    toggleVersions(false);
    closePageMenu();
    if (openSelectHost) closeSelect(false);
    colorDialogTarget = target;
    colorDialogReturnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const scrim = root.querySelector('[data-el="color-dialog"]');
    const host = root.querySelector('[data-el="color-swatches"]');
    if (!scrim || !host) return;
    const titleEl = root.querySelector('#deColorTitle');
    if (titleEl) {
      titleEl.textContent = t(target === 'text' ? 'editor.textColor' : (target === 'accent' ? 'editor.customAccent' : 'editor.pageBg'), undefined, editorLanguage);
    }
    host.innerHTML = colorSwatches.map((color) =>
      '<button type="button" data-color-value="' + escHtml(color) + '" aria-label="' + escHtml(color) + '" aria-pressed="' + (color.toUpperCase() === String(value || '').toUpperCase() ? 'true' : 'false') + '" style="background:' + escHtml(color) + '"></button>'
    ).join('');
    const input = root.querySelector('[data-el="color-hex"]');
    if (input) input.value = value || '#FFFFFF';
    updateColorDialogPreview(value || '#FFFFFF');
    scrim.hidden = false;
    scheduleUiLanguage();
    requestAnimationFrame(() => input && input.focus({ preventScroll: true }));
  }

  function closeColorDialog() {
    if (!root) return;
    const scrim = root.querySelector('[data-el="color-dialog"]');
    if (scrim) scrim.hidden = true;
    colorDialogTarget = null;
    const returnFocus = colorDialogReturnFocus;
    colorDialogReturnFocus = null;
    if (returnFocus && returnFocus.isConnected) returnFocus.focus({ preventScroll: true });
  }

  function applyColorDialog() {
    if (!root || !colorDialogTarget) return;
    const input = root.querySelector('[data-el="color-hex"]');
    const raw = String(input && input.value || '').trim();
    if (!/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.test(raw)) {
      showToast(t('toast.invalidHex', undefined, editorLanguage));
      if (input) input.focus();
      return;
    }
    const value = normalizeColorHex(raw);
    const target = colorDialogTarget;
    closeColorDialog();
    if (target === 'page') updatePageSetting('background', value);
    else if (target === 'accent') applyAccentColor(value);
    else if (target === 'text' && selected && (selected.font || selected.editText)) {
      const before = captureState(selected);
      selected.el.style.color = value;
      record(t('history.textColor', undefined, editorLanguage), [{ block: selected, before, after: captureState(selected) }]);
      syncInspector(true);
    }
  }

  function shortcutPairs() {
    return [
      [t('save.saveHtml', undefined, editorLanguage), 'Ctrl / ⌘ + S'],
      [t('shortcuts.editor.selectTool', undefined, editorLanguage), t('shortcuts.editor.selectToolKeys', undefined, editorLanguage)],
      [t('shortcuts.editor.undoRedo', undefined, editorLanguage), 'Ctrl / ⌘ + Z  ·  Shift + Ctrl / ⌘ + Z'],
      [t('shortcuts.editor.duplicate', undefined, editorLanguage), 'Ctrl / ⌘ + D'],
      [t('shortcuts.editor.delete', undefined, editorLanguage), 'Delete / Backspace'],
      [t('shortcuts.editor.selectAll', undefined, editorLanguage), 'Ctrl / ⌘ + A'],
      [t('shortcuts.editor.group', undefined, editorLanguage), 'Ctrl / ⌘ + G  ·  Shift + Ctrl / ⌘ + G'],
      [t('shortcuts.editor.editOrUp', undefined, editorLanguage), 'Enter  ·  Esc'],
      [t('shortcuts.editor.nudge', undefined, editorLanguage), t('shortcuts.editor.nudgeKeys', undefined, editorLanguage)],
      [t('shortcuts.editor.drag', undefined, editorLanguage), t('shortcuts.editor.dragKeys', undefined, editorLanguage)],
      [t('shortcuts.editor.pageNav', undefined, editorLanguage), 'PageUp / PageDown  ·  Home / End'],
      [t('shortcuts.editor.pageReorder', undefined, editorLanguage), t('shortcuts.editor.pageReorderKeys', undefined, editorLanguage)],
      [t('shortcuts.editor.zoom', undefined, editorLanguage), t('shortcuts.editor.zoomKeys', undefined, editorLanguage)],
      [t('shortcuts.editor.pan', undefined, editorLanguage), t('shortcuts.editor.panKeys', undefined, editorLanguage)],
      [t('shortcuts.editor.help', undefined, editorLanguage), '?'],
    ];
  }

  function openShortcutsDialog() {
    if (!root) return;
    shortcutsDialogReturnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const scrim = root.querySelector('[data-el="shortcuts-dialog"]');
    const list = root.querySelector('[data-el="shortcuts-list"]');
    if (!scrim || !list) return;
    list.innerHTML = shortcutPairs().map(([label, keys]) =>
      '<div class="de-shortcut-row"><span>' + escHtml(label) + '</span><kbd>' + escHtml(keys) + '</kbd></div>'
    ).join('');
    scrim.hidden = false;
    scheduleUiLanguage();
    const close = root.querySelector('[data-act="shortcuts-close"]');
    if (close) requestAnimationFrame(() => close.focus({ preventScroll: true }));
  }

  function closeShortcutsDialog() {
    if (!root) return;
    const scrim = root.querySelector('[data-el="shortcuts-dialog"]');
    if (scrim) scrim.hidden = true;
    const returnFocus = shortcutsDialogReturnFocus;
    shortcutsDialogReturnFocus = null;
    if (returnFocus && returnFocus.isConnected) returnFocus.focus({ preventScroll: true });
  }

  function updateEditorPref(key, input) {
    if (key === 'iconLibrary') {
      const previous = editorPrefs.iconLibrary;
      applyIconFamily(input.value).then((ok) => {
        if (!ok && input.isConnected) input.value = previous;
      });
      return;
    }
    if (input.type === 'checkbox') editorPrefs[key] = input.checked;
    else if (key === 'grid') editorPrefs[key] = Number(input.value) || 20;
    else editorPrefs[key] = input.value;
    persistEditorPrefs();
    paintAid();
    updateOverlay();
  }

  function injectIconCache(doc, familyId, iconsMap) {
    if (!doc || !familyId || !iconsMap) return;
    let existing = {};
    const prevNode = doc.getElementById('deck-icon-cache');
    if (prevNode) {
      try { existing = JSON.parse(prevNode.textContent || '{}') || {}; } catch (e) { existing = {}; }
      prevNode.remove();
    }
    existing[familyId] = iconsMap;
    const script = doc.createElement('script');
    script.id = 'deck-icon-cache';
    script.type = 'application/json';
    script.textContent = JSON.stringify(existing).replace(/</g, '\\u003c');
    doc.head.appendChild(script);
  }

  function replaceIconFamilyInDoc(doc, familyId) {
    let count = 0;
    for (const target of doc.querySelectorAll('.slide [data-icon-name]')) {
      const semantic = target.dataset.iconName;
      const next = resolveIconSvg(familyId, semantic);
      if (!next) continue;
      const template = doc.createElement('template');
      template.innerHTML = next;
      const replacement = template.content.firstElementChild;
      if (!replacement) continue;
      if (target.getAttribute('style')) replacement.setAttribute('style', target.getAttribute('style'));
      for (const attr of ['width', 'height', 'aria-label']) {
        if (target.hasAttribute(attr)) replacement.setAttribute(attr, target.getAttribute(attr));
      }
      target.replaceWith(replacement);
      count += 1;
    }
    return count;
  }

  async function fetchIconFamilyOnDemand(family) {
    if (!/^https?:$/.test(location.protocol) || !assetsEndpoint) {
      throw new Error(t('editor.iconNotCached', undefined, editorLanguage));
    }
    const used = [...new Set([
      ...ICON_PREVIEW_SEMANTICS,
      ...[...document.querySelectorAll('.slide [data-icon-name]')].map((el) => el.dataset.iconName).filter(Boolean),
    ])];
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch(assetsEndpoint, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ kind: 'icon-family', id: family.id, semantics: used }),
        signal: controller.signal,
      });
      if (!response.ok) {
        let msg = `HTTP ${response.status}`;
        try { const d = await response.json(); if (d && d.error) msg = d.error; } catch (e) {}
        throw new Error(msg);
      }
      const data = await response.json();
      if (!data || !data.icons || !Object.keys(data.icons).length) {
        throw new Error(t('editor.iconFetchFail', { name: family.label }, editorLanguage));
      }
      if (iconRegistry && typeof iconRegistry.registerIconFamilyIcons === 'function') {
        iconRegistry.registerIconFamilyIcons(family.id, data.icons);
      }
      family.icons = { ...(family.icons || {}), ...data.icons };
      family.status = 'cached';
      return data.icons;
    } finally {
      clearTimeout(timer);
    }
  }

  async function applyIconFamily(id) {
    const family = iconLibraries.find((item) => item.id === id);
    if (!family || iconFetchInFlight) return false;
    let fetchedIcons = null;
    if (!family.icons) {
      iconFetchInFlight = true;
      const sel = pagePanel && pagePanel.querySelector('[data-pref="iconLibrary"]');
      if (sel) sel.disabled = true;
      renderIconLibrary();
      try {
        fetchedIcons = await fetchIconFamilyOnDemand(family);
      } catch (error) {
        iconFetchInFlight = false;
        if (sel) sel.disabled = false;
        renderIconLibrary();
        showToast(t('toast.iconUncached', { name: family.label, license: family.license }, editorLanguage), 3000);
        return false;
      }
      iconFetchInFlight = false;
      if (sel) sel.disabled = false;
    }
    const hasIconsOnPage = Boolean(document.querySelector('.slide [data-icon-name]'));
    if (hasIconsOnPage) {
      const ok = applyStructuralMutation(t('history.replaceIcons', undefined, editorLanguage), ({ doc, currentIndex }) => {
        if (fetchedIcons) injectIconCache(doc, id, fetchedIcons);
        const changed = replaceIconFamilyInDoc(doc, id);
        if (!changed && !fetchedIcons) return { cancel: true };
        return { pageIndex: currentIndex };
      });
      if (!ok) return false;
    } else if (fetchedIcons) {
      applyStructuralMutation(t('history.replaceIcons', undefined, editorLanguage), ({ doc, currentIndex }) => {
        injectIconCache(doc, id, fetchedIcons);
        return { pageIndex: currentIndex };
      });
    }
    editorPrefs.iconLibrary = id;
    editorPrefs.iconLibraryTouched = true;
    persistEditorPrefs();
    renderPagePanel();
    showToast(t('toast.iconReplaced', { name: family.label, license: family.license }, editorLanguage));
    return true;
  }

  function persistEditorPrefs() {
    try { localStorage.setItem('deck-editor-prefs-v1', JSON.stringify(editorPrefs)); } catch (error) {}
  }

  function loadEditorPrefs() {
    try {
      const saved = JSON.parse(localStorage.getItem('deck-editor-prefs-v1') || 'null');
      if (saved && typeof saved === 'object') {
        if (saved.iconLibrary === 'icon-park' && saved.iconLibraryTouched !== true) {
          saved.iconLibrary = defaultIconFamily;
          editorPrefs = { ...editorPrefs, ...saved };
          persistEditorPrefs();
          syncSectionState();
          return;
        }
        editorPrefs = { ...editorPrefs, ...saved };
      }
    } catch (error) {}
    syncSectionState();
  }

  function syncSectionState() {
    advancedOpen = editorPrefs.advancedOpen === true;
    aidOpen = editorPrefs.aidOpen !== false;
  }

  function canvasFitScale() {
    if (root) {
      const slot = root.querySelector('.de-canvas-slot');
      if (slot) {
        const r = slot.getBoundingClientRect();
        if (r.width > 1 && r.height > 1) return Math.min(r.width / W, r.height / H);
      }
    }
    return renderedScale() / (editorView.zoom || 1) || 1;
  }

  function syncZoomUi() {
    if (!root) return;
    const fitScale = canvasFitScale();
    const realScale = fitScale * (editorView.zoom || 1);
    const pctText = Math.max(1, Math.round(realScale * 100)) + '%';
    const pctEl = root.querySelector('[data-el="zoom-pct"]');
    if (pctEl) pctEl.textContent = pctText;
    const fitPctEl = root.querySelector('[data-el="zm-fit-pct"]');
    if (fitPctEl) fitPctEl.textContent = Math.max(1, Math.round(fitScale * 100)) + '%';
    const zoomIn = root.querySelector('[data-act="zoom-in"]');
    if (zoomIn) zoomIn.disabled = editorView.zoom >= 3.999;
    const zoomOut = root.querySelector('[data-act="zoom-out"]');
    if (zoomOut) zoomOut.disabled = editorView.zoom <= 0.2501;
    const menu = root.querySelector('[data-el="zoom-menu"]');
    if (menu) {
      const fitBtn = menu.querySelector('[data-zoom-act="fit"]');
      const actBtn = menu.querySelector('[data-zoom-act="actual"]');
      if (fitBtn) fitBtn.setAttribute('aria-checked', editorZoomMode === 'fit' ? 'true' : 'false');
      if (actBtn) actBtn.setAttribute('aria-checked', editorZoomMode === 'actual' ? 'true' : 'false');
      menu.querySelectorAll('[data-zoom-preset]').forEach((item) => {
        const target = Number(item.dataset.zoomPreset);
        const on = editorZoomMode === 'custom' && Math.abs(realScale - target) < 0.015;
        item.setAttribute('aria-checked', on ? 'true' : 'false');
      });
    }
  }

  function zoomToRealScale(realTarget) {
    const fitScale = canvasFitScale();
    editorView.zoom = clamp(realTarget / fitScale, 0.25, 4);
    editorView.panX = 0;
    editorView.panY = 0;
    if (Math.abs(editorView.zoom - 1) < 0.015) editorZoomMode = 'fit';
    else if (Math.abs(fitScale * editorView.zoom - 1) < 0.015) editorZoomMode = 'actual';
    else editorZoomMode = 'custom';
    paintEditorView();
  }

  function paintEditorView() {
    if (!root) return;
    if (onViewChange) onViewChange({ ...editorView });
    if (options.fit) options.fit();
    syncZoomUi();
    queueOverlay();
  }

  function zoomBy(delta) {
    if (!isOpen) return;
    editorView.zoom = clamp(editorView.zoom + delta, 0.25, 4);
    if (Math.abs(editorView.zoom - 1) < 0.015) editorZoomMode = 'fit';
    else if (Math.abs(canvasFitScale() * editorView.zoom - 1) < 0.015) editorZoomMode = 'actual';
    else editorZoomMode = 'custom';
    paintEditorView();
  }

  function zoomFit() {
    editorZoomMode = 'fit';
    editorView = { zoom: 1, panX: 0, panY: 0 };
    paintEditorView();
  }

  function zoomActualSize() {
    const fitScale = canvasFitScale();
    editorZoomMode = 'actual';
    editorView.zoom = clamp(1 / fitScale, 0.25, 4);
    editorView.panX = 0;
    editorView.panY = 0;
    paintEditorView();
  }

  function setSelectionTool(active, { silent = false, clear = true } = {}) {
    selectionTool = Boolean(active);
    if (selectionTool) panTool = false;
    if (root) {
      const button = root.querySelector('[data-act="selection-tool"]');
      const panBtn = root.querySelector('[data-act="pan-tool"]');
      const seg = root.querySelector('[data-el="tool-seg"]');
      if (seg) seg.dataset.tool = panTool ? 'pan' : 'select';
      if (button) button.setAttribute('aria-pressed', selectionTool ? 'true' : 'false');
      if (panBtn) panBtn.setAttribute('aria-pressed', panTool ? 'true' : 'false');
      root.classList.toggle('is-selection-tool', selectionTool);
      root.classList.toggle('is-pan-tool', panTool);
    }
    if (overlay) {
      overlay.classList.toggle('is-selection-tool', selectionTool);
      overlay.classList.toggle('is-pan-tool', panTool);
    }
    if (!selectionTool && clear) {
      if (gesture) cancelGesture();
      if (selected || multiSelected.length) clearSelection();
    }
    if (isOpen && pagePanel && !selected) renderPagePanel();
    if (!silent) {
      showToast(t(selectionTool ? 'toast.selectToolOn' : 'toast.panToolOn', undefined, editorLanguage));
    }
  }

  function toggleSelectionTool(force) {
    setSelectionTool(force === undefined ? !selectionTool : Boolean(force));
  }

  function onEditorWheel(event) {
    if (!isOpen) return;
    if (event.ctrlKey || event.metaKey) {
      event.preventDefault();
      event.stopPropagation();
      zoomBy(event.deltaY < 0 ? 0.1 : -0.1);
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    editorView.panX -= event.deltaX;
    editorView.panY -= event.deltaY;
    paintEditorView();
  }

  function blockRect(block) {
    const sr = stage.getBoundingClientRect();
    const rect = block.el.getBoundingClientRect();
    const scale = sr.width / W || 1;
    return {
      x: (rect.left - sr.left) / scale,
      y: (rect.top - sr.top) / scale,
      width: rect.width / scale,
      height: rect.height / scale,
      scale,
    };
  }

  function queueOverlay() {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      if (pagesEl) {
        const firstThumb = pagesEl.querySelector('.de-page-thumb');
        const thumbW = (firstThumb && firstThumb.clientWidth) || 200;
        pagesEl.style.setProperty('--thumb-scale', String(thumbW / W));
      }
      updateOverlay();
    });
  }

  function updateOverlay() {
    if (!overlay) return;
    overlay.classList.toggle('show-grid', Boolean(editorPrefs.showGrid));
    overlay.classList.toggle('show-safe', Boolean(editorPrefs.showSafe));
    overlay.style.setProperty('--de-grid-size', (Number(editorPrefs.grid) || 20) + 'px');
    if (!isOpen || !selected) {
      overlay.classList.remove('is-visible');
      overlay.querySelector('.de-gap-layer').replaceChildren();
      return;
    }
    const list = activeSelectionBlocks();
    const r = selectionBounds(list) || blockRect(selected);
    overlay.classList.add('is-visible');
    box.style.left = r.x + 'px';
    box.style.top = r.y + 'px';
    box.style.width = r.width + 'px';
    box.style.height = r.height + 'px';
    box.classList.toggle('is-static', !list.some((block) => block.movable));
    box.classList.toggle('is-resizable', list.length > 1 || Boolean(selected.resize));
    box.classList.toggle('is-movable', list.some((block) => block.movable));
    box.classList.toggle('is-near-top', r.y < 54);
    box.classList.toggle('is-tag-near-top', r.y < 26);
    tagEl.textContent = list.length > 1 ? t('editor.selectedCount', { count: list.length }, editorLanguage) : selected.label;
    const multiHost = overlay.querySelector('.de-multi-boxes');
    multiHost.replaceChildren();
    if (multiSelected.length > 1) {
      for (const item of multiSelected) {
        if (!item || item === selected) continue;
        const mr = blockRect(item);
        const mark = document.createElement('i');
        mark.className = 'de-multi-box';
        mark.style.left = mr.x + 'px';
        mark.style.top = mr.y + 'px';
        mark.style.width = mr.width + 'px';
        mark.style.height = mr.height + 'px';
        multiHost.appendChild(mark);
      }
    }
    syncInspectorGeometry(r);
    updateWarning(r);
  }

  function updateWarning(rect) {
    const warning = root.querySelector('[data-el="warning"]');
    if (!warning || !selected) return;
    let text = '';
    if (rect.x < -0.5 || rect.y < -0.5 || rect.x + rect.width > W + 0.5 || rect.y + rect.height > H + 0.5) {
      text = t('editor.warnOutOfBounds', undefined, editorLanguage);
    } else if (selected.editText || selected.font) {
      const el = selected.el;
      const cs = getComputedStyle(el);
      if (/hidden|auto|scroll|clip/.test(cs.overflow + ' ' + cs.overflowX + ' ' + cs.overflowY)) {
        if (el.scrollWidth > el.clientWidth + 2 || el.scrollHeight > el.clientHeight + 2) text = t('editor.warnTextOverflow', undefined, editorLanguage);
      }
    }
    warning.hidden = !text;
    warning.textContent = text;
  }

  function selectBlock(block, additive = false) {
    if (!block || !isOpen) return;
    if (editing) commitText();
    if (additive) {
      const list = multiSelected.length ? [...multiSelected] : (selected ? [selected] : []);
      const at = list.indexOf(block);
      if (at >= 0) list.splice(at, 1);
      else list.push(block);
      if (!list.length) {
        clearSelection();
        return;
      }
      multiSelected = list;
      selected = list[list.length - 1];
    } else {
      multiSelected = [block];
      selected = block;
    }
    selectionFontScale = 1;
    fontScaleSession = null;
    scaleLinkBox = null;
    const fromPagePanel = Boolean(pagePanel && !pagePanel.hidden);
    if (fromPagePanel && panelEl) pagePanelScrollTop = panelEl.scrollTop;
    if (pagePanel) pagePanel.hidden = true;
    root.querySelector('.de-controls').hidden = false;
    if (fromPagePanel && panelEl) panelEl.scrollTop = controlsScrollTop;
    syncInspector(true);
    updateOverlay();
  }

  function clearSelection() {
    if (editing) commitText();
    selected = null;
    multiSelected = [];
    selectionFontScale = 1;
    fontScaleSession = null;
    scaleLinkBox = null;
    if (root) {
      const controls = root.querySelector('.de-controls');
      const fromControls = Boolean(controls && !controls.hidden);
      if (fromControls && panelEl) controlsScrollTop = panelEl.scrollTop;
      if (pagePanel) pagePanel.hidden = false;
      if (controls) controls.hidden = true;
      if (fromControls && panelEl) panelEl.scrollTop = pagePanelScrollTop;
      const selId = root.querySelector('[data-el="sel-id"]');
      if (selId) selId.textContent = '';
    }
    if (pagePanel) renderPagePanel();
    if (overlay) overlay.classList.remove('is-visible');
    hideGuides();
  }

  function syncInspectorGeometry(rect) {
    if (!root || !selected) return;
    const set = (name, value) => {
      const input = root.querySelector(`[data-field="${name}"]`);
      if (!input || document.activeElement === input) return;
      input.value = Number.isFinite(value) ? String(Math.round(value * 10) / 10) : '';
    };
    set('x', rect.x);
    set('y', rect.y);
    set('w', rect.width);
    set('h', rect.height);
  }

  function renderDataEditor() {
    const host = root && root.querySelector('[data-el="data-editor"]');
    if (!host) return;
    const model = selected && selected.kind === 'block' && dataBridge ? dataBridge.read(selected.el) : null;
    if (!model) {
      host.hidden = true;
      host.innerHTML = '';
      return;
    }
    host.hidden = false;
    host.innerHTML = '<div class="de-section-label" data-i18n="editor.chartData"></div>';
    const addRow = (row, index, fields) => {
      const box = document.createElement('div');
      box.className = 'de-data-row';
      const head = document.createElement('b');
      head.textContent = row.title || row.label || ('Row ' + (index + 1));
      box.appendChild(head);
      for (const field of fields) {
        const label = document.createElement('label');
        label.textContent = field.label;
        const input = document.createElement('input');
        input.type = field.type || 'text';
        input.dataset.dataRow = String(index);
        input.dataset.dataField = field.key;
        input.value = field.value;
        if (field.type === 'number') input.step = '1';
        label.appendChild(input);
        box.appendChild(label);
      }
      host.appendChild(box);
    };
    if (model.kind === 'rankedFocus') {
      model.data.rows.forEach((row, index) => {
        addRow(row, index, [
          { key: 'label', label: t('editor.data.label', undefined, editorLanguage), value: row.label },
          { key: 'value', label: t('editor.data.value', undefined, editorLanguage), type: 'number', value: row.value },
        ]);
      });
    } else if (model.kind.startsWith('shareRows')) {
      model.data.rows.forEach((row, index) => {
        addRow(row, index, [
          { key: 'pct', label: t('editor.data.pct', undefined, editorLanguage), value: row.pct || '' },
          { key: 'title', label: t('editor.data.title', undefined, editorLanguage), value: row.title || '' },
          { key: 'totalLabel', label: t('editor.data.totalLabel', undefined, editorLanguage), value: row.totalLabel || '' },
          { key: 'mix', label: t('editor.data.mix', undefined, editorLanguage), value: (row.segments || []).map((seg) => seg.value).join(', ') },
        ]);
      });
    } else {
      host.hidden = true;
      host.innerHTML = '';
    }
    scheduleUiLanguage();
  }

  function renderMediaEditor() {
    const host = root && root.querySelector('[data-el="media-editor"]');
    if (!host || !selected) return;
    if (multiSelected.length > 1 || !selected.media) {
      host.hidden = true;
      return;
    }
    host.hidden = false;
    const label = host.querySelector('[data-el="media-file-label"]');
    label.textContent = selected.media === 'icon' ? t('editor.uploadIcon', undefined, editorLanguage) : t('editor.uploadImage', undefined, editorLanguage);
    const imageFields = host.querySelector('[data-el="image-fields"]');
    imageFields.hidden = false;
    const set = (name, value) => {
      const field = host.querySelector(`[data-field="${name}"]`);
      if (field) field.value = value || '';
    };
    const el = selected.el;
    set('alt', el.getAttribute('alt') || '');
    set('credit', el.dataset.credit || '');
    set('fit', selected.media === 'image' && el.matches('.cover')
      ? (el.style.backgroundSize || 'cover')
      : (el.style.objectFit || getComputedStyle(el).objectFit || 'cover'));
    set('position', selected.media === 'image' && el.matches('.cover')
      ? (el.style.backgroundPosition || 'center')
      : (el.style.objectPosition || getComputedStyle(el).objectPosition || 'center'));
    scheduleUiLanguage();
  }

  function setMediaField(field, value) {
    if (!selected || !selected.media) return;
    const before = captureState(selected);
    const el = selected.el;
    if (field === 'alt') {
      if (value.trim()) el.setAttribute('alt', value.trim());
      else el.removeAttribute('alt');
      if (selected.media === 'icon') {
        if (value.trim()) el.setAttribute('aria-label', value.trim());
        else el.removeAttribute('aria-label');
      }
    } else if (field === 'credit') {
      if (value.trim()) el.dataset.credit = value.trim();
      else delete el.dataset.credit;
    } else if (field === 'fit') {
      if (el.matches('.cover')) el.style.backgroundSize = value;
      else el.style.objectFit = value;
    } else if (field === 'position') {
      if (el.matches('.cover')) el.style.backgroundPosition = value || 'center';
      else el.style.objectPosition = value || 'center';
    }
    record(t('history.mediaProps', undefined, editorLanguage), [{ block: selected, before, after: captureState(selected) }]);
    syncInspector(true);
  }

  function sanitizeSvgMarkup(text) {
    const doc = new DOMParser().parseFromString(String(text || ''), 'image/svg+xml');
    const svg = doc.documentElement;
    if (!svg || svg.nodeName.toLowerCase() !== 'svg') return '';
    svg.querySelectorAll('script,foreignObject,iframe,object,embed').forEach((node) => node.remove());
    for (const node of [svg, ...svg.querySelectorAll('*')]) {
      for (const attr of [...node.attributes]) {
        if (/^on/i.test(attr.name)) node.removeAttribute(attr.name);
        if (/^(href|xlink:href)$/i.test(attr.name) && /^javascript:/i.test(attr.value.trim())) node.removeAttribute(attr.name);
      }
    }
    if (!svg.getAttribute('viewBox')) svg.setAttribute('viewBox', '0 0 24 24');
    if (!svg.getAttribute('fill')) svg.setAttribute('fill', 'none');
    if (!svg.getAttribute('stroke')) svg.setAttribute('stroke', 'currentColor');
    if (!svg.getAttribute('stroke-width')) svg.setAttribute('stroke-width', '1.55');
    svg.setAttribute('aria-hidden', 'true');
    return new XMLSerializer().serializeToString(svg);
  }

  function replaceMediaFromFile(file) {
    if (mediaInput) mediaInput.value = '';
    if (!file || !selected || !selected.media) return;
    const block = selected;
    if (file.size > 2.5 * 1024 * 1024) {
      showToast(t('toast.mediaTooLarge', undefined, editorLanguage));
    }
    const reader = new FileReader();
    reader.onerror = () => showToast(t('toast.mediaReadFail', undefined, editorLanguage));
    reader.onload = () => {
      if (!block.media || !isOpen || !block.el.isConnected) return;
      const before = captureState(block);
      const value = String(reader.result || '');
      if (block.media === 'icon' && (file.type === 'image/svg+xml' || /\.svg$/i.test(file.name))) {
        const svg = sanitizeSvgMarkup(value);
        if (!svg) {
          showToast(t('toast.svgUnsafe', undefined, editorLanguage));
          return;
        }
        block.el.innerHTML = svg;
      } else if (block.media === 'icon') {
        block.el.innerHTML = '<img src="' + escHtml(value) + '" alt="' + escHtml(file.name.replace(/\.[^.]+$/, '')) + '" style="width:100%;height:100%;object-fit:contain;">';
      } else if (block.el.matches('.cover')) {
        block.el.style.backgroundImage = 'url("' + value.replace(/"/g, '\\"') + '")';
      } else {
        block.el.setAttribute('src', value);
        if (!block.el.hasAttribute('alt')) block.el.setAttribute('alt', file.name.replace(/\.[^.]+$/, ''));
      }
      record(t('editor.replaceMedia', undefined, editorLanguage), [{ block, before, after: captureState(block) }]);
      syncInspector(true);
      showToast(t('toast.mediaInlined', undefined, editorLanguage));
    };
    if (file.type === 'image/svg+xml' || /\.svg$/i.test(file.name)) reader.readAsText(file);
    else reader.readAsDataURL(file);
  }

  function applyDataInput(input) {
    if (!selected || !dataBridge) return;
    const model = dataBridge.read(selected.el);
    if (!model) return;
    const data = JSON.parse(JSON.stringify(model.data));
    const index = Number(input.dataset.dataRow);
    const field = input.dataset.dataField;
    const row = data.rows && data.rows[index];
    if (!row) return;
    const blockId = selected.id;
    const before = captureState(selected);
    if (model.kind === 'rankedFocus') {
      if (field === 'label') row.label = input.value.trim();
      else if (field === 'value') {
        const value = Number(input.value);
        const domain = Number(data.domain) || 100;
        if (!Number.isFinite(value) || value < 0 || value > domain) {
          showToast(t('toast.dataRange', { max: domain }, editorLanguage));
          renderDataEditor();
          return;
        }
        row.value = value;
      }
    } else if (model.kind.startsWith('shareRows')) {
      if (field === 'mix') {
        const values = input.value.split(/[\s,，]+/).filter(Boolean).map(Number);
        if (values.length !== row.segments.length || values.some((value) => !Number.isFinite(value) || value < 0)) {
          showToast(t('toast.dataStackMismatch', undefined, editorLanguage));
          renderDataEditor();
          return;
        }
        const total = values.reduce((sum, value) => sum + value, 0);
        row.segments.forEach((segment, segIndex) => { segment.value = values[segIndex]; });
        row.totalLabel = /\d+/.test(row.totalLabel || '') ? row.totalLabel.replace(/\d+/, String(total)) : total + ' institutions';
        const totals = data.rows.map((item) => (item.segments || []).reduce((sum, segment) => sum + Number(segment.value || 0), 0));
        const grandTotal = totals.reduce((sum, value) => sum + value, 0) || 1;
        data.rows.forEach((item, rowIndex) => {
          const currentTotal = totals[rowIndex];
          item.totalLabel = /\d+/.test(item.totalLabel || '') ? item.totalLabel.replace(/\d+/, String(currentTotal)) : currentTotal + ' institutions';
          item.pct = Math.round((currentTotal / grandTotal) * 100) + '%';
        });
      } else {
        if (field === 'pct') {
          const pct = parseFloat(input.value.replace('%', ''));
          if (!Number.isFinite(pct) || pct < 0 || pct > 100) {
            showToast(t('toast.dataPercentRange', undefined, editorLanguage));
            renderDataEditor();
            return;
          }
        }
        row[field] = input.value.trim();
      }
    }
    if (!validateChartData(model.kind, data)) {
      showToast(t('toast.dataInvalid', undefined, editorLanguage));
      renderDataEditor();
      return;
    }
    commitChartData(blocks.get(blockId), data, t('history.chartData', undefined, editorLanguage), before);
  }

  function commitChartData(block, data, label, before = null) {
    if (!block || !dataBridge || !block.hasData) return false;
    const initialState = before || captureState(block);
    const preserved = [...edits.entries()]
      .filter(([id, state]) => id !== block.id && state.data === undefined && blocks.get(id)?.slideIndex === block.slideIndex)
      .map(([id, state]) => [id, clonePlain(state)]);
    const initialBySlide = new Map((bySlide[block.slideIndex] || []).map((item) => [item.id, clonePlain(item.initial)]));
    if (!dataBridge.apply(block.el, data)) return false;
    const freshList = collectSlideBlocks(block.slide, block.slideIndex, true);
    for (const item of freshList) {
      item.initial = initialBySlide.get(item.id) || captureState(item);
      blocks.set(item.id, item);
    }
    for (const old of bySlide[block.slideIndex] || []) {
      if (!freshList.some((item) => item.id === old.id)) blocks.delete(old.id);
    }
    bySlide[block.slideIndex] = freshList;
    for (const [id, state] of preserved) {
      const target = blocks.get(id);
      if (target) applyState(target, state);
    }
    const fresh = blocks.get(block.id);
    if (!fresh) return false;
    if (selected && selected.id === fresh.id) selected = fresh;
    multiSelected = multiSelected.map((item) => blocks.get(item.id) || item);
    const after = captureState(fresh);
    if (!sameState(initialState, after)) record(label, [{ block: fresh, before: initialState, after }]);
    else renderDataEditor();
    return true;
  }

  function syncInspector(full = false) {
    if (!root || !selected) return;
    const multiPanel = root.querySelector('[data-el="multi-panel"]');
    const singleControls = root.querySelector('[data-el="single-controls"]');
    const advanced = root.querySelector('[data-el="advanced"]');
    const singleTail = root.querySelector('[data-el="single-tail"]');
    const many = multiSelected.length > 1;
    multiPanel.hidden = !many;
    singleControls.hidden = many;
    if (advanced) advanced.hidden = many;
    if (singleTail) singleTail.hidden = many;
    const groupBtn = root.querySelector('[data-act="group"]');
    const ungroupBtn = root.querySelector('[data-act="ungroup"]');
    const hasLogicalGroup = activeSelectionBlocks().some((block) => block.el.dataset.deLogicalGroup);
    if (groupBtn) groupBtn.disabled = !many && !hasLogicalGroup;
    if (ungroupBtn) ungroupBtn.disabled = !hasLogicalGroup;
    const groupActions = root.querySelector('[data-el="group-actions"]');
    if (groupActions) groupActions.hidden = !many && !hasLogicalGroup;
    const similar = similarBlocksFor(selected);
    const similarCount = root.querySelector('[data-el="similar-count"]');
    if (similarCount) similarCount.textContent = String(similar.length);
    const similarBtn = root.querySelector('[data-act="select-similar"]');
    if (similarBtn) similarBtn.disabled = similar.length <= 1;
    const scaleTargets = fontScaleTargets();
    const canScale = scaleTargets.length > 0;
    const scaleSlider = root.querySelector('[data-el="group-scale-slider"]');
    if (scaleSlider) {
      scaleSlider.disabled = !canScale;
      paintScaleSlider(scaleSlider, selectionFontScale);
    }
    const linkScale = root.querySelector('[data-el="scale-link-box"]');
    if (linkScale && document.activeElement !== linkScale) {
      linkScale.checked = linkBoxForSelection(activeSelectionBlocks());
    }
    const scaleDown = root.querySelector('[data-act="group-font-down"]');
    const scaleUp = root.querySelector('[data-act="group-font-up"]');
    if (scaleDown) scaleDown.disabled = !canScale;
    if (scaleUp) scaleUp.disabled = !canScale;
    const scaleLabel = root.querySelector('[data-el="group-scale-value"]');
    if (scaleLabel) scaleLabel.textContent = Math.round(selectionFontScale * 100) + '%';
    root.querySelector('[data-el="multi-count"]').textContent = many ? t('editor.selectedCount', { count: multiSelected.length }, editorLanguage) : '';
    const field = (name) => root.querySelector(`[data-field="${name}"]`);
    root.querySelector('[data-el="sel-name"]').textContent = selected.label;
    root.querySelector('[data-el="sel-kind"]').textContent = selected.kind === 'block'
      ? t('editor.kindBlock', undefined, editorLanguage)
      : selected.media === 'icon'
        ? t('editor.kindIcon', undefined, editorLanguage)
        : selected.media === 'image'
          ? t('editor.kindImage', undefined, editorLanguage)
          : selected.editText
            ? t('editor.kindText', undefined, editorLanguage)
            : selected.font
              ? t('editor.kindFontOnly', undefined, editorLanguage)
              : t('editor.kindObject', undefined, editorLanguage);
    root.querySelector('[data-el="sel-id"]').textContent = selected.id;
    refreshSelects(root);
    if (many) {
      root.querySelector('[data-el="sel-name"]').textContent = t('editor.selectedObjects', { count: multiSelected.length }, editorLanguage);
      root.querySelector('[data-el="sel-kind"]').textContent = t('editor.multiHint', undefined, editorLanguage);
      renderDataEditor();
      updateHistoryButtons();
      scheduleUiLanguage();
      return;
    }
    const textSection = root.querySelector('[data-el="text-section"]');
    const scaleSection = root.querySelector('[data-el="scale-section"]');
    const hasTextRole = Boolean(selected.font || selected.editText);
    if (textSection) textSection.hidden = !hasTextRole;
    if (scaleSection) scaleSection.hidden = selected.kind === 'text' && !many;
    const ctxEditBtn = overlay && overlay.querySelector('[data-ctx-act="edit"]');
    if (ctxEditBtn) ctxEditBtn.hidden = !selected.editText;
    const cs = getComputedStyle(selected.el);
    const font = field('font');
    const computedFont = parseFloat(cs.fontSize) || 0;
    if (document.activeElement !== font) font.value = String(Math.round(computedFont * 10) / 10);
    font.disabled = !selected.font;
    root.querySelector('[data-act="font-down"]').disabled = !selected.font;
    root.querySelector('[data-act="font-up"]').disabled = !selected.font;
    const tcHex = normalizeColorHex(cs.color) || '#000000';
    const tcSwatch = root.querySelector('[data-el="text-color-swatch"]');
    const tcVal = root.querySelector('[data-el="text-color-value"]');
    if (tcSwatch) tcSwatch.style.background = tcHex;
    if (tcVal) tcVal.textContent = tcHex;
    const setStyleBtn = (act, on) => {
      const b = root.querySelector(`[data-act="${act}"]`);
      if (b) { b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); }
    };
    setStyleBtn('text-bold', (parseInt(cs.fontWeight, 10) || 400) >= 600);
    setStyleBtn('text-italic', cs.fontStyle === 'italic');
    setStyleBtn('text-underline', (cs.textDecorationLine || cs.textDecoration || '').includes('underline'));
    field('x').disabled = !selected.movable;
    field('y').disabled = !selected.movable;
    field('w').disabled = !selected.resize;
    const hInput = field('h');
    hInput.readOnly = !selected.resize;
    hInput.disabled = !selected.resize;
    const hLabel = hInput.closest('label');
    if (hLabel) hLabel.classList.toggle('de-num-field', Boolean(selected.resize));
    field('w').title = selected.resize ? t('editor.widthHintEditable', undefined, editorLanguage) : (selected.inlineText ? t('editor.widthHintInline', undefined, editorLanguage) : t('editor.widthHintLocked', undefined, editorLanguage));
    field('z').disabled = !selected.movable && !selected.font;
    field('lineHeight').disabled = !selected.font && !selected.editText;
    const zIndex = parseInt(cs.zIndex, 10);
    if (document.activeElement !== field('z')) field('z').value = Number.isFinite(zIndex) ? String(zIndex) : '0';
    const lineHeight = parseFloat(cs.lineHeight);
    const fontPx = parseFloat(cs.fontSize) || 0;
    if (document.activeElement !== field('lineHeight')) {
      field('lineHeight').value = Number.isFinite(lineHeight) && fontPx ? String(Math.round((lineHeight / fontPx) * 100) / 100) : '';
    }
    const computedAlign = (cs.textAlign || 'left').toLowerCase();
    const align = computedAlign === 'center' ? 'center' : (computedAlign === 'right' || computedAlign === 'end' ? 'right' : 'left');
    for (const direction of ['left', 'center', 'right']) {
      const button = root.querySelector(`[data-act="text-${direction}"]`);
      if (!button) continue;
      button.disabled = !hasTextRole;
      button.classList.toggle('is-active', direction === align);
      button.setAttribute('aria-pressed', direction === align ? 'true' : 'false');
    }
    const parentBtn = root.querySelector('[data-act="parent"]');
    if (parentBtn) parentBtn.hidden = !selected.parent;
    const hintEl = root.querySelector('[data-el="hint"]');
    if (hintEl) {
      const hintMsg = (selected.kind === 'block' || (selected.movable && !selected.inlineText)) ? '' :
        selected.inlineText ? t('editor.hintTextOnly', undefined, editorLanguage) :
          selected.editText ? t('editor.hintFollowParent', undefined, editorLanguage) :
            t('editor.hintChartNum', undefined, editorLanguage);
      hintEl.hidden = !hintMsg;
      hintEl.textContent = hintMsg;
    }
    renderDataEditor();
    renderMediaEditor();
    syncInspectorGeometry(blockRect(selected));
    updateHistoryButtons();
    scheduleUiLanguage();
  }

  function elementAt(x, y) {
    const slide = slides[getIndex()];
    if (!slide) return null;
    for (const el of document.elementsFromPoint(x, y)) {
      if (el.closest('.de-overlay')) continue;
      if (!slide.contains(el)) continue;
      if (lockSelectors.length && el.closest(lockSelectors.join(','))) return null;
      const holder = el.closest('[data-edit-id]');
      if (!holder) continue;
      const block = blockById(holder.dataset.editId);
      if (block && block.slide === slide) return block;
    }
    return null;
  }

  function logicalGroupMembers(block) {
    const holder = block && block.el && block.el.closest
      ? block.el.closest('[data-de-logical-group]')
      : null;
    const id = holder && holder.dataset.deLogicalGroup;
    if (!id) return block ? [block] : [];
    return currentPageBlocks().filter((item) => {
      const own = item.el.closest && item.el.closest('[data-de-logical-group]');
      return own && own.dataset.deLogicalGroup === id;
    });
  }

  function stagePoint(clientX, clientY) {
    const sr = stage.getBoundingClientRect();
    const scale = sr.width / W || 1;
    return {
      x: clamp((clientX - sr.left) / scale, 0, W),
      y: clamp((clientY - sr.top) / scale, 0, H),
      scale,
    };
  }

  function startMarquee(event) {
    const point = stagePoint(event.clientX, event.clientY);
    gesture = {
      type: 'marquee',
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      origin: point,
      additive: event.shiftKey,
      base: event.shiftKey ? [...activeSelectionBlocks()] : [],
      moved: false,
    };
    window.addEventListener('pointermove', onGestureMove);
    window.addEventListener('pointerup', endGesture, { once: true });
    window.addEventListener('pointercancel', cancelGesture, { once: true });
  }

  function startPan(event) {
    gesture = {
      type: 'pan',
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      view: { ...editorView },
      moved: false,
    };
    if (overlay) overlay.classList.add('is-panning');
    window.addEventListener('pointermove', onGestureMove);
    window.addEventListener('pointerup', endGesture, { once: true });
    window.addEventListener('pointercancel', cancelGesture, { once: true });
  }

  function onOverlayPointerDown(event) {
    if (!isOpen || editing) return;
    if (root) root.focus({ preventScroll: true });
    if (event.button === 1 || event.button === 2) {
      event.preventDefault();
      startPan(event);
      return;
    }
    if (event.button !== 0) return;
    if (spaceDown) {
      event.preventDefault();
      startPan(event);
      return;
    }
    if (panTool) {
      event.preventDefault();
      startPan(event);
      return;
    }
    if (!selectionTool) return;
    const handle = event.target.closest('.de-handle');
    if (handle && selected && (selected.resize || multiSelected.length > 1)) {
      event.preventDefault();
      startResize(event, handle.dataset.dir);
      return;
    }
    const block = elementAt(event.clientX, event.clientY);
    if (!block) {
      startMarquee(event);
      return;
    }
    if (event.shiftKey || event.metaKey || event.ctrlKey) {
      event.preventDefault();
      if (multiSelected.length <= 1 && selected && !selected.movable) {
        let base = selected;
        while (base && !base.movable && base.parent) base = base.parent;
        if (base && base.movable) {
          selected = base;
          multiSelected = [base];
        }
      }
      let target = block;
      while (target && !target.movable && target.parent) target = target.parent;
      selectBlock(target || block, true);
      return;
    }
    const now = performance.now();
    const double = lastClick && lastClick.id === block.id && now - lastClick.time < 360 &&
      Math.hypot(event.clientX - lastClick.x, event.clientY - lastClick.y) < 8;
    lastClick = { id: block.id, time: now, x: event.clientX, y: event.clientY };
    if (multiSelected.length > 1 && multiSelected.some((m) => m.id === block.id)) {
      event.preventDefault();
      startMove(event, block, false, block);
      return;
    }
    if (!double && !event.altKey && !event.shiftKey) {
      const members = logicalGroupMembers(block);
      if (members.length > 1) {
        event.preventDefault();
        multiSelected = members;
        selected = block;
        if (pagePanel) pagePanel.hidden = true;
        root.querySelector('.de-controls').hidden = false;
        syncInspector(true);
        updateOverlay();
        startMove(event, block);
        return;
      }
    }
    const selectedParentHit = selected && selected.kind === 'block' && selected.el !== block.el && selected.el.contains(block.el);
    if (selectedParentHit) {
      event.preventDefault();
      startMove(event, selected, false, block);
      return;
    }
    const toggleOff = Boolean(!double && selected && selected.id === block.id && multiSelected.length <= 1);
    selectBlock(block);
    event.preventDefault();
    if (!block.movable) {
      gesture = {
        type: 'click',
        block,
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        before: captureState(block),
        moved: false,
        double,
        toggleOff,
      };
      window.addEventListener('pointermove', onGestureMove);
      window.addEventListener('pointerup', endGesture, { once: true });
      window.addEventListener('pointercancel', cancelGesture, { once: true });
      return;
    }
    startMove(event, block, double);
    if (toggleOff && gesture) gesture.toggleOff = true;
  }

  function startMove(event, block, double = false, clickTarget = null) {
    const selectedGroup = multiSelected.length > 1 && multiSelected.includes(block)
      ? movableSelectionBlocks()
      : [block];
    const items = selectedGroup.filter((item) => item.movable).map((item) => ({
      block: item,
      rect: blockRect(item),
      tx: translateOf(item.el).x,
      ty: translateOf(item.el).y,
      before: captureState(item),
    }));
    const rect = items.length > 1 ? selectionBounds(items.map((item) => item.block)) : blockRect(block);
    const tr = translateOf(block.el);
    gesture = {
      type: 'move',
      block,
      items,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      rect,
      tx: tr.x,
      ty: tr.y,
      before: captureState(block),
      moved: false,
      alt: event.altKey,
      double,
      clickTarget,
    };
    window.addEventListener('pointermove', onGestureMove);
    window.addEventListener('pointerup', endGesture, { once: true });
    window.addEventListener('pointercancel', cancelGesture, { once: true });
  }

  function startResize(event, dir) {
    const block = selected;
    const list = multiSelected.length > 1 ? activeSelectionBlocks() : [block];
    const items = list.map((item) => ({
      block: item,
      rect: blockRect(item),
      tx: translateOf(item.el).x,
      ty: translateOf(item.el).y,
      font: parseFloat(getComputedStyle(item.el).fontSize) || 0,
      before: captureState(item),
    }));
    gesture = {
      type: 'resize',
      dir,
      block,
      items,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      rect: items.length > 1 ? selectionBounds(list) : blockRect(block),
      tx: translateOf(block.el).x,
      ty: translateOf(block.el).y,
      before: captureState(block),
      moved: false,
      double: false,
    };
    window.addEventListener('pointermove', onGestureMove);
    window.addEventListener('pointerup', endGesture, { once: true });
    window.addEventListener('pointercancel', cancelGesture, { once: true });
  }

  function smartSnapPeers(block, spacingOnly = false) {
    const exclude = new Set([block.id]);
    if (gesture && Array.isArray(gesture.items)) {
      gesture.items.forEach((item) => { if (item && item.block) exclude.add(item.block.id); });
    }
    const peers = [];
    for (const other of currentPageBlocks()) {
      if (!other.movable || other === block || other.el === block.el || exclude.has(other.id)) continue;
      if (block.el.contains(other.el) || other.el.contains(block.el)) continue;
      if (spacingOnly) {
        if (other.el.parentElement !== block.el.parentElement) continue;
        if (other.label !== block.label && !(other.media && other.media === block.media)) continue;
      }
      const rect = blockRect(other);
      if (rect.width < 2 || rect.height < 2) continue;
      if (getComputedStyle(other.el).visibility === 'hidden') continue;
      peers.push({ block: other, rect });
    }
    return peers;
  }

  function alignmentTargets(block) {
    const xs = [40, W / 2, W - 40];
    const ys = [40, H / 2, H - 40];
    for (const other of smartSnapPeers(block)) {
      const r = other.rect;
      xs.push(r.x, r.x + r.width / 2, r.x + r.width);
      ys.push(r.y, r.y + r.height / 2, r.y + r.height);
    }
    return { xs, ys };
  }

  function gapsFromPeers(peers, axis) {
    const gaps = [];
    const valid = peers.filter((peer) => axis === 'x'
      ? peer.rect.height > 0
      : peer.rect.width > 0);
    for (let i = 0; i < valid.length; i++) {
      for (let j = i + 1; j < valid.length; j++) {
        const a = valid[i].rect;
        const b = valid[j].rect;
        if (axis === 'x') {
          const overlap = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
          if (overlap < Math.min(a.height, b.height) * 0.35) continue;
          const gap = b.x - (a.x + a.width);
          if (gap >= 0 && gap <= 240) gaps.push(gap);
        } else {
          const overlap = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
          if (overlap < Math.min(a.width, b.width) * 0.35) continue;
          const gap = b.y - (a.y + a.height);
          if (gap >= 0 && gap <= 240) gaps.push(gap);
        }
      }
    }
    return gaps;
  }

  function smartGapCandidate(axis, rect, dx, dy, peers) {
    if (!editorPrefs.smartSnap) return null;
    const dragged = {
      x: rect.x + dx,
      y: rect.y + dy,
      width: rect.width,
      height: rect.height,
    };
    const overlapping = peers.filter(({ rect: r }) => axis === 'x'
      ? Math.min(dragged.y + dragged.height, r.y + r.height) - Math.max(dragged.y, r.y) > Math.min(dragged.height, r.height) * 0.25
      : Math.min(dragged.x + dragged.width, r.x + r.width) - Math.max(dragged.x, r.x) > Math.min(dragged.width, r.width) * 0.25);
    const sorted = overlapping.slice().sort((a, b) => axis === 'x' ? a.rect.x - b.rect.x : a.rect.y - b.rect.y);
    if (!sorted.length) return null;
    const start = axis === 'x' ? dragged.x : dragged.y;
    const end = axis === 'x' ? dragged.x + dragged.width : dragged.y + dragged.height;
    let left = null;
    let right = null;
    for (const peer of sorted) {
      const pStart = axis === 'x' ? peer.rect.x : peer.rect.y;
      const pEnd = axis === 'x' ? peer.rect.x + peer.rect.width : peer.rect.y + peer.rect.height;
      if (pEnd <= start + 6 && (!left || pEnd > (axis === 'x' ? left.rect.x + left.rect.width : left.rect.y + left.rect.height))) left = peer;
      if (pStart >= end - 6 && (!right || pStart < (axis === 'x' ? right.rect.x : right.rect.y))) right = peer;
    }
    const knownGaps = gapsFromPeers(sorted, axis);
    if (editorPrefs.spacingBase !== 'auto') knownGaps.unshift(Number(editorPrefs.spacingBase) || 16);
    if (lastSpacingInfo && Number.isFinite(lastSpacingInfo.gap)) knownGaps.push(lastSpacingInfo.gap);
    const threshold = 8;
    const candidates = [];
    if (left && right) {
      const leftEnd = axis === 'x' ? left.rect.x + left.rect.width : left.rect.y + left.rect.height;
      const rightStart = axis === 'x' ? right.rect.x : right.rect.y;
      const size = axis === 'x' ? dragged.width : dragged.height;
      const equalGap = (rightStart - leftEnd - size) / 2;
      const adjacent = Math.abs(sorted.indexOf(right) - sorted.indexOf(left)) <= 2;
      if (adjacent && equalGap >= 0 && equalGap <= 240) {
        const diff = leftEnd + equalGap - start;
        if (Math.abs(diff) <= threshold) candidates.push({ diff, gap: equalGap, left, right, equal: true });
      }
    }
    for (const gap of [...new Set(knownGaps.map((value) => Math.round(value * 10) / 10))]) {
      if (left) {
        const leftEnd = axis === 'x' ? left.rect.x + left.rect.width : left.rect.y + left.rect.height;
        const diff = leftEnd + gap - start;
        if (Math.abs(diff) <= threshold) candidates.push({ diff, gap, left, right: null, equal: false });
      }
      if (right) {
        const rightStart = axis === 'x' ? right.rect.x : right.rect.y;
        const size = axis === 'x' ? dragged.width : dragged.height;
        const diff = rightStart - gap - size - start;
        if (Math.abs(diff) <= threshold) candidates.push({ diff, gap, left: null, right, equal: false });
      }
    }
    candidates.sort((a, b) => Math.abs(a.diff) - Math.abs(b.diff));
    if (!candidates.length) return null;
    const best = candidates[0];
    return {
      diff: best.diff,
      gap: best.gap,
      left: best.left ? best.left.block : null,
      right: best.right ? best.right.block : null,
      equal: best.equal,
      axis,
    };
  }

  function snapping(rect, dx, dy, block, bypass) {
    if (bypass || !editorPrefs.smartSnap) return { dx, dy, gx: null, gy: null, gapInfo: null };
    const targets = alignmentTargets(block);
    const threshold = 6;
    const edgesX = [rect.x + dx, rect.x + dx + rect.width / 2, rect.x + dx + rect.width];
    const edgesY = [rect.y + dy, rect.y + dy + rect.height / 2, rect.y + dy + rect.height];
    let bestX = null;
    let bestY = null;
    for (const edge of edgesX) {
      for (const target of targets.xs) {
        const diff = target - edge;
        if (Math.abs(diff) <= threshold && (!bestX || Math.abs(diff) < Math.abs(bestX.diff))) bestX = { diff, target };
      }
    }
    for (const edge of edgesY) {
      for (const target of targets.ys) {
        const diff = target - edge;
        if (Math.abs(diff) <= threshold && (!bestY || Math.abs(diff) < Math.abs(bestY.diff))) bestY = { diff, target };
      }
    }
    const peers = smartSnapPeers(block, true);
    const gapX = bestX ? null : smartGapCandidate('x', rect, dx + dx * 0, dy, peers);
    const gapY = bestY ? null : smartGapCandidate('y', rect, dx, dy, peers);
    let finalDx = dx + (bestX ? bestX.diff : (gapX ? gapX.diff : 0));
    let finalDy = dy + (bestY ? bestY.diff : (gapY ? gapY.diff : 0));
    if (!bestX && !gapX) {
      const step = Number(editorPrefs.grid) || 20;
      const snapped = Math.round((rect.x + finalDx) / step) * step;
      if (Math.abs(snapped - (rect.x + finalDx)) <= 4) finalDx = snapped - rect.x;
    }
    if (!bestY && !gapY) {
      const step = Number(editorPrefs.grid) || 20;
      const snapped = Math.round((rect.y + finalDy) / step) * step;
      if (Math.abs(snapped - (rect.y + finalDy)) <= 4) finalDy = snapped - rect.y;
    }
    return {
      dx: finalDx,
      dy: finalDy,
      gx: bestX ? bestX.target : null,
      gy: bestY ? bestY.target : null,
      gapInfo: gapX || gapY ? { x: gapX, y: gapY } : null,
    };
  }

  function showGuides(gx, gy) {
    guideX.classList.toggle('is-on', gx !== null);
    guideY.classList.toggle('is-on', gy !== null);
    if (gx !== null) guideX.style.left = gx + 'px';
    if (gy !== null) guideY.style.top = gy + 'px';
  }

  function hideGuides() {
    if (guideX) guideX.classList.remove('is-on');
    if (guideY) guideY.classList.remove('is-on');
    if (overlay) overlay.querySelector('.de-gap-layer').replaceChildren();
  }

  function showGapGuides(rect, dx, dy, gapInfo) {
    const layer = overlay.querySelector('.de-gap-layer');
    layer.replaceChildren();
    if (!gapInfo || !editorPrefs.smartSnap) return;
    const dragged = { x: rect.x + dx, y: rect.y + dy, width: rect.width, height: rect.height };
    const addSegment = (axis, from, to, gap) => {
      if (!Number.isFinite(from) || !Number.isFinite(to) || Math.abs(to - from) < 1) return;
      const line = document.createElement('i');
      line.className = 'de-gap-line';
      if (axis === 'x') {
        line.style.left = Math.min(from, to) + 'px';
        line.style.top = (dragged.y + dragged.height / 2) + 'px';
        line.style.width = Math.abs(to - from) + 'px';
      } else {
        line.style.left = (dragged.x + dragged.width / 2) + 'px';
        line.style.top = Math.min(from, to) + 'px';
        line.style.height = Math.abs(to - from) + 'px';
        line.classList.add('is-vertical');
      }
      layer.appendChild(line);
      const badge = document.createElement('span');
      badge.className = 'de-gap-badge';
      badge.textContent = (Math.round(gap * 10) / 10) + ' px';
      badge.style.left = (axis === 'x' ? (from + to) / 2 : dragged.x + dragged.width / 2) + 'px';
      badge.style.top = (axis === 'x' ? dragged.y + dragged.height / 2 : (from + to) / 2) + 'px';
      layer.appendChild(badge);
    };
    for (const axis of ['x', 'y']) {
      const info = gapInfo[axis];
      if (!info) continue;
      if (axis === 'x') {
        if (info.left) {
          const r = blockRect(info.left);
          addSegment('x', r.x + r.width, dragged.x, info.gap);
        }
        if (info.right) {
          const r = blockRect(info.right);
          addSegment('x', dragged.x + dragged.width, r.x, info.gap);
        }
      } else {
        if (info.left) {
          const r = blockRect(info.left);
          addSegment('y', r.y + r.height, dragged.y, info.gap);
        }
        if (info.right) {
          const r = blockRect(info.right);
          addSegment('y', dragged.y + dragged.height, r.y, info.gap);
        }
      }
    }
  }

  function autoReflowAfterDrop(block, bypass) {
    if (bypass || !editorPrefs.smartSnap || !editorPrefs.autoSpacing) return [];
    const peers = smartSnapPeers(block, true);
    if (peers.length < 2) return [];
    const rect = blockRect(block);
    const horizontalPeers = peers.filter(({ rect: r }) =>
      Math.min(rect.y + rect.height, r.y + r.height) - Math.max(rect.y, r.y) > Math.min(rect.height, r.height) * 0.35);
    const verticalPeers = peers.filter(({ rect: r }) =>
      Math.min(rect.x + rect.width, r.x + r.width) - Math.max(rect.x, r.x) > Math.min(rect.width, r.width) * 0.35);
    const horizontal = horizontalPeers.length >= 2 && horizontalPeers.length >= verticalPeers.length;
    const vertical = verticalPeers.length >= 2 && !horizontal;
    const axis = horizontal ? 'x' : (vertical ? 'y' : '');
    if (!axis) return [];
    const selectedPeers = horizontal ? horizontalPeers : verticalPeers;
    const items = [{ block, rect }, ...selectedPeers].sort((a, b) => axis === 'x' ? a.rect.x - b.rect.x : a.rect.y - b.rect.y);
    const parent = block.el.parentElement;
    let start;
    let end;
    if (parent && parent.matches && parent.matches('.slide')) {
      start = Math.min(...items.map((item) => axis === 'x' ? item.rect.x : item.rect.y));
      end = Math.max(...items.map((item) => axis === 'x' ? item.rect.x + item.rect.width : item.rect.y + item.rect.height));
    } else {
      const sr = stage.getBoundingClientRect();
      const pr = parent.getBoundingClientRect();
      const scale = sr.width / W || 1;
      start = axis === 'x' ? (pr.left - sr.left) / scale : (pr.top - sr.top) / scale;
      end = axis === 'x' ? start + pr.width / scale : start + pr.height / scale;
    }
    const totalSize = items.reduce((sum, item) => sum + (axis === 'x' ? item.rect.width : item.rect.height), 0);
    const gap = (end - start - totalSize) / (items.length - 1);
    if (!Number.isFinite(gap) || gap < 4 || gap > 240) return [];
    const beforeByBlock = new Map();
    let cursor = start;
    const moves = [];
    items.forEach((item) => {
      const target = cursor;
      cursor += (axis === 'x' ? item.rect.width : item.rect.height) + gap;
      const delta = target - (axis === 'x' ? item.rect.x : item.rect.y);
      if (Math.abs(delta) < 0.25) return;
      if (item.block !== block) beforeByBlock.set(item.block, captureState(item.block));
      const translated = translateOf(item.block.el);
      if (axis === 'x') item.block.el.style.translate = `${translated.x + delta}px ${translated.y}px`;
      else item.block.el.style.translate = `${translated.x}px ${translated.y + delta}px`;
      moves.push(item);
    });
    if (!moves.length) return [];
    lastSpacingInfo = { gap };
    return moves
      .filter((item) => item.block !== block)
      .map((item) => ({
        block: item.block,
        before: beforeByBlock.get(item.block),
        after: captureState(item.block),
      }))
      .filter((change) => !sameState(change.before, change.after));
  }

  function onGestureMove(event) {
    if (!gesture || event.pointerId !== gesture.pointerId) return;
    if (gesture.type === 'pan') {
      if (Math.hypot(event.clientX - gesture.startX, event.clientY - gesture.startY) > 2) gesture.moved = true;
      editorView.panX = gesture.view.panX + event.clientX - gesture.startX;
      editorView.panY = gesture.view.panY + event.clientY - gesture.startY;
      paintEditorView();
      return;
    }
    if (gesture.type === 'marquee') {
      const point = stagePoint(event.clientX, event.clientY);
      const x = Math.min(gesture.origin.x, point.x);
      const y = Math.min(gesture.origin.y, point.y);
      const width = Math.abs(point.x - gesture.origin.x);
      const height = Math.abs(point.y - gesture.origin.y);
      if (Math.hypot(event.clientX - gesture.startX, event.clientY - gesture.startY) > 3) gesture.moved = true;
      const mark = overlay.querySelector('.de-marquee');
      if (mark) {
        mark.classList.toggle('is-on', gesture.moved);
        mark.style.left = x + 'px';
        mark.style.top = y + 'px';
        mark.style.width = width + 'px';
        mark.style.height = height + 'px';
      }
      gesture.box = { x, y, width, height };
      return;
    }
    if (gesture.type === 'click') {
      if (Math.hypot(event.clientX - gesture.startX, event.clientY - gesture.startY) >= 4) {
        const old = gesture;
        if (old.block && old.block.parent && old.block.parent.movable) {
          const parent = old.block.parent;
          applyState(old.block, old.before);
          selectBlock(parent);
          const rect = blockRect(parent);
          const tr = translateOf(parent.el);
          gesture = {
            type: 'move',
            block: parent,
            pointerId: old.pointerId,
            startX: old.startX,
            startY: old.startY,
            rect,
            tx: tr.x,
            ty: tr.y,
            before: captureState(parent),
            moved: false,
            alt: false,
            double: false,
            clickTarget: old.block,
          };
          return onGestureMove(event);
        }
        gesture.moved = true;
      }
      return;
    }
    if (gesture.type === 'move') {
      const s = gesture.rect.scale;
      const rawDx = (event.clientX - gesture.startX) / s;
      const rawDy = (event.clientY - gesture.startY) / s;
      if (!gesture.moved && Math.hypot(rawDx * s, rawDy * s) < 4) return;
      gesture.moved = true;
      const fine = event.metaKey || event.ctrlKey;
      let dx = fine ? rawDx * 0.25 : rawDx;
      let dy = fine ? rawDy * 0.25 : rawDy;
      let lockAxis = '';
      if (event.shiftKey) {
        if (Math.abs(dx) >= Math.abs(dy)) { dy = 0; lockAxis = 'x'; }
        else { dx = 0; lockAxis = 'y'; }
      }
      gesture.bypass = Boolean(event.altKey || gesture.alt || fine);
      const snapped = snapping(gesture.rect, dx, dy, gesture.block, gesture.bypass);
      dx = snapped.dx;
      dy = snapped.dy;
      if (lockAxis === 'x') dy = 0;
      else if (lockAxis === 'y') dx = 0;
      const r = gesture.rect;
      dx = clamp(dx, -r.x, W - r.x - r.width);
      dy = clamp(dy, -r.y, H - r.y - r.height);
      gesture.dx = dx;
      gesture.dy = dy;
      gesture.gapInfo = snapped.gapInfo;
      if (gesture.items && gesture.items.length > 1) {
        for (const item of gesture.items) {
          item.block.el.style.translate = `${item.tx + dx}px ${item.ty + dy}px`;
        }
      } else {
        gesture.block.el.style.translate = `${gesture.tx + dx}px ${gesture.ty + dy}px`;
      }
      showGuides(snapped.gx, snapped.gy);
      showGapGuides(gesture.rect, dx, dy, snapped.gapInfo);
      updateOverlay();
      return;
    }
    if (gesture.type === 'resize') {
      const s = gesture.rect.scale;
      const raw = (event.clientX - gesture.startX) / s;
      const rawY = (event.clientY - gesture.startY) / s;
      if (!gesture.moved && Math.max(Math.abs(raw * s), Math.abs(rawY * s)) < 3) return;
      gesture.moved = true;
      const r = gesture.rect;
      if (gesture.items && gesture.items.length > 1) {
        const fromLeft = gesture.dir.includes('w');
        const factor = clamp(fromLeft ? (r.width - raw) / r.width : (r.width + raw) / r.width, 0.25, 4);
        const anchor = fromLeft ? r.x + r.width : r.x;
        for (const item of gesture.items) {
          if (!item.block.resize && !item.block.font) continue;
          const targetX = fromLeft
            ? anchor - (anchor - item.rect.x) * factor
            : anchor + (item.rect.x - anchor) * factor;
          const targetY = r.y + (item.rect.y - r.y) * factor;
          item.block.el.style.translate = `${item.tx + targetX - item.rect.x}px ${item.ty + targetY - item.rect.y}px`;
          if (item.block.resize) {
            item.block.el.style.width = Math.max(32, item.rect.width * factor) + 'px';
            item.block.el.style.height = Math.max(24, item.rect.height * factor) + 'px';
          }
          if (item.block.font && item.font) item.block.el.style.fontSize = clamp(item.font * factor, 5, 160) + 'px';
        }
        updateOverlay();
        return;
      }
      let left = r.x;
      let top = r.y;
      let right = r.x + r.width;
      let bottom = r.y + r.height;
      const dir = gesture.dir || 'e';
      const hasX = dir.includes('e') || dir.includes('w');
      const hasY = dir.includes('n') || dir.includes('s');
      if (dir.includes('e')) right = clamp(right + raw, left + 48, W);
      if (dir.includes('w')) left = clamp(left + raw, 0, right - 48);
      if (dir.includes('s')) bottom = clamp(bottom + rawY, top + 24, H);
      if (dir.includes('n')) top = clamp(top + rawY, 0, bottom - 24);
      const width = right - left;
      const height = bottom - top;
      if (hasX) gesture.block.el.style.width = width + 'px';
      if (hasY) gesture.block.el.style.height = height + 'px';
      if (dir.includes('w') || dir.includes('n')) {
        gesture.block.el.style.translate = `${gesture.tx + left - r.x}px ${gesture.ty + top - r.y}px`;
      }
      updateOverlay();
    }
  }

  function endGesture(event) {
    if (!gesture) return;
    const g = gesture;
    window.removeEventListener('pointermove', onGestureMove);
    gesture = null;
    hideGuides();
    if (g.type === 'pan') {
      overlay.classList.remove('is-panning');
      return;
    }
    if (g.type === 'marquee') {
      const mark = overlay.querySelector('.de-marquee');
      if (mark) mark.classList.remove('is-on');
      if (!g.moved) {
        const block = elementAt(event.clientX, event.clientY);
        if (block) {
          const sole = selected && multiSelected.length <= 1 && selected.id === block.id;
          if (sole && !g.additive) clearSelection();
          else selectBlock(block, g.additive);
        }
        else if (!g.additive) clearSelection();
        return;
      }
      const box = g.box || { x: 0, y: 0, width: 0, height: 0 };
      const rawHits = currentPageBlocks().filter((block) => {
        const rect = blockRect(block);
        return rect.x < box.x + box.width && rect.x + rect.width > box.x &&
          rect.y < box.y + box.height && rect.y + rect.height > box.y;
      });
      const hits = rawHits.filter((block) =>
        !rawHits.some((other) => other !== block && other.el.contains(block.el))
      );
      const next = [...new Map([...g.base, ...hits].map((block) => [block.id, block])).values()];
      if (!next.length) {
        clearSelection();
        return;
      }
      multiSelected = next;
      selected = next[next.length - 1];
      if (pagePanel) pagePanel.hidden = true;
      root.querySelector('.de-controls').hidden = false;
      syncInspector(true);
      updateOverlay();
      return;
    }
    if (!g.moved && g.toggleOff) {
      if (g.before) applyState(g.block, g.before);
      clearSelection();
      return;
    }
    if (!g.moved && g.double && g.block.editText) {
      applyState(g.block, g.before);
      lastClick = null;
      enterTextEdit(g.block, event.clientX, event.clientY);
      return;
    }
    if (!g.moved && g.clickTarget) {
      applyState(g.block, g.before);
      selectBlock(g.clickTarget);
      return;
    }
    if (g.moved) {
      lastClick = null;
      let autoChanges = [];
      if (g.type === 'move' && !(g.items && g.items.length > 1)) {
        autoChanges = autoReflowAfterDrop(g.block, g.bypass || event.altKey);
        if (g.gapInfo) {
          const axisInfo = g.gapInfo.x || g.gapInfo.y;
          if (axisInfo) lastSpacingInfo = { gap: axisInfo.gap };
        }
      }
      const changes = g.items && g.items.length > 1
        ? g.items.map((item) => ({
            block: item.block,
            before: item.before,
            after: captureState(item.block),
          })).filter((change) => !sameState(change.before, change.after))
        : [{ block: g.block, before: g.before, after: captureState(g.block) }, ...autoChanges];
      record(
        t(autoChanges.length ? 'history.moveAutoSpace' : (g.type === 'move' ? (changes.length > 1 ? 'history.moveMany' : 'history.move') : 'history.resizeW'), undefined, editorLanguage),
        changes
      );
      if (autoChanges.length) showToast(t('toast.autoSpaced', undefined, editorLanguage));
    } else {
      applyState(g.block, g.before);
      updateOverlay();
    }
  }

  function cancelGesture() {
    if (!gesture) return;
    const g = gesture;
    window.removeEventListener('pointermove', onGestureMove);
    gesture = null;
    hideGuides();
    if (g.type === 'pan' && g.view) {
      overlay.classList.remove('is-panning');
      editorView = { ...g.view };
      paintEditorView();
      return;
    }
    if (g.type === 'marquee') {
      const mark = overlay.querySelector('.de-marquee');
      if (mark) mark.classList.remove('is-on');
      return;
    }
    if (g.items && g.items.length > 1) {
      for (const item of g.items) applyState(item.block, item.before);
    } else if (g.block && g.before) {
      applyState(g.block, g.before);
    }
    updateOverlay();
    if (g.block === selected) syncInspector(true);
  }

  function setElementTranslate(block, x, y) {
    block.el.style.translate = `${x}px ${y}px`;
  }

  function readNumberField(input) {
    if (!input || input.value.trim() === '') {
      showToast(t('toast.invalidNumber', undefined, editorLanguage));
      syncInspector(true);
      return null;
    }
    const value = Number(input.value);
    if (!Number.isFinite(value)) {
      showToast(t('toast.invalidNumber', undefined, editorLanguage));
      syncInspector(true);
      return null;
    }
    return value;
  }

  function numberScrubLabel(field) {
    return {
      x: t('history.posX', undefined, editorLanguage),
      y: t('history.posY', undefined, editorLanguage),
      w: t('history.resizeW', undefined, editorLanguage),
      h: t('history.resizeH', undefined, editorLanguage),
      font: t('history.fontSize', undefined, editorLanguage),
      z: t('history.zOrder', undefined, editorLanguage),
      lineHeight: t('history.lineHeight', undefined, editorLanguage),
    }[field] || t('history.adjustValue', undefined, editorLanguage);
  }

  function onNumberScrubDown(event) {
    if (!isOpen || editing || event.button !== 0 || !selected) return;
    const label = event.target.closest('.de-grid label');
    const input = event.target.matches('input[type="number"][data-field]')
      ? event.target
      : (label && label.querySelector('input[type="number"][data-field]'));
    if (!input || input.disabled || input.readOnly) return;
    const field = input.dataset.field;
    if (!['x', 'y', 'w', 'h', 'font', 'z', 'lineHeight'].includes(field)) return;
    const rect = blockRect(selected);
    const font = parseFloat(getComputedStyle(selected.el).fontSize) || 12;
    const lineHeightPx = parseFloat(getComputedStyle(selected.el).lineHeight);
    numberScrub = {
      pointerId: event.pointerId,
      field,
      input,
      block: selected,
      startX: event.clientX,
      startY: event.clientY,
      before: captureState(selected),
      rect,
      tx: translateOf(selected.el).x,
      ty: translateOf(selected.el).y,
      font,
      z: parseInt(getComputedStyle(selected.el).zIndex, 10) || 0,
      lineHeight: Number.isFinite(lineHeightPx) && font ? lineHeightPx / font : 1.2,
      started: false,
    };
    window.addEventListener('pointermove', onNumberScrubMove);
    window.addEventListener('pointerup', onNumberScrubEnd, { once: true });
    window.addEventListener('pointercancel', cancelNumberScrub, { once: true });
  }

  function onNumberScrubMove(event) {
    if (!numberScrub || event.pointerId !== numberScrub.pointerId) return;
    const scrub = numberScrub;
    const dx = event.clientX - scrub.startX;
    const dy = event.clientY - scrub.startY;
    if (!scrub.started) {
      if (Math.hypot(dx, dy) < 4) return;
      if (Math.abs(dy) > Math.abs(dx)) return;
      scrub.started = true;
      scrub.input.blur();
      root.classList.add('is-number-scrubbing');
      event.preventDefault();
    }
    event.preventDefault();
    const sensitivity = {
      x: 0.5,
      y: 0.5,
      w: 0.5,
      h: 0.5,
      font: 0.1,
      z: 0.25,
      lineHeight: 0.01,
    }[scrub.field] || 0.5;
    const multiplier = (event.shiftKey ? 5 : 1) * (event.altKey ? 0.2 : 1);
    const units = dx * sensitivity * multiplier;
    const block = scrub.block;
    if (scrub.field === 'x') {
      const target = clamp(scrub.rect.x + units, 0, W - scrub.rect.width);
      const delta = target - scrub.rect.x;
      block.el.style.translate = `${scrub.tx + delta}px ${scrub.ty}px`;
      scrub.input.value = String(Math.round(target * 10) / 10);
    } else if (scrub.field === 'y') {
      const target = clamp(scrub.rect.y + units, 0, H - scrub.rect.height);
      const delta = target - scrub.rect.y;
      block.el.style.translate = `${scrub.tx}px ${scrub.ty + delta}px`;
      scrub.input.value = String(Math.round(target * 10) / 10);
    } else if (scrub.field === 'w') {
      const value = clamp(scrub.rect.width + units, 48, W - scrub.rect.x);
      block.el.style.width = Math.round(value * 10) / 10 + 'px';
      scrub.input.value = String(Math.round(value * 10) / 10);
    } else if (scrub.field === 'h') {
      const value = clamp(scrub.rect.height + units, 24, H - scrub.rect.y);
      block.el.style.height = Math.round(value * 10) / 10 + 'px';
      scrub.input.value = String(Math.round(value * 10) / 10);
    } else if (scrub.field === 'font') {
      const value = clamp(scrub.font + units, 5, 160);
      block.el.style.fontSize = Math.round(value * 10) / 10 + 'px';
      scrub.input.value = String(Math.round(value * 10) / 10);
    } else if (scrub.field === 'z') {
      const value = Math.round(scrub.z + units);
      block.el.style.zIndex = String(value);
      scrub.input.value = String(value);
    } else if (scrub.field === 'lineHeight') {
      const value = clamp(scrub.lineHeight + units, 0.75, 3);
      block.el.style.lineHeight = String(Math.round(value * 100) / 100);
      scrub.input.value = String(Math.round(value * 100) / 100);
    }
    updateOverlay();
  }

  function onNumberScrubEnd(event) {
    if (!numberScrub || (event && event.pointerId !== numberScrub.pointerId)) return;
    const scrub = numberScrub;
    window.removeEventListener('pointermove', onNumberScrubMove);
    window.removeEventListener('pointercancel', cancelNumberScrub);
    numberScrub = null;
    root.classList.remove('is-number-scrubbing');
    if (!scrub.started) return;
    const after = captureState(scrub.block);
    record(numberScrubLabel(scrub.field), [{ block: scrub.block, before: scrub.before, after }]);
  }

  function cancelNumberScrub() {
    if (!numberScrub) return;
    const scrub = numberScrub;
    window.removeEventListener('pointermove', onNumberScrubMove);
    window.removeEventListener('pointerup', onNumberScrubEnd);
    window.removeEventListener('pointercancel', cancelNumberScrub);
    numberScrub = null;
    root.classList.remove('is-number-scrubbing');
    applyState(scrub.block, scrub.before);
    syncInspector(true);
    updateOverlay();
  }

  function moveBy(block, dx, dy, label = t('history.move', undefined, editorLanguage)) {
    if (!block.movable || !dx && !dy) return;
    const r = blockRect(block);
    dx = clamp(dx, -r.x, W - r.x - r.width);
    dy = clamp(dy, -r.y, H - r.y - r.height);
    if (!dx && !dy) return;
    const before = captureState(block);
    const tr = translateOf(block.el);
    setElementTranslate(block, tr.x + dx, tr.y + dy);
    record(label, [{ block, before, after: captureState(block) }]);
  }

  function setPositionFromInput(axis) {
    const input = root.querySelector(`[data-field="${axis}"]`);
    const value = readNumberField(input);
    if (value === null || !selected || !selected.movable) {
      syncInspector(true);
      return;
    }
    const r = blockRect(selected);
    const delta = value - (axis === 'x' ? r.x : r.y);
    moveBy(selected, axis === 'x' ? delta : 0, axis === 'y' ? delta : 0, t('history.move', undefined, editorLanguage));
  }

  function setWidthValue(block, width, label = t('history.resizeW', undefined, editorLanguage)) {
    const r = blockRect(block);
    width = clamp(width, 48, W - r.x);
    if (!block.resize || Math.abs(width - r.width) < 0.1) return;
    const before = captureState(block);
    block.el.style.width = width + 'px';
    record(label, [{ block, before, after: captureState(block) }]);
  }

  function setWidthFromInput() {
    if (!selected || !selected.resize) return;
    const value = readNumberField(root.querySelector('[data-field="w"]'));
    if (value !== null) setWidthValue(selected, value);
  }

  function setHeightValue(block, height, label = t('history.resizeH', undefined, editorLanguage)) {
    const rect = blockRect(block);
    height = clamp(height, 24, H - rect.y);
    if (!block.resize || Math.abs(height - rect.height) < 0.1) return;
    const before = captureState(block);
    block.el.style.height = height + 'px';
    record(label, [{ block, before, after: captureState(block) }]);
  }

  function setHeightFromInput() {
    if (!selected || !selected.resize) return;
    const value = readNumberField(root.querySelector('[data-field="h"]'));
    if (value !== null) setHeightValue(selected, value);
  }

  function setFontValue(block, value, label = t('history.fontSize', undefined, editorLanguage)) {
    if (!block.font || !Number.isFinite(value)) return;
    value = clamp(value, 5, 160);
    const current = parseFloat(getComputedStyle(block.el).fontSize) || 0;
    if (Math.abs(value - current) < 0.05) return;
    const before = captureState(block);
    block.el.style.fontSize = value + 'px';
    record(label, [{ block, before, after: captureState(block) }]);
  }

  function setFontFromInput() {
    if (!selected || !selected.font) return;
    const value = readNumberField(root.querySelector('[data-field="font"]'));
    if (value !== null) setFontValue(selected, value);
  }

  function adjustFont(delta) {
    if (!selected || !selected.font) return;
    const current = parseFloat(getComputedStyle(selected.el).fontSize) || 12;
    setFontValue(selected, current + delta, t(delta > 0 ? 'history.fontUp' : 'history.fontDown', undefined, editorLanguage));
  }

  function setTextAlign(value) {
    if (!selected || (!selected.font && !selected.editText)) return;
    const before = captureState(selected);
    selected.el.style.textAlign = value;
    record(t('history.textAlign', undefined, editorLanguage), [{ block: selected, before, after: captureState(selected) }]);
  }

  function setLineHeightFromInput() {
    if (!selected || (!selected.font && !selected.editText)) return;
    const value = readNumberField(root.querySelector('[data-field="lineHeight"]'));
    if (value === null) return;
    const next = clamp(value, 0.75, 3);
    const before = captureState(selected);
    selected.el.style.lineHeight = String(next);
    record(t('history.lineHeight', undefined, editorLanguage), [{ block: selected, before, after: captureState(selected) }]);
  }

  function setZFromInput() {
    if (!selected || (!selected.movable && !selected.font)) return;
    const value = readNumberField(root.querySelector('[data-field="z"]'));
    if (value === null) return;
    const before = captureState(selected);
    selected.el.style.zIndex = String(Math.round(value));
    record(t('history.zOrder', undefined, editorLanguage), [{ block: selected, before, after: captureState(selected) }]);
  }

  function activeSelectionBlocks() {
    const list = multiSelected.length > 1 ? multiSelected : (selected ? [selected] : []);
    return list.filter((block, index) => block && list.indexOf(block) === index);
  }

  function movableSelectionBlocks() {
    return activeSelectionBlocks().filter((block) => block.movable);
  }

  function similarityKey(block) {
    if (!block) return '';
    if (block.media === 'icon') return 'media:icon';
    if (block.media === 'image') return 'media:image';
    const classes = [...(block.el.classList || [])].filter((name) => !name.startsWith('de-')).sort().join('.');
    if (classes) return block.kind + ':' + classes;
    if (block.kind === 'block') return 'block:' + block.label;
    return block.kind + ':' + block.label + ':' + block.el.tagName;
  }

  function similarBlocksFor(block = selected) {
    if (!block) return [];
    const key = similarityKey(block);
    return currentPageBlocks().filter((candidate) => similarityKey(candidate) === key);
  }

  function selectSimilarBlocks() {
    if (!selected) return;
    const list = similarBlocksFor(selected);
    if (list.length <= 1) {
      showToast(t('toast.noSimilar', undefined, editorLanguage));
      return;
    }
    multiSelected = list;
    selected = list[list.length - 1];
    selectionFontScale = 1;
    scaleLinkBox = null;
    if (pagePanel) pagePanel.hidden = true;
    root.querySelector('.de-controls').hidden = false;
    syncInspector(true);
    updateOverlay();
    showToast(t('toast.selectedSimilar', { count: list.length }, editorLanguage));
  }

  function selectionBounds(list = activeSelectionBlocks()) {
    const rects = list.map((block) => blockRect(block)).filter((rect) => rect.width > 0 && rect.height > 0);
    if (!rects.length) return null;
    const minX = Math.min(...rects.map((rect) => rect.x));
    const minY = Math.min(...rects.map((rect) => rect.y));
    const maxX = Math.max(...rects.map((rect) => rect.x + rect.width));
    const maxY = Math.max(...rects.map((rect) => rect.y + rect.height));
    return { x: minX, y: minY, width: maxX - minX, height: maxY - minY, scale: rects[0].scale };
  }

  function resolveSlidePath(slide, path) {
    let node = slide;
    for (const part of String(path || '').split('-').filter(Boolean)) {
      node = node && node.children && node.children[Number(part) - 1];
      if (!node) return null;
    }
    return node;
  }

  function hasDirectText(node) {
    return [...node.childNodes].some((child) => child.nodeType === 3 && child.textContent.trim());
  }

  function groupSelection() {
    const list = activeSelectionBlocks();
    const groups = [...new Set(list.map((block) => block.el.dataset.deLogicalGroup).filter(Boolean))];
    if (list.length < 2 && groups.length < 1) {
      showToast(t('toast.needTwo', undefined, editorLanguage));
      return;
    }
    if (groups.length) {
      const related = currentPageBlocks().filter((block) => groups.includes(block.el.dataset.deLogicalGroup));
      if (related.length > list.length) {
        multiSelected = related;
        selected = related[related.length - 1];
        syncInspector(true);
        updateOverlay();
        groupSelection();
        return;
      }
    }
    if (list.length < 2) {
      showToast(t('toast.needTwo', undefined, editorLanguage));
      return;
    }
    const id = 'lg-' + Date.now().toString(36) + '-' + (++logicalGroupSeq);
    const targets = list.map((block) => ({
      slideIndex: block.slideIndex,
      path: pathInSlide(block.el, block.slide),
    }));
    const ok = applyStructuralMutation(t('history.group', undefined, editorLanguage), ({ slides: docSlides, currentIndex }) => {
      for (const target of targets) {
        const node = resolveSlidePath(docSlides[target.slideIndex], target.path);
        if (node) node.dataset.deLogicalGroup = id;
      }
      return { pageIndex: currentIndex };
    });
    if (ok) showToast(t('toast.grouped', undefined, editorLanguage));
  }

  function ungroupSelection() {
    const list = activeSelectionBlocks();
    const groups = [...new Set(list.map((block) => block.el.dataset.deLogicalGroup).filter(Boolean))];
    if (!groups.length) {
      showToast(t('toast.noGroup', undefined, editorLanguage));
      return;
    }
    const targets = currentPageBlocks()
      .filter((block) => groups.includes(block.el.dataset.deLogicalGroup))
      .map((block) => ({ slideIndex: block.slideIndex, path: pathInSlide(block.el, block.slide) }));
    const ok = applyStructuralMutation(t('history.ungroup', undefined, editorLanguage), ({ slides: docSlides, currentIndex }) => {
      for (const target of targets) {
        const node = resolveSlidePath(docSlides[target.slideIndex], target.path);
        if (node) delete node.dataset.deLogicalGroup;
      }
      return { pageIndex: currentIndex };
    });
    if (ok) showToast(t('toast.ungrouped', undefined, editorLanguage));
  }

  function fontScaleTargets(list = activeSelectionBlocks()) {
    const targets = [];
    const seen = new Set();
    const add = (block) => {
      if (!block || seen.has(block.id)) return;
      if (!block.font && !block.editText && !(block.kind === 'block' && hasDirectText(block.el))) return;
      seen.add(block.id);
      targets.push(block);
    };
    const pageBlocks = currentPageBlocks();
    for (const block of list) {
      if (block.kind === 'block') {
        for (const candidate of pageBlocks) {
          if (candidate === block || (block.el.contains(candidate.el) && (candidate.font || candidate.editText))) add(candidate);
        }
        if (hasDirectText(block.el)) add(block);
      } else {
        add(block);
      }
    }
    return targets;
  }

  function boxScaleBlocks(list = activeSelectionBlocks()) {
    return list.filter((block) => block.kind === 'block' && block.resize && !block.hasData);
  }

  function linkBoxForSelection(list = activeSelectionBlocks()) {
    if (scaleLinkBox !== null) return scaleLinkBox;
    return boxScaleBlocks(list).length > 0;
  }

  function boxScaleBounds(block, rect) {
    return {
      maxWidth: Math.max(48, W - rect.x),
      maxHeight: Math.max(24, H - rect.y),
    };
  }

  function createFontScaleSession() {
    const targets = fontScaleTargets();
    if (!targets.length) return null;
    const selection = activeSelectionBlocks();
    const boxes = linkBoxForSelection(selection) ? boxScaleBlocks(selection).map((block) => {
      const rect = blockRect(block);
      return { block, rect, bounds: boxScaleBounds(block, rect), before: captureState(block) };
    }) : [];
    return {
      targets,
      bases: targets.map((block) => parseFloat(getComputedStyle(block.el).fontSize) || 12),
      before: targets.map((block) => captureState(block)),
      boxes,
      startScale: selectionFontScale,
    };
  }

  function paintFontScaleTargets(session, ratio) {
    session.targets.forEach((block, index) => {
      const size = clamp(session.bases[index] * ratio, 5, 160);
      block.el.style.fontSize = Math.round(size * 10) / 10 + 'px';
    });
    session.boxes.forEach((item) => {
      item.block.el.style.width = clamp(item.rect.width * ratio, 48, item.bounds.maxWidth) + 'px';
      item.block.el.style.height = clamp(item.rect.height * ratio, 24, item.bounds.maxHeight) + 'px';
    });
  }

  function updateScaleUi(scale) {
    if (!root) return;
    const label = root.querySelector('[data-el="group-scale-value"]');
    if (label) label.textContent = Math.round(scale * 100) + '%';
    const slider = root.querySelector('[data-el="group-scale-slider"]');
    if (slider) paintScaleSlider(slider, scale);
    if (selected && selected.font) {
      const input = root.querySelector('[data-field="font"]');
      const size = parseFloat(getComputedStyle(selected.el).fontSize);
      if (input && document.activeElement !== input && Number.isFinite(size)) {
        input.value = String(Math.round(size * 10) / 10);
      }
    }
  }

  function paintScaleSlider(slider, scale) {
    if (!slider) return;
    const value = Math.round(clamp(scale, 0.5, 2) * 100);
    slider.value = String(value);
    slider.style.setProperty('--de-scale-progress', clamp((value - 50) / 150 * 100, 0, 100) + '%');
  }

  function previewFontScaleSlider(scale) {
    scale = clamp(scale, 0.5, 2);
    if (!fontScaleSession) fontScaleSession = createFontScaleSession();
    if (!fontScaleSession) return;
    const ratio = scale / (fontScaleSession.startScale || 1);
    paintFontScaleTargets(fontScaleSession, ratio);
    selectionFontScale = scale;
    updateScaleUi(scale);
    updateOverlay();
  }

  function commitFontScaleSession(scale) {
    scale = clamp(scale, 0.5, 2);
    if (!fontScaleSession) previewFontScaleSlider(scale);
    if (!fontScaleSession) return;
    const session = fontScaleSession;
    const changes = session.targets.map((block, index) => ({
      block,
      before: session.before[index],
      after: captureState(block),
    })).concat(session.boxes.map((item) => ({
      block: item.block,
      before: item.before,
      after: captureState(item.block),
    }))).filter((change) => !sameState(change.before, change.after));
    selectionFontScale = scale;
    fontScaleSession = null;
    if (!changes.length) {
      updateScaleUi(scale);
      syncInspector(true);
      updateOverlay();
      return;
    }
    record(t(scale > session.startScale ? 'history.fontUp' : 'history.fontDown', undefined, editorLanguage), changes);
  }

  function scaleSelectionFont(factor) {
    if (!Number.isFinite(factor) || factor <= 0) return;
    const targets = fontScaleTargets();
    if (!targets.length) {
      showToast(t('toast.noScalableText', undefined, editorLanguage));
      return;
    }
    if (fontScaleSession) commitFontScaleSession(selectionFontScale);
    const previousScale = selectionFontScale;
    const nextScale = clamp(selectionFontScale * factor, 0.5, 2);
    if (Math.abs(nextScale - selectionFontScale) < 0.001) return;
    const ratio = nextScale / (selectionFontScale || 1);
    const changes = [];
    for (const block of targets) {
      const before = captureState(block);
      const size = parseFloat(getComputedStyle(block.el).fontSize) || 12;
      block.el.style.fontSize = Math.round(clamp(size * ratio, 5, 160) * 10) / 10 + 'px';
      const after = captureState(block);
      if (!sameState(before, after)) changes.push({ block, before, after });
    }
    if (linkBoxForSelection(activeSelectionBlocks())) {
      for (const block of boxScaleBlocks()) {
        const before = captureState(block);
        const rect = blockRect(block);
        const bounds = boxScaleBounds(block, rect);
        block.el.style.width = clamp(rect.width * ratio, 48, bounds.maxWidth) + 'px';
        block.el.style.height = clamp(rect.height * ratio, 24, bounds.maxHeight) + 'px';
        const after = captureState(block);
        if (!sameState(before, after)) changes.push({ block, before, after });
      }
    }
    selectionFontScale = nextScale;
    if (changes.length) record(t(nextScale > previousScale ? 'history.fontUp' : 'history.fontDown', undefined, editorLanguage), changes);
    else syncInspector(true);
  }

  function selectionRects(list) {
    return list.map((block) => ({ block, rect: blockRect(block) }));
  }

  function applyCompositeMove(moves, label) {
    const changes = [];
    for (const item of moves) {
      const tr = translateOf(item.block.el);
      const nextX = tr.x + item.dx;
      const nextY = tr.y + item.dy;
      const clampedX = nextX;
      const clampedY = nextY;
      if (Math.abs(clampedX - tr.x) < 0.01 && Math.abs(clampedY - tr.y) < 0.01) continue;
      const before = captureState(item.block);
      setElementTranslate(item.block, clampedX, clampedY);
      const after = captureState(item.block);
      if (!sameState(before, after)) changes.push({ block: item.block, before, after });
    }
    if (changes.length) record(label, changes);
  }

  function alignSelection(mode) {
    const list = movableSelectionBlocks();
    if (list.length < 2) {
      showToast(t('toast.needTwoMovable', undefined, editorLanguage));
      return;
    }
    const items = selectionRects(list);
    const minX = Math.min(...items.map((item) => item.rect.x));
    const maxX = Math.max(...items.map((item) => item.rect.x + item.rect.width));
    const minY = Math.min(...items.map((item) => item.rect.y));
    const maxY = Math.max(...items.map((item) => item.rect.y + item.rect.height));
    const moves = items.map(({ block, rect }) => {
      let targetX = rect.x;
      let targetY = rect.y;
      if (mode === 'left') targetX = minX;
      else if (mode === 'right') targetX = maxX - rect.width;
      else if (mode === 'hcenter') targetX = (minX + maxX) / 2 - rect.width / 2;
      else if (mode === 'top') targetY = minY;
      else if (mode === 'bottom') targetY = maxY - rect.height;
      else if (mode === 'vcenter') targetY = (minY + maxY) / 2 - rect.height / 2;
      return {
        block,
        dx: clamp(targetX - rect.x, -rect.x, W - rect.x - rect.width),
        dy: clamp(targetY - rect.y, -rect.y, H - rect.y - rect.height),
      };
    });
    applyCompositeMove(moves, t('history.align', undefined, editorLanguage));
  }

  function distributeSelection(axis) {
    const list = movableSelectionBlocks();
    if (list.length < 3) {
      showToast(t('toast.needThreeDistribute', undefined, editorLanguage));
      return;
    }
    const horizontal = axis === 'horizontal';
    const items = selectionRects(list).sort((a, b) => horizontal
      ? a.rect.x - b.rect.x
      : a.rect.y - b.rect.y);
    const start = horizontal ? items[0].rect.x : items[0].rect.y;
    const end = horizontal
      ? Math.max(...items.map((item) => item.rect.x + item.rect.width))
      : Math.max(...items.map((item) => item.rect.y + item.rect.height));
    const totalSize = items.reduce((sum, item) => sum + (horizontal ? item.rect.width : item.rect.height), 0);
    const gap = (end - start - totalSize) / (items.length - 1);
    let cursor = start;
    const moves = items.map(({ block, rect }, index) => {
      const target = index === 0 ? start : cursor;
      cursor += (horizontal ? rect.width : rect.height) + gap;
      return {
        block,
        dx: horizontal ? target - rect.x : 0,
        dy: horizontal ? 0 : target - rect.y,
      };
    });
    applyCompositeMove(moves, t(horizontal ? 'history.distH' : 'history.distV', undefined, editorLanguage));
  }

  function changeZOrder(mode) {
    const list = activeSelectionBlocks().filter((block) => block.movable || block.font);
    if (!list.length) return;
    const zValues = currentPageBlocks().map((block) => parseInt(getComputedStyle(block.el).zIndex, 10)).filter(Number.isFinite);
    const base = mode === 'front' ? (zValues.length ? Math.max(...zValues) + 1 : 2) : Math.max(0, zValues.length ? Math.min(...zValues) - 1 : 0);
    const changes = [];
    list.forEach((block, index) => {
      const before = captureState(block);
      block.el.style.zIndex = String(mode === 'front' ? base + index : Math.max(0, base));
      const after = captureState(block);
      if (!sameState(before, after)) changes.push({ block, before, after });
    });
    if (changes.length) record(t(mode === 'front' ? 'editor.bringFront' : 'editor.sendBack', undefined, editorLanguage), changes);
  }

  function resolveTargetsInDoc(list, docSlide, currentIndex) {
    const map = elementByIdInSlide(docSlide, currentIndex);
    const chosen = list.map((block) => {
      const hit = map.get(block.id);
      if (hit) return hit;
      const path = pathInSlide(block.el, block.slide);
      return path ? resolveSlidePath(docSlide, path) : null;
    }).filter(Boolean);
    return chosen.filter((el, index) => !chosen.some((other, j) => j !== index && other.contains(el)));
  }

  function duplicateSelectedBlocks() {
    const list = activeSelectionBlocks().filter((block) => block.kind !== 'font');
    if (!list.length) return;
    if (list.some((block) => block.el.closest('.kf,.ks') && !block.hasData)) {
      showToast(t('toast.chartLocked', undefined, editorLanguage));
      return;
    }
    applyStructuralMutation(t(list.length > 1 ? 'editor.duplicateSel' : 'history.duplicate', undefined, editorLanguage), ({ slides, currentIndex }) => {
      const docSlide = slides[currentIndex];
      const filtered = resolveTargetsInDoc(list, docSlide, currentIndex);
      if (!filtered.length) return { cancel: true };
      for (const source of filtered) {
        const clone = source.cloneNode(true);
        clone.removeAttribute('id');
        clone.removeAttribute('data-de-logical-group');
        clone.querySelectorAll('[id]').forEach((node) => node.removeAttribute('id'));
        clone.querySelectorAll('[contenteditable]').forEach((node) => node.removeAttribute('contenteditable'));
        clone.querySelectorAll('[data-edit-id],[data-edit-kind],[data-de-logical-group]').forEach((node) => {
          node.removeAttribute('data-edit-id');
          node.removeAttribute('data-edit-kind');
          node.removeAttribute('data-de-logical-group');
        });
        const match = (clone.getAttribute('style') || '').match(/translate:\s*(-?[\d.eE+-]+)px(?:\s+(-?[\d.eE+-]+)px)?/);
        const tx = match ? Number(match[1]) : 0;
        const ty = match ? Number(match[2] || 0) : 0;
        if (layoutMode !== 'flow') clone.style.translate = `${tx + 20}px ${ty + 20}px`;
        source.after(clone);
      }
      return { pageIndex: currentIndex };
    });
  }

  function deleteSelectedBlocks() {
    const list = activeSelectionBlocks();
    if (!list.length) return;
    if (list.some((block) => block.el.closest('.kf,.ks') && !block.hasData)) {
      showToast(t('toast.chartLocked', undefined, editorLanguage));
      return;
    }
    applyStructuralMutation(t(list.length > 1 ? 'editor.deleteSel' : 'history.delete', undefined, editorLanguage), ({ slides, currentIndex }) => {
      const docSlide = slides[currentIndex];
      const filtered = resolveTargetsInDoc(list, docSlide, currentIndex);
      if (!filtered.length) return { cancel: true };
      filtered.forEach((el) => el.remove());
      return { pageIndex: currentIndex };
    });
  }

  function record(label, changes) {
    const list = changes.filter((change) => !sameState(change.before, change.after));
    if (!list.length) return;
    const nextRev = ++revisionSeq;
    history.push({
      type: 'changes',
      label,
      changes: list,
      beforeRevision: revision,
      afterRevision: nextRev,
    });
    revision = nextRev;
    if (history.length > 120) history.shift();
    redo = [];
    for (const change of list) {
      if (sameState(change.after, change.block.initial)) edits.delete(change.block.id);
      else edits.set(change.block.id, change.after);
    }
    for (const slideIndex of new Set(list.map((change) => change.block.slideIndex))) refreshPagePreview(slideIndex);
    updateHistoryButtons();
    updateOverlay();
    syncInspector(true);
    updateDirty();
  }

  function applyChange(change, state) {
    const block = blocks.get(change.block.id) || change.block;
    change.block = block;
    const preserved = block.hasData
      ? [...edits.entries()]
        .filter(([id, entryState]) => id !== block.id && entryState.data === undefined && blocks.get(id)?.slideIndex === block.slideIndex)
        .map(([id, entryState]) => [id, clonePlain(entryState)])
      : [];
    applyState(block, state);
    if (block.hasData) {
      refreshSlideBlocks(block.slideIndex, block.id);
      const fresh = blocks.get(block.id);
      if (fresh) {
        change.block = fresh;
        if (selected && selected.id === fresh.id) selected = fresh;
        multiSelected = multiSelected.map((item) => blocks.get(item.id) || item);
      }
      for (const [id, entryState] of preserved) {
        const target = blocks.get(id);
        if (target) applyState(target, entryState);
      }
    }
    if (sameState(state, change.block.initial)) edits.delete(change.block.id);
    else edits.set(change.block.id, state);
    refreshPagePreview(change.block.slideIndex);
  }

  function undo() {
    if (!history.length || editing) return;
    const action = history.pop();
    if (action.type === 'structure') {
      restoreEditorState(action.before);
      revision = action.beforeRevision;
    } else {
      for (const change of [...action.changes].reverse()) applyChange(change, change.before);
      revision = action.beforeRevision;
    }
    redo.push(action);
    refreshAfterHistory();
  }

  function redoAction() {
    if (!redo.length || editing) return;
    const action = redo.pop();
    if (action.type === 'structure') {
      restoreEditorState(action.after);
      revision = action.afterRevision;
    } else {
      for (const change of action.changes) applyChange(change, change.after);
      revision = action.afterRevision;
    }
    history.push(action);
    refreshAfterHistory();
  }

  function refreshAfterHistory() {
    selectionFontScale = 1;
    fontScaleSession = null;
    scaleLinkBox = null;
    updateHistoryButtons();
    updateDirty();
    if (selected) {
      syncInspector(true);
      updateOverlay();
    }
  }

  function updateHistoryButtons() {
    if (!root) return;
    root.querySelector('[data-act="undo"]').disabled = !history.length;
    root.querySelector('[data-act="redo"]').disabled = !redo.length;
    const reset = root.querySelector('[data-act="reset-all"]');
    if (reset) reset.disabled = !edits.size;
  }

  function updateDirty() {
    if (!root) return;
    const dirty = revision !== savedRevision;
    const indicator = root.querySelector('[data-el="dirty"]');
    if (indicator) {
      const label = indicator.querySelector('span');
      if (label) label.textContent = dirty ? t('editor.unsaved', undefined, editorLanguage) : t('editor.saved', undefined, editorLanguage);
      else indicator.textContent = dirty ? t('editor.unsaved', undefined, editorLanguage) : t('editor.saved', undefined, editorLanguage);
    }
    root.classList.toggle('is-dirty', dirty);
    scheduleUiLanguage();
    if (onStateChange) {
      clearTimeout(draftTimer);
      draftTimer = setTimeout(() => {
        if (!isOpen || !onStateChange) return;
        try { onStateChange(api.stateSnapshot(), getIndex(), dirty); } catch (error) {}
      }, 220);
    }
  }

  function resetSelected() {
    if (!selected || editing) return;
    const before = captureState(selected);
    if (sameState(before, selected.initial)) return;
    applyState(selected, selected.initial);
    record(t('editor.resetElement', undefined, editorLanguage), [{ block: selected, before, after: selected.initial }]);
  }

  function resetAll() {
    if (!edits.size || editing) return;
    const changes = [];
    for (const [id] of edits) {
      const block = blocks.get(id);
      if (!block) continue;
      const before = captureState(block);
      if (sameState(before, block.initial)) continue;
      applyState(block, block.initial);
      changes.push({ block, before, after: block.initial });
    }
    if (!changes.length) return;
    for (let index = 0; index < slides.length; index++) {
      refreshSlideBlocks(index, selected && selected.slideIndex === index ? selected.id : '');
    }
    renderPages();
    edits.clear();
    const nextRev = ++revisionSeq;
    history.push({
      type: 'changes',
      label: t('editor.resetAll', undefined, editorLanguage),
      changes,
      beforeRevision: revision,
      afterRevision: nextRev,
    });
    revision = nextRev;
    redo = [];
    updateHistoryButtons();
    updateDirty();
    if (selected) syncInspector(true);
    updateOverlay();
  }

  function clonePlain(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function parseEmbeddedJson(html, selector) {
    if (!html) return null;
    try {
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const node = doc.querySelector(selector);
      return node ? JSON.parse(node.textContent || 'null') : null;
    } catch (error) {
      return null;
    }
  }

  function stripEmbeddedScript(html, id) {
    if (!html) return html;
    try {
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const node = doc.getElementById(id);
      if (!node) return html;
      const marker = node.textContent || '';
      if (marker) {
        const markerAt = html.lastIndexOf(marker);
        if (markerAt >= 0) {
          const openAt = html.lastIndexOf('<script', markerAt);
          const rawClose = html.indexOf('</script>', markerAt);
          if (openAt >= 0 && rawClose >= 0) return html.slice(0, openAt) + html.slice(rawClose + 9);
        }
      }
      const idToken = html.lastIndexOf(`id="${id}"`);
      if (idToken >= 0) {
        const openAt = html.lastIndexOf('<script', idToken);
        const closeEnd = html.indexOf('</script>', idToken);
        if (openAt >= 0 && closeEnd >= 0) return html.slice(0, openAt) + html.slice(closeEnd + 9);
      }
      return html;
    } catch (error) {
      return html;
    }
  }

  function loadGlobalSettingsFromHtml(html) {
    const stored = parseEmbeddedJson(html, '#deck-editor-global-settings');
    if (!stored || typeof stored !== 'object') return null;
    return stored;
  }

  function applyLoadedSettings(stored) {
    if (!stored) {
      globalSettings = { ...defaultGlobalSettings };
      deckTitle = defaultGlobalSettings.deckTitle;
      saveName = defaultGlobalSettings.saveName;
      return;
    }
    globalSettings = { ...defaultGlobalSettings, ...stored };
    if (stored.designSpec) {
      const matched = designSpecs.find((spec) =>
        spec.id === stored.designSpec || (Array.isArray(spec.aliases) && spec.aliases.includes(stored.designSpec))
      );
      if (matched) globalSettings.designSpec = matched.id;
    }
    if (stored.deckTitle) deckTitle = stored.deckTitle;
    if (stored.saveName) saveName = stored.saveName;
  }

  function injectGlobalSettings(doc, settings) {
    doc.querySelectorAll('#deck-editor-global-settings').forEach((node) => node.remove());
    const script = doc.createElement('script');
    script.id = 'deck-editor-global-settings';
    script.type = 'application/json';
    script.textContent = JSON.stringify(settings).replace(/</g, '\\u003c');
    doc.head.appendChild(script);
  }

  function syncThemeStyleFromBase() {
    if (!themeConfig || !themeConfig.apply) return;
    const doc = new DOMParser().parseFromString(currentBaseHtml, 'text/html');
    const nextSpec = doc.documentElement.getAttribute('data-design-spec') || '';
    if (nextSpec) document.documentElement.dataset.designSpec = nextSpec;
    else document.documentElement.removeAttribute('data-design-spec');
    const sourceLink = doc.head.querySelector('link[data-deck-font-pack]');
    const liveLink = document.head.querySelector('link[data-deck-font-pack]');
    if (sourceLink) {
      const href = sourceLink.getAttribute('href') || '';
      const pack = sourceLink.getAttribute('data-deck-font-pack') || '';
      if (!liveLink) {
        const added = document.createElement('link');
        added.rel = 'stylesheet';
        added.setAttribute('data-deck-font-pack', pack);
        added.href = href;
        document.head.appendChild(added);
      } else if (liveLink.getAttribute('href') !== href) {
        liveLink.setAttribute('data-deck-font-pack', pack);
        liveLink.setAttribute('href', href);
      }
    } else if (liveLink) {
      liveLink.remove();
    }
    const source = doc.getElementById('deck-editor-theme');
    let live = document.getElementById('deck-editor-theme');
    if (!source) {
      if (live) live.remove();
      return;
    }
    if (!live) {
      live = document.createElement('style');
      live.id = 'deck-editor-theme';
      document.head.appendChild(live);
    }
    live.textContent = source.textContent;
  }

  function applyThemeSettings(nextSettings, label, extraMutate = null) {
    const next = { ...globalSettings, ...nextSettings };
    const prev = clonePlain(globalSettings);
    if (JSON.stringify(prev) === JSON.stringify(next)) return false;
    const ok = applyStructuralMutation(label || t('history.globalStyle', undefined, editorLanguage), ({ doc }) => {
      if (themeConfig && themeConfig.apply) themeConfig.apply(doc, prev, next);
      if (extraMutate) extraMutate(doc);
      injectGlobalSettings(doc, next);
      return { pageIndex: getIndex() };
    });
    if (ok && next.accent) {
      try { deriveChromeTheme(document.documentElement, next.accent, getResolvedChromeTheme()); } catch (e) {}
    }
    return ok;
  }

  function updateGlobalSetting(field, value) {
    if (field === 'deckTitle') {
      deckTitle = String(value || '').trim() || deckTitle;
      const nameEl = root.querySelector('[data-el="deck-name"]');
      if (nameEl) nameEl.textContent = deckTitle;
      applyThemeSettings({ deckTitle });
      return;
    }
    if (field === 'saveName') {
      saveName = String(value || '').trim() || saveName;
      applyThemeSettings({ saveName });
      return;
    }
    if (field === 'accent') {
      applyAccentColor(value);
    }
  }

  function editEntries(map = edits) {
    return [...map.entries()].map(([id, state]) => [id, clonePlain(state)]);
  }

  function captureEditorState() {
    return {
      baseHtml: currentBaseHtml,
      edits: editEntries(),
      pageIndex: getIndex(),
    };
  }

  function cleanDocSlide(slide) {
    const clone = slide.cloneNode(true);
    clone.querySelectorAll('[contenteditable]').forEach((node) => node.removeAttribute('contenteditable'));
    clone.querySelectorAll('[spellcheck]').forEach((node) => node.removeAttribute('spellcheck'));
    clone.querySelectorAll('[data-edit-id],[data-edit-kind]').forEach((node) => {
      node.removeAttribute('data-edit-id');
      node.removeAttribute('data-edit-kind');
    });
    clone.querySelectorAll('.de-text-editing').forEach((node) => node.classList.remove('de-text-editing'));
    clone.classList.remove('fk-bleed-host-bg');
    clone.querySelectorAll('.fk-bleed-host-bg,.fk-bleed-host-layer').forEach((node) => {
      node.classList.remove('fk-bleed-host-bg', 'fk-bleed-host-layer');
    });
    return clone;
  }

  function buildCurrentDoc() {
    const doc = new DOMParser().parseFromString(currentBaseHtml, 'text/html');
    const track = doc.getElementById('fk-track');
    if (!track) return doc;
    const liveSlides = slides.map((slide) => document.importNode(cleanDocSlide(slide), true));
    track.replaceChildren(...liveSlides);
    return doc;
  }

  function serializeDeckDoc(doc) {
    const oldStatic = doc.getElementById('fkm-static');
    if (oldStatic) oldStatic.remove();
    return '<!doctype html>\n' + doc.documentElement.outerHTML;
  }

  function rebuildRuntimeFromBase(baseHtml, pageIndex = 0, initialState = []) {
    if (editing) commitText();
    if (gesture) cancelGesture();
    clearSelection();
    currentBaseHtml = baseHtml;
    applyLoadedSettings(loadGlobalSettingsFromHtml(baseHtml));
    syncThemeStyleFromBase();
    const safeIndex = Math.max(0, pageIndex || 0);
    if (typeof rebuildDeck === 'function') {
      rebuildDeck(baseHtml, safeIndex);
    } else {
      const doc = new DOMParser().parseFromString(baseHtml, 'text/html');
      const next = [...doc.querySelectorAll('#fk-track > .slide')].map((slide) => document.importNode(slide, true));
      if (!next.length) throw new Error(t('host.emptyPage', undefined, editorLanguage));
      const track = slides[0]?.parentElement;
      if (!track) throw new Error(t('editor.missingTrack', undefined, editorLanguage));
      track.replaceChildren(...next);
      slides.splice(0, slides.length, ...next);
      if (typeof goTo === 'function') goTo(clamp(safeIndex, 0, slides.length - 1));
    }
    bySlide = [];
    blocks.clear();
    ensureBlocks(true);
    const initialById = new Map([...blocks.entries()].map(([id, block]) => [id, clonePlain(block.initial)]));
    const nextEdits = new Map();
    const orderedInitial = [...initialState].sort((a, b) => {
      const aData = a[1]?.data !== undefined ? 0 : 1;
      const bData = b[1]?.data !== undefined ? 0 : 1;
      return aData - bData;
    });
    for (const [id, state] of orderedInitial) {
      const block = blocks.get(id);
      if (!block) continue;
      const normalized = clonePlain(state);
      applyState(block, normalized);
      nextEdits.set(id, normalized);
    }
    const freshBySlide = slides.map((slide, index) => collectSlideBlocks(slide, index, true));
    blocks.clear();
    for (const list of freshBySlide) {
      for (const block of list) {
        block.initial = initialById.get(block.id) || captureState(block);
        blocks.set(block.id, block);
      }
    }
    bySlide = freshBySlide;
    edits = nextEdits;
    if (root) root.querySelector('[data-el="sel-id"]').textContent = '';
    renderPages();
    renderPagePanel();
    updateHistoryButtons();
    updateDirty();
    queueOverlay();
  }

  function restoreEditorState(snapshot) {
    if (!snapshot || !snapshot.baseHtml) return;
    rebuildRuntimeFromBase(snapshot.baseHtml, snapshot.pageIndex, snapshot.edits || []);
    revision = snapshot.revision ?? revision;
    updateHistoryButtons();
    updateDirty();
  }

  function normalizePageNumbers(doc) {
    if (!pageNumberSelector) return;
    const docSlides = [...doc.querySelectorAll(slideRootSelector)];
    let padLen = 0;
    for (const slide of docSlides) {
      const holder = slide.querySelector(pageNumberSelector);
      if (!holder) continue;
      const num = holder.querySelector('b');
      const raw = String((num ? num.textContent : holder.textContent) || '').trim();
      if (/^0\d+$/.test(raw)) {
        padLen = Math.max(padLen, raw.length);
      }
    }
    docSlides.forEach((slide, index) => {
      const holder = slide.querySelector(pageNumberSelector);
      if (!holder) return;
      const text = padLen ? String(index + 1).padStart(padLen, '0') : String(index + 1);
      const num = holder.querySelector('b');
      if (num) num.textContent = text;
      else if (/^\s*\d+\s*$/.test(holder.textContent || '')) holder.textContent = text;
    });
  }

  function finishStructuralAction(label, beforeState, pageIndex) {
    const afterState = captureEditorState();
    afterState.pageIndex = pageIndex;
    const nextRev = ++revisionSeq;
    history.push({
      type: 'structure',
      label,
      before: beforeState,
      after: afterState,
      beforeRevision: revision,
      afterRevision: nextRev,
    });
    revision = nextRev;
    if (history.length > 120) history.shift();
    redo = [];
    updateHistoryButtons();
    updateDirty();
    if (root) renderVersions();
  }

  function applyStructuralMutation(label, mutate) {
    if (editing) commitText();
    if (gesture) cancelGesture();
    const beforeState = captureEditorState();
    beforeState.revision = revision;
    const doc = buildCurrentDoc();
    const beforeSlides = [...doc.querySelectorAll('#fk-track > .slide')];
    if (!beforeSlides.length) return false;
    const result = mutate({ doc, slides: beforeSlides, currentIndex: getIndex() }) || {};
    if (result.cancel) return false;
    normalizePageNumbers(doc);
    const track = doc.getElementById('fk-track');
    const nextSlides = track ? [...track.children].filter((node) => node.matches?.('.slide')) : [];
    if (!nextSlides.length) {
      showToast(t('toast.keepOnePage', undefined, editorLanguage));
      return false;
    }
    const nextIndex = clamp(Number.isFinite(result.pageIndex) ? result.pageIndex : getIndex(), 0, nextSlides.length - 1);
    const nextBase = serializeDeckDoc(doc);
    edits.clear();
    rebuildRuntimeFromBase(nextBase, nextIndex, []);
    finishStructuralAction(label, beforeState, nextIndex);
    return true;
  }

  function pageAction(kind, indexOverride = null) {
    const labels = {
      add: t('editor.addPage', undefined, editorLanguage),
      duplicate: t('editor.duplicatePage', undefined, editorLanguage),
      up: t('pageMenu.moveUp', undefined, editorLanguage),
      down: t('pageMenu.moveDown', undefined, editorLanguage),
      delete: t('editor.deletePage', undefined, editorLanguage),
    };
    const ok = applyStructuralMutation(labels[kind] || t('history.pageOp', undefined, editorLanguage), ({ doc, slides, currentIndex: activeIndex }) => {
      const currentIndex = Number.isInteger(indexOverride)
        ? clamp(indexOverride, 0, slides.length - 1)
        : activeIndex;
      const track = doc.getElementById('fk-track');
      const source = slides[currentIndex];
      if (!source || !track) return { pageIndex: currentIndex };
      if (kind === 'duplicate') {
        const clone = source.cloneNode(true);
        clone.querySelectorAll('[id]').forEach((node) => node.removeAttribute('id'));
        source.after(clone);
        return { pageIndex: currentIndex + 1 };
      }
      if (kind === 'add') {
        const blank = doc.createElement('section');
        blank.className = 'slide';
        blank.dataset.t = 'NEW';
        blank.dataset.title = 'New slide';
        blank.innerHTML =
          '<h1 class="t" style="left:40px;top:28px;width:880px;font-size:25px;">New slide</h1>' +
          '<div class="body" style="left:40px;top:104px;width:880px;"><p>Double-click to edit this page.</p></div>' +
          '<div class="foot"><span class="src">Source:</span><span class="pg">Deck<b>0</b></span></div>';
        source.after(blank);
        return { pageIndex: currentIndex + 1 };
      }
      if (kind === 'up' && currentIndex > 0) {
        source.parentNode.insertBefore(source, slides[currentIndex - 1]);
        return { pageIndex: currentIndex - 1 };
      }
      if (kind === 'down' && currentIndex < slides.length - 1) {
        slides[currentIndex + 1].after(source);
        return { pageIndex: currentIndex + 1 };
      }
      if (kind === 'delete' && slides.length > 1) {
        source.remove();
        return { pageIndex: Math.min(currentIndex, slides.length - 2) };
      }
      return { cancel: true };
    });
    if (ok) showToast(labels[kind] || t('toast.pageUpdated', undefined, editorLanguage));
  }

  function movePageTo(fromIndex, toIndex) {
    const from = clamp(fromIndex, 0, slides.length - 1);
    const to = clamp(toIndex, 0, slides.length - 1);
    if (from === to) return;
    applyStructuralMutation(t('history.reorderPage', undefined, editorLanguage), ({ slides: docSlides }) => {
      const moving = docSlides[from];
      if (!moving) return { cancel: true };
      const anchor = docSlides[to];
      if (to < from) anchor.before(moving);
      else anchor.after(moving);
      return { pageIndex: to };
    });
    const live = root.querySelector('[data-el="aria-live"]');
    if (live) live.textContent = t('editor.movedPageAnnounce', { from: from + 1, to: to + 1 }, editorLanguage);
    showToast(t('toast.movedToPage', { num: to + 1 }, editorLanguage));
  }

  function closePageMenu(restoreFocus = false) {
    const anchor = pageMenuAnchor;
    if (anchor && anchor.isConnected) anchor.setAttribute('aria-expanded', 'false');
    if (pageMenuEl) pageMenuEl.remove();
    pageMenuEl = null;
    pageMenuIndex = null;
    pageMenuAnchor = null;
    if (restoreFocus && anchor && anchor.isConnected) anchor.focus({ preventScroll: true });
  }

  function openPageMenu(index, anchor) {
    closePageMenu();
    if (!root || !anchor) return;
    toggleTopMenu(false);
    toggleSaveMenu(false);
    toggleAidsPopover(false);
    toggleZoomMenu(false);
    closeEditorLanguage();
    toggleVersions(false);
    const menu = document.createElement('div');
    menu.className = 'de-page-menu-popup';
    menu.setAttribute('role', 'menu');
    menu.setAttribute('aria-label', t('pageMenu.label', { num: index + 1 }, editorLanguage));
    menu.innerHTML =
      '<button type="button" role="menuitem" data-page-menu-act="duplicate">' + ICON.copy + '<span data-i18n="pageMenu.duplicate"></span></button>' +
      '<button type="button" role="menuitem" data-page-menu-act="up">' + ICON.up + '<span data-i18n="pageMenu.moveUp"></span></button>' +
      '<button type="button" role="menuitem" data-page-menu-act="down">' + ICON.down + '<span data-i18n="pageMenu.moveDown"></span></button>' +
      '<span class="de-menu-sep"></span>' +
      '<button type="button" role="menuitem" data-page-menu-act="delete">' + ICON.trash + '<span data-i18n="pageMenu.delete"></span></button>';
    root.appendChild(menu);
    const up = menu.querySelector('[data-page-menu-act="up"]');
    if (up) up.disabled = index <= 0;
    const down = menu.querySelector('[data-page-menu-act="down"]');
    if (down) down.disabled = index >= slides.length - 1;
    const remove = menu.querySelector('[data-page-menu-act="delete"]');
    if (remove) remove.disabled = slides.length <= 1;
    const rootRect = root.getBoundingClientRect();
    const anchorRect = anchor.getBoundingClientRect();
    menu.style.left = Math.min(rootRect.width - 156, Math.max(12, anchorRect.left - rootRect.left)) + 'px';
    menu.style.top = Math.min(rootRect.height - 190, anchorRect.bottom - rootRect.top + 4) + 'px';
    menu.addEventListener('click', (event) => {
      const button = event.target.closest('[data-page-menu-act]');
      if (!button) return;
      const action = button.dataset.pageMenuAct;
      closePageMenu();
      pageAction(action, index);
    });
    pageMenuEl = menu;
    pageMenuIndex = index;
    pageMenuAnchor = anchor;
    anchor.setAttribute('aria-expanded', 'true');
    bindMenuNavigation(menu, 'button:not(:disabled)');
    scheduleUiLanguage();
    const first = [...menu.querySelectorAll('button:not(:disabled)')][0];
    if (first) requestAnimationFrame(() => first.focus({ preventScroll: true }));
  }

  function onPagePointerDown(event) {
    if (event.button !== 0) return;
    if (event.target.closest('[data-page-menu]')) return;
    const row = event.target.closest('[data-page]');
    if (!row || !pagesEl.contains(row)) return;
    closePageMenu();
    pageDrag = {
      index: Number(row.dataset.page),
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      row,
      moved: false,
      target: Number(row.dataset.page),
      ghost: null,
      lastY: event.clientY,
      autoScroll: 0,
    };
    window.addEventListener('pointermove', onPagePointerMove);
    window.addEventListener('pointerup', onPagePointerUp);
    window.addEventListener('pointercancel', cancelPageDrag);
  }

  function onPagePointerMove(event) {
    if (!pageDrag || event.pointerId !== pageDrag.pointerId) return;
    const dy = event.clientY - pageDrag.startY;
    if (!pageDrag.moved && Math.hypot(event.clientX - pageDrag.startX, dy) < 6) return;
    if (!pageDrag.moved) {
      pageDrag.moved = true;
      root.classList.add('is-page-dragging');
      pageDrag.row.classList.add('is-dragging');
      const thumb = pageDrag.row.querySelector('.de-page-thumb');
      if (thumb) {
        const ghost = document.createElement('div');
        ghost.className = 'de-page-drag-ghost';
        ghost.innerHTML = thumb.innerHTML;
        ghost.style.setProperty('--thumb-scale', pagesEl.style.getPropertyValue('--thumb-scale') || '.18');
        const rect = thumb.getBoundingClientRect();
        ghost.style.width = rect.width + 'px';
        ghost.style.height = rect.height + 'px';
        document.body.appendChild(ghost);
        pageDrag.ghost = ghost;
      }
      document.documentElement.classList.add('cursor-grabbing');
    }
    pageDrag.lastY = event.clientY;
    if (pageDrag.ghost) {
      const rect = pageDrag.ghost.getBoundingClientRect();
      pageDrag.ghost.style.left = (event.clientX - rect.width / 2) + 'px';
      pageDrag.ghost.style.top = (event.clientY - rect.height / 2) + 'px';
    }
    const rows = [...pagesEl.querySelectorAll('[data-page]')];
    if (!rows.length) return;
    rows.forEach((row) => row.classList.remove('drop-before', 'drop-after'));
    let insertSlot = rows.length;
    for (let idx = 0; idx < rows.length; idx++) {
      const rect = rows[idx].getBoundingClientRect();
      const mid = rect.top + rect.height / 2;
      if (event.clientY < mid) {
        insertSlot = idx;
        break;
      }
    }
    if (insertSlot === 0) rows[0].classList.add('drop-before');
    else if (insertSlot >= rows.length) rows[rows.length - 1].classList.add('drop-after');
    else rows[insertSlot].classList.add('drop-before');
    const from = pageDrag.index;
    const target = clamp(insertSlot > from ? insertSlot - 1 : insertSlot, 0, rows.length - 1);
    pageDrag.target = target;
    const listRect = pagesEl.getBoundingClientRect();
    if (event.clientY < listRect.top + 42) pagesEl.scrollTop -= 12;
    else if (event.clientY > listRect.bottom - 42) pagesEl.scrollTop += 12;
  }

  function finishPageDrag() {
    if (!pageDrag) return;
    const drag = pageDrag;
    window.removeEventListener('pointermove', onPagePointerMove);
    window.removeEventListener('pointerup', onPagePointerUp);
    window.removeEventListener('pointercancel', cancelPageDrag);
    if (drag.ghost) drag.ghost.remove();
    drag.row.classList.remove('is-dragging');
    root.classList.remove('is-page-dragging');
    document.documentElement.classList.remove('cursor-grabbing');
    pagesEl.querySelectorAll('.drop-before,.drop-after').forEach((row) => row.classList.remove('drop-before', 'drop-after'));
    pageDrag = null;
    return drag;
  }

  function onPagePointerUp(event) {
    if (!pageDrag || event.pointerId !== pageDrag.pointerId) return;
    const drag = finishPageDrag();
    if (!drag || !drag.moved) return;
    suppressPageClick = true;
    requestAnimationFrame(() => { suppressPageClick = false; });
    if (drag.target !== drag.index) movePageTo(drag.index, drag.target);
  }

  function cancelPageDrag(event) {
    if (pageDrag && event && event.pointerId !== undefined && event.pointerId !== pageDrag.pointerId) return;
    finishPageDrag();
  }

  function bindMenuNavigation(menu, itemSelector) {
    if (!menu) return;
    menu.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowRight') {
        const trigger = document.activeElement;
        const sub = trigger && trigger.nextElementSibling;
        if (trigger && trigger.getAttribute('aria-haspopup') === 'true' && sub && sub.classList.contains('de-submenu')) {
          event.preventDefault();
          event.stopPropagation();
          sub.hidden = false;
          trigger.setAttribute('aria-expanded', 'true');
          const first = sub.querySelector('button:not([disabled])');
          if (first) first.focus({ preventScroll: true });
        }
        return;
      }
      if (event.key === 'ArrowLeft') {
        const sub = document.activeElement && document.activeElement.closest('.de-submenu');
        if (sub) {
          event.preventDefault();
          event.stopPropagation();
          sub.hidden = true;
          const trigger = sub.previousElementSibling;
          if (trigger) {
            trigger.setAttribute('aria-expanded', 'false');
            trigger.focus({ preventScroll: true });
          }
        }
        return;
      }
      if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
      const items = [...menu.querySelectorAll(itemSelector)]
        .filter((item) => !item.disabled && !item.hidden && item.offsetParent !== null);
      if (!items.length) return;
      const current = items.indexOf(document.activeElement);
      let next = current;
      if (event.key === 'ArrowDown') next = current < 0 ? 0 : (current + 1) % items.length;
      else if (event.key === 'ArrowUp') next = current < 0 ? items.length - 1 : (current - 1 + items.length) % items.length;
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = items.length - 1;
      event.preventDefault();
      event.stopPropagation();
      items[next].focus({ preventScroll: true });
    });
  }

  let tipEl = null;
  let tipTimer = 0;
  let tipTarget = null;

  function showTip(target) {
    if (!target || target.getAttribute('aria-expanded') === 'true') return;
    const text = target && target.getAttribute('data-tip');
    if (!text) return;
    if (!tipEl) {
      tipEl = document.createElement('div');
      tipEl.className = 'de-tip';
      tipEl.setAttribute('role', 'tooltip');
      document.body.appendChild(tipEl);
    }
    tipEl.textContent = text;
    tipEl.hidden = false;
    const rect = target.getBoundingClientRect();
    const above = target.dataset.tipSide === 'top' || rect.top > window.innerHeight * 0.6;
    const width = tipEl.offsetWidth;
    const left = Math.min(Math.max(8, rect.left + rect.width / 2 - width / 2), window.innerWidth - width - 8);
    tipEl.style.left = Math.round(left) + 'px';
    if (above) {
      tipEl.style.top = '';
      tipEl.style.bottom = Math.round(window.innerHeight - rect.top + 8) + 'px';
    } else {
      tipEl.style.bottom = '';
      tipEl.style.top = Math.round(rect.bottom + 8) + 'px';
    }
    tipTarget = target;
  }

  function hideTip() {
    clearTimeout(tipTimer);
    if (tipEl) tipEl.hidden = true;
    tipTarget = null;
  }

  function bindTooltips() {
    if (!root) return;
    root.addEventListener('pointerover', (event) => {
      const target = event.target.closest && event.target.closest('[data-tip]');
      if (!target || target === tipTarget) return;
      hideTip();
      tipTimer = setTimeout(() => showTip(target), 320);
    });
    root.addEventListener('pointerout', (event) => {
      const target = event.target.closest && event.target.closest('[data-tip]');
      if (!target) return;
      const next = event.relatedTarget && event.relatedTarget.closest && event.relatedTarget.closest('[data-tip]');
      if (next === target) return;
      hideTip();
    });
    root.addEventListener('focusin', (event) => {
      const target = event.target.closest && event.target.closest('[data-tip]');
      if (target && target.matches(':focus-visible')) showTip(target);
    });
    root.addEventListener('focusout', hideTip);
  }

  /* ---------- M3 select（原生 select 保留为值真相源，视觉换成 M3 listbox） ---------- */
  const SELECT_CARET = '<svg class="de-select-caret" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
  const SELECT_CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 4.2 4.2L19 6.5"/></svg>';
  let openSelectHost = null;

  function refreshSelect(select) {
    const host = select && select.closest('.de-select');
    if (!host) return;
    const trigger = host.querySelector('.de-select-trigger');
    const list = host.querySelector('.de-select-list');
    const valueEl = host.querySelector('.de-select-value');
    const options = [...select.options];
    if (valueEl) {
      const current = options.find((item) => item.value === select.value);
      valueEl.textContent = current ? current.textContent : '';
    }
    if (trigger) trigger.disabled = select.disabled;
    if (!list) return;
    const renderOption = (item) => (
      '<li role="option" class="de-select-option' + (item.value === select.value ? ' is-selected' : '') + '"' +
      ' data-value="' + escHtml(item.value) + '" aria-selected="' + (item.value === select.value ? 'true' : 'false') + '">' +
      '<span>' + escHtml(item.textContent) + '</span><i class="de-select-check">' + SELECT_CHECK + '</i></li>'
    );
    const groups = [...select.children].filter((node) => node.tagName === 'OPTGROUP');
    list.innerHTML = groups.length
      ? groups.map((group) => (
          '<li class="de-select-group" role="presentation">' + escHtml(group.label || '') + '</li>' +
          [...group.children].filter((node) => node.tagName === 'OPTION').map(renderOption).join('')
        )).join('')
      : options.map(renderOption).join('');
    scheduleUiLanguage();
  }

  function refreshSelects(scope) {
    if (!scope) return;
    for (const select of scope.querySelectorAll('.de-select select')) refreshSelect(select);
  }

  function positionSelectList(host) {
    const trigger = host.querySelector('.de-select-trigger');
    const list = host.querySelector('.de-select-list');
    if (!trigger || !list) return;
    const rect = trigger.getBoundingClientRect();
    const below = window.innerHeight - rect.bottom - 12;
    const above = rect.top - 12;
    const flip = below < 180 && above > below;
    const maxHeight = Math.max(120, Math.min(288, flip ? above : below));
    list.style.maxHeight = Math.round(maxHeight) + 'px';
    list.style.minWidth = Math.round(rect.width) + 'px';
    list.style.left = Math.round(Math.max(8, Math.min(rect.left, window.innerWidth - rect.width - 8))) + 'px';
    if (flip) {
      list.style.top = '';
      list.style.bottom = Math.round(window.innerHeight - rect.top + 4) + 'px';
    } else {
      list.style.bottom = '';
      list.style.top = Math.round(rect.bottom + 4) + 'px';
    }
  }

  function closeSelect(restoreFocus) {
    if (!openSelectHost) return;
    const host = openSelectHost;
    const trigger = host.querySelector('.de-select-trigger');
    const list = host.querySelector('.de-select-list');
    openSelectHost = null;
    host.classList.remove('is-open');
    if (list) list.hidden = true;
    if (trigger) {
      trigger.setAttribute('aria-expanded', 'false');
      if (restoreFocus) trigger.focus({ preventScroll: true });
    }
  }

  function openSelect(host) {
    if (openSelectHost && openSelectHost !== host) closeSelect(false);
    const select = host.querySelector('select');
    const trigger = host.querySelector('.de-select-trigger');
    const list = host.querySelector('.de-select-list');
    if (!select || !trigger || !list || trigger.disabled) return;
    refreshSelect(select);
    openSelectHost = host;
    host.classList.add('is-open');
    list.hidden = false;
    trigger.setAttribute('aria-expanded', 'true');
    positionSelectList(host);
    const active = list.querySelector('.de-select-option.is-selected') || list.querySelector('.de-select-option');
    if (active) requestAnimationFrame(() => active.scrollIntoView({ block: 'nearest' }));
  }

  function commitSelectOption(host, option) {
    const select = host.querySelector('select');
    const trigger = host.querySelector('.de-select-trigger');
    if (!select || !option) return;
    const next = option.dataset.value;
    if (select.value !== next) {
      select.value = next;
      select.dispatchEvent(new Event('change', { bubbles: true }));
    }
    closeSelect(true);
    if (trigger) trigger.focus({ preventScroll: true });
  }

  function moveSelectHighlight(list, delta) {
    const options = [...list.querySelectorAll('.de-select-option')];
    if (!options.length) return;
    let index = options.findIndex((item) => item.classList.contains('is-active'));
    if (index < 0) index = options.findIndex((item) => item.classList.contains('is-selected'));
    index = index < 0 ? 0 : Math.max(0, Math.min(options.length - 1, index + delta));
    options.forEach((item, i) => item.classList.toggle('is-active', i === index));
    options[index].scrollIntoView({ block: 'nearest' });
  }

  function enhanceSelects(scope) {
    if (!scope) return;
    for (const select of scope.querySelectorAll('select')) {
      if (select.dataset.deEnhanced === '1') { refreshSelect(select); continue; }
      select.dataset.deEnhanced = '1';
      const host = document.createElement('div');
      host.className = 'de-select';
      const parent = select.parentElement;
      if (parent && parent.tagName === 'LABEL' && parent.classList.contains('de-select-field')) {
        const wrapper = document.createElement('div');
        wrapper.className = parent.className;
        const customHead = parent.querySelector('.de-field-head');
        if (customHead) {
          wrapper.appendChild(customHead);
          const headText = customHead.querySelector('span');
          if (headText && headText.textContent.trim()) wrapper.setAttribute('aria-label', headText.textContent.trim());
        } else {
          const caption = [...parent.childNodes]
            .filter((node) => node.nodeType === 3)
            .map((node) => node.textContent)
            .join('')
            .trim();
          if (caption) {
            const captionEl = document.createElement('span');
            captionEl.className = 'de-select-caption';
            captionEl.textContent = caption;
            wrapper.appendChild(captionEl);
            wrapper.setAttribute('aria-label', caption);
          }
        }
        parent.replaceWith(wrapper);
        wrapper.appendChild(host);
      } else if (parent) {
        parent.insertBefore(host, select);
      }
      host.appendChild(select);
      const trigger = document.createElement('button');
      trigger.type = 'button';
      trigger.className = 'de-select-trigger';
      trigger.setAttribute('aria-haspopup', 'listbox');
      trigger.setAttribute('aria-expanded', 'false');
      const caption = host.parentElement && host.parentElement.getAttribute('aria-label');
      if (caption) trigger.setAttribute('aria-label', caption);
      trigger.innerHTML = '<span class="de-select-value"></span>' + SELECT_CARET;
      const list = document.createElement('ul');
      list.className = 'de-select-list';
      list.setAttribute('role', 'listbox');
      list.hidden = true;
      host.appendChild(trigger);
      host.appendChild(list);
      select.classList.add('de-select-native');
      select.tabIndex = -1;
      select.setAttribute('aria-hidden', 'true');
      select.addEventListener('change', () => refreshSelect(select));
      trigger.addEventListener('click', (event) => {
        event.stopPropagation();
        if (openSelectHost === host) closeSelect(true);
        else openSelect(host);
      });
      trigger.addEventListener('pointerenter', () => refreshSelect(select));
      trigger.addEventListener('focus', () => refreshSelect(select));
      trigger.addEventListener('keydown', (event) => {
        const key = event.key;
        if (openSelectHost !== host) {
          if (key === 'ArrowDown' || key === 'ArrowUp' || key === 'Enter' || key === ' ') {
            event.preventDefault();
            event.stopPropagation();
            openSelect(host);
          }
          return;
        }
        if (key === 'ArrowDown' || key === 'ArrowUp') {
          event.preventDefault();
          event.stopPropagation();
          moveSelectHighlight(list, key === 'ArrowDown' ? 1 : -1);
        } else if (key === 'Home' || key === 'End') {
          event.preventDefault();
          event.stopPropagation();
          moveSelectHighlight(list, key === 'Home' ? -99 : 99);
        } else if (key === 'Enter' || key === ' ') {
          event.preventDefault();
          event.stopPropagation();
          commitSelectOption(host, list.querySelector('.de-select-option.is-active') || list.querySelector('.de-select-option.is-selected'));
        } else if (key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          closeSelect(true);
        } else if (key === 'Tab') {
          closeSelect(false);
        }
      });
      list.addEventListener('click', (event) => {
        const option = event.target.closest('.de-select-option');
        if (!option) return;
        event.stopPropagation();
        commitSelectOption(host, option);
      });
      list.addEventListener('pointermove', (event) => {
        const option = event.target.closest('.de-select-option');
        if (!option) return;
        for (const item of list.querySelectorAll('.de-select-option')) item.classList.toggle('is-active', item === option);
      });
      refreshSelect(select);
    }
  }

  function toggleTopMenu(force) {
    const menu = root && root.querySelector('[data-el="top-menu"]');
    const button = root && root.querySelector('[data-act="overflow"]');
    if (!menu || !button) return;
    const next = force === undefined ? menu.hidden : Boolean(force);
    if (next) {
      toggleSaveMenu(false);
      toggleAidsPopover(false);
      closeEditorLanguage();
      closePageMenu();
      toggleVersions(false);
    }
    menu.hidden = !next;
    button.setAttribute('aria-expanded', next ? 'true' : 'false');
    const resetElement = menu.querySelector('[data-act="reset-element"]');
    if (resetElement) resetElement.disabled = !selected || !edits.has(selected.id);
    const resetPage = menu.querySelector('[data-act="reset-page"]');
    if (resetPage) resetPage.disabled = !currentPageBlocks().some((block) => edits.has(block.id));
    const resetAll = menu.querySelector('[data-act="reset-all"]');
    if (resetAll) resetAll.disabled = edits.size === 0;
    if (next) {
      const rootRect = root.getBoundingClientRect();
      const rect = button.getBoundingClientRect();
      const width = menu.offsetWidth || 240;
      menu.style.left = Math.max(8, Math.min(rootRect.width - width - 8, rect.right - rootRect.left - width)) + 'px';
      menu.style.top = (rect.bottom - rootRect.top + 6) + 'px';
      menu.style.right = 'auto';
      const first = [...menu.querySelectorAll('button:not(:disabled)')][0];
      if (first) requestAnimationFrame(() => first.focus({ preventScroll: true }));
    }
  }

  function resetPage() {
    if (editing) commitText();
    const pageIndex = getIndex();
    const changes = [];
    for (const [id] of [...edits.entries()]) {
      const block = blocks.get(id);
      if (!block || block.slideIndex !== pageIndex) continue;
      const before = captureState(block);
      if (sameState(before, block.initial)) continue;
      applyState(block, block.initial);
      changes.push({ block, before, after: block.initial });
    }
    if (!changes.length) {
      showToast(t('toast.noPageReset', undefined, editorLanguage));
      return;
    }
    record(t('editor.resetPage', undefined, editorLanguage), changes);
    refreshSlideBlocks(pageIndex, selected && selected.slideIndex === pageIndex ? selected.id : '');
    renderPagePanel();
  }

  function bytesToBase64(bytes) {
    let binary = '';
    const chunk = 0x8000;
    for (let offset = 0; offset < bytes.length; offset += chunk) {
      binary += String.fromCharCode(...bytes.subarray(offset, offset + chunk));
    }
    return btoa(binary);
  }

  function base64ToBytes(value) {
    const binary = atob(String(value || ''));
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
  }

  async function gzipText(text) {
    const bytes = new TextEncoder().encode(text);
    if (typeof CompressionStream !== 'function') return 'raw:' + bytesToBase64(bytes);
    const stream = new Blob([bytes]).stream().pipeThrough(new CompressionStream('gzip'));
    const buffer = await new Response(stream).arrayBuffer();
    return 'gz:' + bytesToBase64(new Uint8Array(buffer));
  }

  async function gunzipText(value) {
    if (String(value).startsWith('raw:')) {
      return new TextDecoder().decode(base64ToBytes(String(value).slice(4)));
    }
    if (typeof DecompressionStream !== 'function') throw new Error(t('version.noDecompress', undefined, editorLanguage));
    const bytes = base64ToBytes(String(value).replace(/^gz:/, ''));
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
    const buffer = await new Response(stream).arrayBuffer();
    return new TextDecoder().decode(buffer);
  }

  function simpleHash(value) {
    let hash = 2166136261;
    const text = String(value || '');
    for (let i = 0; i < text.length; i++) {
      hash ^= text.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return (hash >>> 0).toString(16).padStart(8, '0');
  }

  function injectVersionManifest(html, manifest) {
    const clean = stripEmbeddedScript(html, 'deck-version-history');
    const json = JSON.stringify(manifest).replace(/</g, '\\u003c');
    const tag = `<script type="application/json" id="deck-version-history">${json}</script>`;
    const bodyIndex = clean.toLowerCase().lastIndexOf('</body>');
    return bodyIndex >= 0
      ? clean.slice(0, bodyIndex) + tag + '\n' + clean.slice(bodyIndex)
      : clean + '\n' + tag;
  }

  function versionSnapshot() {
    return {
      baseHtml: currentBaseHtml,
      edits: editEntries(),
      pageIndex: getIndex(),
      revision,
    };
  }

  function versionFingerprint(state) {
    return JSON.stringify([state.baseHtml, state.edits]);
  }

  function versionDiffSummary(state) {
    const currentFp = versionFingerprint(versionSnapshot());
    const targetFp = versionFingerprint(state);
    if (currentFp === targetFp) return t('version.same', undefined, editorLanguage);
    if (state.baseHtml !== currentBaseHtml) return t('version.structChanged', undefined, editorLanguage);
    const current = new Map(edits);
    const target = new Map(state.edits || []);
    let diff = 0;
    for (const id of new Set([...current.keys(), ...target.keys()])) {
      if (!sameState(current.get(id), target.get(id))) diff += 1;
    }
    return diff ? t('version.diffCount', { count: diff }, editorLanguage) : t('version.same', undefined, editorLanguage);
  }

  function renderVersions() {
    if (!versionPanel) return;
    const versionCount = root.querySelector('[data-el="version-count"]');
    if (versionCount) {
      versionCount.textContent = String(persistedVersions.length);
      versionCount.hidden = !persistedVersions.length;
    }
    const current = root.querySelector('[data-el="version-current"]');
    if (current) {
      current.innerHTML = '<b>' + escHtml(t('version.workspace', undefined, editorLanguage)) + '</b><span>' +
        escHtml(t('version.workspaceMeta', { status: t(revision !== savedRevision ? 'editor.unsaved' : 'editor.saved', undefined, editorLanguage), count: persistedVersions.length, page: pad2(getIndex() + 1) }, editorLanguage)) +
        '</span>';
    }
    const list = root.querySelector('[data-el="version-list"]');
    if (!list) return;
    const persisted = persistedVersions.slice().reverse().map((version) => {
      const currentSaved = savedContentHash && version.hash === savedContentHash;
      return '<button type="button" class="de-version-item de-saved-version" data-persisted-version="' + escHtml(version.id) + '">' +
        '<b>' + escHtml(version.label) + (currentSaved ? ' <em class="de-version-current-badge">' + escHtml(t('version.currentFile', undefined, editorLanguage)) + '</em>' : '') + '</b>' +
        '<span>' + escHtml(formatDateTime(version.time, editorLanguage)) +
        ' · ' + escHtml(version.pages ? t('editor.pagesCount', { count: version.pages }, editorLanguage) : '—') + ' · ' + escHtml((version.bytes ? Math.round(version.bytes / 1024) + 'KB' : '')) + '</span>' +
        '<span class="de-version-tag">' + escHtml(t(currentSaved ? 'version.matchesFile' : 'version.clickRestore', undefined, editorLanguage)) + '</span>' +
      '</button>';
    }).join('');
    const session = versions.slice().reverse().map((version) => {
      const state = version.state;
      return '<button type="button" class="de-version-item" data-version="' + version.id + '">' +
        '<b>' + escHtml(version.label) + '</b>' +
        '<span>' + escHtml(formatTime(version.time, editorLanguage)) + ' · ' + escHtml(versionDiffSummary(state)) + '</span>' +
        '<em>' + escHtml(t('version.restoreThis', undefined, editorLanguage)) + '</em>' +
      '</button>';
    }).join('');
    list.innerHTML =
      (persisted ? '<div class="de-version-group-label"><span>' + escHtml(t('version.savedGroup', undefined, editorLanguage)) + '</span><span>' + escHtml(t('version.savedGroupSub', undefined, editorLanguage)) + '</span></div>' + persisted : '<div class="de-version-empty">' + escHtml(t('version.empty', undefined, editorLanguage)) + '</div>') +
      (session ? '<div class="de-version-group-label"><span>' + escHtml(t('version.sessionGroup', undefined, editorLanguage)) + '</span><span>' + escHtml(t('version.sessionGroupSub', undefined, editorLanguage)) + '</span></div>' + session : '');
    scheduleUiLanguage();
  }

  function toggleVersions(force, restoreFocus = false) {
    if (!versionPanel) return;
    const wasOpen = !versionPanel.hidden;
    const open = force === undefined ? versionPanel.hidden : Boolean(force);
    if (open) {
      toggleTopMenu(false);
      toggleSaveMenu(false);
      toggleAidsPopover(false);
      closeEditorLanguage();
      closePageMenu();
    }
    versionPanel.hidden = !open;
    const button = root && root.querySelector('[data-act="versions"]');
    if (button) button.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) {
      renderVersions();
      requestAnimationFrame(() => versionPanel.focus?.({ preventScroll: true }));
    } else if (restoreFocus && wasOpen && button) {
      button.focus({ preventScroll: true });
    }
  }

  function saveVersion(label = '') {
    const stamp = new Date();
    const version = {
      id: ++versionSeq,
      label: label || t('version.manualSnapshot', { num: pad2(versions.length + 1) }, editorLanguage),
      time: stamp.getTime(),
      state: clonePlain(versionSnapshot()),
    };
    versions.push(version);
    if (versions.length > 24) versions.splice(1, versions.length - 24);
    renderVersions();
    showToast(t('toast.snapshotSaved', undefined, editorLanguage));
  }

  async function restorePersistedVersion(id) {
    const version = persistedVersions.find((item) => item.id === String(id));
    if (!version) return;
    try {
      showToast(t('toast.loadingVersion', undefined, editorLanguage), 1200);
      const html = await gunzipText(version.snapshot);
      const clean = stripEmbeddedScript(html, 'deck-version-history');
      const beforeState = captureEditorState();
      beforeState.revision = revision;
      const beforeRev = revision;
      const nextRev = ++revisionSeq;
      rebuildRuntimeFromBase(clean, 0, []);
      const afterState = captureEditorState();
      history.push({
        type: 'structure',
        label: t('history.restoreVersion', { label: version.label }, editorLanguage),
        before: beforeState,
        after: afterState,
        beforeRevision: beforeRev,
        afterRevision: nextRev,
      });
      revision = nextRev;
      redo = [];
      updateHistoryButtons();
      updateDirty();
      renderVersions();
      showToast(t('toast.versionRestored', { label: version.label }, editorLanguage));
    } catch (error) {
      showToast(error.message || t('toast.versionRestoreFail', undefined, editorLanguage));
    }
  }

  function restoreSnapshotAsAction(snapshot, label) {
    if (!snapshot || !snapshot.baseHtml) return false;
    const beforeState = captureEditorState();
    beforeState.revision = revision;
    const beforeRev = revision;
    const nextRev = ++revisionSeq;
    rebuildRuntimeFromBase(snapshot.baseHtml, snapshot.pageIndex || 0, snapshot.edits || []);
    const afterState = captureEditorState();
    history.push({
      type: 'structure',
      label,
      before: beforeState,
      after: afterState,
      beforeRevision: beforeRev,
      afterRevision: nextRev,
    });
    revision = nextRev;
    redo = [];
    updateHistoryButtons();
    updateDirty();
    renderVersions();
    return true;
  }

  function restoreVersion(id) {
    const version = versions.find((item) => item.id === id);
    if (!version) return;
    if (versionFingerprint(version.state) === versionFingerprint(versionSnapshot())) {
      showToast(t('toast.alreadyVersion', undefined, editorLanguage));
      return;
    }
    restoreSnapshotAsAction(version.state, t('history.restoreVersion', { label: version.label }, editorLanguage));
    showToast(t('toast.restored', { label: version.label }, editorLanguage));
  }

  function restoreInitialVersion() {
    if (!versions.length) return;
    restoreVersion(versions[0].id);
  }

  let editorLocalePicker = null;

  function ensureEditorLocalePicker() {
    if (editorLocalePicker) return editorLocalePicker;
    editorLocalePicker = createLocalePicker({
      onSelect: (lang, pref) => {
        editorLanguage = lang;
        paintEditorLanguage(lang);
        const label = pref === 'auto' ? t('lang.auto', undefined, lang) : getLocaleMeta(lang).nativeName;
        if (onLanguage) onLanguage(lang, label, pref);
      },
    });
    return editorLocalePicker;
  }

  function closeEditorLanguage() {
    closeLocalePicker();
  }

  function toggleEditorLanguage() {
    const trigger = root && root.querySelector('[data-act="lang-picker"]');
    if (trigger) ensureEditorLocalePicker().toggle(trigger);
  }

  function closeEditorThemeMenu() {}
  function toggleEditorThemeMenu() {}
  function paintEditorThemeMenu() { paintEditorThemeButton(); }

  function paintEditorThemeButton() {
    if (!root) return;
    const btn = root.querySelector('[data-act="theme-toggle"]');
    if (!btn) return;
    const isDark = getResolvedChromeTheme() === 'dark';
    const label = t(isDark ? 'theme.switchToLight' : 'theme.switchToDark', undefined, editorLanguage);
    btn.innerHTML = isDark ? ICON.sun : ICON.moon;
    btn.setAttribute('aria-label', label);
    btn.setAttribute('data-tip', label);
    btn.dataset.themeNext = isDark ? 'light' : 'dark';
  }

  function paintEditorLanguage(id) {
    const norm = normalizeLocaleTag(id);
    if (!root) return;
    editorLanguage = norm;
    setUiLanguage(norm);
    applyLocaleToDocument(norm);
    applyUiLanguage(root, norm);
    if (overlay) applyUiLanguage(overlay, norm);
    paintEditorThemeButton();
    if (pagePanel && !selected) renderPagePanel();
    paintAid();
    if (typeof options.fit === 'function') requestAnimationFrame(() => options.fit());
    window.dispatchEvent(new CustomEvent('deck-ui-language', { detail: { language: norm, pref: getUiLanguagePref() } }));
  }

  let uiLanguageRaf = 0;

  function scheduleUiLanguage() {
    if (!root || uiLanguageRaf) return;
    uiLanguageRaf = requestAnimationFrame(() => {
      uiLanguageRaf = 0;
      if (!root || !isOpen) return;
      applyUiLanguage(root, editorLanguage);
      if (overlay) applyUiLanguage(overlay, editorLanguage);
    });
  }

  function placeCaret(el, x, y) {
    let range = null;
    if (document.caretRangeFromPoint) range = document.caretRangeFromPoint(x, y);
    else if (document.caretPositionFromPoint) {
      const pos = document.caretPositionFromPoint(x, y);
      if (pos) {
        range = document.createRange();
        range.setStart(pos.offsetNode, pos.offset);
        range.collapse(true);
      }
    }
    const sel = window.getSelection();
    if (!sel) return;
    if (range && el.contains(range.startContainer)) {
      sel.removeAllRanges();
      sel.addRange(range);
    } else {
      range = document.createRange();
      range.selectNodeContents(el);
      range.collapse(false);
      sel.removeAllRanges();
      sel.addRange(range);
    }
  }

  function onPasteText(event) {
    event.preventDefault();
    const text = (event.clipboardData || window.clipboardData).getData('text/plain');
    const sel = window.getSelection();
    if (!sel || !sel.rangeCount) return;
    const range = sel.getRangeAt(0);
    range.deleteContents();
    const frag = document.createDocumentFragment();
    text.replace(/\r/g, '').split('\n').forEach((line, i) => {
      if (i) frag.appendChild(document.createElement('br'));
      frag.appendChild(document.createTextNode(line));
    });
    range.insertNode(frag);
    range.collapse(false);
    sel.removeAllRanges();
    sel.addRange(range);
    updateOverlay();
  }

  function enterTextEdit(block, x = null, y = null) {
    if (!block || !block.editText || editing) return;
    selectBlock(block);
    const before = captureState(block);
    editing = block;
    editing.before = before;
    block.el.setAttribute('contenteditable', 'true');
    block.el.setAttribute('spellcheck', 'false');
    block.el.classList.add('de-text-editing');
    overlay.classList.add('is-text-editing');
    block.el.addEventListener('paste', onPasteText);
    block.el.addEventListener('blur', onTextBlur);
    block.el.focus({ preventScroll: true });
    if (x !== null && y !== null) placeCaret(block.el, x, y);
    else {
      const range = document.createRange();
      range.selectNodeContents(block.el);
      range.collapse(false);
      const sel = window.getSelection();
      if (sel) {
        sel.removeAllRanges();
        sel.addRange(range);
      }
    }
    updateOverlay();
  }

  function onTextBlur() {
    if (editing) commitText();
  }

  function commitText() {
    if (!editing) return;
    const block = editing;
    const before = block.before;
    editing = null;
    block.el.removeEventListener('paste', onPasteText);
    block.el.removeEventListener('blur', onTextBlur);
    block.el.removeAttribute('contenteditable');
    block.el.removeAttribute('spellcheck');
    block.el.classList.remove('de-text-editing');
    overlay.classList.remove('is-text-editing');
    block.el.innerHTML = sanitizeEditedHtml(block.el);
    if (isPageTitleEl(block.el)) {
      const title = block.el.textContent.replace(/\s+/g, ' ').trim();
      block.slide.dataset.title = title;
      updatePageCaption(block.slideIndex);
    }
    const after = captureState(block);
    if (!sameState(before, after)) record(t('history.editText', undefined, editorLanguage), [{ block, before, after }]);
    else {
      updateOverlay();
      syncInspector(true);
    }
  }

  function onDocumentPointerDown(event) {
    if (!isOpen) return;
    const targetEl = event.target && event.target.closest ? event.target : null;
    if (openSelectHost && (!targetEl || !targetEl.closest('.de-select'))) closeSelect(false);
    if (!targetEl || !root.contains(targetEl)) {
      if (pageMenuEl) closePageMenu();
      const topMenu = root.querySelector('[data-el="top-menu"]');
      if (topMenu && !topMenu.hidden) toggleTopMenu(false);
      if (versionPanel && !versionPanel.hidden) toggleVersions(false);
    } else if (pageMenuEl && !targetEl.closest('.de-page-menu-popup') && !targetEl.closest('[data-page-menu]')) {
      closePageMenu();
    }
    if (editing) {
      if (editing.el.contains(event.target) || root.contains(event.target)) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      const x = event.clientX;
      const y = event.clientY;
      commitText();
      requestAnimationFrame(() => {
        const block = elementAt(x, y);
        if (block) selectBlock(block);
        else clearSelection();
      });
      return;
    }
    if (event.button !== 0 || gesture) return;
    const target = event.target;
    if (!target || !target.closest) return;
    if (root && root.contains(target)) return;
    if (stage && stage.contains(target)) return;
    if (selected || multiSelected.length) clearSelection();
  }

  function onStageClick(event) {
    if (!isOpen || event.target.closest('.de-overlay')) return;
    event.preventDefault();
    event.stopPropagation();
  }

  function jumpTo(index) {
    if (editing) commitText();
    closePageMenu();
    toggleTopMenu(false);
    lastSpacingInfo = null;
    const next = clamp(index, 0, slides.length - 1);
    if (next === getIndex()) return;
    clearSelection();
    goTo(next);
    renderPages();
    renderPagePanel();
    requestAnimationFrame(() => {
      queueOverlay();
      if (next !== getIndex()) return;
      requestAnimationFrame(() => previewMotion({ quiet: true }));
    });
  }

  function activeModalOrMenu() {
    if (!root) return '';
    if (openSelectHost) return 'select';
    if (isLocalePickerOpen()) return 'locale-picker';
    if (pageMenuEl) return 'page-menu';
    const aidsPop = root.querySelector('[data-el="aids-popover"]');
    if (aidsPop && !aidsPop.hidden) return 'aids';
    const saveMenu = root.querySelector('[data-el="save-menu"]');
    if (saveMenu && !saveMenu.hidden) return 'save-menu';
    const colorDialog = root.querySelector('[data-el="color-dialog"]');
    if (colorDialog && !colorDialog.hidden) return 'color';
    const shortcuts = root.querySelector('[data-el="shortcuts-dialog"]');
    if (shortcuts && !shortcuts.hidden) return 'shortcuts';
    const topMenu = root.querySelector('[data-el="top-menu"]');
    if (topMenu && !topMenu.hidden) return 'top-menu';
    if (versionPanel && !versionPanel.hidden) return 'versions';
    return '';
  }

  function trapDialogFocus(scrim, backwards) {
    const focusable = [...scrim.querySelectorAll('button, input, select, textarea, a[href], [tabindex]:not([tabindex="-1"])')]
      .filter((el) => !el.disabled && !el.hidden && el.getBoundingClientRect().width > 0 && el.getBoundingClientRect().height > 0);
    if (!focusable.length) return false;
    const current = focusable.indexOf(document.activeElement);
    let next;
    if (backwards) next = current <= 0 ? focusable.length - 1 : current - 1;
    else next = current < 0 || current === focusable.length - 1 ? 0 : current + 1;
    focusable[next].focus({ preventScroll: true });
    return true;
  }

  function handleEscapeKey() {
    const topMenu = root.querySelector('[data-el="top-menu"]');
    const saveMenu = root.querySelector('[data-el="save-menu"]');
    const aidsPop = root.querySelector('[data-el="aids-popover"]');
    const zoomMenu = root.querySelector('[data-el="zoom-menu"]');
    const shortcuts = root.querySelector('[data-el="shortcuts-dialog"]');
    const colorDialog = root.querySelector('[data-el="color-dialog"]');
    if (openSelectHost) closeSelect(true);
    else if (pageDrag) cancelPageDrag();
    else if (shortcuts && !shortcuts.hidden) closeShortcutsDialog();
    else if (colorDialog && !colorDialog.hidden) closeColorDialog();
    else if (numberScrub) cancelNumberScrub();
    else if (isLocalePickerOpen()) closeLocalePicker();
    else if (pageMenuEl) closePageMenu(true);
    else if (saveMenu && !saveMenu.hidden) toggleSaveMenu(false);
    else if (aidsPop && !aidsPop.hidden) toggleAidsPopover(false);
    else if (zoomMenu && !zoomMenu.hidden) toggleZoomMenu(false);
    else if (topMenu && !topMenu.hidden) {
      toggleTopMenu(false);
      const trigger = root.querySelector('[data-act="overflow"]');
      if (trigger) trigger.focus({ preventScroll: true });
    }
    else if (versionPanel && !versionPanel.hidden) toggleVersions(false, true);
    else if (gesture) cancelGesture();
    else if (multiSelected.length > 1) {
      multiSelected = selected ? [selected] : [];
      syncInspector(true);
      updateOverlay();
    }
    else if (selected && selected.parent) selectBlock(selected.parent);
    else if (selected) clearSelection();
    else close();
  }

  function onKeyDown(event) {
    if (!isOpen) return;
    if (event.isComposing || event.keyCode === 229) return;
    if (document.documentElement.classList.contains('fk-export-open')) return;
    const key = event.key;
    const tgt = event.target;
    const form = tgt && tgt.closest && tgt.closest('input, textarea, select');
    const mod = event.metaKey || event.ctrlKey;

    if (mod && key.toLowerCase() === 's') {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (editing) commitText();
      if (form && form.blur) form.blur();
      saveHtml();
      return;
    }

    if (tgt && tgt.closest && tgt.closest('.de-select') && key !== 'Escape') return;

    if (editing) {
      if (key === 'Escape') {
        event.preventDefault();
        event.stopImmediatePropagation();
        commitText();
      }
      return;
    }

    const modal = activeModalOrMenu();
    if (modal) {
      if (key === 'Escape') {
        event.preventDefault();
        event.stopImmediatePropagation();
        handleEscapeKey();
      } else if (key === 'Enter' && modal === 'color' && tgt && tgt.matches && tgt.matches('[data-el="color-hex"]')) {
        event.preventDefault();
        event.stopImmediatePropagation();
        applyColorDialog();
      } else if (key === 'Tab' && (modal === 'color' || modal === 'shortcuts' || modal === 'versions')) {
        const container = modal === 'versions'
          ? versionPanel
          : root.querySelector(modal === 'color' ? '[data-el="color-dialog"]' : '[data-el="shortcuts-dialog"]');
        if (container && trapDialogFocus(container, event.shiftKey)) {
          event.preventDefault();
          event.stopImmediatePropagation();
        }
      }
      return;
    }

    if (form) {
      if (key === 'Escape') {
        event.preventDefault();
        event.stopImmediatePropagation();
        tgt.blur();
      }
      return;
    }

    if (key === 'Escape') {
      event.preventDefault();
      event.stopImmediatePropagation();
      handleEscapeKey();
      return;
    }

    if (key === '?' || (event.shiftKey && key === '/')) {
      event.preventDefault();
      event.stopImmediatePropagation();
      openShortcutsDialog();
      return;
    }

    if (tgt && tgt.closest && tgt.closest('.de-tabs [data-page-tab]') && ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(key)) {
      const tabs = [...root.querySelectorAll('.de-tabs [data-page-tab]')];
      const focused = tabs.indexOf(document.activeElement);
      const current = focused >= 0 ? focused : tabs.findIndex((tab) => tab.getAttribute('aria-selected') === 'true');
      let next = current;
      if (key === 'ArrowLeft') next = (current - 1 + tabs.length) % tabs.length;
      else if (key === 'ArrowRight') next = (current + 1) % tabs.length;
      else if (key === 'Home') next = 0;
      else if (key === 'End') next = tabs.length - 1;
      event.preventDefault();
      event.stopImmediatePropagation();
      setPagePanelTab(tabs[next].dataset.pageTab);
      tabs[next].focus({ preventScroll: true });
      return;
    }

    if (!mod && !event.altKey && key.toLowerCase() === 'v') {
      event.preventDefault();
      event.stopImmediatePropagation();
      toggleSelectionTool();
      return;
    }

    if ((key === 'Delete' || key === 'Backspace') && selected && !mod && !event.altKey) {
      event.preventDefault();
      event.stopImmediatePropagation();
      deleteSelectedBlocks();
      return;
    }

    if (mod && key.toLowerCase() === 'z') {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (event.shiftKey) redoAction();
      else undo();
      return;
    }
    if (mod && key.toLowerCase() === 'y') {
      event.preventDefault();
      event.stopImmediatePropagation();
      redoAction();
      return;
    }
    if (mod && key.toLowerCase() === 'd') {
      event.preventDefault();
      event.stopImmediatePropagation();
      duplicateSelectedBlocks();
      return;
    }
    if (mod && key.toLowerCase() === 'a') {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (!selectionTool) {
        showToast(t('toast.enableSelectTool', undefined, editorLanguage));
        return;
      }
      const list = currentPageBlocks().filter((block) => block.movable || block.editText);
      if (list.length) {
        multiSelected = list;
        selected = list[list.length - 1];
        if (pagePanel) pagePanel.hidden = true;
        root.querySelector('.de-controls').hidden = false;
        syncInspector(true);
        updateOverlay();
      }
      return;
    }
    if (mod && key.toLowerCase() === 'g') {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (event.shiftKey) ungroupSelection();
      else groupSelection();
      return;
    }
    if (mod && (key === '+' || key === '=')) {
      event.preventDefault();
      event.stopImmediatePropagation();
      zoomBy(0.15);
      return;
    }
    if (mod && key === '-') {
      event.preventDefault();
      event.stopImmediatePropagation();
      zoomBy(-0.15);
      return;
    }
    if (mod && key === '0') {
      event.preventDefault();
      event.stopImmediatePropagation();
      zoomFit();
      return;
    }
    if (mod && key === '1') {
      event.preventDefault();
      event.stopImmediatePropagation();
      zoomActualSize();
      return;
    }
    if (key === ' ') {
      if (tgt && tgt.closest && tgt.closest('button, a, .de-page')) return;
      event.preventDefault();
      spaceDown = true;
      return;
    }
    if (tgt && tgt.closest && tgt.closest('.de-page') && event.altKey && (key === 'ArrowUp' || key === 'ArrowDown')) {
      event.preventDefault();
      event.stopImmediatePropagation();
      const from = Number(tgt.closest('.de-page').dataset.page);
      movePageTo(from, from + (key === 'ArrowUp' ? -1 : 1));
      return;
    }
    if (key === 'PageUp' || key === 'PageDown' || key === 'Home' || key === 'End') {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (key === 'PageUp') jumpTo(getIndex() - 1);
      else if (key === 'PageDown') jumpTo(getIndex() + 1);
      else if (key === 'Home') jumpTo(0);
      else jumpTo(slides.length - 1);
      return;
    }
    if (key === 'Enter' && selected && selected.editText && !(tgt.closest && tgt.closest('button, a'))) {
      event.preventDefault();
      event.stopImmediatePropagation();
      enterTextEdit(selected);
      return;
    }
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(key)) {
      if (event.altKey || !selected) {
        event.preventDefault();
        event.stopImmediatePropagation();
        if (key === 'ArrowLeft' || key === 'ArrowUp') jumpTo(getIndex() - 1);
        else jumpTo(getIndex() + 1);
        return;
      }
    }
    if (selected && activeSelectionBlocks().some((block) => block.movable) && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(key)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      const step = event.shiftKey ? 10 : (mod ? 0.5 : 1);
      const list = movableSelectionBlocks();
      const moves = list.map((block) => {
        const rect = blockRect(block);
        const dx = key === 'ArrowLeft' ? -step : (key === 'ArrowRight' ? step : 0);
        const dy = key === 'ArrowUp' ? -step : (key === 'ArrowDown' ? step : 0);
        return {
          block,
          dx: clamp(dx, -rect.x, W - rect.x - rect.width),
          dy: clamp(dy, -rect.y, H - rect.y - rect.height),
        };
      });
      applyCompositeMove(moves, t(list.length > 1 ? 'history.moveMany' : 'history.move', undefined, editorLanguage));
      return;
    }
    const deckKeys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ', '?', 'f', 'F', 'm', 'M', 'o', 'O', 'e', 'E', 'a', 'A', 'h', 'H'];
    if (deckKeys.includes(key) && !(tgt.closest && tgt.closest('button, a') && (key === ' ' || key === 'Enter'))) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }

  function onKeyUp(event) {
    if (event.key === ' ') spaceDown = false;
  }

  function staticMainHtml(doc, slidesDoc, footerHtml) {
    const old = doc.getElementById('fkm-static');
    if (old) old.remove();
    const main = doc.createElement('main');
    main.id = 'fkm-static';
    main.className = 'fkm';
    slidesDoc.forEach((slide, index) => {
      const page = doc.createElement('section');
      page.className = 'fkm-page';
      page.dataset.index = String(index + 1);
      const canvas = doc.createElement('div');
      canvas.className = 'fkm-canvas';
      canvas.setAttribute('role', 'img');
      canvas.setAttribute('aria-label', slide.dataset.title || `Slide ${index + 1}`);
      const clone = slide.cloneNode(true);
      clone.querySelectorAll('[id]').forEach((node) => node.removeAttribute('id'));
      clone.querySelectorAll('[data-edit-id]').forEach((node) => {
        node.removeAttribute('data-edit-id');
        node.removeAttribute('data-edit-kind');
      });
      canvas.appendChild(clone);
      page.appendChild(canvas);
      const num = doc.createElement('div');
      num.className = 'fkm-num';
      num.setAttribute('aria-hidden', 'true');
      num.textContent = pad2(index + 1) + ' / ' + pad2(slidesDoc.length);
      page.appendChild(num);
      main.appendChild(page);
    });
    if (footerHtml) {
      const tpl = doc.createElement('template');
      tpl.innerHTML = footerHtml;
      main.appendChild(tpl.content);
    }
    return main;
  }

  function buildSavedHtml() {
    if (!isOpen && lastCleanHtml) return lastCleanHtml;
    if (!currentBaseHtml) throw new Error(t('save.missingSnapshot', undefined, editorLanguage));
    const doc = buildCurrentDoc();
    normalizePageNumbers(doc);
    const slidesDoc = [...doc.querySelectorAll('#fk-track > .slide')];
    const footerHtml = getStaticFooterHtml().replace(/\b\d+\s+pages\b/i, `${slidesDoc.length} pages`);
    const main = staticMainHtml(doc, slidesDoc, footerHtml);
    const firstScript = [...doc.body.children].find((node) => node.tagName === 'SCRIPT');
    if (firstScript) doc.body.insertBefore(main, firstScript);
    else doc.body.appendChild(main);
    lastCleanHtml = '<!doctype html>\n' + doc.documentElement.outerHTML;
    return lastCleanHtml;
  }

  function downloadHtml(html, filename) {
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 15000);
  }

  async function writeWithPicker(html, filename, forcePicker = false) {
    if (typeof window.showSaveFilePicker !== 'function') return { mode: 'download' };
    let handle = forcePicker ? null : saveHandle;
    if (!handle) {
      try {
        handle = await window.showSaveFilePicker({
          suggestedName: filename,
          types: [{ description: 'HTML', accept: { 'text/html': ['.html'] } }],
          excludeAcceptAllOption: true,
        });
      } catch (error) {
        if (error && error.name === 'AbortError') return { mode: 'abort' };
        return { mode: 'error', error };
      }
    }
    try {
      const writable = await handle.createWritable();
      await writable.write(html);
      await writable.close();
      if (!forcePicker) saveHandle = handle;
      return { mode: 'file', handle };
    } catch (error) {
      if (!forcePicker && saveHandle) {
        saveHandle = null;
        return writeWithPicker(html, filename, true);
      }
      return { mode: 'error', error };
    }
  }

  function nextPaint() {
    return new Promise((resolve) => requestAnimationFrame(() => resolve()));
  }

  function setSaveButtonState(busy, label) {
    if (!root) return;
    const btn = root.querySelector('[data-act="save"]');
    if (!btn) return;
    if (busy) {
      if (!saveButtonOriginal) saveButtonOriginal = btn.innerHTML;
      if (saveButtonAriaLabel === null) saveButtonAriaLabel = btn.getAttribute('aria-label');
      const lockedW = Math.ceil(btn.getBoundingClientRect().width);
      if (lockedW > 0) btn.style.width = lockedW + 'px';
      btn.disabled = true;
      btn.classList.add('is-saving');
      btn.setAttribute('aria-busy', 'true');
      if (label) btn.setAttribute('aria-label', label);
      btn.innerHTML = ICON.spinner + '<span>' + escHtml(label || t('save.saving', undefined, editorLanguage)) + '</span>';
      return;
    }
    btn.style.width = '';
    btn.disabled = false;
    btn.classList.remove('is-saving');
    btn.removeAttribute('aria-busy');
    if (saveButtonAriaLabel === null) btn.removeAttribute('aria-label');
    else btn.setAttribute('aria-label', saveButtonAriaLabel);
    if (saveButtonOriginal) btn.innerHTML = saveButtonOriginal;
    saveButtonOriginal = '';
    saveButtonAriaLabel = null;
  }

  const fontAssetCache = new Map();

  function fontMimeFromUrl(url) {
    const clean = String(url || '').split(/[?#]/)[0].toLowerCase();
    if (clean.endsWith('.woff2')) return 'font/woff2';
    if (clean.endsWith('.woff')) return 'font/woff';
    if (clean.endsWith('.ttf')) return 'font/ttf';
    if (clean.endsWith('.otf')) return 'font/otf';
    if (clean.endsWith('.eot')) return 'application/vnd.ms-fontobject';
    return 'font/woff2';
  }

  function collectFontUrls(source) {
    const styles = [...String(source || '').matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)]
      .map((match) => match[1])
      .join('\n');
    const text = styles || String(source || '');
    const urls = new Set();
    const re = /url\(\s*(['"]?)([^)'"]+\.(?:woff2?|ttf|otf|eot)(?:[?#][^)'"]*)?)\1\s*\)/gi;
    let match;
    while ((match = re.exec(text))) {
      const url = match[2].trim();
      if (!url || /^(data|blob):/i.test(url)) continue;
      urls.add(url);
    }
    return [...urls];
  }

  async function fetchFontDataUrl(url) {
    if (fontAssetCache.has(url)) return fontAssetCache.get(url);
    if (/^(data|blob):/i.test(url)) return url;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    try {
      const response = await fetch(url, { signal: controller.signal, credentials: 'omit' });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const dataUrl = 'data:' + fontMimeFromUrl(url) + ';base64,' + bytesToBase64(new Uint8Array(await response.arrayBuffer()));
      fontAssetCache.set(url, dataUrl);
      return dataUrl;
    } finally {
      clearTimeout(timer);
    }
  }

  function currentFontScheme() {
    const fonts = (themeConfig && themeConfig.fonts) || [];
    return fonts.find((font) => font.id === globalSettings.font) || fonts[0] || null;
  }

  function fontFaceCssForScheme(font) {
    const files = font && Array.isArray(font.files) ? font.files : [];
    if (!files.length) return '';
    return files.filter((file) => file && file.url).map((file) => {
      const family = file.family || font.label || 'Deck Font';
      const format = file.format ? ' format(' + JSON.stringify(file.format) + ')' : '';
      return '@font-face{font-family:' + JSON.stringify(family) +
        ';src:url(' + JSON.stringify(file.url) + ')' + format +
        ';font-weight:' + (file.weight || 400) +
        ';font-style:' + (file.style || 'normal') +
        ';font-display:swap' +
        (file.unicodeRange ? ';unicode-range:' + file.unicodeRange : '') + '}';
    }).join('\n');
  }

  function injectStyleTag(html, id, css) {
    const pattern = new RegExp('<style[^>]*id=["\']' + id + '["\'][^>]*>[\\s\\S]*?</style>', 'i');
    const clean = html.replace(pattern, '');
    if (!css) return clean;
    return clean.replace(/<\/head>/i, () => '<style id="' + id + '">' + css.replace(/<\/style/gi, '<\\/style') + '</style></head>');
  }

  function inlinePreparedFonts(html, report) {
    let next = html;
    for (const url of collectFontUrls(next)) {
      const dataUrl = fontAssetCache.get(url);
      if (!dataUrl) continue;
      next = next.split(url).join(dataUrl);
      report.fontsInlined += 1;
    }
    return next;
  }

  async function prepareFontAssets(report) {
    if (document.fonts && document.fonts.ready) {
      await Promise.race([
        document.fonts.ready.catch(() => {}),
        new Promise((resolve) => setTimeout(resolve, 2500)),
      ]);
    }
    if (typeof options.prepareAssets === 'function') {
      try {
        const result = await options.prepareAssets({
          kind: 'fonts',
          doc: document,
          settings: clonePlain(globalSettings),
          prefs: { ...editorPrefs },
          stage: (label) => setSaveButtonState(true, label),
        });
        if (result && Array.isArray(result.warnings)) report.warnings.push(...result.warnings);
      } catch (error) {
        report.warnings.push(t('save.fontPrepFail', undefined, editorLanguage) + ' ' + (error && error.message ? error.message : error));
      }
    }
    const liveStyles = [...document.querySelectorAll('style')]
      .map((style) => style.textContent || '')
      .join('\n');
    const schemeCss = fontFaceCssForScheme(currentFontScheme());
    const urls = new Set([
      ...collectFontUrls(currentBaseHtml || ''),
      ...collectFontUrls(liveStyles),
      ...collectFontUrls(schemeCss),
    ]);
    for (const url of urls) {
      try { await fetchFontDataUrl(url); }
      catch (error) { report.warnings.push(t('save.fontDownloadFail', undefined, editorLanguage) + ' ' + url); }
    }
  }

  async function prepareIconAssets(report) {
    if (typeof options.prepareAssets === 'function') {
      try {
        const result = await options.prepareAssets({
          kind: 'icons',
          doc: document,
          settings: clonePlain(globalSettings),
          prefs: { ...editorPrefs },
          stage: (label) => setSaveButtonState(true, label),
        });
        if (result && Array.isArray(result.warnings)) report.warnings.push(...result.warnings);
      } catch (error) {
        report.warnings.push(t('save.iconPrepFail', undefined, editorLanguage) + ' ' + (error && error.message ? error.message : error));
      }
    }
    const family = iconLibraries.find((item) => item.id === editorPrefs.iconLibrary);
    if (!family || !family.icons) {
      report.warnings.push(t('save.iconUncached', undefined, editorLanguage) + ' ' + editorPrefs.iconLibrary);
      return;
    }
    const unresolved = [...document.querySelectorAll('.slide [data-icon-name]')].filter((el) => {
      const iconName = el.dataset.iconName;
      const iconFamily = el.dataset.iconFamily || editorPrefs.iconLibrary;
      const item = iconLibraries.find((library) => library.id === iconFamily);
      return !item || !item.icons || !item.icons[iconName];
    });
    if (unresolved.length) report.warnings.push(t('save.unresolvedIcons', { count: unresolved.length }, editorLanguage));
  }

  async function saveHtml({ asCopy = false } = {}) {
    if (!isOpen || !root || saveInFlight) return;
    if (editing) commitText();
    const filename = /\.html?$/i.test(saveName) ? saveName : saveName + '.html';
    if (!asCopy && revision === savedRevision && persistedVersions.length) {
      showToast(t('toast.alreadySaved', undefined, editorLanguage));
      return;
    }
    saveInFlight = true;
    const snapshotRevision = revision;
    const startedAt = performance.now();
    const report = { warnings: [], fontsInlined: 0 };
    try {
      setSaveButtonState(true, t('save.prepFonts', undefined, editorLanguage));
      await nextPaint();
      await prepareFontAssets(report);
      setSaveButtonState(true, t('save.prepIcons', undefined, editorLanguage));
      await nextPaint();
      await prepareIconAssets(report);
      setSaveButtonState(true, t('save.packHtml', undefined, editorLanguage));
      await nextPaint();
      let cleanHtml = stripEmbeddedScript(buildSavedHtml(), 'deck-version-history');
      cleanHtml = injectStyleTag(cleanHtml, 'deck-font-assets', fontFaceCssForScheme(currentFontScheme()));
      cleanHtml = inlinePreparedFonts(cleanHtml, report);
      const versionNumber = currentVersionSeq + 1;
      const time = Date.now();
      const hash = simpleHash(cleanHtml);
      const version = {
        id: String(versionNumber),
        label: t('version.autoLabel', { num: versionNumber, time: formatTime(time, editorLanguage, { hour: '2-digit', minute: '2-digit', second: '2-digit' }) }, editorLanguage),
        time,
        bytes: new Blob([cleanHtml]).size,
        pages: slides.length,
        hash,
        snapshot: await gzipText(cleanHtml),
      };
      const baseVersions = [...persistedVersions, version].slice(-MAX_SAVED_VERSIONS);
      const manifest = {
        schema: 1,
        docId: persistedManifest && persistedManifest.docId
          ? persistedManifest.docId
          : 'deck-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8),
        currentVersion: version.id,
        versions: baseVersions,
      };
      const html = injectVersionManifest(cleanHtml, manifest);
      setSaveButtonState(true, t('save.writeFile', undefined, editorLanguage));
      await nextPaint();
      let saved = false;
      let mode = '';
      const canUseServer = !asCopy
        && /^https?:$/.test(location.protocol)
        && !window.__DECK_EDITOR_DISABLE_SERVER_SAVE
        && saveEndpoint;
      if (canUseServer) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 20000);
        try {
          const response = await fetch(saveEndpoint, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ source: location.pathname, html }),
            signal: controller.signal,
          });
          if (response.ok) {
            const ctype = response.headers.get('content-type') || '';
            if (ctype.includes('application/json')) {
              const data = await response.json();
              if (data && data.ok && data.saved) {
                saved = true;
                mode = 'server';
              }
            }
          } else {
            let errMsg = '';
            try { const d = await response.json(); errMsg = d && d.error; } catch (e) {}
            if (errMsg) showToast(t('toast.serverSaveFail', { error: errMsg }, editorLanguage), 2800);
          }
        } catch (error) {
        } finally {
          clearTimeout(timer);
        }
      }
      if (!saved) {
        const result = await writeWithPicker(html, filename, asCopy);
        if (result.mode === 'abort') return;
        if (result.mode === 'error') throw result.error || new Error(t('save.writeFail', undefined, editorLanguage));
        if (result.mode === 'download') {
          downloadHtml(html, filename);
          mode = 'download';
        } else {
          mode = 'file';
        }
        saved = true;
      }
      if (!asCopy) {
        persistedVersions = baseVersions;
        persistedManifest = manifest;
        currentVersionSeq = versionNumber;
        savedContentHash = hash;
        savedRevision = snapshotRevision;
        lastCleanHtml = cleanHtml;
        updateDirty();
        renderVersions();
        const warningSuffix = report.warnings.length ? ' · ' + t('save.pendingAssets', { count: report.warnings.length }, editorLanguage) : '';
        showToast(
          t(mode === 'server' ? 'toast.savedServer' : (mode === 'download' ? 'toast.savedDownload' : 'toast.savedFile'), { label: version.label, warnings: warningSuffix }, editorLanguage),
          2600
        );
      } else {
        const warningSuffix = report.warnings.length ? ' · ' + t('save.pendingAssets', { count: report.warnings.length }, editorLanguage) : '';
        showToast(t(mode === 'download' ? 'toast.savedCopyDownload' : 'toast.savedCopy', { warnings: warningSuffix }, editorLanguage), 2200);
      }
    } catch (error) {
      showToast(error?.message || t('toast.saveFail', undefined, editorLanguage));
    } finally {
      const elapsed = performance.now() - startedAt;
      if (elapsed < 380) await new Promise((resolve) => setTimeout(resolve, 380 - elapsed));
      saveInFlight = false;
      setSaveButtonState(false);
    }
  }

  function previewMotion({ quiet = false } = {}) {
    if (!isOpen || !root) return;
    if (!onPreviewMotion) {
      if (!quiet) showToast(t('toast.noMotionPreview', undefined, editorLanguage));
      return;
    }
    if (editing) commitText();
    clearTimeout(previewTimer);
    closeShortcutsDialog();
    closeColorDialog();
    toggleTopMenu(false);
    closeEditorLanguage();
    root.classList.add('is-playing-motion');
    overlay.classList.remove('is-visible');
    const seq = ++previewSeq;
    const btn = root.querySelector('[data-act="preview-motion"]');
    if (btn) {
      btn.disabled = true;
      btn.setAttribute('aria-busy', 'true');
    }
    const restore = () => {
      if (seq !== previewSeq) return;
      clearTimeout(previewTimer);
      root.classList.remove('is-playing-motion');
      if (btn) {
        btn.disabled = false;
        btn.removeAttribute('aria-busy');
      }
      updateOverlay();
      if (options.fit) options.fit();
    };
    try {
      const result = onPreviewMotion();
      if (result && typeof result.finally === 'function') result.finally(restore);
      else previewTimer = setTimeout(restore, Number(result) || 1800);
    } catch (error) {
      restore();
      showToast(error?.message || t('toast.motionPreviewFail', undefined, editorLanguage));
    }
  }

  const EDIT_MIN_VIEWPORT = { width: 960, height: 600 };
  let minWindowTimer = 0;
  let morphTimer = 0;
  const onEditorThemeEvent = () => { if (root) paintEditorThemeMenu(); };
  const onEditorSystemLang = () => {
    if (getUiLanguagePref() !== 'auto') return;
    editorLanguage = resolveLocaleLanguage();
    if (root) paintEditorLanguage(editorLanguage);
  };
  window.addEventListener('deck-chrome-theme', onEditorThemeEvent);
  window.addEventListener('languagechange', onEditorSystemLang);

  function isViewportTooSmall() {
    return window.innerWidth < EDIT_MIN_VIEWPORT.width || window.innerHeight < EDIT_MIN_VIEWPORT.height;
  }

  function runModeMorph() {
    clearTimeout(morphTimer);
    document.documentElement.classList.add('fk-mode-morphing');
    morphTimer = setTimeout(() => {
      document.documentElement.classList.remove('fk-mode-morphing');
    }, 340);
  }

  function scheduleViewportGuard() {
    clearTimeout(minWindowTimer);
    if (!isOpen) return;
    minWindowTimer = setTimeout(() => {
      minWindowTimer = 0;
      if (!isOpen || !isViewportTooSmall()) return;
      if (window.__deckPdfExport && window.__deckPdfExport.close) {
        try { window.__deckPdfExport.close(); } catch (e) {}
      }
      close();
      showToast(t('toast.autoExitNarrow', undefined, editorLanguage), 3200);
    }, 220);
  }

  function open() {
    if (isOpen) return true;
    if (isViewportTooSmall()) {
      showToast(t('toast.windowTooSmall', undefined, editorLanguage), 2800);
      return false;
    }
    if (!currentBaseHtml) {
      const rawBase = getBaseHtml();
      persistedManifest = parseEmbeddedJson(rawBase, '#deck-version-history');
      persistedVersions = Array.isArray(persistedManifest?.versions) ? persistedManifest.versions : [];
      currentVersionSeq = persistedVersions.reduce((max, item) => Math.max(max, Number(item.id) || 0), 0);
      const currentVersion = persistedVersions.find((item) => item.id === persistedManifest?.currentVersion);
      savedContentHash = currentVersion?.hash || '';
      currentBaseHtml = stripEmbeddedScript(rawBase, 'deck-version-history');
      applyLoadedSettings(loadGlobalSettingsFromHtml(currentBaseHtml));
    }
    loadEditorPrefs();
    if (getLanguage) {
      const nextLanguage = getLanguage();
      if (nextLanguage) editorLanguage = normalizeLocaleTag(nextLanguage);
    }
    buildEditorDom();
    const modeSwitch = root.querySelector('.de-mode-switch');
    if (modeSwitch) modeSwitch.classList.add('is-entering');
    setSelectionTool(true, { silent: true, clear: false });
    paintEditorLanguage(editorLanguage);
    ensureBlocks(true);
    if (!versions.length) {
      revision = 0;
      savedRevision = 0;
      versions = [{
        id: ++versionSeq,
        label: t('version.initialLayout', undefined, editorLanguage),
        time: Date.now(),
        state: clonePlain(versionSnapshot()),
      }];
    }
    runModeMorph();
    root.removeAttribute('inert');
    root.classList.add('is-open');
    overlay.classList.add('is-open');
    document.documentElement.classList.add('fk-editing');
    isOpen = true;
    onEnter();
    renderPages();
    renderVersions();
    updateDirty();
    updateHistoryButtons();
    clearSelection();
    setPagePanelTab('deck');
    designMoreOpen = false;
    renderPagePanel();
    paintAdvanced();
    paintAid();
    paintEditorView();
    root.focus({ preventScroll: true });
    requestAnimationFrame(() => {
      if (modeSwitch) modeSwitch.classList.remove('is-entering');
      syncZoomUi();
      queueOverlay();
      if (options.fit) options.fit();
    });
    return true;
  }

  function close() {
    if (!isOpen) return;
    if (editing) commitText();
    if (gesture) cancelGesture();
    if (numberScrub) cancelNumberScrub();
    if (fontScaleSession) commitFontScaleSession(selectionFontScale);
    cancelThumbHydrate();
    clearTimeout(minWindowTimer);
    setSelectionTool(false, { silent: true, clear: false });
    closePageMenu();
    toggleTopMenu(false);
    toggleSaveMenu(false);
    toggleAidsPopover(false);
    toggleZoomMenu(false);
    toggleVersions(false);
    closeEditorLanguage();
    closeEditorThemeMenu();
    closeSelect(false);
    hideTip();
    clearSelection();
    runModeMorph();
    root.classList.remove('is-open');
    root.setAttribute('inert', '');
    root.classList.remove('is-playing-motion');
    overlay.classList.remove('is-open', 'is-visible');
    document.documentElement.classList.remove('fk-editing');
    isOpen = false;
    lastCleanHtml = '';
    onExit();
    if (options.fit) requestAnimationFrame(() => options.fit());
  }

  function snapshot() {
    return [...edits.entries()].map(([id, state]) => ({ id, state }));
  }

  function restoreSnapshot(list) {
    const snapshot = Array.isArray(list)
      ? { baseHtml: currentBaseHtml, edits: list.map((item) => [item.id, item.state]), pageIndex: getIndex() }
      : list;
    if (!snapshot || !snapshot.baseHtml) return false;
    return restoreSnapshotAsAction(snapshot, t('history.restoreSnapshot', undefined, editorLanguage));
  }

  function validateChartData(kind, data) {
    if (!data || typeof data !== 'object' || !Array.isArray(data.rows)) return false;
    if (kind === 'rankedFocus') {
      const domain = Number(data.domain) || 100;
      return data.rows.every((row) => row && Number.isFinite(Number(row.value)) && Number(row.value) >= 0 && Number(row.value) <= domain);
    }
    if (String(kind).startsWith('shareRows')) {
      return data.rows.every((row) => {
        if (!row || !Array.isArray(row.segments) || !row.segments.length) return false;
        if (row.segments.some((segment) => !Number.isFinite(Number(segment.value)) || Number(segment.value) < 0)) return false;
        const pctValue = parseFloat(String(row.pct || '0').replace('%', ''));
        return Number.isFinite(pctValue) && pctValue >= 0 && pctValue <= 100;
      });
    }
    return true;
  }

  function reindexSlidesPreservingInitials(slideIndexes) {
    for (const slideIndex of [...new Set(slideIndexes)]) {
      const old = bySlide[slideIndex] || [];
      const initial = new Map(old.map((block) => [block.id, clonePlain(block.initial)]));
      const fresh = collectSlideBlocks(slides[slideIndex], slideIndex, true);
      for (const block of fresh) {
        block.initial = initial.get(block.id) || captureState(block);
        blocks.set(block.id, block);
      }
      for (const block of old) {
        if (!fresh.some((next) => next.id === block.id)) blocks.delete(block.id);
      }
      bySlide[slideIndex] = fresh;
    }
  }

  function applyActionsBatch(actions, label = t('history.agentEdit', undefined, editorLanguage), forcedBlockId = '') {
    if (!isOpen || !Array.isArray(actions) || !actions.length) return false;
    const plan = [];
    for (const rawAction of actions) {
      if (!rawAction || typeof rawAction !== 'object' || typeof rawAction.type !== 'string') return false;
      const action = { ...rawAction, id: rawAction.id || forcedBlockId || (selected && selected.id) };
      const block = action.id ? blocks.get(action.id) : selected;
      if (!block) {
        showToast(t('toast.agentNotFound', undefined, editorLanguage));
        return false;
      }
      if (action.type === 'move' && !block.movable) return false;
      if ((action.type === 'fontSize' || action.type === 'lineHeight') && !block.font && !block.editText) return false;
      if (action.type === 'width' && !block.resize) return false;
      if (action.type === 'text' && !block.editText) return false;
      if (action.type === 'data') {
        if (!block.hasData || !dataBridge) return false;
        const next = action.data || action.value;
        const model = dataBridge.read(block.el);
        if (!model || !validateChartData(model.kind, next)) {
          showToast(t('toast.dataInvalid', undefined, editorLanguage));
          return false;
        }
      }
      plan.push({ action, blockId: block.id });
    }

    const beforeById = new Map();
    const touchedSlides = new Set();
    for (const item of plan) {
      const block = blocks.get(item.blockId);
      if (!beforeById.has(block.id)) beforeById.set(block.id, captureState(block));
      touchedSlides.add(block.slideIndex);
    }

    for (const item of plan) {
      const action = item.action;
      const block = blocks.get(item.blockId);
      if (!block) return false;
      if (action.type === 'move') {
        const rect = blockRect(block);
        const dx = clamp(Number(action.dx) || 0, -rect.x, W - rect.x - rect.width);
        const dy = clamp(Number(action.dy) || 0, -rect.y, H - rect.y - rect.height);
        const tr = translateOf(block.el);
        block.el.style.translate = `${tr.x + dx}px ${tr.y + dy}px`;
      } else if (action.type === 'fontSize') {
        const current = parseFloat(getComputedStyle(block.el).fontSize) || 12;
        const value = action.value !== undefined ? Number(action.value) : current + Number(action.delta || 0);
        if (!Number.isFinite(value)) return false;
        block.el.style.fontSize = clamp(value, 5, 160) + 'px';
      } else if (action.type === 'width') {
        const rect = blockRect(block);
        const value = Number(action.value);
        if (!Number.isFinite(value)) return false;
        block.el.style.width = clamp(value, 48, W - rect.x) + 'px';
      } else if (action.type === 'text') {
        const holder = document.createElement('div');
        holder.innerHTML = String(action.value ?? '');
        block.el.innerHTML = sanitizeEditedHtml(holder);
        if (isPageTitleEl(block.el)) block.slide.dataset.title = block.el.textContent.replace(/\s+/g, ' ').trim();
      } else if (action.type === 'data') {
        const next = clonePlain(action.data || action.value);
        if (!dataBridge.apply(block.el, next)) return false;
        block.el.dataset.editData = JSON.stringify(next);
      } else if (action.type === 'z') {
        const zValues = currentPageBlocks().map((entry) => parseInt(getComputedStyle(entry.el).zIndex, 10)).filter(Number.isFinite);
        const front = action.value === 'front';
        const base = front ? (zValues.length ? Math.max(...zValues) + 1 : 1) : (zValues.length ? Math.min(...zValues) - 1 : -1);
        block.el.style.zIndex = String(base);
      } else if (action.type === 'lineHeight') {
        const value = Number(action.value);
        if (!Number.isFinite(value)) return false;
        block.el.style.lineHeight = String(clamp(value, 0.75, 3));
      } else {
        return false;
      }
    }

    reindexSlidesPreservingInitials([...touchedSlides]);
    for (const [id, state] of edits) {
      if (beforeById.has(id)) continue;
      if (state.data !== undefined) continue;
      const target = blocks.get(id);
      if (target && touchedSlides.has(target.slideIndex)) applyState(target, state);
    }
    const changes = [];
    for (const [id, before] of beforeById) {
      const fresh = blocks.get(id);
      if (!fresh) continue;
      const after = captureState(fresh);
      if (!sameState(before, after)) changes.push({ block: fresh, before, after });
    }
    if (!changes.length) return false;
    if (selected) selected = blocks.get(selected.id) || selected;
    multiSelected = multiSelected.map((block) => blocks.get(block.id) || block).filter((block) => block && blocks.has(block.id));
    record(label, changes);
    for (const slideIndex of new Set(changes.map((change) => change.block.slideIndex))) refreshPagePreview(slideIndex);
    return true;
  }

  function applyAction(action = {}) {
    if (!isOpen || !action || typeof action !== 'object') return false;
    return applyActionsBatch([action], action.label || t('history.agentEdit', undefined, editorLanguage), action.id || '');
  }

  const api = {
    el: null,
    open,
    close,
    destroy: () => {
      if (!root) return;
      if (isOpen) close();
      if (pageDrag) cancelPageDrag();
      closePageMenu();
      clearTimeout(tipTimer);
      clearTimeout(draftTimer);
      clearTimeout(previewTimer);
      cancelThumbHydrate();
      clearTimeout(minWindowTimer);
      clearTimeout(morphTimer);
      window.removeEventListener('deck-chrome-theme', onEditorThemeEvent);
      if (editorLocalePicker) { editorLocalePicker.destroy(); editorLocalePicker = null; }
      window.removeEventListener('languagechange', onEditorSystemLang);
      if (tipEl) { tipEl.remove(); tipEl = null; }
      stage.removeEventListener('click', onStageClick, true);
      stage.removeEventListener('wheel', onEditorWheel);
      if (onStageCtxBound) stage.removeEventListener('contextmenu', onStageCtxBound);
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('keyup', onKeyUp, true);
      window.removeEventListener('pointerdown', onDocumentPointerDown, true);
      if (onResizeBound) window.removeEventListener('resize', onResizeBound);
      if (onScrollBound) window.removeEventListener('scroll', onScrollBound);
      if (onBlurBound) window.removeEventListener('blur', onBlurBound);
      if (onBeforeUnloadBound) window.removeEventListener('beforeunload', onBeforeUnloadBound);
      root.remove();
      overlay.remove();
      root = null;
      overlay = null;
    },
    select: (id) => blockById(id) && selectBlock(blockById(id)),
    hitTest: (x, y) => (elementAt(x, y) || {}).id || null,
    debugState: () => ({
      isOpen,
      editing: editing ? editing.id : null,
      gesture: gesture && gesture.type,
      spaceDown,
      selectionTool,
      selected: selected && selected.id,
      multi: multiSelected.map((block) => block.id),
    }),
    clearSelection,
    snapshot,
    restoreSnapshot,
    stateSnapshot: () => clonePlain(captureEditorState()),
    restoreState: (snapshot) => restoreSnapshotAsAction(snapshot, t('history.restoreState', undefined, editorLanguage)),
    restoreDraft: (snapshot, pageIndex) => {
      const ok = restoreSnapshotAsAction(snapshot, t('history.restoreDraft', undefined, editorLanguage));
      if (ok && Number.isInteger(pageIndex)) jumpTo(pageIndex);
      return ok;
    },
    buildSavedHtml,
    save: saveHtml,
    applyAction,
    applyActions: applyActionsBatch,
    pageAction,
    movePageTo,
    saveVersion,
    restoreVersion,
    restorePersistedVersion,
    getSettings: () => ({
      ...clonePlain(globalSettings),
      deckTitle,
      saveName,
      pdfTitle: deckTitle,
    }),
    getPrefs: () => ({ ...editorPrefs }),
    setLanguage: (id) => {
      if (id === 'auto') {
        editorLanguage = resolveLocaleLanguage();
      } else {
        const norm = normalizeLocaleTag(id);
        if (!norm) return;
        editorLanguage = norm;
      }
      if (root) paintEditorLanguage(editorLanguage);
    },
    getPersistedVersions: () => persistedVersions.map((version) => ({
      id: version.id,
      label: version.label,
      time: version.time,
      bytes: version.bytes,
      pages: version.pages,
      hash: version.hash,
    })),
    getVersions: () => versions.map((version) => ({
      id: version.id,
      label: version.label,
      time: version.time,
      diff: versionDiffSummary(version.state),
    })),
    get blocks() {
      return [...blocks.values()].map((block) => ({
        id: block.id,
        kind: block.kind,
        media: block.media,
        label: block.label,
        movable: block.movable,
        resize: block.resize,
        font: block.font,
        editText: block.editText,
        hasData: block.hasData,
        page: block.slideIndex + 1,
      }));
    },
  };
  root = null;
  return api;
}
