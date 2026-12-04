# dsh-model_group

按「接入来源」分组浏览模型，**选中即切换当前会话**，入口已并入官方模型选择菜单（不再单独占用输入框工具行的按钮位）。

## 它解决什么

| 需求 | 做法 |
| --- | --- |
| 选中即切换 | 点击模型后直接调用宿主 `ModelDirectory.select()`，成功即生效并关闭抽屉，无二次确认 |
| 按键重合 | 抽屉根节点从 `--dsh-frame-chrome-top` 下沿开始铺，不再覆盖 Windows 自绘标题栏的最小化/最大化/关闭按钮 |
| 取消独立「模型来源」按钮 | 删除 `conversation.input.right` 上的按钮，改为 `conversation.input.model.options` 菜单里的一行 |
| 命名 | 包名 / 命名空间 / 目录统一为 `dsh-model_group` |

## 环境要求

| 项 | 要求 | 原因 |
| --- | --- | --- |
| DSH | **`>=0.2.2-0`**（`engines.dsh`） | 本插件挂在 `conversation.input.model.options` 子槽，该槽 **0.2.2 才引入**；0.2.1 及更早的模型选择器只渲染 `.label`，装了也不会有入口。 |
| Node | `>=22` | 与 DSH 桌面端自带运行时一致。 |

插件管理器在 `engines` 不满足时是**硬拒安装**（返回 `incompatible-version`），不会静默降级。

## 用法

1. 点输入框下方模型名（或 `/model`）打开官方模型菜单。
2. 菜单里找「模型来源 · 当前模型」这一行，点它。
3. 抽屉从右侧展开：第一层只列接入来源（含每个来源的模型数量），点某个来源进第二层。
4. 第二层点任意模型 —— 会话立即切到该模型，抽屉自动关闭。

第一层不做任何模型罗列；第二层超过 6 个模型时出现搜索框。

## 安装

### 方式一：从 npm 安装（2.0.0）

npm 上当前发布的是 **2.0.0**，在终端执行（把 `desktop` 换成你实际使用的 profile 名）：

```bash
dsh plugin --profile desktop add dsh-model_group
```

这条命令会转发给 profile 目录下的 pnpm；DSH 官方目录收录的就是这个 npm 包（`source: npm`）。

2.0.1 尚未发布到 npm（新增的 `icon.png`、`README.en.md`、`scripts/check.mjs` 只在仓库里），要装 2.0.1 请用 **方式三**。

### 方式二：通过插件市场索引（自建索引源）

在 DSH 中打开左侧 **插件**，在 **实验性插件** 下启用 **自定义插件索引**，进入 **发现** 标签页，添加索引源：

```text
https://raw.githubusercontent.com/GOUZI-6/dsh-model-group/main/market-index.json
```

然后在 **发现** 列表里找到 **模型来源（dsh-model_group）**，一键安装。

### 方式三：从 GitHub 直接安装

在能运行 `plugin_manager` 的会话里：

```json
{ "action": "install_bundle", "target": "git+https://github.com/GOUZI-6/dsh-model-group.git" }
```

安装会把仓库固定到具体 commit，升级用同一命令重新执行即可。

### 方式四：本地目录安装（开发者）

克隆或复制本仓库后，把本地路径传给 `plugin_manager`：

```json
{ "action": "install_bundle", "target": "<本地目录路径>" }
```

升级后需要让页面重新加载一次（官方 bundle 走 `dsh.client`，重载后生效）。

卸载：

```json
{ "action": "remove_bundle", "target": "dsh-model_group" }
```

## 数据来源（为什么不会有虚构模型）

抽屉里的「来源 → 模型」**全部来自宿主每会话的模型目录**：
`ctx.modelDirectories.directoryFor(sessionId).store` → `ModelDirectoryState.groups`（`ModelProviderGroup[]`）。

这份目录就是官方模型选择器正在用的那一份（内部走 `session.models`），因此：

