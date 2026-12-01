# dsh-model_group 实现细节

本文说明插件的数据来源、槽位选择、切换流程、布局修复方式与已知边界，供后续维护或二次开发参考。

## 1. 形态

一个 DSH web bundle 插件，包名 / 命名空间 / 目录统一为 `dsh-model_group`：

| 半区 | 文件 | 职责 |
| --- | --- | --- |
| 宿主半 | `index.js` | 仅导出 `apply()`，不做装配。模型目录与切换全部由客户端侧官方服务完成，不需要自建 HTTP 路由 |
| 客户端半 | `client.js` | 菜单行、抽屉、两层视图、切换逻辑、样式、文案 |
| 装配 | `cordis.patch.yml` | `- insert: [{ id: model_group, name: dsh-model_group }]` |
| 元信息 | `package.json` → `dsh.bundle` / `dsh.client` | `platform: web`、`immediately: true` |

> 与 v1（`dsh-model-source-picker`）的关键差别：v1 由宿主注册 `/model-source-picker/catalog` 路由、客户端 `fetch` 拿 `llm.listProviders()/listModels()` 的快照。v2 改用客户端就能拿到的**每会话模型目录**，少一次网络往返，而且列出的内容与官方选择器完全同源，天然不会出现「插件说能切、宿主切不了」的偏差。

## 2. 数据来源（为什么不会虚构模型）

```ts
ctx.modelDirectories.directoryFor(sessionId)   // → ModelDirectory
  .store                                       // → ObservableSnapshot<ModelDirectoryState>
  .load()                                      // → Promise<ModelDirectoryState>（首次必须调用）
  .select({ provider, model })                 // → Promise<RemoteResult<void>>
```

`ModelDirectoryState` 的关键字段：

| 字段 | 说明 |
| --- | --- |
| `groups: ModelProviderGroup[]` | `{ id, name, models: ModelCatalogModel[] }`，**每项就是一个接入来源** |
| `current: ModelSelection \| null` | `{ provider, model, reasoningEffort? }`，当前会话真实选中的模型 |
| `failures: ModelCatalogFailure[]` | `{ id, name, message }`，读取失败的来源 |
| `status` | `'idle' \| 'loading' \| 'ready' \| 'selecting' \| 'error'` |
| `error` | 上一次 `load`/`select` 的错误文本 |

这是官方 `conversation.input.model` 这一席正在用的同一个目录对象（内部走 `session.models` / `session.selectModel`），所以：

- 插件内**没有任何硬编码的 provider / model 表**，来源与模型都是运行时枚举出来的；
- 目录只返回可路由的 provider，因此不存在「猜模型归属哪个来源」的问题 —— 归属就是 `group.id`；
- 读不出来的来源以 `failures` 单独列出（名称 + 原因），不会被静默丢弃，也不会被并进别的来源。

> 若某个模型既不在任何 group 里、也不在任何 failure 里，它在这个宿主上就是不可选的，插件不会凭空补进去。

## 3. 槽位

| 槽位 | 注册 | 作用 |
| --- | --- | --- |
| `conversation.input.model.options` | `id: 'model-group'`，`order: 10` | 官方模型菜单（点模型名或 `/model` 弹出）里追加一行「模型来源 · 当前模型」 |
| `shell.overlay` | `id: 'model-group-drawer'`，`order: 950` | 右侧抽屉的宿主层 |

选择理由：

- **不替换** `conversation.input.model`（`replaceRisk: shadows-shipped-ui`）。官方那一席负责模型名、搜索、推理档位，本插件只在它的**子槽** `.options` 追加一行，官方功能完全不受影响。
- `.options` 的 `replaceRisk` 为 `none`，且 id 用自己的 `model-group` 只会「新增一格」，不会顶掉官方的 `agent-team`。
- 抽屉放 `shell.overlay` 而不是菜单内部：官方菜单是 `createPortal(..., document.body)` 的浮层，在里面再嵌一个全屏抽屉会被裁剪并且点击会穿透；`shell.overlay` 是框架级浮层，正适合承载这种右侧面板。
- `.options` 行由官方 `renderSlot()` 渲染，会拿到 `locked` / `dismiss()` / `reportFailure(message)` 三个 owner props。点击时**先 `dismiss()` 再开抽屉**：官方菜单层 `z-index` 高于 `shell.overlay`，不先关菜单的话抽屉会被菜单盖住；`locked`（切换进行中）时按钮禁用，避免重复点击。

`shell.overlay` 容器本身是 `pointer-events: none`（点透），所以 `.dmgr-root` 显式写了 `pointer-events: auto`。

## 4. 交互流程

```
点模型名 / 输入 /model
        └─ 官方菜单
             └─ [模型来源 · DeepSeek（官方）· DeepSeek-V4.1]
                  点击 → dismiss()（官方关闭菜单并把焦点还给触发按钮）
                         → openFor(sessionId)
                          ├─ modelDirectories.directoryFor(sessionId)
                          ├─ 打开抽屉（第一层：来源列表）
                          └─ directory.load()

抽屉第一层（SourcesView）
        └─ 点某个来源（有模型时）
             └─ 第二层（ModelsView）：该来源下的模型列表 + 搜索框（> 6 个时出现）
                  └─ 点某个模型 → directory.select({ provider, model })
                         ├─ ok      → 写入 localStorage → 关闭抽屉（无二次确认）
                         └─ !ok    → 抽屉不关，顶部红色横幅显示 `错误码: 信息`
```

