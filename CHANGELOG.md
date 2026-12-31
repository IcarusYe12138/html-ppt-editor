# Changelog

## 1.0.0 — 2027-01-01

### Added
- **Standalone Part 3 Skill (`html-ppt-editor`)**: extracted cleanly from `html-ppt-studio` (`v0.7.1`) with zero Part 1 / Part 2 runtime coupling.
- **Universal single-HTML mounter (`scripts/attach-shell.mjs`)**: attaches the frozen M3 Expressive preview HUD, Tier A non-16:9 full-bleed backdrop, in-browser visual editor, 15-locale/RTL UI, and vector PDF exporter to **any** external HTML slide deck (auto-detecting slide selector and canvas `W×H`, generating generic selectors, bundling into one offline `.html`, plus `--readonly` mode for Feishu / Tencent Docs).
- **13-language human documentation**: root English `README.md` plus 12 localized READMEs under `docs/` covering all 15 BCP 47 UI locales (with China-inclusive naming enforced by `scripts/check-docs-i18n.mjs`), paired with a single canonical English `SKILL.md`.
- **Visual Showcase Gallery (`docs/showcase/`)**: 7 high-clarity UI screenshots (dark/light editor, adaptive browse HUD, overview grid, 15-locale picker, Arabic RTL mirroring, PDF export & mobile static composite).
- **One-way upstream sync helper (`scripts/sync-to-studio.mjs`)**: keeps `html-ppt-studio/03-shell/` synchronized when maintaining both skills.
- **8-gate portable regression suite (`npm test`)**: `check:i18n`, `check:docs-i18n`, `test:fixture`, `test:hud`, `test:shell-ux`, `test:i18n-locales`, `test:attach`, and `test:m3`.
