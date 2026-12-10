# 同程旅行 965 首页布局修复

2026-12-10；wxa-runner 0.11，基础库 3.18.2，设备 xcx4 的指纹副本（440×956，底部安全区 34px）。

## 原因

截图中的折扣图片、关闭按钮被放大，优惠券提示贴在城市选择区域，是跨分包组件样式缺失的结果。

基础库通过一次 loadJsFiles 请求加载主包、finger 分包和优惠券插件的 140 个逻辑脚本路径。其中包含 `page/home/subPackages/finger/__plugin__/wxf3f436ba9bd4be7b/components/coupon/send-coupon/send-coupon.webview.js` 等路径。旧实现只识别普通包的聚合入口；遇到插件组件路径时整批拒绝，finger/mall 的样式也没有执行。组件模板与业务数据已经加载，未得到样式的图片落回 320×240，浮层回到普通文档流。

此外，源码编译模式已将 CSS env/constant 安全区函数替换为设备 CSS 变量，发布包模式没有经过这一转换。桌面浏览器返回零安全区，导致底部标签文字与 Home 横条重叠。

## 修复

- 从本地插件归档中真实存在的 HTML 组件清单生成脚本路径映射，映射到该插件版本的 pageframe.js。保留分包归属，不按任意文件名猜测。
- 普通包与插件混合批次先完整校验，再分别执行各自聚合入口；同一上下文只执行一次。未知插件、错误所属包、目录穿越仍明确失败。
- 初始和后续异步渲染入口通过声明文件白名单提供，统一转换发布包与插件中的安全区样式。原始业务包文件保持原样。
- 安全区转换提取为共享纯函数，源码模式的原有导出和行为保留。

## 实测

| 检查 | 修复前 | 修复后 |
| --- | --- | --- |
| 首页样式表 | 24 | 100 |
| 默认 320×240 图片 | 5 张 | 0 张 |
| 折扣卡片装饰图 | 320×240、普通布局 | 约 117×59、绝对定位，符合包内 200×100rpx 样式 |
| 浮层关闭图片 | 默认大图 | 约 21×21 |
| 自绘 TabBar 底部间距 | 0px | 34px |
| 原始分包视图 | 仅 app-wxss.js | 主包、finger、mall 和优惠券插件视图入口 |

部署前后均使用真实 Chromium 和真实业务包；平台数据库只读，测试另建临时数据目录。部署后分别复制已保存数据与使用空数据进行实际 UI 回归：两个状态均无浏览器 pageerror，所有捕获的 loadJsFiles 批次成功，酒店标签显示酒店搜索内容，点击火车票后返回查询表单。

初次并行实测有两次未在采样时观察到线上折扣卡片，断言失败；未将其计为通过。随后部署后串行复测的保存态、新状态均通过。此记录验证具体布局和交互，不代表线上业务接口在所有时段稳定，也不验证登录、下单、支付或开票。

64 项相关测试通过（6 个文件）：compiledStyles、compiledPackage、compiledGlass、compiledLazyPages、plugin、builder。新增覆盖普通包/插件混合批次、错误路径整批拒绝、初始/异步/插件安全区样式；原有缺样式负向对照仍能复现错误。

部署保留原公共服务端口 3000，HTTP 200。更新前已备份旧构建与数据库；管理员、包记录、519 个模板、设置与 4 台设备 ID 核对保留。现有业务兼容问题与历史报告未改判。

[修复前截图](tongcheng-layout-before.png) · [修复后截图](tongcheng-layout-after.png)

[保存态浏览器证据](tongcheng-layout-saved.json) · [新状态浏览器证据](tongcheng-layout-fresh.json)

复跑：

```sh
node scripts/check-tongcheng-layout.mjs
WXA_FRESH_STATE=1 node scripts/check-tongcheng-layout.mjs
```

需原业务包、本地平台数据和 Chrome；支持 WXA_PLATFORM_DATABASE、WXA_CHECK_CORE_DIR、WXA_CHROME。该检查依赖线上折扣卡片数据实际返回；不通过伪造业务响应使断言通过。测试输出保存在 logs/platform/tongcheng-layout-*。
