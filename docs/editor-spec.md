# HTML PPT 编辑模式（P0–P2）· 2026-12-26

> 目标不是做“网页版 PowerPoint”，而是解决 Agent 不擅长的最后一公里：**拖位置、改宽度、调字号、逐字逐数微调**。换主题、换整页结构、批量改写与重排仍交给 Agent。

## 1. 模式边界

简单模式与编辑模式是两个互斥的 Chrome 状态：

- 进入编辑：调用 `hud.setSuspended(true)`，并给 `<html>` 加 `fk-editing`。底部 HUD、总览热区、左上语言 FAB、右上 `桌面 / 移动` 切换器、导出 FAB 全部隐藏且不再因悬停或快捷键复活。
- 无选区进入编辑时，右侧属性栏默认打开“整套”，而不是“页面”；用户可手动切回“页面”。
- 编辑顶栏按 M3 Top App Bar 重排：`[ 预览 | ✎ 编辑 ] ｜ Deck 标题（含保存状态）→ 撤销 / 重做 │ 历史 / 🌐 语言 / ☀/☾ 主题 / ⋮ │ 导出 PDF / 保存 HTML | ▾`。重置与“另存副本”在 `⋮`；可见 Agent 按钮移除，`applyActions()` 仅保留为程序化 API。点击 `[ 预览 | ✎ 编辑 ]` 中已激活的 `✎ 编辑` 同样直接退回预览模式。
- 左侧页栏 `+ 新增页` 收紧为紧凑胶囊（高 `36px`、圆角 `18px`、无阴影）；所有胶囊按钮（`.de-zoom-chip`、`.de-page-more`、`.de-aids-btn`、`.de-add-page`）在 `:active` / `[aria-expanded="true"]` 期间严格保持胶囊圆角，不再闪方。`.de-root` 显式声明 `color-scheme: dark`（浅色 `[data-chrome-theme="light"] .de-root` 为 `color-scheme: light`），并隐藏全部 `<input type="number">` 原生 `▲▼` spin buttons（字号与 `X/Y/W/H/Z/LH`），避免深色模式下出现白色原生控件。
- 退出编辑：`hud.setSuspended(false)`，恢复原页与简单模式 Chrome；未保存状态不自动丢弃。
- 两种模式共享同一 15 语言 BCP 47 i18n 状态（`03-shell/locales/*.json`，470 键，编译为 `locale-data.{core,pdf,editor}.js`）；支持 `ar` 完整 RTL（CSS 逻辑属性 + 舞台保持 `dir="ltr"` + 实时切换 LTR↔RTL 自动重新居中 `#fk-stage`）。仅译 chrome，不改 `.slide` 内容。
- 进入编辑时先清理 P5 / P6 / P7 的瞬时交互状态，再为左栏生成真实 slide 缩略图；缩略图随文字、样式、媒体、数据、撤销与页面操作刷新。左栏支持拖拽重排、插入线、悬浮缩略图、自动滚动与 `Alt+↑/↓` 键盘替代。页面三点菜单再次点击同一按钮或点击任何菜单外区域都会关闭，且 `aria-expanded` 同步。
- **编辑模式默认打包（2026-12-27 用户定案）**：skill 被调用时默认输出全量版 —— 简易模式 HUD + 编辑模式一起在单 HTML 里。只有用户明确要只读版或平台限制（飞书 / 腾讯文档）时才降级为轻量构建；轻量构建保留 HUD 编辑按钮，点击只提示请 AI 重建带编辑模式的版本。

## 2. 复用结构

共享文件位于 `03-shell/`（设计注册表位于 `02-design/registries/`，通过参数注入）：

- `03-shell/editor/deck-editor.js` / `deck-editor.css`：编辑器内核、M3 工作台、状态、事务与保存。
- `03-shell/simple/deck-hud.js` / `deck-chrome.css`：简单模式 HUD；编辑模式只调用其 `setSuspended / setTotal / getLanguage / setLanguage / hide / show`。
- `03-shell/simple/deck-pdf-export.js` / `page-range.mjs`：编辑后导出，输入为 `{ pageIds, html }`。
- `03-shell/simple/simple-chrome.js`：简单模式统一入口；`mountSimpleChrome({ ..., getHtml })` 可把编辑后的 HTML 交给 PDF。

