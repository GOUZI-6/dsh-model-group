# 分类结果快照（本机实测）

- 采集时间：`2026-11-30T08:50:08.304Z`（宿主本地时区 Asia/Shanghai 为 2026-11-30 16:50）
- 采集方式：经 v1（`dsh-model-source-picker`）宿主半注册的 `GET /model-source-picker/catalog` 路由读取宿主 `llm` 服务。**该路由在 v2 已删除**（`index.js` 的 `apply()` 为空函数，`client.js` 全文不再引用 `model-source-picker`）。

> **本文件是 v1 时期的历史快照，不是 v2 的运行时输出。**
>
> v2 的数据来源改为客户端每会话模型目录
> `ctx.modelDirectories.directoryFor(sessionId).store` → `ModelDirectoryState.groups`，
> 每次打开抽屉重新 `load()`，同样无缓存、无硬编码。
>
> 因此下面的「来源 → 模型」清单可能与你当前界面里看到的**不一致**——宿主增删
> provider 或模型后，以抽屉里点「刷新列表」的结果为准。保留本文件的价值是留一份
> 真实采集样本，用来佐证「分类来自宿主而非编造」。
- 合计：**23 个接入来源 / 214 个可调用模型**
- 未归类（`unresolved`）：**0 条**
- 未启用的接入源（`dormant`）：**0 条**

## 一、来源清单

| # | 接入来源（显示名） | provider id | 模型数 |
| --- | --- | --- | --- |
| 1 | 豆包（Doubao） | `doubao` | 19 |
| 2 | Cline | `cline` | 14 |
| 3 | Cline (modlens vision) | `modlens-cline` | 3 |
| 4 | CodeArts Agent（目录为空） | `codearts` | 0 |
| 5 | CodeBuddy (腾讯) | `buddy` | 25 |
| 6 | DeepSeek | `deepseek-official` | 1 |
| 7 | DeepSeek Account | `deepseek-account` | 2 |
| 8 | DeepSeek Account (modlens vision) | `modlens-deepseek-account` | 1 |
| 9 | Gemini Code Assist（目录为空） | `gemini` | 0 |
| 10 | LobsterAI (有道)（目录为空） | `lobsterai` | 0 |
| 11 | Loomy (讯飞) | `loomy` | 10 |
| 12 | MiniMax Code | `minimax` | 2 |
| 13 | Our Free Model | `our-free-model` | 31 |
| 14 | Our Free Model · region-limited | `our-free-model-region` | 2 |
| 15 | Our Free Model (modlens vision) | `modlens-our-free-model` | 2 |
| 16 | Qoder | `qoder` | 17 |
| 17 | Qoder (中国版) | `qodercn` | 14 |
| 18 | Raccoon (商汤) | `raccoon` | 6 |
| 19 | TRAE (字节) | `trae` | 38 |
| 20 | TRAE (字节) (modlens vision) | `modlens-trae` | 9 |
| 21 | WorkBuddy | `workbuddy` | 15 |
| 22 | ZCode (智谱) | `zcode` | 2 |
| 23 | ZCode (智谱) (modlens vision) | `modlens-zcode` | 1 |

## 二、每个来源下的模型

### 豆包（Doubao） — `doubao`（19）

| 模型 id | 显示名 | 模态 |
| --- | --- | --- |
| `seed-lite-7b` | 豆包 2.1 Lite | text |
| `5` | 豆包 2.1 Pro | text |
| `3` | 豆包 2.1 Turbo | text |
| `0` | 豆包 快速 | text |
| `image-gen` | 豆包 生图（Seedream 5.5） | text |
| `9` | 自动 | text |
| `person-deepseek-v4-pro-ga-260813` | DeepSeek V4 Pro | text |
| `person-deepseek-v4-1-flash-261017` | DeepSeek V4.1 Flash | text |
| `person-glm-5-3-261111` | GLM 5.3 | text |
| `person-glm-5-3-flash-261111` | GLM 5.3 Flash | text |
| `person-glm-5-4` | GLM 5.4 | text |
| `person-kimi-k3-261111` | Kimi K3 | text |
| `person-kimi-k3-1-pro-261111` | Kimi K3.1 Pro | text |
| `person-kimi-k3-1-pro-highspeed-261111` | Kimi K3.1 Pro 高速 | text |
| `person-mimo-v2-6-flash` | MiMo V2.6 Flash | text |
| `person-mimo-v2-6-pro` | MiMo V2.6 Pro | text |
| `person-qwen3-8-flash` | Qwen 3.8 Flash | text |
| `person-qwen3-8-max` | Qwen 3.8 Max | text |
| `person-qwen4-max` | Qwen 4 Max | text |

