# 0.11 恢复基线的验证证据

最新 4 项修复、264 单元复测和 50 项未解决问题见 [LOADING_REPAIRS_4.md](LOADING_REPAIRS_4.md)。上一轮 1512 单元全量巡检及下文原始基线均保留为历史结果。

以下保留 HTTP-only 前的完整历史基线。当前部署、1,152 项回归和原 128 项失败复测见 [HTTP_ONLY.md](HTTP_ONLY.md) 与 [最新验证数据](http-only/validation.json)。

2026-12-09，固定入口 [业务工作台](http://localhost:3000/)，由已启用的 wxa-miniapp-preview.service 常驻运行，最后检查 HTTP 200。

- 完整构建、最后一次小游戏运行时构建、lint 与 git diff --check 均通过。
- 最终完整回归：92 个测试文件、1,141 项通过，0 失败、0 跳过。含 10 项小游戏真实 SDK E2E、4 项导入检查、主包和分包 console 兼容，以及此前全部回归。见 [实际测试输出](evidence/regression.txt)。
- 正式入口实际点击 39 项快切，35 个小程序和 4 个小游戏的 appid/路径隔离均正确。见 [切换记录](evidence/switches.json)。此结果只验证切换，不表示 39 个业务的完整 E2E 通过。
- 四个游戏使用官方 WAGame 3.18.2，均执行主入口并绘制画面；全部 268 个声明脚本入口 HTTP/SHA256 一致。已实际打开流量面板并核对记录；引擎启动后 4/4 的点击均触发官方 wx.onTouchStart。见 [游戏画面及剩余阻塞](GAMES.md)、[输入实测](evidence/games/input.json)。完整登录和玩法未通过。
- 朴朴实际点击“不同意，进入浏览模式”，页面显示商品和价格。见 [浏览记录](evidence/pupu-browsing.json) 和 [截图](evidence/pupu-browsing.png)。未执行账号登录、下单或支付。
- 同程开发者面板实际内嵌预览启动，appid 正确，WebSocket 使用当前 appid 路径，流量面板可打开并显示请求。见 [检查器记录](evidence/inspector.json) 和 [截图](evidence/inspector.png)。小游戏使用自己的加载诊断与流量面板，尚未接入小程序页面树检查器。
- code API 的 GET/POST、wxid/appid、禁止浏览器替换 appid、失败/超时和未配置场景通过本地夹具验证。尚未收到真实接口及 wxid，真实登录未验证。

35 个小程序共检查 1,512 个加载单元：1,384 通过，128 未通过；30 个首屏检测到内容，5 个空白；11,028 个资源地址均返回 200。通过单元仍可能有运行时错误，未逐页面完成全部业务交互。见 [全量报告](AUDIT.md) 和 [逐项处理建议](FAILURES.md)。

本轮复测中，唯品会从 68/101 变为 46/101，苏宁从 54/56 变为 52/56；真实失败均予保留。唯品会抽样路径在关闭本轮 console/NativeGlobal 兼容后仍出现业务子上下文中的 undefined Promise 拒绝，尚不能将全部变化归为同一原因。叮咚两处及王者小程序的临时启动超时另起上下文重测通过；这些复测不掩盖仍可复现的错误。

运行时与相关源码 SHA256、服务状态、检查范围、退出状态见 [validation.json](validation.json)。加载和小游戏巡检因为仍有实际错误而退出 1；回归及 UI 快切检查退出 0。完整原始日志在本机 logs/catalog/。

![正式业务工作台](evidence/workbench.png)