接入编辑器：

```js
const editor = initDeckEditor({
  slides,
  stage,
  getIndex: () => index,
  goTo: (next) => apply(next),
  fit,
  getBaseHtml: () => baseHtml,
  getStaticFooterHtml: () => window.__FKM_STATIC_FOOT || '',
  rebuildDeck: rebuildDeckFromHtml,       // 结构操作后重建 slides 并重新增强组件
  selectors: EDITOR_SELECTORS,
  dataBridge: { read: getChartData, apply: applyChartData },
  language: currentLanguage,
  getLanguage: () => currentLanguage,
  onLanguage: (id, label) => { currentLanguage = id; hud.setLanguage(id); },
  theme: EDITOR_THEME,
  saveEndpoint: '/api/save/html',
  saveName: 'deck-edited.html',
  deckTitle: 'Deck title',
  onEnter: enterEditing,
  onExit: leaveEditing,
  onPreviewMotion: previewEditingMotion,
  onViewChange: (view) => { editorView = view; },
  onStateChange: (snapshot, pageIndex, dirty) => persistEditorDraft(snapshot, pageIndex, dirty),
  onExportPdf: () => window.__deckPdfExport.open(),
});
```

> 标准接线示例见 [`contract.md`](contract.md) 与 `templates/deck/src/{runtime.mjs,editorConfig.mjs}`；通用内核不得写入任何具体 deck 的类名、文案或页码特判。

## 3. 对象角色

不要在整页扫描所有文字后一律开放拖动。H 验证过的五层角色：

1. **整体块（group）**：可拖动，子内容跟随；Esc 可从文字升级到父块。
2. **自由文本块**：不在 group 内的标题、正文、说明；可拖动、改宽、改字号、直改文字。
3. **块内文本**：可改字与字号，但不独立拖动；位置由父块控制。
4. **仅字号文本**：图表内部数值、标签、图例；只调字号，文字由数据模型控制。
5. **媒体与锁定项**：图片 / 背景 / icon 可替换与调适配；品牌 logo、页码、装饰底图只读。

`editorConfig.js` 只声明选择器，不改页面内容。稳定 ID 由 `p{页码}-{DOM path}` 生成；高风险图表内部元素的复制 / 删除会被拦下并提示改数据模型。

手动分组把 `data-de-logical-group` 写在所选对象上，不包一层新的 DOM。启用对象选择工具后，点击组内任一对象会选中整组；`Alt + 点击` 或双击文字进入组内，Esc 逐层返回。分组、取消分组和组字号缩放走结构事务，避免污染普通 diff。

## 4. 状态、撤销与保存

编辑时浏览器的 runtime DOM 是当前可见真相；保存和结构操作前统一经过 `buildCurrentDoc()`：

1. 解析当前 base HTML 获取文档外壳。
2. 将每张 live slide `cleanDocSlide()`：移除 `contenteditable`、`data-edit-id`、编辑器临时类，保留最终样式、文字、媒体与已经增强的组件 DOM。
3. 用 clean slides 替换 `#fk-track`，得到可落盘的 deck DOM。

不要直接 `outerHTML` 保存整页；HUD、总览、导出面板、编辑器 overlay、动画中间态都会污染产物。

### 普通修改

- `edits` 只保存与 base HTML 相对的对象状态；history 记录 `blockId + before/after`。
- 图表数据与图表内部手工文字是两类 state。数据重绘后必须重新应用同页非数据 state，撤销数据修改时也要先重绘再回放手工 state。
- 脏状态由 `revision !== savedRevision` 判断，不用 `edits.size`；保存、撤销、重做、结构操作与版本恢复都能回到正确状态。
- `Ctrl/⌘+S` 在任何输入框和 `contenteditable` 内都先提交再保存；空数值输入直接恢复旧值，不 clamp 成边界值。

### 刷新与会话

