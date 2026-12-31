// deck-bleed.js — Tier A Preview Full-Bleed Backdrop Engine (zero deps, sample-agnostic).
// Keeps the 16:9 slide content locked in its safe zone while seamlessly extending backgrounds,
// gradients, decorative SVGs, and 2-tone horizontal splits across non-16:9 workplace displays
// (MacBook 16:10, meeting-room 4:3, ultrawide 21:9). Automatically suspended in Edit Mode & print.

const DEFAULT_STORAGE_KEY = 'htmlppt-fit-mode';
const ASPECT_TOL = 0.015;

function parseRgb(str) {
  const s = String(str || '').trim();
  const m = s.match(/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.]+))?\s*\)$/i);
  if (!m) return null;
  return {
    r: Number(m[1]),
    g: Number(m[2]),
    b: Number(m[3]),
    a: m[4] == null ? 1 : Number(m[4]),
  };
}

function isOpaque(colorStr) {
  const rgb = parseRgb(colorStr);
  return Boolean(rgb && rgb.a >= 0.85);
}

function readStoredMode(key, fallback) {
  try {
    const v = localStorage.getItem(key);
    if (v === 'fixed' || v === 'adaptive') return v;
    if (v === 'bleed') return 'adaptive';
  } catch (e) {}
  return fallback === 'fixed' ? 'fixed' : 'adaptive';
}

function writeStoredMode(key, mode) {
  try { localStorage.setItem(key, mode); } catch (e) {}
}

function isEmptyBox(el) {
  if (!el) return false;
  if ((el.textContent || '').trim().length > 0) return false;
  if (el.querySelector && el.querySelector('svg, img, canvas, video, iframe, input, button')) return false;
  return true;
}

function matchesStageViewBox(svgEl, W, H) {
  const vb = svgEl.getAttribute('viewBox');
  if (!vb) return false;
  const parts = vb.trim().split(/[\s,]+/).map(Number);
  if (parts.length !== 4 || parts.some((n) => !Number.isFinite(n))) return false;
  const [, , vw, vh] = parts;
  if (vw <= 0 || vh <= 0) return false;
  return Math.abs(vw / vh - W / H) < 0.08 && !svgEl.querySelector('text');
}

function clearLayer(layer) {
  layer.style.background = '';
  layer.style.backgroundColor = '';
  layer.style.backgroundImage = '';
  layer.style.backgroundSize = '';
  layer.style.backgroundPosition = '';
  layer.style.backgroundRepeat = '';
  layer.removeAttribute('data-ambient');
  layer.innerHTML = '';
}

function buildSplitGradient(leftColor, rightColor, splitX) {
  const x = splitX || '50%';
  return `linear-gradient(90deg, ${leftColor} 0, ${leftColor} ${x}, ${rightColor} ${x}, ${rightColor} 100%)`;
}

