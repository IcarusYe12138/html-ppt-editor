# Shell Integration Contract (`html-ppt-editor`)

> **The HUD browse shell and Material 3 Expressive editor are frozen, copy-only assets — never regenerate or rewrite them.**
> Content stays cleanly decoupled from chrome. Read this file for everyday integration; only read [`hud-spec.md`](hud-spec.md) or [`editor-spec.md`](editor-spec.md) when maintaining the shell source itself.

## Mode A · Single-File HTML PPT (Recommended for Any Existing Deck)

Attach the complete shell directly to any standalone HTML presentation without modifying the source file:

```bash
# Full build: HUD + Tier A non-16:9 bleed + Visual Editor + 15-locale/RTL + Vector PDF
node scripts/attach-shell.mjs --in <any-deck.html> --out <deck-editable.html>

# Read-only build (Feishu / Tencent Docs): omits editor & PDF dictionary packs
node scripts/attach-shell.mjs --in <any-deck.html> --out <deck-readonly.html> --readonly

# Optional overrides
node scripts/attach-shell.mjs --in deck.html --out out.html \
  --slide-selector "section.slide" --size 1280x720 --config editorConfig.mjs
```

- Auto-detects slide elements (`#fk-track > .slide` → `.slide` → `section[data-slide]` → `<section>` → `<article>`) and logical canvas `W × H` (default `960×540`).
- Wraps slides inside `#fk-viewport > #fk-stage > #fk-track` with a static vertical-scroll fallback (`#fkm-static`) using CSS `zoom` media queries.
- **Compatibility boundary**: Canvas/WebGL-only decks or SPA bundles hijacking `window.history` support browse navigation, zoom/fullscreen, and PDF export, but not direct DOM text editing.

## Mode B · Multi-File Build Project (`copy-chrome.mjs`)

```bash
# Full shell (25 files: simple/ 15 + host/ 1 + editor/ 3 + registries/ 6)
node scripts/copy-chrome.mjs --out <deck-dir>/chrome

# Read-only shell (16 files: simple/ 15 + host/ 1)
node scripts/copy-chrome.mjs --out <deck-dir>/chrome --readonly
```

### Minimal JS Wiring

```js
import { initDeckHost } from './chrome/host/deck-host.js';
import { initDeckPdfExport } from './chrome/simple/deck-pdf-export.js';
import { initDeckEditor } from './chrome/editor/deck-editor.js';
import * as iconRegistry from './chrome/registries/icon-families.js';
import { EDITOR_SELECTORS, EDITOR_THEME } from './editorConfig.mjs';

initDeckHost({
  width: 960,
  height: 540,
  deckTitle: document.title,
  saveName: 'deck-edited.html',
  layoutMode: 'flow',
  pdfExportFactory: initDeckPdfExport, // omit in readonly builds
  editor: {
    factory: initDeckEditor,
    selectors: EDITOR_SELECTORS,
    theme: EDITOR_THEME,
    iconRegistry,
  },
});
```

## Local Preview, In-Place Save & Vector PDF Export

```bash
# Preview + POST /api/save/html + POST /api/export/pdf + POST /api/assets/fetch (HTTPS default)
node scripts/export/serve-pdf-export.mjs --html <deck-editable.html> --port 5218

# Explicit HTTP for environments without mkcert
node scripts/export/serve-pdf-export.mjs --html <deck-editable.html> --port 5218 --http

# Headless CLI vector PDF export
node scripts/export/export-pdf-cli.mjs --html <deck-editable.html> --pages "1-5, 8-" --out deck.pdf
```

## Frozen Invariants

1. **Never rewrite** HUD, locale picker, overview grid, PDF export panel, page-range parser, or editor workbench.
2. **Never overlap HUD on editor**: entering edit mode calls `hud.setSuspended(true)` + `html.fk-editing`.
3. **Hidden export on Feishu / Tencent Docs**: enforced automatically by `shell/simple/export-guard.js`.
4. **Zero deck-specific hardcoding** inside `shell/` or `registries/`.
