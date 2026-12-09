# 正式入口的验证证据

2026-12-09，固定入口 `http://localhost:3000/`，由已启用的 `wxa-miniapp-preview.service` 常驻运行。

- `pnpm build` 通过；`pnpm exec oxlint --deny-warnings` 通过；`git diff --check` 通过。
- 最终完整回归：90 个文件、1,127 项通过，0 失败、0 跳过。包含真实 SDK 下的延迟 Page 注册、旧模板、Worker、文件读写、业务切换及 code API 测试。
- 正式入口实际点击 39 项业务切换：35 个预览的 appid/命名空间正确；4 个小游戏明确显示未支持且不加载空壳。见 [切换记录](evidence/switches.json)。这是切换功能验证，不能算作 39 个业务均已跑通。
- 朴朴实际点击“不同意，进入浏览模式”，页面显示商品和价格。见 [浏览记录](evidence/pupu-browsing.json) 和 [截图](evidence/pupu-browsing.png)。没有执行账号登录、下单或支付。
- 同程开发者面板实际内嵌预览启动完成，当前 appid 正确，WebSocket 使用当前 appid 的路径，网络流量面板可打开并显示请求。见 [检查器记录](evidence/inspector.json) 和 [截图](evidence/inspector.png)。
- code API 适配的 GET、POST、wxid/appid 传递、禁止浏览器替换 appid、错误/超时、无配置失败，使用本地测试服务验证。尚未收到真实接口地址、鉴权、返回格式和 wxid，真实登录未验证。

运行器自动加载依赖分包；编译包中 webpack 的延迟入口保留原页面上下文。修复后朴朴由白屏变为可展示，主包/分包检查由 9/27 提升为本轮的 26/27，尚有渲染错误。

全量业务结果为 1,399/1,512 个加载单元通过；29 个首屏检测到内容，6 个空白；4 个小游戏未支持；4 个声明版本的插件缓存缺失。可见内容可能是隐私/登录提示，无法代替完整业务验证。具体未通过项见 [逐业务报告](AUDIT.md)。

最终运行时文件 SHA-256、服务状态和统计见 [validation.json](validation.json)。原始完整日志在本机 `logs/catalog/`。

![正式业务工作台](evidence/workbench.png)