- 刷新语义必须区分“页面生命周期”和“标签页生命周期”：编辑模式刷新保留编辑模式、当前页与未保存草稿；简单模式刷新永远回到第 1 页。
- 用 `sessionStorage` 同步保存 `{ mode, pageIndex }`；用 `IndexedDB` 保存完整 `editor.stateSnapshot()`。不用 URL hash 污染分享产物。
- 关闭标签页后会话失效，下次进入必须回到简单模式第 1 页；保存成功后清理对应草稿。

### 保存与文件版本

- 保存优先调用本地 / 可写服务的 `POST /api/save/html`，原子覆盖当前 HTML；Vercel 等无写接口环境才用 `showSaveFilePicker()`，并记住返回的 file handle，后续保存复用同一 handle 直接覆盖。
- 点击保存后按钮进入加载态：旋转图标 + 阶段文本（`准备字体… → 准备图标… → 打包 HTML… → 写入文件…`），加载期间禁用防重复，至少可见 380ms；保存结束后恢复。
- 保存前等待 `document.fonts.ready`；扫描并下载 deck 中的外链字体 URL（woff / woff2 / ttf / otf / eot），转成 data URI 内联进保存产物；字体方案可通过 `files` 清单声明需下载字体。图标阶段校验当前家族与语义图标是否可解析，并支持宿主传入 `prepareAssets({ kind, doc, settings, prefs, stage })` 完成按需字体 / 图标下载；未能内联的资源不阻断保存，但提示“N 项资源待处理”。
- 每次真实保存自动生成 gzip + Base64 完整快照，嵌入 `<script id="deck-version-history" type="application/json">`；最多保留 12 个版本。换浏览器或移动文件后仍能恢复。
- 版本面板显示 `版本 N · 时间 / 页数 / 大小 / 当前文件`；恢复版本走结构事务，可一步撤销。没有新修改时不会制造重复版本。
- 保存 / PDF 的 clean HTML 必须剥离版本脚本；只有最终写盘前才注入新的 manifest，避免版本递归膨胀。

### 结构操作

页面新增 / 复制 / 上下移 / 删除、块复制 / 删除与版本恢复走 checkpoint：

1. 捕获当前 `{ baseHtml, edits, pageIndex, revision }`。
2. 冻结当前 runtime 为新的 base HTML。
3. 在文档级 DOM 上执行结构变更，重排 `.foot .pg`。
4. 通过 `rebuildDeck()` 重新载入 slides、kit、交互、HUD 总数与缩略图。
5. history 保存 before / after 两个完整快照；普通修改和结构修改共用同一撤销 / 重做栈。

保存单 HTML 时还要重建 `#fkm-static`：页数、`.fkm-num` 与 footer 的 `N pages` 随结构更新。

## 5. 图表 dataBridge

组件只注册自己的结构与校验，不把模型写进编辑器：

```js
dataBridge = {
  read(el) -> { kind, data } | null,
  apply(el, data) -> boolean,
};
```

- `el.dataset.editChart` 标记模型类型，`el.dataset.editData` 保存结构化 JSON。
- `rankedFocus`：行标签、数值；数值必须在 `0..domain`。
- `shareRows`：标题、说明、总数、构成数值与百分比；构成数值数量必须和 segments 一致且非负，变化后重算行总数、总百分比与其他行占比。
- 更新数据前后的图形 / 总计 / aria-label / 比例必须由组件重绘，不能手改 SVG 文本。
- 当前 H sample 已接 P7 / P13 / P14；新增图表时在 deck adapter 或 kit bridge 中注册，不把某页坐标写进 `deck-editor.js`。

## 6. P1 操作

