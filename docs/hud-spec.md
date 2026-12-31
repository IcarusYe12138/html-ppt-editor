# 界面 Chrome（HUD / 控件）· M3 Expressive 风格

> 2026-12-25 定案、用户验收通过。Chrome = skill 的界面层（HUD、总览、速查、toast、语言菜单、预览切换与可选导出），**与 deck 内容设计解耦**。
> 复用方式：按 [contract.md](contract.md) 运行 `scripts/build/copy-chrome.mjs`，再调用 `mountSimpleChrome()`；**不要按本文件重新写 HUD**。
> 2026-12-26 重申：**HUD 冻结**。任何 presentation、Adaptive 试点或 demo 都直接用这套共享模块，不得另画测试 HUD；只有 deck 没有对应能力时才不启用可选按钮（例如无 fixed 模式时不显示 `16:9 | Adaptive`），能力存在时原样恢复。极特殊情况允许有记录地微调共享组件，但不得 fork 新 HUD。

## 0. 怎么复用（HUD 简易模式）

```html
<link rel="stylesheet" href="deck-chrome.css">
<script type="module">
  import { mountSimpleChrome } from './simple-chrome.js';
  const { hud, pdf } = mountSimpleChrome({
    slides,
    stage,
    getIndex: () => index,
    goTo: (n) => {},
    getLowPower: () => lp,
    setLowPower: (v) => {},
    exportPdf: true,
    beforePrepare: finishCurrentSlideAnimations,
  });
</script>
```

`mountSimpleChrome()` 返回 `{ hud, pdf }`；底层仍是冻结的 `initDeckHud()` / `initDeckPdfExport()`：
- 页面状态变了调 `hud.update()`；页码变了调 `hud.flashPage()`（键盘/按钮翻页由 HUD 自己调）。
- 动态页数调用 `hud.setTotal(n)`；编辑模式进入调用 `hud.setSuspended(true)` 并在退出时 `setSuspended(false)` + `show()`，保证热区、快捷键和独立 FAB 都不能在编辑态复活。
- 跨模式语言用 `hud.getLanguage()` / `setLanguage(id)` 同步（2026-12-27 起为真实 i18n，见 §7）；编辑顶栏选择后同时更新 HUD 的选中态与文案。
- 模块负责：HUD 构建、键盘、指针触发、HUD 显隐/收起、页码胶囊、光标隐藏、总览、快捷键速查、全屏态、语言 FAB Menu 与可选 PDF 导出。
- 样式全在复制的 `deck-chrome.css` / `deck-pdf-export.css`；frozen package 的具体文件与验收见复制指南。

## 1. 结构与顺序（v0.5.0 冻结）

```
底部 HUD：  ▦ 总览 O   ⛶ 全屏 F  │  ‹ 04 / 17 ›  │  ◐ 低功耗 M  │  ⊘
左上切换：  [ 预览 | ✎ 编辑 ]  （浏览态「✎ 编辑」M3 主色高亮，与编辑态像素锁死；点击任一段含当前激活项均直接切换模式）
右上操作：  [ 桌面 | 移动 ]   [ 导出 PDF ]   [ 🌐 ][ ☀/☾ ][ ? ]   （等距 8px）
```

- 顶部三组与底部 HUD 属于同一 Chrome 组（`H` 键同步显隐）。
- 一级工具按钮 `.fk-top-tools`：
  - `[ 🌐 ]` 打开共享 M3 可搜索分组语言选择器（`locale-picker.js`），15 种 BCP 47 语言（首项 `跟随系统`），仅翻译 chrome、不改 `.slide` 内容。
  - `[ ☀/☾ ]` 单击直接切换深 / 浅主题（默认按 `06:00–18:30` 自动判断，无二级菜单）。
  - `[ ? ]` 打开快捷键速查表。
- 旧版 `.fk-more-wrap` 溢出菜单已在 v0.5.0 移除；CSS 使用逻辑属性（`inset-inline-*` / `margin-inline-*`）支持阿拉伯语完整 RTL。
- 底部 `⊘`（eye-off）独立圆形按钮点击即立刻隐藏整组 Chrome 并保持 suppressed。
- `[16:9 | Adaptive]` 仅在 deck 真有两种桌面渲染模式时传入 `getMode/setMode` 才显示。
- kbd 徽标只给 **O / F / M**；触屏与 `<640px` 隐藏 kbd。

## 2. M3 组件映射

| HUD 元素 | M3 组件 | 备注 |
|---|---|---|
| 编辑 | Filled button | primary 底 + on-primary 字 |
| 总览 / 全屏 / 低功耗 | Icon button（低功耗为 toggle） | `aria-pressed`；选中 secondary-container |
| 16:9 / Adaptive | Segmented button | 选中 secondary-container |
| 导航 | Icon button ×2 + 数字 | tabular-nums |
| 收起 | 独立圆形 button | `.dc-round`，eye-off 图标 |
| 提示 / 速查 | `.dc-toast` / `.dc-sheet` | |
| 状态 | hover 8% / active 12% / focus ring 2px | |