### Cline — `cline`（14）

| 模型 id | 显示名 | 模态 |
| --- | --- | --- |
| `cline-free/nemotron-3.5-super-vl` | cline-free/nemotron-3.5-super-vl · 免费 | text |
| `cline-pass/deepseek-v4-flash` | DeepSeek V4 Flash | text |
| `cline-pass/deepseek-v4.1-flash` | DeepSeek V4.1 Flash | text/image |
| `cline-pass/glm-5.2` | GLM-5.2 | text |
| `cline-pass/kimi-k2.6` | Kimi K2.6 | text/image |
| `cline-pass/kimi-k2.7-code` | Kimi K2.7 Code | text/image |
| `cline-pass/mimo-v2.5` | MiMo-V2.5 | text/image |
| `cline-pass/mimo-v2.5-pro` | MiMo-V2.5-Pro | text |
| `cline-pass/mimo-v2.6-flash` | MiMo-V2.6-Flash | text/image |
| `cline-pass/mimo-v2.6-pro` | MiMo-V2.6-Pro | text/image |
| `cline-pass/minimax-m3` | MiniMax-M3 | text/image |
| `nvidia/nemotron-3.5-lightning-free` | Nemotron 3.5 Lightning · 免费 | text |
| `cline-pass/qwen3.7-max` | Qwen3.7 Max | text |
| `cline-pass/qwen3.7-plus` | Qwen3.7 Plus | text/image |

### Cline (modlens vision) — `modlens-cline`（3）

| 模型 id | 显示名 | 模态 |
| --- | --- | --- |
| `cline-pass/deepseek-v4-flash` | DeepSeek V4 Flash (modlens vision) | text/image |
| `cline-pass/glm-5.2` | GLM-5.2 (modlens vision) | text/image |
| `cline-pass/mimo-v2.5-pro` | MiMo-V2.5-Pro (modlens vision) | text/image |

### CodeArts Agent — `codearts`（0）

_该来源已注册，但宿主返回的模型目录为空。保留在列表里，不隐藏、不伪造条目。_

### CodeBuddy (腾讯) — `buddy`（25）

| 模型 id | 显示名 | 模态 |
| --- | --- | --- |
| `deepseek-v4-flash` | Deepseek-V4-Flash · x0.17 | text/image |
| `deepseek-v4-pro` | DeepSeek-V4-Pro · x0.51 | text/image |
| `deepseek-v4.1-flash` | DeepSeek-V4.1-Flash · x0.11 | text/image |
| `glm-5.1` | GLM-5.1 | text/image |
| `glm-5.2` | GLM-5.2 · x0.79 | text/image |
| `glm-5.3` | GLM-5.3 · x0.69 | text/image |
| `glm-5.3-flash` | GLM-5.3-Flash · x0.08 | text/image |
| `glm-5.4` | GLM-5.4 · x0.69 | text/image |
| `glm-5v-turbo` | GLM-5V-Turbo | text/image |
| `hy3` | Hy3 | text/image |
| `hy3-x` | Hy3 · X | text/image |
| `hy4std` | Hy4 · x0.29 | text/image |
| `hy4flash-free` | Hy4 flash · x0.00→免费 FREE | text/image |
| `hy4flash` | Hy4 flash · x0.03 | text/image |
| `hy4-preview` | Hy4 Preview | text/image |
| `kimi-k2.6` | Kimi-K2.6 | text/image |
| `kimi-k2.7` | Kimi-K2.7 | text/image |
| `kimi-k2.8-preview` | Kimi-K2.8-Preview · x0.77 | text/image |
| `kimi-k3-1` | Kimi-K3 · x1.62 | text/image |
| `kimi-k3.1-pro` | Kimi-K3.1-Pro · x0.97 | text/image |
| `minimax-m3` | MiniMax-M3 | text/image |
| `minimax-m3.1-flash` | MiniMax-M3.1-Flash · x0.08 | text/image |
| `space-bunny` | Space-Bunny · x0.08 | text/image |
| `step-5-preview` | Step-5-Preview · x0.33 | text/image |
| `mimo-v2.6-pro` | Xiaomi MiMo-V2.6-Pro · x0.13 | text/image |