- **媒体**：`img`、封面 `.cover`、icon group；图片与 SVG 内联为 data URI，SVG 必须清除 script / foreignObject / 事件属性。支持 alt、来源、fit 与 position。
- **页面**：新增空白页在当前页后；复制得到独立页；自动更新 `.foot .pg`、HUD、PDF、缩略图与静态页数。至少保留一页。
- **无选区全局属性**：右侧 `页面 / 整套` 两 Tab。页面可改标题、M3 底色弹窗与页面操作；整套可改 Deck 标题、保存文件名、字体方案、配色主题 / 自定义主色、页面切换动效与图标库。PDF 导出沿用 Deck 标题，不再单独设置 PDF 标题。讲稿备注已从 UI 移除，`data-note` 原样保留但不再暴露。
- **编辑辅助常驻右栏**：智能吸附、自动等距、网格步长、基础间距、显示网格 / 安全区固定在右栏 `编辑辅助` 区，不随选中对象隐藏；网格与安全区只作用于编辑器 overlay，状态写入本地编辑器偏好并在刷新后保留。
- **设计规范父级模板**：整套面板在保存文件名之后是设计规范下拉；内置 `Material Design` 默认模板与 `蓝色咨询公司` deck 规范，另可切换 `自定义`。技能未指定 deck 专属默认时，设计规范默认 Material，字体默认 corporate（下拉显示 `IBM Plex Sans / HarmonyOS Sans`）、配色 material、动效 fade、图标 Ant Design；deck adapter 可显式指定本 deck 的默认规范，H 样张因此保持 `蓝色咨询公司`。套用规范会同步 palette preset 的 accent；若当前图标家族与规范不一致，同一事务内替换全部语义图标。`样式与组件` 默认收起，展开后按 `配色主题 → 字体方案 → 图标库 → 页面切换动效` 排列；配色预览展示 6 个核心角色，字体方案下拉直接显示实际字体名（如 `IBM Plex Serif / IBM Plex Sans`），预览覆盖标题/正文/数字栈与开源/免费商用许可信息。改单项时保留基准规范并标记“已自定义”。
- **主题适配边界**：通用编辑器只定义 `theme.apply(doc, previous, next)`；deck adapter 调用共享 `deck-theme-colors.js`，统一迁移 hex / rgb / rgba / alpha、CSS 规则与变量、SVG fill / stroke / stop-color、生成图表 DOM 和 `data-edit-data`。先做核心语义色显式映射，再迁移同品牌色相范围的其余颜色；状态色（成功/风险/警告）保持不动。只替换 8 个 hex 是已知漏洞，会导致图表、图标、封面和渐变残留旧主题蓝。换字体、连续换主题、改图表数据、保存重开后都必须保持新主题。
- **图标库与动效**：字体、配色、图标库、切换动效都从配置注册表填充 `<select>`。图标库是家族级全局替换：预载 Ant Design（默认）/ IconPark / TDesign 的精简语义子集，Lucide / Phosphor / Iconoir 按需且未缓存时明确提示；不提供搜索、图标网格或单个插入。页面使用语义名 `data-icon-name`，换家族时只改全局映射，不在一个 deck 混用多个家族。
- **多选**：`Shift + 单击` 从文字命中向上取最近的 movable block；支持对齐、等距、置顶 / 置底。不要允许对嵌套子块与父块同时做对齐全产生错位。
- **精确属性**：X / Y / 宽 / 字号 / Z / 行高 / 文本对齐；宽与字号分离，高度按内容自适应并持续检查越界。
- **通用对象兜底发现**：选择器白名单漏掉的可见绝对定位文本节点也自动成为编辑对象，避免新页面元素完全不可选；P08 的独立文本面板是基准用例。对象选择必须由缩放条箭头工具启用；未启用时点击画布对象不得选中。
- **整体块自由缩放**：容器块默认支持四边 / 四角 W/H 缩放，不再只支持移动；字号缩放面板的“联动宽高”可在文字缩放时同步调整容器宽高。P02 右侧 facts rail 是基准用例。
- **相似对象**：属性栏显示同类对象数量，并可用“选择同类”一次选中同页同角色对象（如 P15 六个图标）；图标也支持直接 W/H 缩放，多选后统一调整。
- **实时缩放与拖动数值**：字号缩放采用 M3 滑杆 + `−/+` 步进（50–200%），拖动时实时预览，松手只形成一次撤销且不丢选区；X / Y / W / 字号 / Z / 行高输入框支持左右拖动 scrub（Shift 加速、Alt 精细），单击仍可正常键入。
- **智能吸附与等距**：优先级为边缘 / 中心对齐 → 等距 → 页边距 / 网格；拖动时显示间距线、数值徽标。同父容器、同角色的相邻序列可在落点后自动等距重排；空间不足或关系不明确时只保留吸附。`Alt/Option` 关闭吸附。
- **撤销**：一次多选对齐、一次媒体替换、一次页面拖拽排序、一次自动等距重排、一次程序化批量修改都只占一个撤销步骤。

