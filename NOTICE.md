# NOTICE · Third-Party Attributions & Demo Assets

This repository (`html-ppt-editor`) contains only the standalone presentation shell, Material 3 Expressive UI workbench, 15-locale dictionaries, 6 editor design registries, universal mounting scripts, and an original self-hosting showcase demo under `examples/`.

## Third-Party Components & Inspiration

| Source | Licence | Usage | Code included? |
|---|---|---|---|
| Material Design 3 Expressive | Public specification | Visual tokens, motion curves, state layers, component ergonomics | Original CSS/JS |
| `beautiful-html-templates` (`signal` / `blue-professional`) | MIT (Copyright (c) 2026 Zara Zhang) | Layout grammar inspiration for the original 8-slide editorial showcase under `examples/` | No template files copied (original HTML/CSS/SVG) |
| Ant Design Icons (24-icon semantic subset) | MIT | Default bundled icon family in editor inspector | Yes (subset, keep MIT notice) |
| Material Symbols (24-icon semantic subset) | Apache-2.0 | Second bundled icon family | Yes (subset, keep Apache-2.0 notice) |
| Iconify public API (`Lucide`, `IconPark`, `TDesign`, `Phosphor`, `Iconoir`) | MIT / Apache-2.0 / ISC | Optional on-demand fetch only via `scripts/assets/fetch-icons.mjs` | No (cached locally on demand) |
| Google Fonts (`Noto Sans*`, `Plus Jakarta Sans`, `Outfit`, `DM Sans`, etc.) | SIL OFL 1.1 | Loaded on demand when online with system fallbacks | No (never bundled) |
| `esbuild` / `playwright-core` | MIT / Apache-2.0 | Dev dependencies for bundling and verification | Installed via `npm install` |

No AGPL-3.0 or PolyForm Noncommercial code is included in this repository.

## Showcase Demo & Screenshots

All screenshots under `docs/showcase/` are captured directly from the bundled, 100% original self-hosting presentation in `examples/` (`demo-raw.html` → `html-ppt-editor-demo.html`) via `scripts/capture-showcase.mjs`.

- Zero third-party brand logos, external raster photos, or proprietary report excerpts are included.
- Built-in colour palette presets (such as McKinsey, Bain, BCG, Apple, Material 3, Stripe, Tencent, PolyU, Xiaomi, and Anker) are referenced solely as optional CSS colour-token schemes inside `registries/palettes.js`.
