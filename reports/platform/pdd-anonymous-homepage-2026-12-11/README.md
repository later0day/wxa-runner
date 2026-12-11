# 拼多多 1878：匿名商品列表与失败恢复

未登录可以浏览商品；原业务商品请求明确设置 `auth:false`。不能把没有 code API 当成商品列表为空的充分解释。

本次修复并部署了加载失败后长期停留骨架的问题。**真实商品接口仍返回 403 / 40001 / SUSPECT，线上商品列表尚未恢复；不标记业务验证通过。** 用户信息接口 424 单独保留真实失败，不改成登录成功。

## 查明与修改

1. 请求层对无 AccessToken 的匿名请求收到 40001 / 406001 时，也进入等待登录 token 的队列，商品 Promise 可能不结束。现在直接把真实失败交回业务组件；带 token 的请求及需要认证的请求继续沿用原认证逻辑。
2. 首屏异常返回 `startPos:-1`，商品组件原先按位置丢弃错误状态。现在空列表可以接收失败状态，结束加载。
3. 发布包同时包含逻辑层与视图层模板，两侧原本均以商品数量决定是否创建加载反馈组件。同步修复两侧条件：失败时停止骨架，显示“内容加载失败，请稍后重试”和原业务“刷新”按钮。
4. 失败后停止自动预取及加载条触发的自动再请求；用户点击刷新后，沿用业务原有刷新和一次失败重试。
5. 新增 `framePatches`，与已有 `servicePatches` 一样，必须限定包版本、声明入口、原文件 SHA256、唯一文本匹配。原始导入文件不改写。补丁仅适用本地拼多多 1878 的这份构建，不通配其他版本。

## 实测范围与结果

| 场景 | 执行方式 | 结果 |
|---|---|---|
| 未登录、用户信息 424、商品成功 | 临时独立平台，原拼多多包 + 设备原指纹/代理；仅受控返回两个明确标注的测试商品，保持 wxid/code API 空 | 原业务卡片、12.99 价格和销量出现；2 商品，0 骨架，0 崩溃。商品请求没有 AccessToken，用户信息规则确实命中。此项验证渲染能力，不是线上商品恢复。 |
| 未登录、商品被拒绝 | 同样的隔离平台，受控返回 403 / 40001 | 加载结束、错误提示和刷新出现、0 骨架；记录手动点击刷新之前 0 次额外商品请求，点击后 2 次原业务尝试，随后稳定。 |
| 真实业务网络 | 原包、原设备配置的隔离副本，复制已保存 Storage/Cookie/设备文件，保持绑定 SOCKS5 及 WS 代理 | WS 38 帧、无 socket 错误、无崩溃；用户接口 424/40001，商品接口 403/40001/SUSPECT；错误提示出现，0 骨架。 |
| 同一商品请求走 HTTP 对照 | 使用 WS 中实际匿名 GET 的路径、参数、请求头，经同一设备绑定代理发送；不换代理、不变身份 | 热门及分类商品均返回 403/40001/SUSPECT。HTTP 回退本身不能解决。 |
| 上游匿名 Cookie 对照 | 从同一 Titan 会话响应取实际下发的 api_uid，仅在隔离 HTTP 对照中携带，不生成身份、不变更其他参数 | 热门、分类商品在携带前后均返回 403/40001/SUSPECT；未据此修改线上 Cookie 行为。 |
| 部署后的原设备 | 重启原 3000 服务，真实浏览器访问管理页及原拼多多设备 | 管理页 HTTP 200，4 设备配置保留、PDD 仍为 http-ws-proxy；原业务错误提示可见、0 骨架、0 运行错误、0 崩溃；检查后停止预览。 |

受控场景使用临时数据库和文件目录，不给原设备保存测试商品；生产配置没有 mock 商品接口或用户信息接口。

本次未证明触发 SUSPECT 的具体原因。设备请求上下文、会话及运行器兼容性仍可能影响上游判断，不能仅凭 HTTP 状态归结为缺少登录，也不能将接口能连通视作业务通过。

## 证据

- `anonymous-success.json`：商品成功的受控匿名回归。
- `anonymous-denied.json`：失败反馈、手动刷新、停止自动重试的受控回归。
- `real-network.json`：解码实际 Titan 帧后的状态，以及同代理 HTTP 对照；只保留不含签名和身份的字段。
- `anonymous-cookie-comparison.json`：实际匿名 Cookie 的同代理对照，结果仍被拒绝。
- `deployment.json`、`deployed-failure.png`：原服务原设备的部署复验。
- 私有原始响应、WS 帧、请求签名和 Cookie 仅留在忽略的 `logs/pdd-homepage-2026-12-11/`，不提交。

34 项回归通过：compiledOptions 8、compiledPackage E2E 18、compiledStyles E2E 6、compiledGlass E2E 2。core 构建、oxlint、变更格式检查通过。历史 diff 覆盖检查仍为 541 行、184 运行条件、46 拼多多输入、72 API；未将历史未通过项重新归为通过。

## 复验

需现有本地平台及拼多多设备、基础库、包文件、可用代理和 Chromium。

```sh
# 真实请求：包含敏感响应的证据只写入 logs/
WXA_PDD_HOME_SECONDS=30 WXA_PDD_COMPARE_HTTP=1 node scripts/check-pdd-homepage.mjs

# 明确的受控测试，绝不能作为真实商品列表恢复的证明
WXA_PDD_HOME_SCENARIO=anonymous-success WXA_PDD_HOME_SECONDS=20 \
  WXA_PDD_HOME_OUTPUT=logs/pdd-controlled-success node scripts/check-pdd-homepage.mjs
WXA_PDD_HOME_SCENARIO=anonymous-denied WXA_PDD_HOME_SECONDS=20 \
  WXA_PDD_HOME_OUTPUT=logs/pdd-controlled-denied node scripts/check-pdd-homepage.mjs
```

部署前数据库备份及配置快照：`/root/wxa/platform-data/backups/pdd-anonymous-home-2026-12-11/`。若回滚，停止预览、恢复该目录的 `catalog-preview.before.json`，回退 core 构建版本并重启服务；配置回滚不需要回滚业务数据。
