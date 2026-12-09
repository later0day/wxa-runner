# 工作台白屏与页面崩溃排查

本轮修复了已复现的慢速启动白屏，并已部署到原有 3000 服务。**尚不能认定浏览器崩溃已完全解决**：512MB JavaScript 堆限制下连续三轮共 117 次切换通过；256MB 限制下仍复现 V8 OOM，失败记录与通过记录同时保留。

用户提供的 `This page crashed / localhost crashed unexpectedly` 确认是页面崩溃，但该提示本身没有给出原因。本轮在 Chromium 压力测试中捕获到 `V8 javascript OOM (Reached heap limit)`；这证明该测试中的内存问题，不能直接证明用户那一次崩溃也是相同原因。

## 已确认并修复

1. 逻辑层原先在 10 秒启动超时后仍通知宿主“就绪”；页面加载等待 15 秒后也按成功继续。在 500KB/s、100ms 延迟、全新缓存、启用真实 Service Worker 的条件下，同程 SDK/业务脚本未完成就启动路由，出现持续空白。现在服务层和渲染层各等待至多 60 秒，超时与下载失败明确报错，不再假装就绪。工作台持续观察至 125 秒，显示启动时间、具体失败、空白提示，并可刷新重试。
2. 流量面板关闭时，原先每次请求状态变化都会重建最多 500 行 DOM。现在关闭时只保存记录和更新计数，不创建列表行；打开后复用原行，详情仅在所选记录变化时重绘。突发 1000 条请求的回归验证：记录保留最近 500 条，关闭时列表 DOM 为 0，打开后显示 500 条且更新复用原行。
3. 运行器脚本支持 gzip，明确禁用 gzip 时保留原文；不改写业务代理响应。实测四个主要脚本由 11,125,713 字节降至 3,472,857 字节，减少约 69%。宿主/渲染桥/小游戏脚本增加服务启动版本参数，运行时脚本使用 no-cache，避免部署后继续复用旧桥代码。
4. 业务切换先取消旧启动检查、卸载旧预览，再重载工作台文档。账号、搜索、列表滚动位置保留；应用存储按 appid 隔离，指定路径、开发者面板、统一 code API 继续通过回归。这减少旧业务与新业务重叠，但不能据此宣称低内存崩溃已经根治。

## 验证与证据

| 检查 | 实际结果 | 证据 |
| --- | --- | --- |
| 同程限速冷启动，500KB/s、100ms、真实 Service Worker | 首屏出现并连续显示至少 180 秒；无 pageerror、无崩溃；末次约 72MiB JS 堆、7 个文档；隐藏流量列表 0 行 | [采样](workbench-stability/startup.json)、[修复前](workbench-stability/slow-before.png)、[部署后截图](workbench-stability/slow-after.png) |
| 原 3000 服务，512MB 堆限制，39 业务 × 3 轮实际按钮切换 | 117/117 身份与路由检查通过，无崩溃；朴朴进入浏览模式后可见商品价格；开发者面板、业务 WebSocket 命名空间与流量面板通过 | [汇总](workbench-stability/three-rounds-512.json)、[逐次记录](workbench-stability/switches.json) |
| 原 3000 服务，256MB 堆限制 | 一次 39/39 切换及浏览/面板通过；另一次仅 13 次成功，第 14 次崩溃，未完成后续检查。仍有失败，不能只保留通过轮次 | [通过轮次](workbench-stability/pressure-256-single-passed.json)、[失败轮次](workbench-stability/pressure-256-failed.json)、[OOM 日志](workbench-stability/oom.txt) |
| 真实基础库 3.18.2 回归 | 8 文件，68 项通过、0 跳过；最终卸载顺序调整后工作台 8 项再次通过；构建、DTS、所改文件 oxlint 与 diff 检查通过 | 下面的重现命令 |

压力测试的堆限制只用于测试浏览器，没有给正式服务或用户浏览器设置内存参数。通过 512MB 测试不是所有浏览器与所有内存条件的保证。强制 GC 后旧上下文能回收，尚无证据证明存在永久不可回收的对象泄漏；不能把提高测试堆限制或调用 GC 当作产品修复。

当前画面检测继续记录 **快团团、京东健康、京东金融/京东白条分期** 首屏为空。117 次“切换通过”只表示应用身份与路径隔离、启动状态匹配，不表示这三个首屏正常，也不表示小游戏、登录、下单、直播等业务功能通过。历史 50 项严格失败没有在本轮改判；其逐项根因与阻塞见 [上一轮报告](LOADING_REPAIRS_6.md)。code API 仍按用户安排后接，没有制造登录票据或模拟成功响应。

## 重现

```bash
# 普通浏览器的 Service Worker 路径；确认当前画面持续显示
WXA_STABLE_MS=180000 WXA_CHROME=/path/to/chrome node scripts/check-workbench-startup.mjs

# 连续三轮实际按钮切换；将 512 改为 256 可复测仍保留的低内存边界
WXA_BROWSER_HEAP_MB=512 WXA_SWITCH_ROUNDS=3 \
WXA_CHROME=/path/to/chrome node scripts/check-app-catalog-ui.mjs

# 捕获 Chromium 的 OOM 原因；没有完整完成的轮次也会写 summary.json
DEBUG=pw:browser WXA_BROWSER_HEAP_MB=256 WXA_SWITCH_ROUNDS=3 \
WXA_CHROME=/path/to/chrome node scripts/check-app-catalog-ui.mjs

WXA_CHROME=/path/to/chrome pnpm exec vitest run \
  tests/unit/weixinJSContext.test.ts tests/e2e/catalog.test.ts \
  tests/e2e/compiledLazyPages.test.ts tests/e2e/compiledPageAliases.test.ts \
  tests/e2e/compiledPackage.test.ts tests/e2e/restoredDevtools.test.ts \
  tests/e2e/http-only.test.ts tests/e2e/isolatedContext.test.ts \
  --maxWorkers=1 --minWorkers=1
```

工作台服务仍是原 3000 端口，由现有 user systemd 服务持续运行；没有再换随机端口。用户端需要刷新整个工作台标签页以载入新版客户端。服务器内的浏览器测试与用户 Codex 内嵌浏览器是不同实例，本轮没有读取用户浏览器的进程日志，也没有把用户端恢复当作已确认事实。
