# 发布包加载修复与实际复测

本文件保留上一轮 102 项失败的历史快照。继续修复后的 **1448/1512、剩余 64 项** 与逐项证据见 [最新报告](LOADING_REPAIRS_2.md)。

生成时间：2026-12-09T10:36:07.331Z。正式入口：[业务工作台](http://localhost:3000/)。

## 已落地的修复

- 编译服务入口先处理同包中先 require、后 define 的依赖，保留早期 App 初始化、SDK 缓存、循环依赖和原页面路由。逻辑层使用准备后的入口，渲染层保留原模板脚本。
- 运行器区分正在加载/已加载，跨包 require 先初始化真实请求的模块；失败不记作加载成功。
- 同程三个错误路径使用同版本、已核对导出语义的精确别名；京东订单分包声明真实 Taro 初始化依赖；美团使用真实 one-mini-sdk 初始化模块。均校验版本和目标 define，不填假模块。
- 插件执行前安装宿主导出加载适配，保留 requireMiniProgram() 按插件配置 export 读取的语义与权限。京东真实冷启动中 union/pluginModule 缺失错误消失，另有 SDK 插件导出/重复导航测试；正式端重复冷开仍有 limiter 与接口错误，保留为未修复。

## 可重复通过的六个原失败加载单元

| 业务 | 分包 | 本轮最终全量检查 | 较早候选两轮冷开 |
| --- | --- | --- | --- |
| 同程旅行 | `page/agent/agentHotel/skills/` | 通过 | 通过 / 通过 |
| 同程旅行 | `page/mergeTrain/subGrab/` | 通过 | 通过 / 通过 |
| 同程旅行 | `page/hotel/pages/sky/hotel-list-sse/` | 通过 | 通过 / 通过 |
| 京东 | `pages/order_center/detail/` | 通过 | 通过 / 通过 |
| 京东 | `pages/order_center/list/` | 通过 | 通过 / 通过 |
| 美团 | `mc-one-base/` | 通过 | 通过 / 通过 |

京东、美团的加载/注册通过不等于完整账号业务通过。每轮 runtimeErrors 在 [重复验证数据](loading-repairs/fixed-repeats.json) 中保留；京东插件适配前的轮次仍有 pluginModule/limiter，美团仍有 openId 错误。

## 最终版本的完整检查

- 35 个小程序、1512 个加载单元：1410 通过，102 失败。11028/11028 个资源 HTTP 检查通过。
- 首屏检测到内容 29 个，空白 6 个；不是完整业务 E2E。
- 最初 128 个失败单元，本轮 44 个通过，84 个仍失败。仅六个重复冷开单元和有直接堆栈证据的模块问题归为本轮修复，其他变化包含网络/Promise 波动。
- 自动化回归：96 个文件、1,165 项通过，0 失败、0 跳过；lint、格式检查、构建与 diff 检查通过。详见 [验证数据](loading-repairs/validation.json) 与 [回归输出](loading-repairs/regression.txt)。
- 并发巡检的启动/导航超时单独复测，首次记录保留在 priorAttempts；重测结果不删除首轮失败证据。
- 本轮相对旧 128 项新增 18 个页面异常，均为 undefined/null 拒绝。相同 18 项用旧构建 e88a6ed 检查为 7 通过/11 失败，用当前版本复测为 6 通过/12 失败，差异仍未归因。全量快照保留这 18 个失败，未挑选通过结果覆盖。见 [对照数据](loading-repairs/pageerror-comparison.json)。
- 原 128 项涉及的业务入口 SHA256 全部保持不变，修复落在运行器和版本限定配置中。

| 业务 | 启动观察 | 加载单元通过/总数 |
| --- | --- | ---: |
| 携程 | startup-visible | 84/86 |
| 朴朴超市 | startup-visible | 27/27 |
| 微盟（官网） | startup-visible | 4/4 |
| 叮咚买菜 | startup-visible | 81/82 |
| 快团团 | startup-blank | 25/26 |
| 拼多多 | startup-blank | 13/17 |
| 同程旅行 | startup-visible | 121/127 |
| 得物App | startup-visible | 16/16 |
| 锅圈商城 | startup-visible | 20/20 |
| 绿泡泡短剧 | startup-blank | 1/5 |
| 王者荣耀 | startup-visible | 4/4 |
| 永旺(永旺到家) | startup-visible | 19/19 |
| 京东电器/京东MALL | startup-visible | 61/61 |
| 苏宁易购 | startup-visible | 51/56 |
| 京东快递 | startup-visible | 38/39 |
| 去哪儿 | startup-visible | 34/35 |
| 天猫优品 | startup-visible | 15/15 |
| 当当购物 | startup-visible | 94/96 |
| 爱回收 | startup-visible | 17/17 |
| 京东 | startup-visible | 123/130 |
| 小象超市 | startup-visible | 73/76 |
| 京东健康 | startup-blank | 5/5 |
| 闲鱼 | startup-visible | 12/12 |
| 转转 | startup-visible | 20/21 |
| 七鲜超市 | startup-visible | 47/48 |
| 美团闪购 | startup-visible | 29/29 |
| 永辉生活+ | startup-visible | 15/15 |
| 京喜（京喜自营） | startup-visible | 37/38 |
| 美团 | startup-visible | 151/171 |
| 快乐猴 | startup-visible | 19/19 |
| 京东金融/京东白条分期 | startup-blank | 1/1 |
| 唯品会 | startup-visible | 67/101 |
| 什么值得买 | startup-visible | 34/36 |
| 淘宝闪购 | startup-blank | 51/57 |
| 拍机堂 | startup-visible | 1/1 |

## 正式地址验证

- 工作台、同程检查器、京东 app-info 与三个运行时文件均 HTTP 200；服务端文件 SHA256 与实际返回一致。systemd 服务 active/enabled，本次部署后未自动重启。
- 正式端六个修复目标再冷开均通过。39 项实际快切首轮 38 通过；王者小程序首次启动超时，独立重开通过，保留两轮证据。这只验证切换、appid 和路径隔离。
- 朴朴实际点击进入浏览模式，显示商品与价格；同程检查器与流量面板可见，两个内部 WebSocket 正常。HTTP-only 的原生 TCP 与 Cocos WebSocket 失败后均由调用方完成真实 HTTP 200 回退。
- 京东插件配置的宿主导出已在正式端两次独立冷开读取成功；两轮仍出现 limiter 和业务接口错误，未宣称账号流程或所有运行时错误通过。

![正式工作台与最新验证记录](loading-repairs/workbench-latest.png)

## 剩余失败与下一步

[全部 102 个失败单元](loading-repairs/remaining-failures.json) 包含具体分包、缺失注册、异常和当前页面；[全量结果](loading-repairs/loading-units.json) 保留所有通过单元的 runtimeErrors。

[空页面工厂证据](loading-repairs/placeholder-routes.json) 找到 11 个未注册路由：原始工厂为空或仅导出空对象。包括同程工具/资源分包与小象的 empty 路由。这些包可以注入真实工具代码，但无法把空工厂当作可用页面；页面验收仍失败。需要匹配版本的页面实现或业务实际入口，不添加假 Page。

- 小象三个包的 9e6c 前向定义异常已修复；剩余 empty 路由不注册，和先前模块缺失分开记录。
- 去哪儿 common/utils/date/math.js 无精确定义。三个候选 math.js 的导出结构与方法不同（默认导出/CommonJS、addDays/isBefore 不同），不能靠同名猜别名；需匹配构建或逐调用点补实际实现。
- 美团两处 mix/Base、快团团 REC_UNIVERSAL_SRC、什么值得买自由变量 app 等保留原始异常；没有可信初始化值时不伪造全局。
- 绿泡泡的 Component builder/注册与渲染仍未完成兼容，白屏保留。__wx__ 内置功能页需要微信客户端能力，不能冒充普通业务页面。
- 唯品会、朴朴等 undefined Promise 拒绝仍未归因；对照旧正式服务的朴朴检查同为 21/27，但失败分包会波动。未吞异常、未统一归为登录。
- 真实 code API 尚未提供，按既定范围未联调账号流程；HTTP-only 继续触发业务自身回退，业务没有回退时仍失败。小游戏原生能力和上游资源阻塞未在本轮宣称已修复。

运行与配置见 [多业务文档](../../docs/app-catalog.md)。原始本地记录：logs/catalog/repair-release/；上一轮完整原始检查：logs/catalog/repair-final/。