### DeepSeek — `deepseek-official`（1）

| 模型 id | 显示名 | 模态 |
| --- | --- | --- |
| `Deepseek-v4-flash-Unicom` | deepseek-v4-flash | text/image |

### DeepSeek Account — `deepseek-account`（2）

| 模型 id | 显示名 | 模态 |
| --- | --- | --- |
| `deepseek-v4-pro` | DeepSeek-V4-Pro | text |
| `deepseek-flash` | DeepSeek-V4.1-Flash | text/image |

### DeepSeek Account (modlens vision) — `modlens-deepseek-account`（1）

| 模型 id | 显示名 | 模态 |
| --- | --- | --- |
| `deepseek-v4-pro` | DeepSeek-V4-Pro (modlens vision) | text/image |

### Gemini Code Assist — `gemini`（0）

_该来源已注册，但宿主返回的模型目录为空。保留在列表里，不隐藏、不伪造条目。_

### LobsterAI (有道) — `lobsterai`（0）

_该来源已注册，但宿主返回的模型目录为空。保留在列表里，不隐藏、不伪造条目。_

### Loomy (讯飞) — `loomy`（10）

| 模型 id | 显示名 | 模态 |
| --- | --- | --- |
| `auto` | 自动 | text/image |
| `DeepSeek-V4.1-Flash` | DeepSeek V4.1 Flash · x2.0 | text/image |
| `deepseek-v4-flash-1017` | DeepSeek V4.1 Flash 1017 · x2.0 | text/image |
| `GLM-5.3-Flash` | GLM 5.3 Flash · x0.8 | text/image |
| `Hy4-Flash` | Hy4 Flash · x0.5 | text |
| `qwen3.8-flash` | qwen 3.8 flash · x0.8 | text/image |
| `seedance-2-0` | Seedance 2.0 | text/image |
| `seedance-2-0-fast` | Seedance 2.0 Fast | text/image |
| `seedance-2-5` | Seedance 2.5 | text/image |
| `spark-x2.6` | Spark-X2.6 正式版 · x2.5 | text |

### MiniMax Code — `minimax`（2）

| 模型 id | 显示名 | 模态 |
| --- | --- | --- |
| `MiniMax-M3` | M3 | text/image |
| `MiniMax-M3.1-Flash` | M3.1-Flash | text/image |

### Our Free Model — `our-free-model`（31）

| 模型 id | 显示名 | 模态 |
| --- | --- | --- |
| `deepseek-v4.1-flash-free` | Deepseek V4 1 Flash Free | text |
| `opencode/deepseek-v4.1-flash-free` | EAC Deepseek V4 1 Flash Free | text |
| `deepseek-ai/deepseek-v4.1-flash` | EAC DeepSeek V4.1 Flash | text/image |
| `opencode/flint-40b-free` | EAC Flint 40b Free | text |
| `opencode/glm-5.3-flash-free` | EAC Glm 5 3 Flash Free | text |
| `z-ai/glm-5.3-flash` | EAC GLM 5.3 Flash | text/image |
| `openai/gpt-oss-20b` | EAC GPT-OSS 20B | text |
| `moonshotai/kimi-k2.6` | EAC Kimi K2.6 | text/image |
| `minimaxai/minimax-m3.1-flash` | EAC Minimax M3 1 Flash | text |
| `opencode/nemotron-3.5-lightning-free` | EAC Nemotron 3 5 Lightning Free | text |
| `opencode/nemotron-3.5-super-vl-free` | EAC Nemotron 3 5 Super Vl Free | text |
| `stepfun-ai/step-5-preview` | EAC Step 5 Preview | text |
| `flint-40b-free` | Flint 40b Free | text |
| `hy4-flash-free` | Hy4 Flash Free | text |
| `iceman-free` | Iceman Free | text |
| `kilo-auto/free` | Kilo Auto Free | text |
| `reflection/beam-free` | Kilo Beam 1.0 | text |
| `baidu/ernie-5.5-flash-preview:free` | Kilo ERNIE-5.5-Flash-Preview | text |
| `recursive/flint-v1.0:free` | Kilo Flint | text |
| `stealth/glyph-cluster` | Kilo Glyph Cluster | text |
| `liquid/lfm-3-1.7b:free` | Kilo LFM3-1.7B | text |
| `nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free` | Kilo Nemotron 3 Nano Omni | text/image |
| `nvidia/nemotron-3-ultra-550b-a55b:free` | Kilo Nemotron 3 Ultra | text |
| `nvidia/nemotron-3.5-lightning:free` | Kilo Nemotron 3.5 Lightning | text |
| `nvidia/nemotron-3.5-super-vl:free` | Kilo Nemotron 3.5 Super VL | text/image |
| `openrouter/free` | Kilo OpenRouter Free Models Router | text/image |
| `particle-ai/particle-1:free` | Kilo Particle-1 | text/image |
| `mimo-v2.6-flash-free` | MiMo V2.6 Flash | text/image |
| `nemotron-3.5-super-vl-free` | Nemotron 3 5 Super Vl Free | text |
| `nemotron-3.5-lightning-free` | Nemotron 3.5 Lightning | text |
| `seaglass-alpha-free` | Seaglass Alpha Free | text |

