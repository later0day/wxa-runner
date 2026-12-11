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
