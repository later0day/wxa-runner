# 寻道大千：点击触发 dispatchEvent 类型错误

2026-12-11，原设备 `0428b577-4d5a-4a74-8808-975cb66d1793`，原包 `wx09a75a3a7bb79b59` v270，基础库 3.18.2。已修复、构建并部署到原 3000 服务。

## 根因与修复

静置启动没有复现，但实际点击 Canvas 后，touchstart、touchend 均在原包 `game.js:7035:162` 抛出 `dispatchEvent ... parameter 1 is not of type Event`。

Cocos 的触摸回调创建普通对象形式的 TouchEvent，调用裸变量 `document.dispatchEvent`。之前运行器将 `GameGlobal.document` / `window.document` 隔离为游戏适配器对象，却没有绑定裸变量 document，导致它仍指向浏览器原生 Document。原生 dispatchEvent 不能接收该普通对象。

现在每段游戏脚本的 document 都绑定到游戏 document，并在适配器赋值、defineProperty、删除时同步更新。因此在安装适配器之前注册的回调，以及后加载的分包闭包，使用同一游戏 document。保持全局 var 和严格模式；没有更改原包或放宽原生 EventTarget，也没有将普通对象伪造成浏览器可信事件。

## 验证

- 原设备使用实际鼠标点击 Canvas，经过运行器指针转触摸及官方 SDK 回调：修复前出现同一错误两条堆栈，修复后 errors、errorDetails、pageErrors 均为空，crashes 为 0。见 [before.json](./before.json)、[after.json](./after.json)。
- 27 项断言全部通过，无跳过：12 项官方小游戏 API、6 项同 appid 游戏设备存储/点击回归、9 项浏览器源隔离。新增用例在适配器安装前注册触摸回调，实际点击验证普通对象送达游戏适配器，浏览器原生 document 和另一设备均不接收。见 [regression.json](./regression.json)。
- 构建、类型生成、相关文件 lint、diff 检查通过。

本次确认的是点击分发异常修复，不将其扩大为完整游戏业务、支付或所有关卡验收。保留设备配置、缓存、代理与 code API；复验结束正常停止设备。

复现命令：`WXA_GAME_DEVICE_APPID=wx09a75a3a7bb79b59 WXA_GAME_DEVICE_DEPLOYED=1 WXA_GAME_DEVICE_TAP=1 WXA_GAME_DEVICE_OBSERVE_MS=8000 node scripts/check-game-device-storage.mjs`。只测试已停止的设备，不接管活动预览。
