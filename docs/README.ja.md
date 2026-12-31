<div align="center">

# HTML PPT Editor

**あらゆる HTML プレゼンテーションに Material 3 Expressive のプレビュー HUD・ビジュアルエディタ・15 言語 / アラビア語 RTL UI・ベクター PDF 出力をワンコマンドで追加します。**

![Material 3 Expressive](https://img.shields.io/badge/UI-Material%203%20Expressive-6750A4?style=flat-square)
![15 Locales + RTL](https://img.shields.io/badge/i18n-15%20Locales%20%2B%20Arabic%20RTL-0061A4?style=flat-square)
![Single-HTML Offline](https://img.shields.io/badge/Artifact-Single%20Offline%20HTML-1E6F50?style=flat-square)
![Vector PDF](https://img.shields.io/badge/Export-Vector%20PDF-B45309?style=flat-square)
![Release](https://img.shields.io/badge/Release-v1.0.0-111827?style=flat-square)

[English](../README.md) · [简体中文](README.zh-CN.md) · [繁體中文（中國台灣）](README.zh-TW.md) · [繁體中文（中國香港・澳門）](README.zh-HK.md) · **日本語** · [한국어](README.ko.md) · [Español](README.es.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Português (Brasil)](README.pt-BR.md) · [Русский](README.ru.md) · [Italiano](README.it.md) · [العربية](README.ar.md)

<br>

<img src="showcase/01-editor-dark.png" alt="HTML PPT Editor — ダーク Material 3 Expressive 編集ワークベンチ" width="100%">

<sub>サンプルスライドに装着したブラウザ内 Material 3 Expressive エディタ。スライド一覧、16:9 キャンバス、デザインインスペクタ、ズーム／モーション再生バーは本文と完全に分離されています。</sub>

</div>

---

## 主な特徴

- **ワンコマンド汎用マウント**：`scripts/attach-shell.mjs` で任意の単一 HTML スライドを元ファイルを変更せずオフライン対応の単一 `.html` へ変換します。
- **Material 3 Expressive UI**：OKLCH ライト／ダークテーマ（`06:00–18:30` 自動切替＋ワンクリック切替）、再クリックで反転するモード切替、角丸が崩れないピル型ボタン。
- **Tier A 非 16:9 アダプティブ背景**：`16:10` / `4:3` / ウルトラワイド画面で黒帯を出さずに背景をシームレスに拡張します。
- **直接編集とクリーン保存**：ドラッグ、スナップ整列、テキスト編集、配色・フォント・アイコン切替、その場でのモーション再生に対応し、保存時は chrome DOM を除去したうえで gzip 履歴（最大 12 版）を埋め込みます。
- **15 言語 UI・アラビア語 RTL 完全対応**：操作 UI のみ翻訳し、スライド本文は変更せず `dir="ltr"` で保護します。
- **デュアル形態とベクター PDF**：デスクトップ（≥900 px）はフル対話版、モバイルや制約環境は JS 不要の CSS `zoom` 縦スクロール版に自動フォールバックします。

## 画面プレビュー

<table>
  <tr>
    <td width="50%" align="center"><img src="showcase/02-editor-light.png" alt="ライトモード編集画面" width="100%"><br><sub><b>ライトテーマ &amp; 要素インスペクタ</b></sub></td>
    <td width="50%" align="center"><img src="showcase/03-browse-hud-adaptive.png" alt="閲覧 HUD とフルブリード背景" width="100%"><br><sub><b>閲覧 HUD &amp; フルブリード背景</b></sub></td>
  </tr>
  <tr>
    <td width="50%" align="center"><img src="showcase/04-overview-grid.png" alt="一覧グリッド" width="100%"><br><sub><b>一覧グリッド（<code>O</code>）</b></sub></td>
    <td width="50%" align="center"><img src="showcase/05-locale-picker.png" alt="15 言語セレクタ" width="100%"><br><sub><b>15 言語検索ポップオーバー（<code>🌐</code>）</b></sub></td>
  </tr>
  <tr>
    <td width="50%" align="center"><img src="showcase/06-arabic-rtl.png" alt="アラビア語 RTL ミラーリング" width="100%"><br><sub><b>アラビア語 RTL 完全ミラーリング</b></sub></td>
    <td width="50%" align="center"><img src="showcase/07-pdf-and-mobile.png" alt="ベクター PDF とモバイル表示" width="100%"><br><sub><b>ベクター PDF &amp; モバイル静的表示</b></sub></td>
  </tr>
</table>

<sub>*すべてのスクリーンショットは、同梱の 100% オリジナル自前デモ [`examples/html-ppt-editor-demo.html`](../examples/html-ppt-editor-demo.html)（元ソース：[`examples/demo-raw.html`](../examples/demo-raw.html)）から直接撮影されています。第三者のロゴや外部画像は含まれていません。*</sub>

## クイックスタート

```bash
git clone https://github.com/IcarusYe12138/html-ppt-editor.git
cd html-ppt-editor
npm install

# 既存の単一 HTML スライドへ装着（フル編集版）
node scripts/attach-shell.mjs --in your-deck.html --out your-deck-editable.html

# 読み取り専用版（Feishu / Tencent Docs 向け）
node scripts/attach-shell.mjs --in your-deck.html --out your-deck-readonly.html --readonly

# ローカルプレビュー（HTTPS 既定、mkcert なしは --http）
node scripts/export/serve-pdf-export.mjs --html your-deck-editable.html --port 5218 --http

# CLI ベクター PDF 出力
node scripts/export/export-pdf-cli.mjs --html your-deck-editable.html --pages "1-5, 8-" --out deck.pdf
```

詳細は [contract.md](contract.md) と [../SKILL.md](../SKILL.md) をご覧ください。検証：`npm run build:locales && npm test`。

## ライセンス

[../LICENSE](../LICENSE)（Source-Available License with Entity Exclusion）および [../NOTICE.md](../NOTICE.md) をご確認ください。