## 3. 颜色：Dynamic color，源自 deck accent

- source color = `--deck-accent` → `--kp-blue` → `#2251FF`。
- `deriveChromeTheme()` 取 accent 的 hue，用固定 tone 阶梯写 `--dc-*`（primary 80% / on-primary 18% / primary-container 32% / secondary-container 27% / surface 7.5% / surface-container 11.5% / container-high 16.5% / on-surface 94% / on-surface-variant 76% / outline-variant 32%）。
- 中性表面固定深色（只染 accent 的 hue）；不跟 slide 的 paper/ink 走。accent 饱和度 < 0.08 → 默认 hue 227。

## 4. HUD 显隐（验收版）

| 事件 | 行为 |
|---|---|
| 指针进底部 **72px** 热区 | 100ms intent 后浮出；2s 无操作收 |
| 指针进右上 **240×92** 角区 | 同上（与预览切换器区域一致） |
| 16:9 模式下指针离开 `stage`（黑边） | 同上（Adaptive 模式不启用） |
| 指针在 HUD 上 / 触到切换器 | 常显；离开后 400ms 收 |
| HUD 相关键（F / M / A / E / ?） | 浮出 2s |
| 翻页键（←→↑↓ / Space / PgUp/PgDn / Home/End）、滚轮 | **不唤出 HUD**；只弹 `04 / 17` 页码胶囊（1.1s，HUD 出现时收起） |
| 点击 slide / 图表 | 不唤出 |
| 焦点进入 HUD（Tab） | 显示；失焦 2s 收 |
| 秒点按钮（鼠标） | 若不是 `:focus-visible` 就 blur → 不让 `:focus-within` 把 HUD 粘住 |
| 总览打开 | HUD 收起 |
| 触屏（hover:none） | 不进入桌面态、无 HUD（与移动端一致） |
| 光标静置 2.5s | `html.cursor-idle` 隐藏光标；移动/显示 HUD 恢复 |

过渡：opacity + translateY(10→0) + scale(.985→1)，220ms `cubic-bezier(.2,0,0,1)`；`prefers-reduced-motion` 关位移。

### 4.1 全屏 = 精简演示态（`html.fk-fullscreen`）

- 进入全屏时弹出 `2.2s` Snackbar（`已进入全屏 · 移至底边或按 Esc 退出`）。
- 移至底边（`y >= vh - 64`）或翻页时允许浮出**精简演示底栏**：隐藏顶部 Chrome 与 `低功耗 / 隐藏` 按钮，仅保留 `[ 总览 O ] [ 退出全屏 F ] │ ‹ 04 / 17 ›`（内向箭头图标 + `aria-pressed="true"`）。
- `M` / `A` → **toast 反馈**；`E` / 左上 `✎ 编辑` 进入编辑工作台并挂起整套简单模式 Chrome；`H` 显隐切换。

### 4.2 收起按钮 & H 键

- 点击 `⊘`：`setHud(false)` + `hudSuppressed = true` → 指针还在触发区里也不会再弹；离开触发区或按 `H` / HUD 键后恢复。
- `H` 键：切换（隐藏 → 显示；显示 → 隐藏），全屏 / 非全屏都可用。
- **Chrome 全局组**：底部 HUD、左上语言 FAB、右上 `桌面 / 移动` 切换器与右上导出 FAB 必须同步显隐。按 `H` 一次全部出现，再按一次全部隐藏；导出面板打开时整组保持；总览打开时整组隐藏。

### 4.3 总览

- 头部：`← 返回 Esc O` / `总览 · N 页 · 点击卡片或 Enter 跳转 · 点击空白退出` / `04 / 17`。
- 退出：返回按钮、点空白、Esc、O。
- 卡片：真实 slide 克隆 + CSS scale；圆角 12、hover 上浮、当前页 primary 描边 + 「当前」；**标签 = slide 的 `data-title`（两行 clamp）**，右侧页码。
- 键盘：←→↑↓ 移动焦点、Enter/Space 跳转；打开时焦点落当前页。

### 4.4 预览切换器（`桌面 | 移动`，仅非飞书环境）

- `自动` 已取消，只保留 `桌面` 与 `移动`；fine pointer 且 `innerWidth ≥ 900` 默认桌面，否则默认移动静态。
- 显式 `?fk-mode=desktop|mobile` 在当前加载中双向覆盖（触屏也可手动切桌面）；boot 读完即 `replaceState` 清掉，不写 localStorage，刷新后回到默认判定。
- 交互模式下切换器随 HUD 组显隐；移动静态模式无 HUD，切换器走右上角 240×92 热区 hover；总览打开时隐藏。
- 点击当前已激活的段（`桌面` 或 `移动`）会直接取反切换到另一模式（`desktop` ↔ `mobile`），无需将指针移到对侧段。

### 4.5 语言选择器（`[ 🌐 ]`）