## 6.1 选择、键盘与缩放

- **对象选择工具（默认开启）**：进入编辑模式时 `Selection tool (V)` 默认 ON，可直接单击选择、拖拽移动、手柄缩放与空白框选。点击缩放条箭头或按 `V` 可切换关闭/开启；关闭时仅保留缩放、平移与右栏操作。工具启用时再次点击已选中的单个对象或点击页内外空白只清空选择，工具保持启用。
- `V` 可切换对象选择工具；重新打开编辑器时始终回到关闭。`Delete / Backspace` 删除选中对象并可一步撤销；拖动中按住 `Shift` 锁定单轴、`Ctrl/⌘` 进入 0.25× 精细拖动、`Alt` 关闭吸附。
- Esc 优先级固定为：关弹层/菜单 → 提交文字 → 折叠多选 → 返回父级块 → 清空选择 → 退出对象选择工具 → 关闭编辑器。
- 文字编辑和表单聚焦时方向键保持原生行为。有选中对象时方向键微调位置（1 / 10 / 0.5px），不切页；无选中时方向键切页；Alt + 方向键始终切页。PageUp/PageDown/Home/End 也保留。
- 缩放条提供 25–400%、Fit、1:1，支持 Ctrl/⌘+滚轮与 Ctrl/⌘ +/−/0；平移支持双指/滚轮、右键或中键拖动、空格拖动。缩放与平移只改变 view transform，不改对象存储坐标，吸附阈值按屏幕尺度换算。
- 单对象和多选包络框都可拖动与角点缩放；手动分组后组内对象批量移动/缩放，组字号通过“字号缩放”事务调整。
- **弹出层 / 焦点 / 标签页**：溢出菜单、语言菜单、页面三点菜单与版本侧栏互斥，任意两者不会同时打开；点击画布、顶栏其他动作或按 Esc 都会关闭，菜单支持 ↑/↓/Home/End，关闭后把焦点还给触发按钮。页面菜单在首页禁用上移、末页禁用下移、单页禁用删除。色彩 / 快捷键弹窗把 Tab 限制在弹窗内并返回触发焦点；页面 / 整套 Tab 支持 ←/→/Home/End。右栏在页面设置与对象属性间切换时分别保留滚动位置。

## 6.2 动效预览

- 不做全屏预览。进入编辑模式后，左侧切页会在当前画布自动重播该页动效；顶栏“预览动效”按钮只是重播当前页。
- 播放期间编辑器顶栏、侧栏、缩略图和画布位置不变；只有属性小面板等面板可以保持打开。切换页面会取消上一次动画并开始新的动画。
- 页面切换动效来自全局注册表（`slide` / `fade` / `none`），并遵守低功耗与 `prefers-reduced-motion`。

## 7. P2 程序化 action API 与版本

- 用户确认不需要可见 Agent 按钮；编辑 UI 不再出现 Agent 入口、指令框或说明文案。
- `applyActions(actions, label, blockId?)` 仍作为外部自动化 / 脚本 API；支持 `move / fontSize / width / text / data / z / lineHeight`，与 UI 共用校验、事务、撤销与锁定边界。
- 版本分两层：本次会话快照 + 文件内自动保存版本。自动版本随每次保存写入 HTML，可恢复并撤销；会话快照只在当前编辑器生命周期内。

## 8. 平台边界

- 编辑功能只在本地、Codex、Vercel 等可运行完整 JS 且可写文件的环境提供。
- 飞书 / 腾讯文档内为只读；只读产物通过 `export-guard.js` 与 build define 排除 editor bundle 及 `locale-data.pdf.js`，并启用 `charset: 'utf8'` 与 `#fk-track` 从 `#fkm-static` 懒挂载。标准闸门：飞书 `html5-block` 只读版 `≤450KB`，本地可编辑版 `≤860KB`；不要把编辑版上传到飞书。
- 移动端继续静态纵向阅读，不提供 HUD 或编辑入口；保存后的单 HTML 同时重建桌面编辑版与移动静态版。

