<div align="center">

# HTML PPT Editor

**Attach a Material 3 Expressive preview HUD, in-browser visual editor, 15-locale / Arabic RTL interface, and vector PDF exporter to _any_ HTML presentation.**

![Material 3 Expressive](https://img.shields.io/badge/UI-Material%203%20Expressive-6750A4?style=flat-square)
![15 Locales + RTL](https://img.shields.io/badge/i18n-15%20Locales%20%2B%20Arabic%20RTL-0061A4?style=flat-square)
![Single-HTML Offline](https://img.shields.io/badge/Artifact-Single%20Offline%20HTML-1E6F50?style=flat-square)
![Vector PDF](https://img.shields.io/badge/Export-Vector%20PDF-B45309?style=flat-square)
![Release](https://img.shields.io/badge/Release-v1.0.0-111827?style=flat-square)

**English** · [简体中文](docs/README.zh-CN.md) · [繁體中文（中國台灣）](docs/README.zh-TW.md) · [繁體中文（中國香港・澳門）](docs/README.zh-HK.md) · [日本語](docs/README.ja.md) · [한국어](docs/README.ko.md) · [Español](docs/README.es.md) · [Français](docs/README.fr.md) · [Deutsch](docs/README.de.md) · [Português (Brasil)](docs/README.pt-BR.md) · [Русский](docs/README.ru.md) · [Italiano](docs/README.it.md) · [العربية](docs/README.ar.md)

<br>

<img src="docs/showcase/01-editor-dark.png" alt="HTML PPT Editor — Dark Material 3 Expressive Workbench" width="100%">

<sub>In-browser Material 3 Expressive visual editor mounted on an example presentation. Slide thumbnails, live 16:9 canvas, design inspector, and floating zoom/motion toolbar stay cleanly decoupled from slide content.</sub>

</div>

---

## Why `html-ppt-editor`?

Most AI-generated or hand-coded HTML slide decks stop at static `<section>` tags — no presenter controls, no editing, broken non-16:9 letterbox bars, and no reliable PDF export. **`html-ppt-editor`** is a standalone, frozen shell skill you attach to **any** HTML deck in one command:

- **One-Command Universal Attach**: `scripts/attach-shell.mjs` wraps any standalone HTML presentation into one offline-ready `.html` file without modifying your source.
- **Material 3 Expressive Chrome**: OKLCH Light/Dark themes (auto-scheduled `06:00–18:30` light + 1-click toggle), pixel-locked mode switches (toggle-on-reclick), compact floating zoom chip, and zero click-to-square glitches.
- **Tier A Non-16:9 Adaptive Backdrop**: Seamlessly extends solid fills, gradients, decorative SVGs, and 2-tone splits across `16:10`, `4:3`, and ultrawide displays while keeping 16:9 content untouched.
- **Direct Editing + Clean Saves**: Drag, align, snap, resize, edit copy, swap palettes/fonts/icons semantically, play slide motion in place, and save clean snapshots with embedded gzip version history (up to 12 revisions).
- **15 Locales + Full Arabic RTL**: Operating UI translates across 15 BCP 47 locales using `Intl.*` formatters and on-demand Google Noto Sans — **never mutating slide content**, with `.slide` isolated as `dir="ltr"`.
- **Dual-Shape Delivery & Vector PDF**: Desktop fine-pointer (≥900 px) gets the full interactive deck; mobile / restricted containers fall back to a zero-JS CSS-`zoom` vertical scroll view. Vector PDF exports `All / Current / Custom` ranges locally.

---

## Visual Showcase

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/showcase/02-editor-light.png" alt="Light M3 Expressive Editor with Active Selection" width="100%">
      <br><sub><b>Light Mode & Element Inspector</b> — OKLCH light surface with direct typography, spacing, and position editing.</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/showcase/03-browse-hud-adaptive.png" alt="Browse Mode with Tier A Full-Bleed Adaptive Backdrop" width="100%">
      <br><sub><b>Browse HUD & Full-Bleed Adaptive</b> — Seamless edge-to-edge fill on 16:10 / 4:3 / 21:9 screens with symmetric top chrome.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="docs/showcase/04-overview-grid.png" alt="Overview Slide Grid" width="100%">
      <br><sub><b>Overview Grid (<code>O</code>)</b> — Instant thumbnail grid to jump across long decks.</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/showcase/05-locale-picker.png" alt="15-Locale Searchable Grouped Language Picker" width="100%">
      <br><sub><b>15-Locale Searchable Picker (<code>🌐</code>)</b> — Auto-matches OS language with instant manual switching and native labels.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="docs/showcase/06-arabic-rtl.png" alt="Arabic RTL Mirrored Editor Chrome" width="100%">
      <br><sub><b>Full Arabic RTL Mirroring</b> — Chrome, rail, and inspector mirror cleanly to RTL while the slide canvas stays LTR-isolated.</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/showcase/07-pdf-and-mobile.png" alt="Vector PDF Export and Mobile Static Fallback" width="100%">
      <br><sub><b>Vector PDF & Mobile Static Fallback</b> — M3 3-segment range picker plus zero-JS <code>390×844</code> vertical scroll view.</sub>
    </td>
  </tr>
</table>

<sub>*All screenshots are captured directly from the bundled 100% original self-hosting demo: [`examples/html-ppt-editor-demo.html`](examples/html-ppt-editor-demo.html) (raw source: [`examples/demo-raw.html`](examples/demo-raw.html)). Zero third-party logos or raster images are included.*</sub>

---

## Quick Start

```bash
git clone https://github.com/IcarusYe12138/html-ppt-editor.git
cd html-ppt-editor
npm install
```

### Try the Bundled Live Demo

Open [`examples/html-ppt-editor-demo.html`](examples/html-ppt-editor-demo.html) directly in your browser, or run the local server for in-place save and vector PDF export:

```bash
npm run serve -- --html examples/html-ppt-editor-demo.html --port 5225 --http
```

### Mode A · Attach to Any Existing Single-File HTML PPT

```bash
# Full interactive build (HUD + Editor + 15-locale/RTL + Vector PDF)
node scripts/attach-shell.mjs --in your-deck.html --out your-deck-editable.html

# Read-only build (Feishu / Tencent Docs — omits editor & PDF dictionary packs)
node scripts/attach-shell.mjs --in your-deck.html --out your-deck-readonly.html --readonly

# Custom slide selector & canvas size
node scripts/attach-shell.mjs --in your-deck.html --out out.html \
  --slide-selector "section.slide" --size 1280x720
```

### Preview, In-Place Save & Vector PDF Export

```bash
# Local preview server (HTTPS default; add --http if mkcert is not installed)
node scripts/export/serve-pdf-export.mjs --html your-deck-editable.html --port 5218 --http

# Headless CLI vector PDF export (shared page-range parser)
node scripts/export/export-pdf-cli.mjs --html your-deck-editable.html --pages "1-5, 8-" --out deck.pdf
```

### Mode B · Copy Frozen Shell into a Multi-File Build Project

```bash
node scripts/copy-chrome.mjs --out path/to/project/chrome             # full (25 files)
node scripts/copy-chrome.mjs --out path/to/project/chrome --readonly  # readonly (16 files)
```

See [docs/contract.md](docs/contract.md) for the `initDeckHost()` integration snippet and [SKILL.md](SKILL.md) for AI agent routing instructions.

---

## Supported UI Locales (15 BCP 47 · Chrome & Editor Only)

All 15 locales translate **only the operating chrome and editor UI** (473 keys). Slide content is never modified. Region naming follows the centralized glossary in [shell/locales/glossary.json](shell/locales/glossary.json).

| BCP 47 | Native Label | Fallback Chain | Notes |
|---|---|---|---|
| `en-US` | English (US) | *(default fallback)* | LTR |
| `en-GB` | English (UK) | `en-GB → en-US` | LTR · diff-only (British spelling & dates) |
| `zh-Hans-CN` | 简体中文（中国大陆） | `zh-Hans-CN → en-US` | LTR · curved quotes “” |
| `zh-Hans-SG` | 简体中文（新加坡） | `zh-Hans-SG → zh-Hans-CN → en-US` | LTR · diff-only |
| `zh-Hant-TW` | 繁體中文（中國台灣） | `zh-Hant-TW → en-US` | LTR · Taiwan, China phrasing & 「」 |
| `zh-Hant-HK` | 繁體中文（中國香港・澳門） | `zh-Hant-HK → zh-Hant-TW → en-US` | LTR · diff-only · Hong Kong & Macao, China phrasing |
| `ja-JP` | 日本語 | `ja-JP → en-US` | LTR · polite form (`です・ます`) |
| `ko-KR` | 한국어 | `ko-KR → en-US` | LTR · polite form (`해요체`) |
| `es` | Español | `es → en-US` | LTR · neutral Spanish |
| `fr-FR` | Français | `fr-FR → en-US` | LTR · NBSP before `: ; ? !` |
| `de-DE` | Deutsch | `de-DE → en-US` | LTR · `hyphens: auto` |
| `pt-BR` | Português (Brasil) | `pt-BR → en-US` | LTR · Brazilian Portuguese |
| `ru-RU` | Русский | `ru-RU → en-US` | LTR · `Intl.PluralRules` 4-branch |
| `it-IT` | Italiano | `it-IT → en-US` | LTR |
| `ar` | العربية | `ar → en-US` | **RTL** · logical CSS, mirrored chrome, 6-branch plurals |

---

## Architecture

```text
html-ppt-editor/
├── SKILL.md                   Canonical English agent router (EN/ZH/JA/KO triggers)
├── README.md                  English landing page + 12 docs/README.<lang>.md translations
├── docs/                      contract.md · hud-spec.md · editor-spec.md · showcase/
├── examples/                  demo-raw.html · html-ppt-editor-demo.html (self-hosting live demo)
├── shell/                     Frozen runtime: simple/ · host/ · editor/ · locales/ · fixtures/
├── registries/                6 editor registries (palettes, specs, fonts, icons, color migration)
├── scripts/                   attach-shell.mjs · copy-chrome.mjs · compile-locales.mjs · export/ · assets/
└── tests/                     8 automated stability & compatibility gates
```

## Compatibility Boundaries

- **Best fit**: Declarative HTML/CSS/SVG slide decks (AI-generated or hand-coded).
- **Limited editability**: Pure `<canvas>` / WebGL presentations or SPA bundles that hijack `window.history` support browse navigation, zoom/fullscreen, and PDF export, but not direct DOM text editing.

## Verification

```bash
npm run build:locales   # compile 15 JSON dictionaries into 3 tree-shakable JS packs
npm test                # check:i18n · check:docs-i18n · fixture · hud · shell-ux · i18n-locales · attach · m3
```

## License & Attribution

- Licensed under the **Source-Available License with Entity Exclusion** — see [LICENSE](LICENSE).
- Third-party attributions and showcase disclaimers are documented in [NOTICE.md](NOTICE.md).

## Related AI Agent Skills

| Repository | Purpose |
| --- | --- |
| [html-ppt-editor](https://github.com/IcarusYe12138/html-ppt-editor) | Universal Material 3 Expressive preview HUD, in-browser visual editor, 15-locale/RTL UI, and vector PDF exporter for HTML decks |
| [corporate-writing-skills](https://github.com/IcarusYe12138/corporate-writing-skills) | Bundled PR & corporate communications suite with Guardian-style English register and EN/ZH anti-AI polish |
| [latex-cv](https://github.com/IcarusYe12138/latex-cv) | Prebuilt XeLaTeX CV/resume templates and agent-driven workflow to shape, page-fit, and compile PDFs |
| [portfolio-site-kit](https://github.com/IcarusYe12138/portfolio-site-kit) | Zero-build trilingual (EN / 简中 / 繁中) personal portfolio static-site methodology for global + mainland-China reach |
| [html-research-dashboard](https://github.com/IcarusYe12138/html-research-dashboard) | Single-file, zero-dependency HTML decision dashboards & research reports (Linear, Apple/Kimi, news-press skins) |
| [polyu-course-site](https://github.com/IcarusYe12138/polyu-course-site) | Unofficial PolyU student skill turning syllabi and assignment briefs into bilingual HTML course pages |
| [apa7-citation](https://github.com/IcarusYe12138/apa7-citation) | Complete APA 7th edition citation, reference-list, hanging-indent, and APA 6→7 rules for academic writing |
| [codex-transcript](https://github.com/IcarusYe12138/codex-transcript) | Export Codex CLI JSONL session logs into single-file bilingual HTML transcripts with redacted secrets |
