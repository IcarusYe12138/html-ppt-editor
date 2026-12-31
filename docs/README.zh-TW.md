<div align="center">

# HTML PPT Editor

**為_任意_ HTML 簡報一鍵掛載 Material 3 Expressive 預覽 HUD、視覺化編輯器、15 語言 / 阿拉伯語 RTL 介面與向量 PDF 匯出。**

![Material 3 Expressive](https://img.shields.io/badge/UI-Material%203%20Expressive-6750A4?style=flat-square)
![15 Locales + RTL](https://img.shields.io/badge/i18n-15%20Locales%20%2B%20Arabic%20RTL-0061A4?style=flat-square)
![Single-HTML Offline](https://img.shields.io/badge/Artifact-Single%20Offline%20HTML-1E6F50?style=flat-square)
![Vector PDF](https://img.shields.io/badge/Export-Vector%20PDF-B45309?style=flat-square)
![Release](https://img.shields.io/badge/Release-v1.0.0-111827?style=flat-square)

[English](../README.md) · [简体中文](README.zh-CN.md) · **繁體中文（中國台灣）** · [繁體中文（中國香港・澳門）](README.zh-HK.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Español](README.es.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Português (Brasil)](README.pt-BR.md) · [Русский](README.ru.md) · [Italiano](README.it.md) · [العربية](README.ar.md)

<br>

<img src="showcase/01-editor-dark.png" alt="HTML PPT Editor — 深色 Material 3 Expressive 編輯工作台" width="100%">

<sub>掛載於範例簡報上的瀏覽器內 Material 3 Expressive 編輯工作台。縮圖欄、16:9 即時畫布、屬性檢視器與底部縮放/動效播放工具列與簡報內容完全解耦。</sub>

</div>

---

## 為什麼需要 `html-ppt-editor`？

多數由 AI 產生或手寫的 HTML 簡報都停留在靜態 `<section>` 標籤——沒有簡報控制列、不能在瀏覽器直接編輯文字與配色、在 16:10 或寬螢幕上留出黑邊，也缺少穩定的向量 PDF 匯出。**`html-ppt-editor`** 將整套凍結外殼獨立為可複用的 Skill，一行指令就能掛載到**任意** HTML 簡報：

- **一行指令通用掛載**：`scripts/attach-shell.mjs` 無損封裝任意單檔 HTML 簡報，輸出單一可離線開啟的 `.html` 檔案，絕不覆寫原始檔案。
- **Material 3 Expressive 穩定外殼**：OKLCH 深淺雙主題（`06:00–18:30` 自動淺色 + 頂列一鍵切換）、像素鎖定雙段開關（再點一次目前項目即可切換）、懸浮縮放膠囊，按壓不閃方框。
- **Tier A 異型螢幕無黑邊自適應**：在 `16:10`、`4:3`、`21:9` 螢幕上無縫延伸純色、漸層、裝飾 SVG 與雙色分割背景，並鎖定 16:9 內容安全區。
- **所見即所得編輯與乾淨儲存**：拖曳、對齊吸附、縮放、編輯文字、語意換色／換字型／換圖示、原位播放動效，儲存時自動剝離所有 chrome DOM 並平行寫入 gzip 版本紀錄（最多 12 版）。
- **15 語言 UI + 完整阿拉伯語 RTL**：採用 `Intl.*` 格式化與按需載入的 Google Noto Sans，僅翻譯操作介面，**絕不變更 `.slide` 內容**，且 `.slide` 維持 `dir="ltr"` 隔離。
- **雙形態交付與向量 PDF**：桌面版（≥900 px）啟用完整互動介面；行動裝置與飛書／騰訊文件受限容器自動退回零 JS 的 CSS `zoom` 垂直捲動檢視，本機支援「全部／目前頁／自訂」向量 PDF 匯出。

---

## 介面展示

<table>
  <tr>
    <td width="50%" align="center">
      <img src="showcase/02-editor-light.png" alt="淺色 M3 編輯工作台與選取元素" width="100%">
      <br><sub><b>淺色主題與元素檢視器</b> — OKLCH 淺色工作台，支援字級、位置與屬性即時調整。</sub>
    </td>
    <td width="50%" align="center">
      <img src="showcase/03-browse-hud-adaptive.png" alt="瀏覽模式與異型螢幕自適應滿版" width="100%">
      <br><sub><b>瀏覽 HUD 與異型螢幕滿版</b> — 16:10 / 4:3 / 21:9 無黑邊延伸，頂列與底列維持對稱間距。</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="showcase/04-overview-grid.png" alt="簡報縮圖總覽網格" width="100%">
      <br><sub><b>總覽網格（<code>O</code>）</b> — 即時縮圖牆，快速跳轉至任意頁面。</sub>
    </td>
    <td width="50%" align="center">
      <img src="showcase/05-locale-picker.png" alt="15 語言可搜尋分組選單" width="100%">
      <br><sub><b>15 語言可搜尋彈窗（<code>🌐</code>）</b> — 自動偵測系統語言，隨時搜尋並手動切換。</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="showcase/06-arabic-rtl.png" alt="阿拉伯語完整 RTL 鏡像介面" width="100%">
      <br><sub><b>阿拉伯語完整 RTL 鏡像</b> — 外殼、側欄與檢視器完整鏡像，中央投影片維持 LTR 隔離。</sub>
    </td>
    <td width="50%" align="center">
      <img src="showcase/07-pdf-and-mobile.png" alt="向量 PDF 匯出與行動端靜態回退" width="100%">
      <br><sub><b>向量 PDF 與行動端回退</b> — M3 三段範圍匯出視窗與零 JS <code>390×844</code> 垂直捲動檢視。</sub>
    </td>
  </tr>
</table>

<sub>*所有截圖皆直接擷取自儲存庫內建的 100% 原創自舉範例：[`examples/html-ppt-editor-demo.html`](../examples/html-ppt-editor-demo.html)（原始碼：[`examples/demo-raw.html`](../examples/demo-raw.html)），不含任何第三方品牌 Logo 或外部圖片。*</sub>

---

## 快速開始

```bash
git clone https://github.com/IcarusYe12138/html-ppt-editor.git
cd html-ppt-editor
npm install
```

```bash
# 模式 A：一鍵掛載至任意單檔 HTML 簡報（完整互動與編輯版）
node scripts/attach-shell.mjs --in your-deck.html --out your-deck-editable.html

# 唯讀版（適用於飛書／騰訊文件，排除編輯器與 PDF 詞典）
node scripts/attach-shell.mjs --in your-deck.html --out your-deck-readonly.html --readonly

# 本機預覽與原地儲存（預設 HTTPS；無 mkcert 請加 --http）
node scripts/export/serve-pdf-export.mjs --html your-deck-editable.html --port 5218 --http

# CLI 向量 PDF 匯出
node scripts/export/export-pdf-cli.mjs --html your-deck-editable.html --pages "1-5, 8-" --out deck.pdf

# 模式 B：複製凍結外殼至多檔案建置專案（25 / 16 檔）
node scripts/copy-chrome.mjs --out path/to/project/chrome
```

詳細接線契約請參考 [contract.md](contract.md) 與 [../SKILL.md](../SKILL.md)。

---

## 支援的介面語言（15 種 BCP 47 · 僅限操作介面）

所有語系僅翻譯操作介面與編輯器（473 個鍵），不變更投影片資料；地區名稱統一依 [shell/locales/glossary.json](../shell/locales/glossary.json) 管理，包括「中國台灣」與「中國香港・澳門」。

## 相容性邊界與驗證

- **最佳支援**：宣告式 HTML / CSS / SVG 簡報。
- **受限場景**：純 `<canvas>` / WebGL 畫面或接管 `window.history` 的 SPA 專案僅支援瀏覽翻頁、縮放／全螢幕與 PDF 匯出，不支援雙擊 DOM 文字編輯。
- **驗證指令**：`npm run build:locales && npm test`（8 套穩定性閘門）。

## 授權與聲明

- 本專案採用**原始碼可用授權（含主體排除條款）**，詳見 [../LICENSE](../LICENSE) 與 [../NOTICE.md](../NOTICE.md)。