- 切换时**不传 `reasoningEffort`**：`ModelDirectory.select()` 会在缺省时自动补该模型的 `defaultEffort`，避免和官方推理档位控件互相覆盖。
- 会话级作用域：`select()` 影响的是当前会话的模型选择，不写 `agentDefaultModel`（全局默认不变）。
- 子代理会话（`sessions.subagentAddress(sessionId) !== undefined`）不渲染这一行，与官方行为一致。
- `localStorage['dsh-model_group:selection']` 只记录「最后一次通过本插件选中的模型」，用于抽屉在目录尚未加载完时显示已知文案；权威状态始终是 `state.current`。

## 5. 修复「交互按键重合」

### 现象与根因

Windows 下宿主用自绘标题栏（`titleBarStyle: 'hidden'`），窗口按钮（— / ⧉ / ✕）浮在页面最上层。v1 抽屉用：

```css
.dmsp-root { position: fixed; inset: 0; }   /* 从视口 y=0 起铺满整高 */
```

于是抽屉面板盖到了标题栏区域，窗口按钮就浮在抽屉头部的刷新/关闭按钮上，两者位置重合、都点不准。

宿主自己处理窗口按钮避让的方式（app.asar 的 `AppFrame.module.css`）：

```css
html[data-windows-titlebar] {
  --dsh-frame-top-clearance: var(--dsh-windows-titlebar-height);
  --dsh-frame-chrome-top:    var(--dsh-windows-titlebar-height);
}
html[data-platform=darwin]                     { --dsh-frame-top-clearance: 48px;  }
html[data-fullscreen][data-windows-titlebar]   { --dsh-frame-chrome-top: 0px;     }
.overlayLayer { position: absolute; inset: 0; pointer-events: none; z-index: 20; }
```

### v2 的改法

```css
.dmgr-root {
  position: fixed;
  top: var(--dsh-frame-chrome-top, var(--dsh-frame-top-clearance, 0px));
  right: 0; bottom: 0; left: 0;
  z-index: 40;
  pointer-events: auto;
}
.dmgr-panel { height: 100%; }   /* 在已让位的容器内铺满 */
```

- 用 `--dsh-frame-chrome-top` 而不是 `--dsh-windows-titlebar-height`：前者在**全屏时会被宿主置 0**，后者不会，全屏下会平白空出一条。
- 加 `var(--dsh-frame-top-clearance, 0px)` 作为次选、`0px` 作为兜底：macOS 与不支持标题栏变量的环境同样安全。
- 结果：抽屉永远从内容区顶部开始，窗口按钮区不再被任何插件元素覆盖。

## 6. 文案与样式

- 所有可见文字走 `ctx.locale.register('dsh-model_group', { zh, en })`，组件内用 `t(key, params)`；locale 不可用时回落到内置中文词典，不会出现裸 key。
- 样式通过 `<style data-plugin-css="dsh-model_group/styles.css">` 注入 head（与 dsh-mnemon 等既有插件一致），类名统一 `.dmgr-*` 前缀避让。
- 颜色全部用主题 token（`--dsw-alias-bg-layer-1`、`--dsw-alias-border-l1`、`--dsw-alias-label-primary`、`--dsw-alias-state-error-primary` …），跟随明暗主题，不写死颜色。
- 不 `require` 客户端 primitives 包，图标全部内联 SVG。

## 7. 边界情况

| 情况 | 当前表现 |
| --- | --- |
| 只有一个接入来源 | 第一层照常显示这 1 行（含模型数），点进去看模型。保留多来源时的同一套心智模型，不自动跳过 |
| 一个来源都没有 | 第一层显示「没有发现任何可用的接入来源」，脚注显示 `0 个来源 · 0 个模型` |
| 某个来源读取失败 | 第一层下方「以下来源读取失败」区块列出名称与原因，不可点击，不会混进正常来源 |
| 来源下暂时没有模型 | 该行置灰、不可点（模型数显示 0） |
| 目录还在加载 | 抽屉显示「正在读取模型目录…」；顶部刷新按钮可手动重试 |
| 子代理会话 | 不渲染菜单行 |
| 切换失败 | 抽屉保持打开，顶部红色横幅显示 `错误码: 信息`，可重试 |
| 隐私模式禁写 localStorage | 切换照常生效，仅「上次选择」的留痕丢失 |

## 8. 已知限制

- 抽屉内的目录是**打开那一刻的快照**，宿主侧目录变化（例如接入源掉线）需点顶部刷新按钮重新拉取。
- 不提供「设为全局默认模型」——按需求只做当前会话切换；如需该能力可另接 `agentDefaultModel`。
- 选中模型后对**正在生成的回合**不生效，宿主只为下一次请求记录选择。
- 官方菜单本身的样式类名是哈希化的（`vcssFG_*` 等），本插件没有复用它们，只对齐了行高/字号等尺寸，因此菜单行在极少数主题下可能与相邻官方行有 1px 级差异。