### Our Free Model · region-limited — `our-free-model-region`（2）

| 模型 id | 显示名 | 模态 |
| --- | --- | --- |
| `beam-free` | Beam Free | text |
| `jev-1.13-free` | Jev 1.13 | text |

### Our Free Model (modlens vision) — `modlens-our-free-model`（2）

| 模型 id | 显示名 | 模态 |
| --- | --- | --- |
| `deepseek-v4.1-flash-free` | Deepseek V4 1 Flash Free (modlens vision) | text/image |
| `opencode/deepseek-v4.1-flash-free` | EAC Deepseek V4 1 Flash Free (modlens vision) | text/image |

### Qoder — `qoder`（17）

| 模型 id | 显示名 | 模态 |
| --- | --- | --- |
| `auto` | Auto · x0.5 | text/image |
| `cmodel` | Cantus · x4 | text/image |
| `dfmodel` | DeepSeek-Flash · x0.1 | text/image |
| `dmodel` | DeepSeek-V4-Pro · x0.5 | text/image |
| `efficient` | Efficient · x0.3 | text/image |
| `gmodel` | GLM-5.3 · x0.8 | text/image |
| `gfmodel` | GLM-5.3-Flash · x0.1 | text/image |
| `kmodel` | Kimi-K2.8-Preview · x0.8 | text/image |
| `kmodel_latest` | Kimi-K3 · x1.4 | text/image |
| `mmodel` | MiniMax-M3 · x0.2 | text/image |
| `performance` | Performance · x1.1 | text/image |
| `qmodel_latest` | Qwen3.7-Max · x0.5 | text/image |
| `qmodel` | Qwen3.7-Plus · x0.1 | text/image |
| `qfmodel` | Qwen3.8-Flash · 免费 | text/image |
| `qmodel_38max` | Qwen3.8-Max · x0.5 | text/image |
| `smodel` | Sonus · x8 | text/image |
| `ultimate` | Ultimate · x2 | text/image |

### Qoder (中国版) — `qodercn`（14）

| 模型 id | 显示名 | 模态 |
| --- | --- | --- |
| `auto` | Auto · x0.5 | text/image |
| `dfmodel` | DeepSeek-Flash · x0.1 | text/image |
| `dmodel` | DeepSeek-V4-Pro · x0.5 | text/image |
| `gm51model` | GLM-5.2 · x0.6 | text/image |
| `gmodel` | GLM-5.3 · x0.8 | text/image |
| `gfmodel` | GLM-5.3-Flash · x0.1 | text/image |
| `kmodel` | Kimi-K2.8-Preview · x0.8 | text/image |
| `kmodel_latest` | Kimi-K3 · x1.4 | text/image |
| `mmodel` | MiniMax-M2.7 · x0.2 | text |
| `q37fmodel` | Qwen3.7-Flash · x0.1 | text/image |
| `qmodel_latest` | Qwen3.7-Max · x0.5 | text/image |
| `qmodel` | Qwen3.7-Plus · x0.1 | text/image |
| `qfmodel` | Qwen3.8-Flash · 免费 | text/image |
| `qmodel_38max` | Qwen3.8-Max · x0.5 | text/image |