- 右上角 `.fk-top-tools` 内的一级 `[ 🌐 ]` 图标按钮，与 Chrome 组同步显隐；点击展开共享 M3 可搜索分组语言弹窗（`03-shell/simple/locale-picker.js`），首项为 `跟随系统`（`auto`），下分 **中文 / English / 其他** 共 **15 种 BCP 47 语言**（各语言以本地名称展示）。
- 交互完整：再次点击 / `Esc` / 点外关闭；支持关键字实时搜索（含本地名与英语名，如 `Hong Kong & Macao, China`）；`↑↓/Home/End` 移动焦点；`Enter/Space` 选择；选中态有勾；关闭后焦点回到触发按钮。弹窗打开期间保持 Chrome，阻塞滚轮翻页。
- 选择即切换操作界面语言并调用 `initDeckHud({ onLanguage(id, label, pref) })`；`onLanguage` 可与编辑顶栏同步。**只翻译 chrome，不改 deck 文案**（`.slide` 子树跳过）；词典与校验见 §7。

### 4.6 首帧不跳

- `#fk-stage` 默认 `transition:none` + `html:not(.fk-ready) #fk-stage{visibility:hidden}`；boot 完成 `fit()/apply()` 后双 rAF 加 `fk-ready`。
- 过渡只在 `html.fk-anim`（`setMode()` 时加）里启用 `transform .55s`；**`layout.css` 不得再给 `#fk-stage` 写 transition**（它加载在 feishu.css 之后，曾把门控覆盖回 .44s → 刷新时从左上滑入）。

## 5. 键盘状态机

- 单一 keydown；先过 `isComposing`、可编辑区（input/textarea/select/contenteditable）、`repeat`（切换类）。
- Esc 级联：速查 sheet → blur 可编辑 → 关总览 → 让浏览器退全屏 → 开总览。
- 其它：←→↑↓ / PgUp/PgDn / Space / Shift+Space / Home/End 翻页；F 全屏；O 总览；M 低功耗；A 模式；E 进入复杂编辑；H 显示/隐藏控制条；`?` 速查。进入编辑后由编辑器自己的 keydown 状态机接管，简单模式快捷键失效。

## 6. 状态与边界

- 所有演示与模板 deck 均复用共享 `03-shell/simple/deck-hud.js`、`03-shell/simple/deck-chrome.css` 与 `03-shell/host/deck-host.js`（单一来源）；回归由 `tests/hud-adaptive.test.mjs` 与 `tests/shell-ux.test.mjs` 独立保障。
- Adaptive 仅作用于桌面交互分支（16:9、10:9、4:3）；移动静态版（`#fkm-static`）验收后冻结，不承担重排。详见 [../01-content/delivery.md](../01-content/delivery.md) 与 [editor-spec.md](editor-spec.md)。

## 7. v0.5.0 冻结能力（M3 Expressive 双主题 + 三档宽度 + 15 语言 UI i18n & RTL）

- **浅 / 深双主题（OKLCH）**：默认按本机时间自动切换（`06:00–18:30` 浅色，`18:30–06:00` 深色）；用户可在右上 `.fk-top-tools` 点击一键 `[ ☀/☾ ]` 按钮直接切换（无二级菜单），写入 `data-chrome-theme="light|dark"`；`deck-chrome.css` 采用 M3 Expressive Spatial（弹性位移/圆角）与 Effects（零过冲色/透明度）双轨弹簧曲线。
- **HUD 宽度三档**（按最长语言 EN 文案统一）：`≥900px` 全标签 + `<kbd>`；`640–899px` 去 `kbd` 保留标签；`<640px` icon-only（保留 `aria-label`）。
- **收起优先级**：固定为 `低功耗 → 全屏 → 总览`；`上一页 / 下一页 / 收起(眼睛) / 页码` 永不隐藏。
- **Snackbar 自适应间距**：浏览态 HUD 展开时 `bottom: 88px`（留 `18px` 呼吸）；HUD 隐藏或全屏时 `bottom: 28px`；编辑态 `bottom: 92px`（距 `56px` 工具条 `20px`）。
- **15 语言 UI-only i18n/l10n 与完整阿拉伯语 RTL**：词典真源位于 `03-shell/locales/*.json`（**442** 条 UI 键，`glossary.json` 统一「中国台湾 / 中国香港・澳门」命名，`REVIEW.md` 记录待母语复核词条），经 `npm run build:locales` 编译为 `locale-data.{core,pdf,editor}.js` 三个分包。默认 `跟随系统`（`auto`）按 `navigator.languages` 匹配并监听 `languagechange`，未知/小语种回退 `en-US`；`en-GB → en-US`、`zh-Hans-SG → zh-Hans-CN → en-US`、`zh-Hant-HK → zh-Hant-TW → en-US` 采用差异覆盖。日期/数字/相对时间/列表/复数一律走 `Intl.*`（`formatters.js`），字体按需加载 Google Noto Sans（`font-loader.js`）。`ar` 启用完整 RTL（CSS 逻辑属性 + 镜像 chrome，`.slide` 子树与 `#fk-stage` 保持 `dir="ltr"` 隔离）。仅译 Chrome、永不改 `.slide` 文案；校验命令：`npm run build:locales && npm run check:i18n`。
