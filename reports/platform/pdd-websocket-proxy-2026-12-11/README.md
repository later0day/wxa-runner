# 拼多多设备 WS/WSS 代理实测

2026-12-11，北京时间 03:50–03:51。只修改已有拼多多设备的业务传输策略，保留绑定代理、指纹快照、账号和存储；其余三台设备保持 `http-only`。

## 原因与改动

原策略直接拒绝 WS，发送失败/关闭回调，提示业务使用自身 HTTP 回退。面板“已降级”不能证明实际回退成功，现改成“已阻止”，详情明确“未确认 HTTP 回退成功”。

新增设备策略 `http-ws-proxy`：业务 `wx.connectSocket` / 全局 WebSocket → 同端口设备会话的一次性票据 → 服务端 WS/WSS → 设备原绑定代理 → 原业务服务器。代理口令留在服务端；UA、appid/版本 Referer、Cookie jar 随设备固定。上游真实握手成功后才返回本地 101；不更换代理，不直连兜底。

TCP/UDP/QUIC 仍拒绝。Worker 的 SocketTask 及全局 WebSocket 仍不支持/阻止；本轮曾发现 Chromium 156 原生 Worker 连接 localhost 时受本地网络访问检查阻止，因此没有将 Worker 的 WS 改判为已支持。小游戏已接入同一转发实现，本轮新增正向业务 E2E 覆盖小程序；小游戏只做了既有 HTTP-only 回归，不宣称实际游戏 WS 已验证。

## 原始拼多多业务实测

设备：`784ed26c-e1f6-4105-abb3-ef4c5fe54690`，appid `wx32540bd863b27570`，版本 `1878`，基础库 `3.18.2`。代理保持 `c289806e-1151-4bcf-928f-a293a8a56ca7`，没有手动创建 Titan 连接、伪造协议包或注入登录身份。

| 检查 | 结果 |
| --- | --- |
| 原始目标 | `wss://titan-ws.pinduoduo.com/` |
| 上游真实握手 | HTTP **101**，服务端握手耗时 **834 ms** |
| 持续观察 | 单连接约 **59.6 秒**，持续到主动停止，没有连续本地拒绝/重试 |
| 业务发出 | **17 条 / 17,531 字节** |
| 业务接收 | **17 条 / 19,593 字节** |
| 交叉核对 | 浏览器帧数量/字节与服务端记录一致 |
| 代理归属 | 本轮 WS 记录全部绑定原设备代理；可控矩阵另验证代理出口与故障无直连 |
| 停止 | 服务端记录已关闭，停止原因码 **1001**；浏览器连接关闭 |
| 页面崩溃 | **0 次** |
| 其他设备 | 三台传输策略保持原值 |
| 最终状态 | 拼多多停止预览，保留 `http-ws-proxy`；再次打开预览即生效 |

运行器 start API 用时 4,473 ms，宿主测试 API 出现用时 5,174 ms；这两个计时不代表商品业务页面完成。截图中商品区域仍为骨架屏。观察期内仍记录用户信息路径 `/api/flow/doom/ext/order/user/me` 的 HTTP 424；没有将业务登录、商品加载、购买流程或旧指纹报告剩余失败项改判通过。

![Titan 实际连接及原业务界面](pdd-titan-traffic.png)

[脱敏完整记录](evidence.json)保存 12 次采样、原始服务器连接统计、浏览器帧统计和最终配置；不包含代理密码、Cookie、WS 正文或 URL 查询凭据。私有原配置备份在本地 `logs/pdd-websocket-proxy-2026-12-11/private-before.json`，不提交仓库。

## 自动验证与复验

相关自动回归覆盖可控 HTTP/HTTPS/SOCKS5 代理的 WS/WSS 六组合、子协议、文本/二进制、固定 UA/Referer/设备 Cookie、认证失败不直连、一次性票据、停止清理、跨设备/过期会话/跨站/未登录拒绝，以及真实基础库 wx.connectSocket、业务全局 WebSocket、管理 UI 配置保存和 HTTP-only 回归。构建及 lint 通过。共 49 项通过、0 失败、0 跳过，部署后管理 UI 的配置读回及第二轮原业务连接复验见 `validation.json` 和 `final-smoke.json`。

```bash
pnpm --filter @open-wxa/wxa-runner-core build
WXA_CHROME=/path/to/chrome pnpm exec vitest run \
  tests/e2e/deviceSockets.test.ts tests/e2e/http-only.test.ts \
  tests/platform/server.test.ts tests/platform/deviceSockets.test.ts \
  tests/platform/proxy.test.ts tests/unit/networkTransport.test.ts
pnpm exec oxlint --deny-warnings
```

本地有管理员数据库访问权限时，可在设备停止后运行 `node scripts/check-pdd-websocket-proxy.mjs` 重新观察原始业务；默认不改传输设置，显式 `--enable` 才启用。脚本只使用原绑定代理，会在 finally 停止自己启动的预览。不把持久化的 WS 开关等同于设备后台持续运行。

此前四份 diff 的[完整业务核对](../full-diff-business-2026-12-11/README.md)保持原历史结果。本次只补充 WS 传输证据。
