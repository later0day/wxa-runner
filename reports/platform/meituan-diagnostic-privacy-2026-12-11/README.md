# 美团异常上报中的平台地址泄露

2026-12-11（北京时间），美团 1599 / 10.48.1，基础库 3.18.2。

本次修复异常堆栈中的平台 HTTP 地址泄露，不代表微信原生环境或美团登录已经通过。

## 复现与原因

Owl `/mp/api/log` 的 HTTP 200 / `OK` 表示日志被接收。日志中的异常是真实业务错误。

`utils/request.js`（原始 `app-service.js` 第 2665 行，运行包装后第 2674 行）在缓存没有 openId / openIdCipher 时调用注入的 `sLogin`，随后直接读取结果的 `openId`。

注入的是入口文件的 `_e()`：`accountSDK.silentLogin().catch(...)` 捕获失败但不重新抛出，因此可能返回 `undefined`。后续读取产生用户提供的 TypeError。本次原始业务复验再次观察到 code-login 503「尚未配置 code API 服务地址」。没有构造虚假 openId、code 或登录成功响应。

地址泄露来自运行器的 `sourceURL`：它原来使用真实 HTTP 地址。业务直接序列化 `Error.stack`，因此把 localhost / 端口一并发送给 Owl。

## 修复

- 业务源码使用 `app:///…`，SDK / 桥接代码使用 `app-runtime:///…`，插件使用 `app-plugin:///…` 的虚拟诊断名称。名称不含平台 origin、设备 ID、预览 lease 或缓存查询参数。
- 覆盖同步执行、异步 script、发布主包 / 分包、Worker 入口及游戏同步加载路径。修改来源标签，不修改业务包原始文件或网络请求体，不吞掉异常。
- 追加标签保持原始行列位置；Source Map 仍从真实控制面获取，SDK 缓存命中时更新映射地址到当前预览会话。终端错误转发支持新名称。
- Service Worker 更新基础库缓存版本并移除旧缓存，防止旧 SDK 响应再次引入旧来源标签。

复验的原始业务请求堆栈：

```text
TypeError: Cannot read properties of undefined (reading 'openId')
    at app:///app-service.js:2674:2168
```

## 证据与验证

- [原始业务证据](evidence.json)：在独立临时平台运行现有美团原包，使用既有设备指纹和绑定代理；未接管用户预览。观察到 31 条实际 Owl jsError 请求，接收端返回 200；其诊断名称、内容及页面字段未出现 localhost、回环 IP、平台主机、设备或会话路由。页面崩溃 0。原包 SHA256 记录在证据中。
- 原始业务检查脚本：`node scripts/check-meituan-diagnostic-privacy.mjs`。临时数据库、预览和浏览器在结束时清理。
- 累计 62 项相关回归通过：`scriptSource` 12、`consoleForwarder` 6、真实接收端诊断 E2E 2、发布包 E2E 18、小游戏 E2E 10、六板块平台 E2E 11、设备 WS 代理 E2E 3。最后一次源码与发布包 / 游戏 / 诊断回归共 48 项通过。
- Source Map 修正后再次专项验证真实请求 / 异步脚本 / 六板块 UI / 旧缓存迁移，共 3 项通过；新增过期会话缓存映射专项验证通过。专项筛选跳过的其他平台用例已包含在前述完整回归中，不算业务未测项。
- core 构建、类型声明生成及 oxlint 通过。
- [部署检查](deployment.json)：3000 服务更新后，真实浏览器打开设备列表 HTTP 200，4 台设备均保留，包版本、代理和传输策略未变。拼多多仍为 `http-ws-proxy`。重启前数据库备份留在本地私有日志目录。

## 尚未解决的业务条件与范围

- 美团真实登录仍未通过。缺少 code API / wxid 身份链不能由指纹补齐，现有 openId 异常仍会被报告。
- 美团继续沿用 HTTP-only 策略，业务能收到 WS 被禁用的明确失败；本次没有替它启用 WS。
- 本次不拦截日志、不重写任意签名或业务数据，也不声称浏览器环境无法被识别。业务主动读取浏览器 location、临时文件 HTTP 地址，或自行拼接环境诊断信息，需要另行按数据流审计。
- 已发送到第三方的历史日志不会因本次修复消失。旧预览需关闭并重新打开以执行新脚本。原有四份 diff 的待验证项和业务失败状态保持原判定。
