/**
 * dsh-model_group —— 宿主半。
 *
 * v2 起，模型目录与切换能力完全来自宿主已有的 `modelDirectories` 客户端服务
 * （它内部走 `session.models` / `session.selectModel`），因此本插件不再自建
 * HTTP 路由，也不需要额外的宿主侧逻辑；保留本文件是为了满足 DSH bundle
 * 插件的入口约定（package.json 的 main / exports["."]）。
 */

/**
 * Bundle 入口。宿主半没有需要注册的能力，交由浏览器半（client.js）完成 UI。
 */
export function apply() {
  /* 无需宿主侧装配 */
}
