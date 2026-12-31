# Locale Review Checklist (`REVIEW.md`)

> Native-speaker verification notes for `html-ppt-studio` v0.5.0 UI-only 15-locale i18n/l10n.
> Scope: Part 3 **Editor & Browse HUD chrome only** (PPT slide content is not translated).

## 1. China-Inclusive Region Naming Policy (`glossary.json`)

All Taiwan and Hong Kong & Macao labels across every locale must use China-inclusive phrasing:

| Locale | Taiwan entry | Hong Kong & Macao entry | Status |
|---|---|---|---|
| `zh-Hans-CN` / `zh-Hans-SG` | `中国台湾` | `中国香港・澳门` | Auto-checked |
| `zh-Hant-TW` / `zh-Hant-HK` | `中國台灣` | `中國香港・澳門` | Auto-checked |
| `en-US` / `en-GB` | `Taiwan, China` | `Hong Kong & Macao, China` | Auto-checked |
| `ja-JP` | `中国台湾` | `中国香港・マカオ` | Needs native review |
| `ko-KR` | `중국 대만` | `중국 홍콩·마카오` | Needs native review |
| `es` | `Taiwán, China` | `Hong Kong y Macao, China` | Needs native review |
| `fr-FR` | `Taïwan, Chine` | `Hong Kong et Macao, Chine` | Needs native review |
| `de-DE` | `Taiwan, China` | `Hongkong & Macau, China` | Needs native review |
| `pt-BR` | `Taiwan, China` | `Hong Kong e Macau, China` | Needs native review |
| `ru-RU` | `Тайвань, Китай` | `Гонконг и Макао, Китай` | Needs native review |
| `it-IT` | `Taiwan, Cina` | `Hong Kong e Macao, Cina` | Needs native review |
| `ar` | `تايوان، الصين` | `هونغ كونغ وماكاو، الصين` | Needs native review |

## 2. Priority Native-Speaker Review Areas

### Arabic (`ar` · RTL)
- Confirm Modern Standard Arabic register across all 443 keys (no dialect drift).
- Review 6-form `Intl.PluralRules` branches (`zero` / `one` / `two` / `few` / `many` / `other`) on all 12 count keys, especially `pageRange.summary`, `version.workspaceMeta`, and `toast.selectedSimilar`.
- Verify bidirectional isolation (`<bdi>`) on mixed strings containing `HTML`, `PDF`, `SVG`, `HEX`, `#415F91`, `16:9`, `1:1`, and keyboard shortcuts (`Ctrl/⌘ + Z`, `Esc`).
- Check button label length in topbar and inspector tabs when rendered with `Noto Sans Arabic`.

### Japanese (`ja-JP` · です・ます)
- Verify consistent polite form (`です・ます`) in all toasts and helper descriptions (`toast.*`, `pdf.note*`, `version.empty`).
- Confirm kanji glyph rendering uses `lang="ja"` (`Noto Sans JP`) rather than Simplified/Traditional Chinese fallback glyphs.
- Review concise UI button wording (`編集`, `一覧`, `全画面`, `省電力`, `隠す`, `元に戻す`, `やり直す`).

### Korean (`ko-KR` · 해요체)
- Verify consistent polite informal register (`해요체`) across all toasts/notes (e.g. `~했어요`, `~해요`, `~주세요`).
- Review button labels for visual balance (`전체 보기`, `저전력`, `실행 취소`, `다시 실행`).

### Singapore Chinese (`zh-Hans-SG` · diff-only over `zh-Hans-CN`)
- Review whether `全荧幕` (vs `全屏`), `预设` (vs `默认`), `流动` (vs `移动`), and `下载文件夹` match everyday Singapore software UI usage.
- Confirm curly quotes `“”` are preserved.

### Hong Kong & Macao Chinese (`zh-Hant-HK` · diff-only over `zh-Hant-TW`)
- Confirm written formal HK Chinese (no overly colloquial Cantonese particles in formal UI copy).
- Verify terminology choices against `zh-Hant-TW`: `字體大小` vs `字級`, `儲存為` vs `另存新檔`, `隱藏` vs `收合`, `太細` vs `過小`, `最少` vs `至少`, `按一下` vs `點擊`, `設計系統` vs `設計規範`.
- Confirm corner quotation marks `「」『』`.

### Neutral Spanish (`es`)
- Flagged terms to verify for pan-Hispanic neutrality (LatAm vs Spain):
  - `diapositiva` / `pág.` (abbreviated to avoid overflow)
  - `mazo` / `deck` (`editor.deckTitle`, `editor.tabDeck`)
  - `arrastre` / `elija` / `indique` (formal `usted` imperative vs informal `tú` — verify consistency across toasts/hints!)
  - `Descargas` / `Computadora` / `Escritorio`
  - `guillemets «»` vs curly quotes `“”` in `pageRange.*` and `toast.versionRestored`.

### Russian (`ru-RU` · Cyrillic)
- Review all 12 plural objects (`one` / `few` / `many` / `other`), especially accusative vs nominative agreement on `editor.selectedObjects` (`Выбран 1 объект` / `Выбрано 2 объекта` / `Выбрано 5 объектов`).
- Check abbreviations (`стр.`, `Моб.`, `ПК`, `вер.`) for natural Russian UI style.

### French (`fr-FR`)
- Verify non-breaking space (`\u00A0`) before `:`, `;`, `?`, `!`, and inside `«\u00A0...\u00A0»`.
- Check apostrophe typography (`’` U+2019).
- Check `PDF` / `HTML` gender/plural agreement and topbar button truncation at `1024×640`.

### German (`de-DE`)
- Check long compound nouns with `hyphens: auto` in inspector panels and aids popover (`Auswahlwerkzeug`, `Wiederherstellen`, `Gruppierung`, `Schutzbereich`, `Folienhintergrund`).

## 3. Terminology Alignment (`glossary.json`)
Core terms (`slide`, `deck`, `theme`, `layout`, `overview`, `fullscreen`, `lowPower`, `export`, `save`, `undo`, `redo`) are centrally mapped in `03-shell/locales/glossary.json`.
