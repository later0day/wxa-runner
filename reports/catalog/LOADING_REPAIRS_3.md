# 64 项失败的继续修复与复测

本文件保留上一轮 1512 单元全量巡检与 54 项失败快照。后续 4 项修复及 50 项未解决问题见 [最新报告](LOADING_REPAIRS_4.md)。

正式服务仍为 `http://localhost:3000/`，桌面转发地址保持 `http://localhost:53194/`。代码提交：`c4c0e41`，分支 `fix/restore-deleted-v0.11`。

## 本轮结果

- 35 个小程序、1512 个加载单元：**1458 通过，54 失败**。HTTP 资源 **11028/11028** 可达；首屏观察为 29 个有内容、6 个空白。
- 上轮 64 项中，本轮 14 项通过、50 项仍失败；本轮另观察到 4 项异步异常，因此剩余是 54 项。
- 14 项包含 **8 项实际加载修复、4 项注册检查误报修正、2 项异步波动**。朴朴结算页和苏宁 packageMid 本轮通过，没有据此宣称修复了它们的身份流程。
- 首次完整巡检为 1447/1512、65 项失败。其中 11 项启动超时独立单并发冷开全部通过；首次记录保留在各单元 `priorAttempts` 和 [复测记录](loading-repairs-3/timeout-rechecks.json)，其余新增异常没有删除。
- 自动化全量回归 **97 个文件、1169 项通过，0 失败、0 跳过**；新增导航/返回用例后，两个相关文件再跑 **19 项通过**，合计覆盖 1170 个不同用例。见 [全量输出](loading-repairs-3/regression.txt)、[相关回归](loading-repairs-3/compiled-regression.txt)。构建、lint、格式检查通过。

这是主包/分包加载、注册、每包首个页面导航或注入和资源检查；不是所有业务页面、真实账号或交易流程的完整 E2E。

## 实际修复

1. **绿泡泡短剧：4 个原失败单元通过，整应用 5/5。** 手机包的 Glass Easel builder 真实存在于 SDK 注册表，但原路由没有传入渲染器和页面窗口配置。只增加 componentFramework 字段会被 SDK 重算覆盖；现在保留 Glass Easel WebView 配置，由 SDK 检查 glassEaselCompatible 后选择正确框架。主包、直接冷开分包、导航和返回均有真实 SDK 回归。相同新版检查下，旧运行时仍为 1/5、白屏，新运行时为 5/5。[前后对照](loading-repairs-3/glass-before-after.json)。
2. **美团 gc、酒店列表：2 个原失败单元通过。** 加载真实 mc-one-base-skyline 的 max-mini-sdk。酒店组件在读取 reactCompHelper 前，对酒店自己的 getWx 对象调用真实 SDK init；没有填充假的 maxRuntime。
3. **淘宝闪购：2 个消费者通过。** ele-order-detail、ele-cmp 声明对真实 ele-estore 包的依赖，由该包初始化实际 __moduleCache__。淘宝主入口的 baxiaMiniprogram.params 异常仍保留，不能据此称整应用已可用。
4. **美团 gnc 部分修复，整包仍失败。** 修复一处旧运行时名称并加载真实 mc-one-base，原先的 transformCustomStyle 异常已消失，13 页中 12 页注册。submitorder-hub 仍未进入原生 Page 注册，继续记失败。

版本限定的业务修补同时检查完整入口 SHA256 和恰好一次的文本匹配。128 个历史来源入口哈希全部保持不变，见 [完整验证记录](loading-repairs-3/validation.json)。

## 检查方法修正

注册检查现在同时读取 exparser 与 Glass Easel 的真实注册表，记录 registrationFrameworks。仅有 Glass Easel 定义的目标还要核对实际路由框架 targetFrameworkMatches，组件已注册但路由按 exparser 创建的白屏仍判失败。

携程、同程、京东快递、京东的四个 __wx__ 单元，在旧运行时使用双注册表检查也能通过，是原检查的误报修正。[旧运行时记录](loading-repairs-3/native-registration-audit-correction.json)。这不代表实现了微信客户端全部原生功能。