- 插件内没有任何硬编码模型表；
- 列出的每一条都是宿主当下真正可以切换到的东西；
- 目录本身只返回可路由的 provider，所以不存在「猜归属」的问题；
- 读取失败的来源会以 `state.failures` 单独列出（名称 + 错误原因），不会静默丢弃、也不会并到别的来源里。

详见 [docs/DETAIL.md](docs/DETAIL.md)；本机某次真实采集的分类结果见 [docs/CLASSIFICATION.md](docs/CLASSIFICATION.md)（**v1 时期的历史快照**，v2 的实时结果以抽屉里「刷新列表」为准）。

## 设计取舍

- **只做切换，不改全局默认**：`select()` 影响的是当前会话的模型选择，不写 `agentDefaultModel`。
- **不改官方那一席**：`conversation.input.model` 仍由官方组件渲染，本插件只在它的 `.options` 子槽里追加一行，所以官方模型列表/搜索/推理档位全部保持原样。
- **选中即切换，不做二次确认**：符合需求；失败时抽屉不关闭，顶部显示 `错误码: 信息`。
- **不传 `reasoningEffort`**：宿主会自动补该模型的默认推理档位，避免与官方档位滑块打架。
- **抽屉挂 `shell.overlay`**：官方菜单是 portal 浮层，在菜单内嵌抽屉会被裁剪；因此菜单行只负责「打开」，抽屉由 root 级浮层承载。

## 文件

| 文件 | 作用 |
| --- | --- |
| `index.js` | 宿主半入口（v2 无宿主侧装配，仅为 bundle 约定保留） |
| `client.js` | 全部 UI 与交互：菜单行、抽屉、两层视图、切换逻辑、样式 |
| `cordis.patch.yml` | 把 bundle 插入 profile 的 patch |
| `locale/zh.json`、`locale/en.json` | 插件描述（设置 → 插件里的元信息） |
| `icon.svg` | 插件图标（宿主 bundle 规范允许 SVG） |
| `icon.png` | 512×512 位图图标（社区收录规则只收 png/jpg/jpeg/webp） |
| `docs/DETAIL.md` | 实现细节、API 依据、边界 |
| `docs/CLASSIFICATION.md` | v1 时期真实采集的「来源 → 模型」分类清单（历史快照） |
| `scripts/push-via-api.mjs` | 维护者工具：经 GitHub Contents API 推送提交（本机 git 直连不可用时的替代方案） |
| `.github/workflows/ci.yml` | CI：校验索引格式、版本一致性与文件完整性（**目前只在本地**，推送到 GitHub 需要 token 具备 `workflow` scope，现有 token 没有） |

## 维护者：发布新版本

1. 改动代码后把 `package.json` 的 `version` 升一级，本地提交。
2. 取该提交的 SHA（`git rev-parse HEAD`），更新 `market-index.json`：
   - `versions` 里新增（或替换为）新版本条目：`version`、`publishTimestamp`（Unix 秒）、`source.commit`（新 SHA）。
   - `source` 字段的 commit 必须指向真实存在的提交，安装时宿主会按它拉取。
3. 推送仓库与索引到 GitHub。若本机 git 直连不可用（代理/凭据问题），可用本仓库自带工具：

   ```bash
   GH_TOKEN=<token> node --use-system-ca scripts/push-via-api.mjs "release vX.Y.Z" package.json market-index.json <其余改动文件...>
   ```

   它按「blob → tree → commit → 更新 main」的顺序走 GitHub REST API，`GH_TOKEN` 需要仓库写权限（repo scope）。
4. 用官方校验器复核索引（任一版本环境装有 `@deepseek-ai/dsh-plugin-market-index` 即可）：

   ```js
   const { parseMarketIndex } = require('@deepseek-ai/dsh-plugin-market-index');
   parseMarketIndex(JSON.parse(fs.readFileSync('market-index.json', 'utf8')), 'https://raw.githubusercontent.com/GOUZI-6/dsh-model-group/main/market-index.json');
   ```

   抛错即格式不合法；通过则旧用户在「发现」里刷新即可看到新版本。
