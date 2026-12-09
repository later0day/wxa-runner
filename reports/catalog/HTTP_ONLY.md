# HTTP-only 部署与 128 项复测

固定入口：[业务工作台](http://localhost:3000/)。基础库 3.18.2，运行器 0.11.0，`wxa-miniapp-preview.service` 已启用并运行。配置 `networkTransport: "http-only"` 同时作用于小程序与小游戏。

## 已完成的传输适配

TCP、UDP、QUIC、业务 WebSocket 明确失败，通过错误/关闭回调交给业务自己的 HTTP 回退；HTTP/HTTPS 正常发出。没有网关，不改写二进制协议地址。错误包含 `WXA_HTTP_ONLY`、`fallback: "http"`、`retryable: false`。流量面板显示拒绝记录和后续真实请求。

小程序与小游戏分别使用真实 SDK，验证五类传输失败后由业务回调发出 HTTP：每类一次错误、一次关闭、HTTP 200，零业务 WebSocket 连接。旧式 Socket 回调、关闭后写入、原生 TCP/UDP 接口别名、非 HTTP 请求/上传/下载也有定向覆盖。未配置该策略的项目保持原浏览器传输行为。

正式入口在浏览器中验证：同程逻辑层 TCP 失败后请求工作台 HTTP，返回 200 和 39 个业务；检查器 HMR WebSocket 保留，流量面板可打开。羊了个羊的 Cocos 会改写全局 WebSocket，改写后仍收到 error、close(1008)，状态 CLOSED，没有建立网络 WebSocket；业务错误回调随后完成 HTTP 200。见 [生产烟测](http-only/production-smoke.json)。

## 测试结果

- 完整回归：94 文件、1,152 项通过，0 失败、0 跳过。见 [原始输出](http-only/regression.txt)。
- 最后补齐官方 SDK 的 TCP/UDP 原生接口别名后，最终定向回归 4 文件、26 项通过。见 [原始输出](http-only/targeted.txt)。
- 核心构建、lint、差异检查通过。运行时和源码 SHA256、服务状态见 [validation.json](http-only/validation.json)。
- 真实 UI 快切 39/39 通过；这是 appid/路径隔离检查，不代表 39 个业务流程已跑通。见 [快切](http-only/switches.json)、[检查器](http-only/inspector.json)、[朴朴实际浏览](http-only/pupu-browsing.json)。

## 128 个历史失败项

逐项方案见 [REPAIR_PLAN.md](REPAIR_PLAN.md) 和 [repair-plan.json](repair-plan.json)：128 个唯一单元，分别列出入口、源码检索锚点、模块精确定义/同名候选、修复路径与验收步骤。符号位置只说明代码存在，不能冒充异常的因果堆栈。

本轮将这 128 个单元全部在新上下文冷启动复测：**104 个失败、24 个本次通过**。对这 24 个再次冷启动，**8 个再次通过、16 个重新失败**（唯品会 22 项中 8 项再次通过，苏宁 2 项均重新失败）。这些波动不能归功于传输修复，也不宣称已稳定恢复。见 [完整逐项复测](http-only/recheck.json)。未重跑其余 1,384 单元，未将局部结果拼成新的 1,512 项总通过数。

优先处理路径：

1. 小象 `9e6c.js` 精确定义实际存在，且同包先 require 后 define；京东 `pluginModule.js` 也存在于 union 包。需要修依赖时序/上下文，不能直接说文件没下载。
2. 同程多个缺失 ID 在其他目录有同名候选，需要逐调用核对相对路径、模块语义与版本；不能按文件名自动建立别名。
3. 京东 Taro、同程 setChanges、美团 React/mix/perf、叮咚 webpack、闪购模块缓存需追踪真实引导与状态对象。
4. 什么值得买的 app 自由变量、快团团构建常量需要匹配完整构建或业务源码修正。
5. 微信 `__wx__/` 内置功能页不能通过添加假 Page 消除；唯品会等 undefined Promise 拒绝仍需首个因果堆栈和请求证据。

## 真实小游戏仍有的阻塞

四个主入口执行、Canvas 绘制和流量面板均已检查；268 个代码入口 HTTP 与 SHA256 全部通过。完整玩法和真实登录未通过：

- [寻道大千](http-only/wx09a75a3a7bb79b59.json)：code API 未配置，另有监控回调缺失。
- [羊了个羊](http-only/wx141bfb9b73c970a9.json)：本轮上游 HTTP 请求超时；先前观察到 health 非标准 624 状态，不能当成成功。
- [王者荣耀小游戏](http-only/wx7437b500a81a396e.json)：记录了 4 次被禁用的 TCP 尝试；观察期间仍报更新连接失败，未看到成功的 HTTP 更新回退，另缺 Config/Revision、Config/SVN。
- [欢乐斗地主](http-only/wxd0e404d795ea6f80.json)：开放数据域画布、WACloud.stat 和 GameBase.uh 仍有异常。

运行器只能触发已有回退分支。业务没有 HTTP 分支、需要登录数据或缺少引擎能力时，仍保留实际失败；加载巡检与小游戏巡检因这些问题退出 1，不能记为全通过。