## 正式服务验证

- 9 个重点目标各做两次导航、一次直接冷开：候选端及正式端各 **27/27 加载检查通过**；各有 25/27 保持在目标页。gnc 两次被业务重定向回首页，原始严格结果保留，没有将其改成账号通过。[逐次记录](loading-repairs-3/cold-repeats.json)。
- **39/39** 工作台按钮完成业务切换和 appid/路径隔离验证；包括四个小游戏的身份与入口切换，不代表玩法全部通过。
- 朴朴实际点击进入浏览模式并显示商品价格；检查器、网络流量面板与内部 WebSocket 正常。
- TCP 和 Cocos 替换后的业务 WebSocket 在 HTTP-only 策略下触发错误、关闭，调用方完成真实 HTTP 200 回退。
- systemd 服务 active、NRestarts=0；实际响应的 host.js、frame.js、game.js SHA256 与部署目录一致。[部署证据](loading-repairs-3/production.json)。

绿泡泡当前已经渲染真实组件；列表数据尚未正常呈现，页面显示“获取列表异常 / 重试”。加载修复不等于这条业务数据链已通过。

![正式服务绿泡泡界面](loading-repairs-3/drama.png)

## 剩余项

[54 项逐条记录](loading-repairs-3/remaining-failures.json) 包含当前错误、缺失注册和下一步；[原 64 项逐条对照](loading-repairs-3/previous-64-comparison.json) 保留旧结果；[1512 项原始结果](loading-repairs-3/loading-units.json) 可复查每次执行。

- 美团闪购宿主链已找到 shangou/app.js 创建 sgAdapter.Cat，但实验继续报 Widget 未定义；该实验未部署。gnc 最后一页、mix/Base、H5 sdks.perf 仍需真实框架初始化链。[初始化实验](loading-repairs-3/framework-initialization-experiments.json)。
- 朴朴直播无 room_id 的巡检路由进入 initLiveRoom，请求失败后 catch 再次 throw；旧构建同样复现 undefined。本轮完整快照仍记失败。
- 当当 getDeposit/security 在更早的 102 项快照中已经失败，本轮再次出现 undefined，继续保留。
- 唯品会分享价页的 checkLoginStatus 拒绝 null，同时 getProductRank 有 goodsList 数据缺失；奥莱页定位到 initOnShowData → auth.promise()；支付页定位到 getAmount 的数据初始化拒绝。需要分别核对真实身份、活动/订单入参和响应。
- 上述异步诊断使用原生 CDP，不替换 Promise.then、不消费拒绝。[原生调用栈](loading-repairs-3/async-diagnostics.json)。code API 仍按既定范围留待接入，没有生成假 code 或开发者票据。
- 快团团构建常量、拼多多 cartoon.mobx、转转 typeCheck、淘宝框架信息，以及原包空工厂/未注册路由等，继续按逐项清单追踪真实提供方。

| 剩余类别 | 项数 |
| --- | ---: |
| 原包空页面工厂 | 10 |
| 朴朴直播请求拒绝 | 1 |
| 快团团构建常量 | 1 |
| 拼多多 cartoon 初始化 | 1 |
| 身份链 Promise 拒绝 | 6 |
| 客户端内置页 | 2 |
| 当当历史异步异常重现 | 2 |
| 配置路由未注册 | 12 |
| 转转导出缺失 | 1 |
| 美团 gnc 未完成注册 | 1 |
| 美团 mix/Base | 2 |
| 美团 perf 初始化 | 3 |
| 美团宿主适配器 | 6 |
| 支付页数据拒绝 | 1 |
| 唯品会身份或数据异常 | 3 |
| 淘宝框架信息 | 2 |

运行配置和重跑方法见 [多业务文档](../../docs/app-catalog.md)。上一轮 64 项基线见 [历史报告](LOADING_REPAIRS_2.md)。