## 9. 验收清单

至少覆盖：

1. 新开编辑器为“已保存”；空数值输入不毁样式；文字编辑中 `⌘S` 能保存。
2. 图表手工文字 + 数据重绘后的双重撤销正确。
3. P17 密集表、P6 名称、P4 表格单元与封面 / P15 媒体可进入对应编辑角色。
4. 页面复制 / 新增 / 移动 / 删除后：DOM、左栏页数、缩略图、HUD 总数、PDF 总数与静态页数一致。
5. 多选对齐 / 分布 / 层级、块复制 / 删除与媒体替换均可一步撤销。
6. 程序化 action API 与多动作批量修改一步撤销；UI 中不存在 Agent 按钮。
7. 保存 → 重开 → 桌面与移动静态一致 → PDF 内容一致。
8. 编辑中悬停底部 / 右上热区及按 `H/O/F` 不出现简单模式 Chrome；退出后 HUD 与共享语言选择恢复。
9. 不含编辑器的轻量 / 飞书只读 build 中不存在 `deck-editor.*`；点击编辑入口提示“请让 AI 重新构建带编辑模式的版本”，而不是静默失败。
10. 保存按钮原地更新当前 HTML 并生成 `版本 N`；再次保存生成 `版本 N+1`；恢复旧版可撤销；重开后版本、主题、字体、页面元数据与 icon 均保留。
11. 页面拖拽排序与智能等距都只形成一个撤销事务；页面三点菜单点击自身或菜单外都会关闭；显示网格 / 安全区在选中对象时仍可操作，且只存在于编辑器 overlay，不进入分享 HTML。
12. 未启用对象选择工具时点击对象不选中；启用后单击可选择并拖拽/缩放；再次点击工具 icon 关闭并清空选择，再次点击可重新启用；工具启用时点击已选对象或页内外空白均取消选择；Shift/⌘ 增减选择、框选、分组、方向键微调/翻页与 `?` 快捷键速查均可用。
13. 切页与预览按钮都在编辑画布内播放动效，编辑器壳保持原位，不进入全屏。
14. 编辑模式刷新保留第 4 页未保存草稿；简单模式刷新回第 1 页；关闭标签页后下次回简单模式。
15. 不含编辑器的轻量构建保留编辑按钮，并明确提示让 AI 重新构建编辑版；完整构建只包含 `deck-editor.*` 时需要它。
16. 字号缩放滑杆连续预览、松手一次撤销且选区不丢；X / Y / W / 字号字段左右拖动实时生效；整套面板只保留 Deck 标题与保存文件名，PDF 导出沿用 Deck 标题。
17. 保存按钮显示 spinner 与 `准备字体… / 准备图标… / 打包 HTML… / 写入文件…` 阶段，完成后恢复；外链字体 URL 保存时被下载并内联为 data URI；图标家族与语义图标解析失败时给待处理提示。
18. `V` 切换选择工具；`Delete/Backspace` 删除并撤销；Shift 锁轴、Ctrl/⌘ 精细拖动生效；语言 / 溢出 / 页面 / 版本弹层互斥、外点或 Esc 关闭、键盘可导航；Tab 弹窗焦点不逃逸；页面 / 整套 Tab 可用方向键切换；切换设计规范会同步 accent 与不匹配的图标家族。

## 11. v0.5.0 · 操作界面终版（M3 Expressive / 15 语言 UI i18n / 完整 RTL / 解耦）

### 顶栏
- 结构固定为：`[ 预览 | ✎ 编辑 ] ｜ [ Deck 标题 + 状态行 ] → [ 撤销 ][ 重做 ] │ [ 历史 ][ 🌐 ][ ☀/☾ ][ ⋮ ] │ [ 导出 PDF ][ 保存 HTML | ▾ ]`，高 `64px`，控件 `40px` / 命中 `48px`。
- 状态行 = `● 已保存 / 未保存`（状态点 + 文本，`aria-live="polite"`；未保存用 amber，不用 error 红）。
- `[ 🌐 ]` 打开共享 M3 可搜索分组 15 语言弹窗；`[ ☀/☾ ]` 一键切换浅/深主题；快捷键速查 / 重置 / 另存收进 `⋮` 溢出菜单。
- `≥1280` 全标签；`1024–1279` 导出 PDF 自动 icon-only（`@media (max-width:1279px)`）。
- 预览动效位于**底部工具条** icon-only；所有 icon 按钮带 `data-tip` tooltip（320ms 延迟、focus-visible 即显、上下自动翻转）。