### Raccoon (商汤) — `raccoon`（6）

| 模型 id | 显示名 | 模态 |
| --- | --- | --- |
| `sn-deepseek-v4-1-flash-1017` | DeepSeek-V4.1-Flash-1017 · x0.25 | text/image |
| `sn-glm-5-3` | GLM-5-3 · x0.75 | text |
| `sn-glm-5-3-flash` | GLM-5-3-Flash · x0.2 | text/image |
| `sn-kimi-k3-1-pro` | Kimi-K3.1-Pro · x1 | text/image |
| `sn-qwen4-max` | Qwen4-Max · x0.75 | text/image |
| `sn-sensenova-6-8-flash-lite` | SenseNova-6.8-Flash-Lite · 免费 | text/image |

### TRAE (字节) — `trae`（38）

| 模型 id | 显示名 | 模态 |
| --- | --- | --- |
| `deepseek-V3` | DeepSeek-V3 · x0.25 | text |
| `code-review-judge` | DeepSeek-V3.1-Terminus | text |
| `deepseek-V3.1` | DeepSeek-V3.1-Terminus · x0.5 | text |
| `DeepSeek-V4-Flash` | DeepSeek-V4-Flash · x0.2 | text |
| `DeepSeek-V4-Pro` | DeepSeek-V4-Pro · x0.72 | text |
| `DeepSeek-V4-Pro-Official` | DeepSeek-V4-Pro · x0.72 | text |
| `deepseek-v4.1-flash` | DeepSeek-V4.1-Flash · x0.12 | text/image |
| `doubao-2.0-mini` | doubao-2.0-mini | text |
| `Doubao-Seed-2.0-Code` | Doubao-Seed-2.0-Code · x0.39 | text/image |
| `glm-4.7` | GLM-4.7 · x0.38 | text |
| `glm-5` | GLM-5 · x0.7 | text |
| `glm-5.1` | GLM-5.1 · x0.83 | text |
| `glm-5.3` | GLM-5.3 · x0.78 | text |
| `glm-5.3-flash` | GLM-5.3-Flash · x0.08 | text/image |
| `glm-5.3-flashx` | GLM-5.3-FlashX · x0.31 | text/image |
| `glm-5.4` | GLM-5.4 · x0.78 | text/image |
| `glm-5v-turbo` | GLM-5V-Turbo · x0.51 | text/image |
| `kimi-k2.5` | Kimi-K2.5 · x0.48 | text/image |
| `multimodal_image_kimi-k2.5` | Kimi-K2.5 · x0.75 | text/image |
| `kimi-k2.6` | Kimi-K2.6 · x0.75 | text/image |
| `kimi-k3` | Kimi-K3 · x1.83 | text/image |
| `kimi-k3.1-pro` | Kimi-K3.1-Pro · x1.2 | text/image |
| `kimi-k3.1-pro-highspeed` | Kimi-K3.1-Pro-Highspeed · x1.91 | text/image |
| `mimo-v2.6-flash` | MiMo-V2.6-Flash · x0.06 | text/image |
| `mimo-v2.6-pro` | MiMo-V2.6-Pro · x0.15 | text/image |
| `minimax-m2.7` | MiniMax-M2.7 · x0.27 | text |
| `minimax-m3` | MiniMax-M3 · x0.26 | text/image |
| `minimax-m3.1-flash` | MiniMax-M3.1-Flash · x0.09 | text/image |
| `qwen-3.5` | Qwen3.5-Plus · x0.26 | text/image |
| `qwen-3.6-plus` | Qwen3.6-Plus · x0.26 | text/image |
| `qwen3.8-flash` | Qwen3.8-Flash · x0.08 | text/image |
| `qwen3.8-max` | Qwen3.8-Max · x1.5 | text/image |
| `qwen4-max` | Qwen4-Max · x0.69 | text/image |
| `Doubao-Seed-2.1-Pro` | Seed-2.1-Pro-0915 · x0.8 | text/image |
| `Doubao-Seed-2.1-Turbo` | Seed-2.1-Turbo · x0.4→x0.2 | text/image |
| `Doubao-Seed-Code` | Seed-Code · x0.12→x0.06 | text/image |
| `Doubao-Seed-Evolving` | Seed-Evolving · x0.8 | text/image |
| `step-5-preview` | Step-5-Preview · x0.48 | text/image |

