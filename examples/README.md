# Bundled Live Demo (McKinsey-Style Editorial Showcase)

This folder ships a **100% original, zero-copyright-risk, self-hosting 8-slide presentation** introducing `html-ppt-editor` itself.

- **`demo-raw.html`** — Pure HTML + CSS + inline SVG source (`960×540`, `lang="en"`, zero scripts, zero external images, zero third-party logos).
- **`html-ppt-editor-demo.html`** — Single-file offline interactive deck produced by attaching the frozen shell via `scripts/attach-shell.mjs`.

## Preview Locally

Open `html-ppt-editor-demo.html` directly in a browser, or run the local server for in-place save and vector PDF export:

```bash
npm run serve -- --html examples/html-ppt-editor-demo.html --port 5225 --http
```

## Rebuild After Editing `demo-raw.html`

```bash
node scripts/attach-shell.mjs \
  --in examples/demo-raw.html \
  --out examples/html-ppt-editor-demo.html \
  --title "HTML PPT Editor — Interactive Showcase" \
  --lang en
```
