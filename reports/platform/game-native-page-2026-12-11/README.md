# 小游戏原生半屏能力核对（2026-12-11）

## 原因与处理

官方 WAGame 3.18.2 导出了 `wx.createPageManager()`，但当前宿主采用其开发者工具运行路径；`load()` 会拒绝并返回 `WeChat developer tools currently do not support this feature.`。这个报错出自原生半屏页面能力，与 Canvas 绘制无关。

原包 `wx09a75a3a7bb79b59/subpackages/script/game.js` 的 `WecarePageManager` 在公益和游戏圈预加载/打开前检查工厂是否存在。此前运行器暴露了无法使用的工厂，导致该检查误判。

在执行插件和业务入口之前移除不可用工厂；如 SDK 提供 `canIUse`，对应能力及子能力返回 false，其他查询仍交回 SDK。运行诊断的 `unavailableApis` 明确保留能力名称和原因。没有修改原始包，也没有伪造加载成功或微信原生页面。

**公益、游戏圈等原生半屏页面仍不可用。本次修复的是错误的能力暴露和由此产生的可选预加载异常。** 不将这些原生功能计为通过。

## 验证

- 修复前，新增浏览器用例执行与原包一致的存在性检查和 `load()`，得到上述原文错误；用例失败。
- 修复后，23 项测试全部通过、零跳过：官方 WAGame、绘图像素、分包、插件、文件、code API 路由、设备存储隔离与重开恢复、包导入。详见 [regression.json](regression.json)。
- 服务部署后，通过平台实际打开现有设备 `0428b577-4d5a-4a74-8808-975cb66d1793`；从原包模块调用 `loadWeCare`、`showWeCare`、`showWeChatGamesCircleRecommend`。三者均由原包能力检查跳过并正常返回，零页面异常、零游戏运行异常。
- 原包入口和逻辑分包已执行，画布实际绘图；已人工查看 [公告画面](game-announcement.png)。这不代表登录后所有游戏玩法均完成验证。部署数据见 [deployed.json](deployed.json)。
- 构建、改动文件 lint、格式检查和 diff 检查通过。

保持原服务端口 3000；本次维护前无运行中的设备。验证结束停止了测试预览，释放控制权。维护前数据库及密钥备份位于 `/root/wxa/platform-data/backups/proxy-loading-2026-12-11T11-50-27-108Z/`。

## 后续：插件提示“未传入上报函数”

上述首次原包截图仍有 `[minigamefe KeyValueReporter]: 未传入上报函数。`，本节单独跟踪和修复这项问题。

原包腾讯插件 `wxaed5ace05d92b218` 从 `pluginEnv.reportKeyValue` 获取宿主上报函数，运行器此前只提供 `customEnv`，没有提供这个回调。当前为每个插件注入独立回调，记录 provider、key、value、immediately 和时间；接收目的地明确标为 `runner-local`。每个运行器仅保留最近 100 条，每条值至多 4,096 字符。没有屏蔽 console，也没有声称微信服务器收到这些数据。

新增用例在修复前因回调缺失而失败；修复后 24 项回归通过、零失败、零跳过，包含参数接收、插件归属和历史上限验证。详见 [plugin-report-regression.json](plugin-report-regression.json)。

部署后重新打开同一原包设备，实际插件产生 3 条 key 为 `26340` 的回调记录；游戏异常、页面异常、运行诊断均为空。原始记录值可能含业务信息，报告只保留 key、provider、目的地及值长度。见 [部署验证](plugin-report-deployed.json) 和 [无遮挡的公告画面](plugin-report-fixed.png)。

该修复不代表原生半屏、登录后全部玩法或腾讯遥测投递完成验收。维护前备份为 `/root/wxa/platform-data/backups/proxy-loading-2026-12-11T12-00-46-651Z/`；验证结束已停止测试预览。