### TRAE (字节) (modlens vision) — `modlens-trae`（9）

| 模型 id | 显示名 | 模态 |
| --- | --- | --- |
| `deepseek-V3` | DeepSeek-V3 · x0.25 (modlens vision) | text/image |
| `deepseek-V3.1` | DeepSeek-V3.1-Terminus · x0.5 (modlens vision) | text/image |
| `DeepSeek-V4-Flash` | DeepSeek-V4-Flash · x0.2 (modlens vision) | text/image |
| `DeepSeek-V4-Pro` | DeepSeek-V4-Pro · x0.72 (modlens vision) | text/image |
| `DeepSeek-V4-Pro-Official` | DeepSeek-V4-Pro · x0.72 (modlens vision) | text/image |
| `glm-4.7` | GLM-4.7 · x0.38 (modlens vision) | text/image |
| `glm-5` | GLM-5 · x0.7 (modlens vision) | text/image |
| `glm-5.1` | GLM-5.1 · x0.83 (modlens vision) | text/image |
| `glm-5.3` | GLM-5.3 · x0.78 (modlens vision) | text/image |

### WorkBuddy — `workbuddy`（15）

| 模型 id | 显示名 | 模态 |
| --- | --- | --- |
| `deepseek-v4-pro` | DeepSeek-V4-Pro · x0.51 | text/image |
| `deepseek-v4.1-flash` | DeepSeek-V4.1-Flash · x0.11 | text/image |
| `glm-5.2` | GLM-5.2 · x0.79 | text/image |
| `glm-5.3` | GLM-5.3 · x0.69 | text/image |
| `glm-5.3-flash` | GLM-5.3-Flash · x0.08 | text/image |
| `hy4std` | Hy4 · x0.29 | text/image |
| `hy4flash-free` | Hy4 flash · x0.00 | text/image |
| `hy4flash` | Hy4 flash · x0.03 | text/image |
| `kimi-k2.8-preview` | Kimi-K2.8-Preview · x0.77 | text/image |
| `kimi-k3-1` | Kimi-K3 · x1.62 | text/image |
| `kimi-k3.1-pro` | Kimi-K3.1-Pro · x0.97 | text/image |
| `minimax-m3.1-flash` | MiniMax-M3.1-Flash · x0.08 | text/image |
| `space-bunny` | Space-Bunny · x0.08 | text/image |
| `step-5-preview` | Step-5-Preview · x0.33 | text/image |
| `mimo-v2.6-pro` | Xiaomi MiMo-V2.6-Pro · x0.13 | text/image |

### ZCode (智谱) — `zcode`（2）

| 模型 id | 显示名 | 模态 |
| --- | --- | --- |
| `GLM-5.3` | GLM-5.3 | text |
| `GLM-5.3-Flash` | GLM-5.3-Flash | text/image |

### ZCode (智谱) (modlens vision) — `modlens-zcode`（1）

| 模型 id | 显示名 | 模态 |
| --- | --- | --- |
| `GLM-5.3` | GLM-5.3 (modlens vision) | text/image |

## 三、无法归类的模型

**本次采集为空**：宿主返回的每个 provider 条目都有 `id`，每个模型条目也都有 `id`，全部能确定归属，因此没有需要单列的模型。

## 四、几点说明

1. **同名模型出现在多个来源下是真实情况，不是重复。** 例如 `glm-5.3` 同时出现在 WorkBuddy、CodeBuddy、Qoder、TRAE 等来源下——它们是不同接入商各自提供的同一个模型，路由、计费、可用性都不同，因此各归各的来源。
2. **`modlens-*` 系列是独立 provider。** 它们是 modlens 视觉桥接插件注册的 provider（显示名带 `(modlens vision)`），宿主按 provider 路由，所以单列为一个接入来源，未与它的上游来源合并。
3. **目录为空的来源仍然显示。** `codearts`、`gemini`、`lobsterai` 三个 provider 已注册但模型目录为空，界面把它们保留在第一层并标注模型数为 0，而不是隐藏或补造模型。
4. **本快照会过时。** 宿主增删 provider 或模型后，在抽屉里点「刷新列表」即可重新采集；插件本身不缓存。