### 最小窗口
- `1024×640` 是操作界面的最小可用尺寸（视口低于 `960×600` 自动退回浏览态）；`1024×640` 下固定 `190 / 1fr / 270` 三栏，页面滚动时重算 `fit()`，stage 跟随 slot。

### 右侧属性栏
- 未选中：`页面 / 整套` tabs；整套顺序 基础 → 设计规范 → 样式与组件（折叠）→ 编辑辅助（折叠，默认展开并在标题行显示「已开启：吸附 · 等距」摘要）。
- 选中：对象上下文头（返回 icon + 对象名/类型）→ 位置尺寸 → 文字 → 缩放 → 高级（折叠：Z / LH / 图片图标 / 图表数据）→ 操作条（编辑文字 / 复制 / 删除 / 父级 / 重置 / 取消选择）。
- 8 个原生 `<select>` 换成轻量 M3 listbox：原生 select 保留为值真相源（`value` + `change`），触发按钮 + `position:fixed` popover（空间不足自动上翻）、键盘 `↑↓ Home End Enter Esc`、点外关闭。
- Switch 按 M3：轨道 `52×32`、`2px` outline、handle `24 → 28`、行高 `56`（≥48dp 命中）。

### 左侧页栏与底部工具条
- 左侧 `+ 新增页`（`.de-page-tools .de-add-page`）收紧为紧凑胶囊：高 `36px`、`border-radius: 18px`、无阴影、`15×15` 图标。
- 底部工具条：`[ 选择工具 / 平移分段胶囊 ] │ [ − ] [ 88% ▾ ] [ + ] │ [ 网格与吸附 ⊞ ] [ 预览动效 ▷ ]`，高 `56px`，全圆角悬浮胶囊。
- **Zoom Menu Chip**（`.de-zoom-chip`）：保持全圆角胶囊（点击/展开态不变方，仅 `secondary-container` 吨位变色 + 箭头 `180°` 旋转 + 按下 `scale(.97)`）；单击在上方 `8px` 弹出预设菜单（适合画布 `⌘0`、实际大小 `1:1 ⌘1`、`50%/75%/125%/150%/200%`），双击重置适合画布；菜单打开时自动收起活动 Toast / Tooltip。
- **按钮圆角纪律**：`.de-zoom-chip`、`.de-page-more`、`.de-aids-btn`、`.de-add-page` 及所有带形变过渡的按钮在 `:active` / `[aria-expanded="true"]` 期间严格保持胶囊圆角（实测 `mousedown` 与松开全过程无闪方）。
- **独立主按钮 vs 拆分按钮**：弹窗等独立主按钮使用 `.de-primary`（对称 `border-radius: 20px`）；顶栏 `保存 HTML | ▾` 非对称切角严格限定在 `.de-split-save .de-save` 与 `.de-split-save .de-save-caret` 内。
- **选择工具默认开启**：进入编辑模式时 `Selection tool (V)` 默认 ON，可直接单击/框选画布对象。
- **小窗口自动退回**：视口低于 `960×600` 时自动退出编辑模式并回到浏览态，避免工作台不可用。

### 文案减法与精简
- 左侧缩略图卡：无障碍全幅 `16:9` 缩略图 + `[02]` 编号 / 2 行标题 / 行内幽灵 `⋮`；移除 `拖动缩略图排序` 与遮挡缩略图的黑色浮标。
- 顶栏标题旁只保留 `● 已保存 / 未保存`（去掉重复的 `编辑模式`）；选区页码移至右栏头部与左侧页数对齐；移除冗余说明长段，改为条件徽标（如 `已自定义`）。