export function createDeckBleed(options = {}) {
  const viewport = options.viewport || document.getElementById('fk-viewport');
  const stage = options.stage || document.getElementById('fk-stage');
  const track = options.track || document.getElementById('fk-track');
  const W = Number(options.width) || 960;
  const H = Number(options.height) || 540;
  const storageKey = options.storageKey || DEFAULT_STORAGE_KEY;
  const isReducedMotion = typeof options.isReducedMotion === 'function' ? options.isReducedMotion : () => false;
  const onModeChange = typeof options.onModeChange === 'function' ? options.onModeChange : null;

  let mode = readStoredMode(storageKey, options.defaultMode || 'adaptive');
  let suspended = false;
  let currentSlide = null;
  let currentDesc = null;
  let lastSignature = '';
  let activeIdx = 0;
  let lastGeom = { stageLeft: 0, stageTop: 0, scale: 1 };
  let observer = null;
  let refreshRaf = 0;
  const hiddenHostBg = new Set();
  const hiddenHostLayers = new Set();

  // Mount dual-buffer backdrop directly behind #fk-stage inside #fk-viewport
  let backdrop = document.getElementById('fk-backdrop');
  if (!backdrop && viewport) {
    backdrop = document.createElement('div');
    backdrop.id = 'fk-backdrop';
    backdrop.setAttribute('aria-hidden', 'true');
    backdrop.innerHTML =
      '<div class="fk-bd-layer is-a is-active"></div>' +
      '<div class="fk-bd-layer is-b"></div>';
    if (stage && stage.parentNode === viewport) viewport.insertBefore(backdrop, stage);
    else viewport.insertBefore(backdrop, viewport.firstChild);
  }
  const layers = backdrop
    ? [backdrop.querySelector('.fk-bd-layer.is-a'), backdrop.querySelector('.fk-bd-layer.is-b')]
    : [];

  function clearHiddenHosts() {
    hiddenHostBg.forEach((el) => el.classList.remove('fk-bleed-host-bg'));
    hiddenHostBg.clear();
    hiddenHostLayers.forEach((el) => el.classList.remove('fk-bleed-host-layer'));
    hiddenHostLayers.clear();
  }

  function detectSplitX(slide) {
    const explicit = String(slide.dataset.bleed || '');
    const m = explicit.match(/^split-x:\s*([\d.]+)$/i);
    const children = [...slide.children].filter((el) => el.tagName === 'DIV');
    const fullHeightEmpty = children.filter((el) => {
      if (!isEmptyBox(el)) return false;
      const cs = getComputedStyle(el);
      if (cs.position !== 'absolute' && cs.position !== 'relative') return false;
      const h = el.offsetHeight;
      const t = parseFloat(cs.top) || 0;
      return h >= H - 2 && t <= 1 && isOpaque(cs.backgroundColor);
    });

    if (m) {
      const ratio = Math.max(0.05, Math.min(0.95, Number(m[1])));
      const leftColor = slide.dataset.bleedLeft || (fullHeightEmpty[0] ? getComputedStyle(fullHeightEmpty[0]).backgroundColor : '#FFFFFF');
      const rightColor = slide.dataset.bleedRight || (fullHeightEmpty[1] ? getComputedStyle(fullHeightEmpty[1]).backgroundColor : '#051C2C');
      return {
        kind: 'split-x',
        ratio,
        leftColor,
        rightColor,
        hideEls: fullHeightEmpty,
        signature: `split:${ratio.toFixed(3)}:${leftColor}:${rightColor}`,
      };
    }

    if (fullHeightEmpty.length < 2) return null;
    const sorted = fullHeightEmpty
      .map((el) => ({
        el,
        left: parseFloat(getComputedStyle(el).left) || el.offsetLeft || 0,
        width: el.offsetWidth || 0,
        color: getComputedStyle(el).backgroundColor,
      }))
      .sort((a, b) => a.left - b.left);

    const a = sorted[0];
    const b = sorted[1];
    if (a.left > 2 || a.width <= W * 0.12 || a.width >= W * 0.88) return null;
    if (Math.abs(b.left - a.width) > 3) return null;
    if (a.width + b.width < W - 3) return null;
    if (a.color === b.color) return null;

    const ratio = a.width / W;
    return {
      kind: 'split-x',
      ratio,
      leftColor: a.color,
      rightColor: b.color,
      hideEls: [a.el, b.el],
      signature: `split:${ratio.toFixed(3)}:${a.color}:${b.color}`,
    };
  }

  function findRichSource(slide) {
    const tagged = slide.querySelector('[data-bleed-source]');
    if (tagged) return tagged;
    for (const el of slide.children) {
      if (el.tagName !== 'DIV' || !isEmptyBox(el)) continue;
      if (el.offsetWidth < W - 2 || el.offsetHeight < H - 2) continue;
      const cs = getComputedStyle(el);
      if (cs.backgroundImage && cs.backgroundImage !== 'none') return el;
    }
    return null;
  }

  function findDecorativeSvg(slide) {
    const tagged = slide.querySelector('svg[data-bleed-layer="svg"]:not([data-bleed-edge])');
    if (tagged) return tagged;
    const stageRect = stage ? stage.getBoundingClientRect() : null;
    for (const el of slide.children) {
      if (!el.tagName || el.tagName.toLowerCase() !== 'svg') continue;
      if (el.hasAttribute('data-bleed-edge')) continue;
      if (!matchesStageViewBox(el, W, H)) continue;
      const r = el.getBoundingClientRect();
      if (stageRect && stageRect.width > 0 && stageRect.height > 0) {
        if (r.width >= stageRect.width * 0.9 && r.height >= stageRect.height * 0.9) return el;
      }
    }
    return null;
  }

  function inspectSlide(slide) {
    if (!slide) return { kind: 'solid', bgColor: '#FFFFFF', signature: 'solid:#FFFFFF' };
    const ambient = String(slide.dataset.ambient || '').trim();
    const bleedAttr = String(slide.dataset.bleed || '').trim();
    if (bleedAttr === 'none') {
      return { kind: 'none', bgColor: '#060606', ambient: '', signature: 'none' };
    }

    const slideCs = getComputedStyle(slide);
    const svgEl = findDecorativeSvg(slide);

    // 1. Explicit CSS variable (--slide-bleed-bg) on slide
    const varBg = slideCs.getPropertyValue('--slide-bleed-bg').trim();
    if (varBg) {
      const hasImg = /gradient\(|url\(/i.test(varBg);
      const isRich = hasImg || bleedAttr === 'gradient' || bleedAttr === 'cover';
      return {
        kind: isRich ? 'rich' : 'solid',
        bgColor: hasImg ? (isOpaque(slideCs.backgroundColor) ? slideCs.backgroundColor : '#00062D') : varBg,
        bgImage: hasImg ? varBg : '',
        bgSize: 'cover',
        bgPos: slideCs.backgroundPosition || 'center',
        hideSlideBg: bleedAttr === 'gradient' || bleedAttr === 'cover',
        sourceEl: null,
        svgEl,
        ambient,
        signature: `var:${varBg.slice(0, 140)}:${ambient}:${svgEl ? 'svg' : ''}`,
      };
    }

    // 2. Two-tone horizontal split (auto-detected or data-bleed="split-x:<ratio>")
    const split = detectSplitX(slide);
    if (split) return { ...split, ambient };

    // 3. Full-bleed child layer or rich background directly on slide
    const sourceEl = findRichSource(slide);
    if (sourceEl) {
      const cs = getComputedStyle(sourceEl);
      const bgImage = cs.backgroundImage && cs.backgroundImage !== 'none' ? cs.backgroundImage : '';
      const bgColor = isOpaque(cs.backgroundColor) ? cs.backgroundColor : (isOpaque(slideCs.backgroundColor) ? slideCs.backgroundColor : '#060606');
      return {
        kind: 'rich',
        bgColor,
        bgImage,
        bgSize: cs.backgroundSize && cs.backgroundSize !== 'auto' ? cs.backgroundSize : 'cover',
        bgPos: cs.backgroundPosition || 'center',
        hideSlideBg: true,
        sourceEl,
        svgEl,
        ambient,
        signature: `rich:${bgColor}:${bgImage.slice(0, 140)}:${ambient}:${svgEl ? 'svg' : ''}`,
      };
    }

    if (slideCs.backgroundImage && slideCs.backgroundImage !== 'none') {
      const bgColor = isOpaque(slideCs.backgroundColor) ? slideCs.backgroundColor : '#060606';
      return {
        kind: 'rich',
        bgColor,
        bgImage: slideCs.backgroundImage,
        bgSize: slideCs.backgroundSize && slideCs.backgroundSize !== 'auto' ? slideCs.backgroundSize : 'cover',
        bgPos: slideCs.backgroundPosition || 'center',
        hideSlideBg: true,
        sourceEl: null,
        svgEl,
        ambient,
        signature: `slide-rich:${bgColor}:${slideCs.backgroundImage.slice(0, 140)}:${ambient}:${svgEl ? 'svg' : ''}`,
      };
    }

    // 4. Default solid paper / brand color
    const bgColor = isOpaque(slideCs.backgroundColor) ? slideCs.backgroundColor : '#FFFFFF';
    return {
      kind: 'solid',
      bgColor,
      svgEl,
      ambient,
      hideSlideBg: Boolean(svgEl),
      signature: `solid:${bgColor}:${ambient}:${svgEl ? 'svg' : ''}`,
    };
  }

  function applySplitGeometry(layer, desc) {
    if (!layer || !desc || desc.kind !== 'split-x') return;
    const x = lastGeom.stageLeft + desc.ratio * W * lastGeom.scale;
    const px = `${x.toFixed(2)}px`;
    if (backdrop) backdrop.style.setProperty('--fk-bleed-split-x', px);
    layer.style.backgroundColor = '';
    layer.style.backgroundImage = buildSplitGradient(desc.leftColor, desc.rightColor, `var(--fk-bleed-split-x, ${px})`);
    layer.style.backgroundSize = '100% 100%';
    layer.style.backgroundPosition = '0 0';
  }

  function populateLayer(layer, desc) {
    if (!layer) return;
    clearLayer(layer);
    if (desc.kind === 'none') {
      layer.style.backgroundColor = '#060606';
      return;
    }
    if (desc.kind === 'split-x') {
      applySplitGeometry(layer, desc);
      return;
    }
    if (desc.kind === 'rich') {
      layer.style.backgroundColor = desc.bgColor || '';
      if (desc.bgImage) {
        layer.style.backgroundImage = desc.bgImage;
        layer.style.backgroundSize = desc.bgSize || 'cover';
        layer.style.backgroundPosition = desc.bgPos || 'center';
        layer.style.backgroundRepeat = 'no-repeat';
      }
    } else {
      layer.style.backgroundColor = desc.bgColor || '#FFFFFF';
    }
    if (desc.svgEl) {
      const clone = desc.svgEl.cloneNode(true);
      clone.removeAttribute('data-bleed-layer');
      clone.setAttribute('class', 'fk-bd-svg');
      clone.setAttribute('preserveAspectRatio', 'xMidYMid slice');
      clone.removeAttribute('width');
      clone.removeAttribute('height');
      clone.style.cssText = '';
      // Strip transient animation styles (e.g. opacity:0 / stroke-dashoffset) left by slide entrance reset
      clone.querySelectorAll('[style]').forEach((node) => {
        node.style.removeProperty('opacity');
        node.style.removeProperty('stroke-dashoffset');
        node.style.removeProperty('transform');
      });
      layer.appendChild(clone);
    }
  const hasImg = (desc.bgImage && /url\(/i.test(desc.bgImage));
  if (desc.ambient) {
    layer.setAttribute('data-ambient', desc.ambient);
    if (desc.ambient === 'mesh-aurora') {
      const mesh = document.createElement('div');
      mesh.className = 'fk-ambient fk-ambient--aurora';
      layer.appendChild(mesh);
    } else if (desc.ambient === 'silk-waves') {
      const silk = document.createElement('div');
      silk.className = 'fk-ambient fk-ambient--silk';
      silk.innerHTML = '<svg viewBox="0 0 1440 810" preserveAspectRatio="xMidYMid slice" aria-hidden="true">'
        + '<path d="M980,820 C1060,520 1160,260 1460,-20" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="1.2"/>'
        + '<path d="M1040,820 C1120,540 1210,300 1460,40" fill="none" stroke="rgba(255,255,255,0.16)" stroke-width="1.0"/>'
        + '<path d="M1110,820 C1180,580 1270,350 1460,110" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="0.9"/>'
        + '</svg>';
      layer.appendChild(silk);
    } else if (desc.ambient === 'subtle-grid-pulse') {
      const grid = document.createElement('div');
      grid.className = 'fk-ambient fk-ambient--grid';
      layer.appendChild(grid);
    } else if (desc.ambient === 'ken-burns' && hasImg) {
      const kb = document.createElement('div');
      kb.className = 'fk-ambient fk-ambient--kenburns';
      kb.style.backgroundImage = desc.bgImage;
      kb.style.backgroundSize = 'cover';
      kb.style.backgroundPosition = desc.bgPos || 'center';
      layer.appendChild(kb);
    }
  } else {
    layer.removeAttribute('data-ambient');
  }
}

  function updateAspectClasses() {
    const html = document.documentElement;
    if (suspended || mode === 'fixed') {
      html.classList.remove('fk-bleed', 'fk-bleed-wide', 'fk-bleed-tall', 'fk-bleed-framed');
      return;
    }
    const vw = window.innerWidth || W;
    const vh = window.innerHeight || H;
    const ratio = vw / Math.max(1, vh);
    const base = W / H;
    html.classList.add('fk-bleed');
    html.classList.toggle('fk-bleed-wide', ratio > base + ASPECT_TOL);
    html.classList.toggle('fk-bleed-tall', ratio < base - ASPECT_TOL);
  }

  function sync(slide, opts = {}) {
    currentSlide = slide || currentSlide;
    const immediate = Boolean(opts.immediate);
    clearHiddenHosts();

    if (suspended || mode === 'fixed' || !backdrop || !layers[0] || !layers[1]) {
      document.documentElement.classList.remove('fk-bleed', 'fk-bleed-wide', 'fk-bleed-tall', 'fk-bleed-framed');
      return;
    }

    updateAspectClasses();
    const desc = inspectSlide(currentSlide);
    currentDesc = desc;
    document.documentElement.classList.toggle('fk-bleed-framed', desc.kind === 'none');

    // Hide duplicate clipped backgrounds inside the 960x540 stage so no rectangle seam appears
    if (currentSlide && desc.kind !== 'none') {
      if (desc.hideSlideBg || desc.kind === 'split-x') {
        currentSlide.classList.add('fk-bleed-host-bg');
        hiddenHostBg.add(currentSlide);
      }
      if (desc.sourceEl) {
        desc.sourceEl.classList.add('fk-bleed-host-layer');
        hiddenHostLayers.add(desc.sourceEl);
      }
      if (desc.svgEl) {
        desc.svgEl.classList.add('fk-bleed-host-layer');
        hiddenHostLayers.add(desc.svgEl);
      }
      if (desc.hideEls && desc.hideEls.length) {
        desc.hideEls.forEach((el) => {
          el.classList.add('fk-bleed-host-layer');
          hiddenHostLayers.add(el);
        });
      }
    }

    const useInstant = immediate || isReducedMotion() || !lastSignature || desc.signature === lastSignature;
    if (useInstant) {
      populateLayer(layers[activeIdx], desc);
      layers[activeIdx].classList.add('is-active');
      layers[1 - activeIdx].classList.remove('is-active');
    } else {
      const nextIdx = 1 - activeIdx;
      populateLayer(layers[nextIdx], desc);
      void layers[nextIdx].offsetWidth;
      layers[nextIdx].classList.add('is-active');
      layers[activeIdx].classList.remove('is-active');
      activeIdx = nextIdx;
    }
    lastSignature = desc.signature;
  }

  function updateGeometry(geom = {}) {
    lastGeom = {
      stageLeft: Number(geom.stageLeft) || 0,
      stageTop: Number(geom.stageTop) || 0,
      scale: Number(geom.scale) || 1,
    };
    if (suspended || mode === 'fixed') return;
    updateAspectClasses();
    if (currentDesc && currentDesc.kind === 'split-x' && layers[activeIdx]) {
      applySplitGeometry(layers[activeIdx], currentDesc);
    }
  }

  function shouldCrossfade(prevSlide, nextSlide) {
    if (suspended || mode === 'fixed' || !prevSlide || !nextSlide || prevSlide === nextSlide) return false;
    const prevSig = inspectSlide(prevSlide).signature;
    const nextSig = inspectSlide(nextSlide).signature;
    return prevSig !== nextSig;
  }

  function setMode(next) {
    const resolved = next === 'fixed' ? 'fixed' : 'adaptive';
    if (resolved === mode) return mode;
    mode = resolved;
    writeStoredMode(storageKey, mode);
    if (mode === 'fixed') {
      clearHiddenHosts();
      document.documentElement.classList.remove('fk-bleed', 'fk-bleed-wide', 'fk-bleed-tall', 'fk-bleed-framed');
      lastSignature = '';
    } else {
      sync(currentSlide, { immediate: true });
    }
    if (onModeChange) onModeChange(mode);
    return mode;
  }

  function setSuspended(on) {
    const next = Boolean(on);
    if (next === suspended) return;
    suspended = next;
    if (suspended) {
      clearHiddenHosts();
      document.documentElement.classList.remove('fk-bleed', 'fk-bleed-wide', 'fk-bleed-tall', 'fk-bleed-framed');
      lastSignature = '';
    } else {
      sync(currentSlide, { immediate: true });
    }
  }

  function refresh() {
    if (suspended || mode === 'fixed' || !currentSlide) return;
    if (refreshRaf) cancelAnimationFrame(refreshRaf);
    refreshRaf = requestAnimationFrame(() => {
      refreshRaf = 0;
      if (!suspended && mode !== 'fixed' && currentSlide) {
        sync(currentSlide, { immediate: true });
      }
    });
  }

  if (typeof MutationObserver !== 'undefined') {
    observer = new MutationObserver(() => refresh());
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-design-spec', 'style', 'data-palette'],
    });
    if (document.head) {
      observer.observe(document.head, { childList: true, subtree: true, characterData: true });
    }
    if (track) {
      observer.observe(track, { attributes: true, attributeFilter: ['style'] });
    }
  }

  function destroy() {
    if (observer) { observer.disconnect(); observer = null; }
    if (refreshRaf) { cancelAnimationFrame(refreshRaf); refreshRaf = 0; }
    clearHiddenHosts();
    document.documentElement.classList.remove('fk-bleed', 'fk-bleed-wide', 'fk-bleed-tall', 'fk-bleed-framed');
    if (backdrop) backdrop.remove();
  }

  return {
    getMode: () => mode,
    setMode,
    toggleMode: () => setMode(mode === 'fixed' ? 'adaptive' : 'fixed'),
    sync,
    updateGeometry,
    shouldCrossfade,
    setSuspended,
    refresh,
    destroy,
  };
}
