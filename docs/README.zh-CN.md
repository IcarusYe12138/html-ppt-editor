<div align="center">

# HTML PPT Editor

**为_任意_ HTML 演示文稿一键挂载 Material 3 Expressive 预览 HUD、可视化编辑器、15 语言 / 阿拉伯语 RTL 界面与矢量 PDF 导出。**

![Material 3 Expressive](https://img.shields.io/badge/UI-Material%203%20Expressive-6750A4?style=flat-square)
![15 Locales + RTL](https://img.shields.io/badge/i18n-15%20Locales%20%2B%20Arabic%20RTL-0061A4?style=flat-square)
![Single-HTML Offline](https://img.shields.io/badge/Artifact-Single%20Offline%20HTML-1E6F50?style=flat-square)
![Vector PDF](https://img.shields.io/badge/Export-Vector%20PDF-B45309?style=flat-square)
![Release](https://img.shields.io/badge/Release-v1.0.0-111827?style=flat-square)

[English](../README.md) · **简体中文** · [繁體中文（中國台灣）](README.zh-TW.md) · [繁體中文（中國香港・澳門）](README.zh-HK.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Español](README.es.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Português (Brasil)](README.pt-BR.md) · [Русский](README.ru.md) · [Italiano](README.it.md) · [العربية](README.ar.md)

<br>

<img src="showcase/01-editor-dark.png" alt="HTML PPT Editor — 深色 Material 3 Expressive 编辑工作台" width="100%">

<sub>在示例演示文稿上挂载的浏览器内 Material 3 Expressive 编辑工作台。缩略图栏、16:9 实时画布、属性检查器与底部缩放/动效播放工具条完全解耦于 PPT 内容本身。</sub>

</div>

---

## 为什么需要 `html-ppt-editor`？

大多数由 AI 生成或手写的 HTML 演示文稿都停留在静态 `<section>` 标签阶段——没有演示控制栏、不能在浏览器里直接改字调色、在 16:10 或带鱼屏上留出黑边，也缺少可靠的矢量 PDF 导出。**`html-ppt-editor`** 把整套成熟壳层抽离为独立可复用的 Skill，一条命令即可挂载到**任意** HTML PPT：

- **一条命令通用挂载**：`scripts/attach-shell.mjs` 无损包裹任意单文件 HTML 幻灯片，输出单个可离线打开的 `.html` 文件，绝不覆盖源文件。
- **Material 3 Expressive 稳定外壳**：OKLCH 深浅双主题（`06:00–18:30` 自动浅色 + 顶栏一键切换）、像素锁死双段开关（重复点击当前项直接切换）、悬浮缩放胶囊、全按钮按下不变方。
- **Tier A 异型屏无黑边自适应**：在 `16:10`、`4:3`、`21:9` 屏幕上无缝延伸纯色、渐变、装饰 SVG 与双色分割背景，同时保持 16:9 内容安全区不变。
- **所见即所得编辑与干净落盘**：拖拽、对齐吸附、缩放、改字、语义换色/换字体/换图标、原位动效预览播放，保存时自动剥离全部 chrome DOM 并并发写入 gzip 版本历史（最多 12 版）。
- **15 语言 UI + 完整阿拉伯语 RTL**：基于 `Intl.*` 与按需加载的 Google Noto Sans，仅翻译操作界面，**绝不改动 `.slide` 正文**，且 `.slide` 默认保持 `dir="ltr"` 隔离。
- **双形态交付与矢量 PDF**：桌面端（≥900 px）启用完整交互版；移动端与飞书/腾讯文档受限容器自动降级为零 JS 的 CSS `zoom` 竖向滚动视图。本地支持 `全部 / 当前页 / 自定义` 矢量 PDF 导出。

---

## 界面展示

<table>
  <tr>
    <td width="50%" align="center">
      <img src="showcase/02-editor-light.png" alt="浅色 M3 编辑工作台与选中元素" width="100%">
      <br><sub><b>浅色主题与元素检查器</b> — OKLCH 浅色工作台，支持字号、位置与属性直调。</sub>
    </td>
    <td width="50%" align="center">
      <img src="showcase/03-browse-hud-adaptive.png" alt="浏览模式与异型屏自适应出血" width="100%">
      <br><sub><b>浏览 HUD 与异型屏铺满</b> — 16:10 / 4:3 / 21:9 无黑边无缝延伸，底栏与右上工具栏对称布局。</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="showcase/04-overview-grid.png" alt="全本缩略图总览网格" width="100%">
      <br><sub><b>总览网格（<code>O</code>）</b> — 实时缩略图墙，快速跨页跳转。</sub>
    </td>
    <td width="50%" align="center">
      <img src="showcase/05-locale-picker.png" alt="15 语言可搜索分组弹窗" width="100%">
      <br><sub><b>15 语言可搜索弹层（<code>🌐</code>）</b> — 自动跟随系统语言，支持随时搜索与手动切换。</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="showcase/06-arabic-rtl.png" alt="阿拉伯语完整 RTL 镜像界面" width="100%">
      <br><sub><b>阿拉伯语完整 RTL 镜像</b> — 外壳、页栏与检查器完整镜像，中央幻灯片保持 LTR 隔离。</sub>
    </td>
    <td width="50%" align="center">
      <img src="showcase/07-pdf-and-mobile.png" alt="矢量 PDF 导出与移动端静态回退" width="100%">
      <br><sub><b>矢量 PDF 与移动端回退</b> — M3 三段范围导出弹窗与零 JS <code>390×844</code> 竖向滚动视图。</sub>
    </td>
  </tr>
</table>

<sub>*所有截图均直接采集自仓库内置的 100% 原创自举示例：[`examples/html-ppt-editor-demo.html`](../examples/html-ppt-editor-demo.html)（源文件：[`examples/demo-raw.html`](../examples/demo-raw.html)），不含任何第三方品牌 Logo 或外部图片。*</sub>

---

## 快速开始

```bash
git clone https://github.com/IcarusYe12138/html-ppt-editor.git
cd html-ppt-editor
npm install
```

### 模式 A · 一键挂载到任意单文件 HTML PPT

```bash
# 全量版（HUD + 编辑器 + 15 语言/RTL + 矢量 PDF）
node scripts/attach-shell.mjs --in your-deck.html --out your-deck-editable.html

# 只读版（飞书 / 腾讯文档，剔除编辑器与 PDF 词典）
node scripts/attach-shell.mjs --in your-deck.html --out your-deck-readonly.html --readonly

# 自定义页节点选择器与画幅
node scripts/attach-shell.mjs --in your-deck.html --out out.html \
  --slide-selector "section.slide" --size 1280x720
```

### 本地预览、原地保存与矢量 PDF 导出

```bash
# 启动本地预览服务（默认 HTTPS；无 mkcert 时加 --http）
node scripts/export/serve-pdf-export.mjs --html your-deck-editable.html --port 5218 --http

# 无头 CLI 导出矢量 PDF
node scripts/export/export-pdf-cli.mjs --html your-deck-editable.html --pages "1-5, 8-" --out deck.pdf
```

### 模式 B · 复制冻结壳层到多文件构建项目

```bash
node scripts/copy-chrome.mjs --out path/to/project/chrome             # 全量（25 文件）
node scripts/copy-chrome.mjs --out path/to/project/chrome --readonly  # 只读（16 文件）
```

接线示例见 [contract.md](contract.md)，Agent 路由规范见 [../SKILL.md](../SKILL.md)。

---

## 支持的界面语言（15 种 BCP 47 · 仅限操作界面）

所有语种仅翻译 HUD 与编辑器界面（473 键），绝不修改幻灯片正文；地区命名统一由 [shell/locales/glossary.json](../shell/locales/glossary.json) 管理。

| BCP 47 | 本地显示名 | 回退链 | 说明 |
|---|---|---|---|
| `en-US` | English (US) | *（默认回退）* | LTR |
| `en-GB` | English (UK) | `en-GB → en-US` | LTR · 差分词典 |
| `zh-Hans-CN` | 简体中文（中国大陆） | `zh-Hans-CN → en-US` | LTR · 弯引号“” |
| `zh-Hans-SG` | 简体中文（新加坡） | `zh-Hans-SG → zh-Hans-CN → en-US` | LTR · 差分词典 |
| `zh-Hant-TW` | 繁體中文（中國台灣） | `zh-Hant-TW → en-US` | LTR · 中国台湾用语与「」 |
| `zh-Hant-HK` | 繁體中文（中國香港・澳門） | `zh-Hant-HK → zh-Hant-TW → en-US` | LTR · 差分词典 · 中国香港・澳门用语 |
| `ja-JP` | 日本語 | `ja-JP → en-US` | LTR · 敬体（です・ます） |
| `ko-KR` | 한국어 | `ko-KR → en-US` | LTR · 해요체 |
| `es` | Español | `es → en-US` | LTR · 中性西语 |
| `fr-FR` | Français | `fr-FR → en-US` | LTR · `: ; ? !` 前不换行空格 |
| `de-DE` | Deutsch | `de-DE → en-US` | LTR · 自动断词 |
| `pt-BR` | Português (Brasil) | `pt-BR → en-US` | LTR · 巴西葡语 |
| `ru-RU` | Русский | `ru-RU → en-US` | LTR · `Intl.PluralRules` 复数 |
| `it-IT` | Italiano | `it-IT → en-US` | LTR |
| `ar` | العربية | `ar → en-US` | **RTL** · 完整镜像与 6 分支复数 |

---

## 兼容性边界与自动化验证

- **最佳支持**：声明式 HTML / CSS / SVG 演示文稿（任意 AI 生成或手写）。
- **受限场景**：纯 `<canvas>` / WebGL 页面或强劫持 `window.history` 的 SPA 打包产物支持浏览翻页、缩放/全屏与 PDF 导出，不支持双击 DOM 文本编辑。
- **全量校验**（8 套门禁）：运行 `npm run build:locales && npm test`。

## 许可与声明

- 采用**源码可用许可（含主体排除条款）**，详见 [../LICENSE](../LICENSE)。
- 第三方组件与截图免责声明详见 [../NOTICE.md](../NOTICE.md)。

## 相关 AI Agent Skills

| 仓库 | 用途 |
| --- | --- |
| [html-ppt-editor](https://github.com/IcarusYe12138/html-ppt-editor) | 通用 Material 3 Expressive HTML 演示预览 HUD、可视化编辑器、15 语系/RTL 与矢量 PDF 导出 |
| [corporate-writing-skills](https://github.com/IcarusYe12138/corporate-writing-skills) | 企业传播与公关写作套件：利益相关者分析、8 类文体、卫报体例与中英去 AI 腔 |
| [latex-cv](https://github.com/IcarusYe12138/latex-cv) | 预制 XeLaTeX 简历模板与 Agent 工作流：迭代打磨、控页数并交付可投递 PDF |
| [portfolio-site-kit](https://github.com/IcarusYe12138/portfolio-site-kit) | 零构建三语（EN / 简中 / 繁中）个人作品集静态站方法论，兼顾海外与内地可达 |
| [html-research-dashboard](https://github.com/IcarusYe12138/html-research-dashboard) | 单文件零依赖 HTML 决策仪表盘与调研报告（Linear、Apple/Kimi、报刊风） |
| [polyu-course-site](https://github.com/IcarusYe12138/polyu-course-site) | 非官方理大（PolyU）学生工具：将课程大纲与作业要求转为双语单文件 HTML 网页 |
| [apa7-citation](https://github.com/IcarusYe12138/apa7-citation) | 完整 APA 第 7 版引用、参考文献列表、悬挂缩进与 APA 6→7 规则 |
| [codex-transcript](https://github.com/IcarusYe12138/codex-transcript) | 将 Codex CLI JSONL 会话导出为双语单文件 HTML 审计记录（自动脱敏） |