### i18n & RTL（15 种 BCP 47 UI 语言）
- 字典真源：`03-shell/locales/<tag>.json`（**442** 条 UI 键，`glossary.json` 集中管理核心术语与「中国台湾 / 中国香港・澳门」命名，`REVIEW.md` 记录待母语复核词条），由 `scripts/build/compile-locales.mjs`（`npm run build:locales`）编译为 3 个分包：`locale-data.core.js`（浏览 HUD）、`locale-data.pdf.js`（导出面板，飞书只读排除）、`locale-data.editor.js`（编辑工作台）。
- 回退链：`en-GB → en-US`、`zh-Hans-SG → zh-Hans-CN → en-US`、`zh-Hant-HK → zh-Hant-TW → en-US`、其余语言 → `en-US`；3 个子地区字典采用 `"diffOnly": true` 差异覆盖。
- 格式化与字体：`formatters.js` 全量使用 `Intl.*`（日期/数字/相对时间/列表/复数，支持俄语 4 分支与阿语 6 分支）；`font-loader.js` 按语言按需加载 Google Noto Sans 与系统兜底（禁用 `Inter / Roboto / Arial / Helvetica`）。
- 完整阿拉伯语 RTL：CSS 全部使用逻辑属性（`inset-inline-*` / `margin-inline-*` / `padding-inline-*`），`#fk-viewport / #fk-stage / #fk-track` 保持 `dir="ltr"` 隔离，实时切换 LTR↔RTL 时 `paintEditorLanguage()` 触发 `options.fit()` 立即重新居中画布。
- 仅译 chrome，`.slide` 子树永不翻译；`deck-editor.js` 的初始化与 `setLanguage()` 统一经 `normalizeLocaleTag()` 接受全部 15 个 BCP 47 标签。
- 校验：`npm run build:locales && npm run check:i18n`（15 语言 × 442 键，0 缺失、0 未使用、占位符与复数分支对齐、编译包新鲜度校验）。

### 解耦
- 共享内核不写死任何 deck 类名：`selectors.labels`（支持 `labelKey` 随语言动态翻译）、`selectors.pageTitle`、`selectors.icons`、`selectors.pageNumber`、`selectors.slideRoot` 全部由 adapter 提供；`export-guard.js` 零依赖隔离平台检测；`pdfExportFactory` 由全量构建按需注入。
- `fixture-deck.html` 与 `tests/{shell-ux,i18n-locales}.test.mjs` 验证 HUD + 编辑 + 15 语言 + 保存只依赖共享包与 adapter selectors。

### 体积与平台
- 只读构建通过 `export-guard.js` 与 `readOnlyExportCss()` 剔除 PDF 导出面板与 `locale-data.pdf.js`，并启用 `esbuild charset: 'utf8'` 与 `#fk-track` 从 `#fkm-static` 懒挂载；飞书 `html5-block` 闸门 `≤450KB`（含全部 15 语言离线切换）。
- 编辑版仅本地 / Vercel 使用，不上传飞书（本地闸门 `≤860KB`）。
- 本地预览服务由 `scripts/export/serve-pdf-export.mjs` 或脚手架 `scripts/serve.mjs` 提供（支持 `--https`、`/api/save/html` 与 `/api/export/pdf`）。

## 12. 当前限制

- 结构化 `dataBridge` 目前覆盖已注册的 kit 图表组件；未注册 `dataBridge` 的图表图形数值不能任意重算，仅支持文字 / 字号调整。不要伪装成全量任意图表数据编辑。
- 语言包仅覆盖 Part 3 操作界面（chrome 与编辑器），暂不做 PPT 正文多语言；15 种语言 0 缺键，但阿语、日语敬语、新加坡及港澳用语、地区命名仍待母语者复核（见 `03-shell/locales/REVIEW.md`）。
- 演讲者备注区、下页预览与计时器已按规划延后至 V2/V3；PPTX / Keynote 导出未实现，当前只保存单 HTML 与矢量 / 文字型 PDF。
- 完整资源缓存、许可证面板、待下载队列与 AI 处理仍属 V2/V3；保存时的 `prepareAssets` 只是按需下载钩子，不等于完整资源工作流。
- 组件若把交互中间态写进 DOM 或脱离 `rebuildDeck()` 生命周期，结构操作后可能失去绑定；新增 deck 必须提供结构重建回调并做保存重开测试。
