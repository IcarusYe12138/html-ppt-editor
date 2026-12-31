<div align="center">

# HTML PPT Editor

**為_任意_ HTML 簡報一鍵掛載 Material 3 Expressive 預覽 HUD、視覺化編輯器、15 語言 / 阿拉伯語 RTL 介面與向量 PDF 匯出。**

![Material 3 Expressive](https://img.shields.io/badge/UI-Material%203%20Expressive-6750A4?style=flat-square)
![15 Locales + RTL](https://img.shields.io/badge/i18n-15%20Locales%20%2B%20Arabic%20RTL-0061A4?style=flat-square)
![Single-HTML Offline](https://img.shields.io/badge/Artifact-Single%20Offline%20HTML-1E6F50?style=flat-square)
![Vector PDF](https://img.shields.io/badge/Export-Vector%20PDF-B45309?style=flat-square)
![Release](https://img.shields.io/badge/Release-v1.0.0-111827?style=flat-square)

[English](../README.md) · [简体中文](README.zh-CN.md) · [繁體中文（中國台灣）](README.zh-TW.md) · **繁體中文（中國香港・澳門）** · [日本語](README.ja.md) · [한국어](README.ko.md) · [Español](README.es.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Português (Brasil)](README.pt-BR.md) · [Русский](README.ru.md) · [Italiano](README.it.md) · [العربية](README.ar.md)

<br>

<img src="showcase/01-editor-dark.png" alt="HTML PPT Editor — 深色 Material 3 Expressive 編輯工作台" width="100%">

<sub>掛載於範例簡報上的瀏覽器內 Material 3 Expressive 編輯工作台。縮圖欄、16:9 即時畫布、屬性檢視器與底部縮放／動效播放工具列與簡報內容完全分離。</sub>

</div>

---

## 點解需要 `html-ppt-editor`？

大部分由 AI 生成或手寫嘅 HTML 簡報都只係靜態 `<section>`——冇演示控制列、唔可以直接喺瀏覽器改字轉色、喺 16:10 或寬熒幕會有黑邊，亦冇穩定嘅向量 PDF 匯出。**`html-ppt-editor`** 將成套凍結外殼抽離成獨立 Skill，一條指令就可以掛載到**任何** HTML 簡報：

- **一條指令通用掛載**：`scripts/attach-shell.mjs` 無損封裝任意單檔 HTML 簡報，輸出單一可離線開啟嘅 `.html`，絕對唔會覆寫原檔。
- **Material 3 Expressive 穩定外殼**：OKLCH 淺深雙主題（`06:00–18:30` 自動淺色 + 頂列一鍵切換）、像素鎖定雙段開關（再撳一下當前選項直接切換）、懸浮縮放膠囊，按落去唔會閃方框。
- **Tier A 異型熒幕無黑邊延伸**：喺 `16:10`、`4:3`、`21:9` 熒幕無縫延伸純色、漸層、裝飾 SVG 同雙色分割背景，同時鎖實 16:9 內容安全區。
- **所見即所得編輯與乾淨儲存**：拖曳、對齊吸附、縮放、改字、語意換色／換字體／換圖示、原位播放動效，儲存時自動移除所有 chrome DOM 並平行寫入 gzip 版本紀錄（最多 12 版）。
- **15 語言 UI + 完整阿拉伯語 RTL**：採用 `Intl.*` 格式化與按需載入嘅 Google Noto Sans，淨係翻譯操作介面，**絕不改動 `.slide` 內容**，`.slide` 保持 `dir="ltr"` 隔離。
- **雙形態交付與向量 PDF**：桌面版（≥900 px）啟用完整互動介面；流動裝置同飛書／騰訊文件受限容器自動降級為零 JS 嘅 CSS `zoom` 垂直捲動檢視，支援「全部／當前頁／自訂」向量 PDF 匯出。

---

## 介面展示

<table>
  <tr>
    <td width="50%" align="center">
      <img src="showcase/02-editor-light.png" alt="淺色 M3 編輯工作台與選取元素" width="100%">
      <br><sub><b>淺色主題與元素檢視器</b> — OKLCH 淺色工作台，即時微調字號、位置與屬性。</sub>
    </td>
    <td width="50%" align="center">
      <img src="showcase/03-browse-hud-adaptive.png" alt="瀏覽模式與異型熒幕鋪滿" width="100%">
      <br><sub><b>瀏覽 HUD 與異型熒幕鋪滿</b> — 16:10 / 4:3 / 21:9 無黑邊延伸，頂列與底列對稱排列。</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="showcase/04-overview-grid.png" alt="簡報縮圖總覽" width="100%">
      <br><sub><b>總覽網格（<code>O</code>）</b> — 即時縮圖牆，快速跳轉去任意頁面。</sub>
    </td>
    <td width="50%" align="center">
      <img src="showcase/05-locale-picker.png" alt="15 語言可搜尋彈窗" width="100%">
      <br><sub><b>15 語言可搜尋彈窗（<code>🌐</code>）</b> — 自動跟隨系統語言，隨時搜尋及手動切換。</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="showcase/06-arabic-rtl.png" alt="阿拉伯語完整 RTL 鏡像" width="100%">
      <br><sub><b>阿拉伯語完整 RTL 鏡像</b> — 外殼與檢視器完整鏡像，中央投影片維持 LTR 隔離。</sub>
    </td>
    <td width="50%" align="center">
      <img src="showcase/07-pdf-and-mobile.png" alt="向量 PDF 匯出與流動版回退" width="100%">
      <br><sub><b>向量 PDF 與流動版回退</b> — M3 三段範圍匯出彈窗及零 JS <code>390×844</code> 垂直捲動檢視。</sub>
    </td>
  </tr>
</table>

<sub>*所有截圖都係直接擷取自儲存庫內建嘅 100% 原創自舉示範：[`examples/html-ppt-editor-demo.html`](../examples/html-ppt-editor-demo.html)（原始檔：[`examples/demo-raw.html`](../examples/demo-raw.html)），唔包含任何第三方品牌 Logo 或外部圖片。*</sub>

---

## 快速開始

```bash
git clone https://github.com/IcarusYe12138/html-ppt-editor.git
cd html-ppt-editor
npm install
```

```bash
# 模式 A：一鍵掛載到任意單檔 HTML 簡報（完整編輯版）
node scripts/attach-shell.mjs --in your-deck.html --out your-deck-editable.html

# 唯讀版（適用於飛書／騰訊文件，排除編輯器同 PDF 詞典）
node scripts/attach-shell.mjs --in your-deck.html --out your-deck-readonly.html --readonly

# 本地預覽同原地儲存（預設 HTTPS；無 mkcert 請加 --http）
node scripts/export/serve-pdf-export.mjs --html your-deck-editable.html --port 5218 --http

# CLI 向量 PDF 匯出
node scripts/export/export-pdf-cli.mjs --html your-deck-editable.html --pages "1-5, 8-" --out deck.pdf

# 模式 B：複製凍結外殼到多檔案建置專案（25 / 16 檔）
node scripts/copy-chrome.mjs --out path/to/project/chrome
```

詳細接線契約請睇 [contract.md](contract.md) 同 [../SKILL.md](../SKILL.md)。

---

## 支援嘅介面語言（15 種 BCP 47 · 只限操作介面）

所有語系淨係翻譯操作介面與編輯器（473 個鍵），唔會改動投影片資料；地區名稱統一跟隨 [shell/locales/glossary.json](../shell/locales/glossary.json)，包括「中國台灣」同「中國香港・澳門」。

## 兼容性邊界與驗證

- **最佳支援**：聲明式 HTML / CSS / SVG 簡報。
- **受限場景**：純 `<canvas>` / WebGL 畫面或接管 `window.history` 嘅 SPA 專案只支援瀏覽翻頁、縮放／全螢幕與 PDF 匯出，唔支援雙擊 DOM 文字編輯。
- **驗證指令**：`npm run build:locales && npm test`（8 套穩定性閘門）。

## 授權與聲明

- 採用**原始碼可用授權（含主體排除條款）**，詳見 [../LICENSE](../LICENSE) 同 [../NOTICE.md](../NOTICE.md)。

## 相關 AI Agent Skills

| 倉庫 | 用途 |
| --- | --- |
| [html-ppt-editor](https://github.com/IcarusYe12138/html-ppt-editor) | 通用 Material 3 Expressive HTML 簡報預覽 HUD、可視化編輯器、15 語系/RTL 與矢量 PDF 匯出 |
| [corporate-writing-skills](https://github.com/IcarusYe12138/corporate-writing-skills) | 企業傳播與公關寫作套件：持份者分析、8 類文體、衛報體例與中英去 AI 腔 |
| [latex-cv](https://github.com/IcarusYe12138/latex-cv) | 預製 XeLaTeX 履歷範本與 Agent 工作流：迭代打磨、控頁數並匯出可投遞 PDF |
| [portfolio-site-kit](https://github.com/IcarusYe12138/portfolio-site-kit) | 零建構三語（EN / 简中 / 繁中）個人作品集靜態站方法論，兼顧海外與內地訪問 |
| [html-research-dashboard](https://github.com/IcarusYe12138/html-research-dashboard) | 單文件零依賴 HTML 決策儀表板與調研報告（Linear、Apple/Kimi、報刊風格） |
| [polyu-course-site](https://github.com/IcarusYe12138/polyu-course-site) | 非官方理大（PolyU）學生工具：將課程大綱與作業要求轉為雙語單文件 HTML 網頁 |
| [apa7-citation](https://github.com/IcarusYe12138/apa7-citation) | 完整 APA 第 7 版引用、參考文獻列表、懸掛縮排與 APA 6→7 規則 |
| [codex-transcript](https://github.com/IcarusYe12138/codex-transcript) | 將 Codex CLI JSONL 會話匯出為雙語單文件 HTML 審計記錄（自動脫敏） |
