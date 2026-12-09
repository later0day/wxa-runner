# 剩余 102 项的继续排查与修复

此文件保留上一轮 64 项失败快照；最新 **1458/1512、剩余 54 项** 见 [后续报告](LOADING_REPAIRS_3.md)。

更新：2026-12-09T12:07:57.496Z。正式服务：[业务工作台](http://localhost:3000/)。

## 实际结果

- 35 个小程序、1512 个加载单元：**1448 通过，64 失败**；资源 HTTP **11028/11028** 通过。
- 上一轮 102 项：本轮 39 项通过，63 项仍失败；另外 1 项出现页面异常。保留新异常，不把它从总数里扣掉。
- 39 项变化包含苏宁、当当四项未改代码的异步波动，不能全部归因为代码修复。唯品会原失败 34 项中的 31 项本轮通过；整应用为 98/101。
- 自动化回归：**96 个文件、1168 项通过，0 失败、0 跳过**；构建、lint、格式检查通过。首次新增测试发现直达分包绕过依赖的缺口，修复后的完整回归见 [原始输出](loading-repairs-2/regression.txt)。
- 首屏观察 28 个有内容、7 个空白。京东本轮快照为空白，独立重开有内容；旧构建也观察到空白，limiter 和业务接口错误保留，不能宣称首屏稳定。

## 本轮修复

1. **SDK 直接冷开分包也加载依赖。** 基础库自行请求 compiled-service 时，入口先加载声明依赖、登记正在加载状态，异常时清理。真实 SDK 回归验证循环依赖不重复执行、分包直接冷开和失败重试。
2. **叮咚买菜：** 缺失的 Webpack 模块 26ac 实际定义在 AsyncTabBarMinePage。为 868 版声明依赖，组件包自动加载真实 provider，整应用加载检查 82/82。
3. **去哪儿：** travel 仅调用缺失日期工具的 addDays(Date,1)。核对真实 CommonJS 导出后，3064 版精确映射到 pages/outlet/utils/date/math.js；验证闰年、二月天数和 2 月 28 日加一天，整应用 35/35。
4. **什么值得买：** 215 版两个原页面直接读取未声明 app.themeColor。在模块局部绑定真实 getApp()，整应用 36/36；冷开实际展示“关注服务号”页面，没有创建全局假 App。
5. **唯品会：** 原生 CDP 栈定位到首页 header 的全局 SelectorQuery。导航后异步回调会查询当前顶层页面，导致原节点不可见并 reject(undefined)。1418 版将查询绑定到所属 Page，保留真正节点不存在时的拒绝，未吞错误。正式端另做原 34 项复测，详见 [结果](loading-repairs-2/vip-production-recheck.json)。

源码修补使用版本、完整入口 SHA256、恰好一次的替换匹配校验；任一不符就报错。原始导入文件不写回，128 项历史来源哈希全部重新核对，结果见 [验证记录](loading-repairs-2/validation.json)。

## 独立冷启动与正式服务

8 个目标各做两次从首页导航、一次 URL 直接冷开，候选及正式端各 24 次。逐次保留原判定，并另列 loadingPassed；叮咚和唯品会用户页存在真实登录跳转，不能把“目标页面停留失败”改成账号通过。[完整记录](loading-repairs-2/cold-repeats.json)。

正式端 39/39 业务按钮完成切换与 appid 隔离检查；朴朴实际进入浏览模式显示商品价格；检查器、流量面板、两个内部 WebSocket 正常；原生 TCP 与 Cocos WebSocket 被 HTTP-only 策略拒绝后，调用方均完成真实 HTTP 200 回退。运行时文件实际响应 SHA256 与部署目录一致。该检查不等于小游戏玩法或账号业务全部可用。

![正式端关注服务号页面](loading-repairs-2/smzdm-focus.png)

## 剩余项与证据

| 类别 | 项数 |
| --- | ---: |
| 原包空页面工厂 | 10 |
| 微信客户端内置页 | 6 |
| 新增异步异常，未归因 | 1 |
| 快团团构建常量缺失 | 1 |
| 拼多多 cartoon 初始化 | 1 |
| 身份链 Promise 拒绝 | 7 |
| Glass Easel 注册及渲染 | 4 |
| 配置中的路由未注册 | 12 |
| 转转导出缺失 | 1 |
| 美团 React 运行时 | 3 |
| 美团 mix/Base 初始化 | 2 |
| 美团 perf 初始化 | 3 |
| 美团宿主适配器初始化 | 6 |
| 唯品会独立数据或请求异常 | 3 |
| 淘宝框架信息初始化 | 2 |
| 淘宝模块缓存初始化 | 2 |

- [逐项失败记录](loading-repairs-2/remaining-failures.json) 保留加载集合、缺失注册、页面异常和具体下一步；[原 102 项逐项对照](loading-repairs-2/previous-102-comparison.json) 不删除旧失败。
- 苏宁 doLoginS、拼多多 requireLogin、部分美团 getIndWxLogin 已抓到真实拒绝位置；code API 未配置，按照既定范围不生成假 code。不能由此推断所有 undefined 都是登录问题。
- [原 45 项异步诊断](loading-repairs-2/async-diagnostics-before-vip-repair.json) 通过 CDP 获取原生 Promise 父调用链，不改写 Promise.then，不消费拒绝。唯品会的 header 查询与登录问题分别归因。
- 美团 sgmsc 的宿主 sgAdapter.Cat、臻果 sdks.perf、maxRuntime/mc_one_runtime 等初始化仍缺失；拼多多 garden 读取 getApp().cartoon.mobx。[真实运行栈](loading-repairs-2/framework-root-causes.json) 保留异常，不填空框架对象。
- 淘宝主入口先遇到 baxiaMiniprogram.params 未初始化；Arsenal.systemInfo 为空、estore 未创建是后续表现。转转的 0be8 聚合模块确实没有调用方需要的 typeCheck 导出。
- 绿泡泡 Component builder 注册/渲染兼容仍未解决。在独立候选服务补齐 componentFramework 路由字段后，实测仍为 1/5、首屏空白；该候选改动已撤回，四项仍记失败。[实验记录](loading-repairs-2/glass-compat-experiment.json)。
- 原包空工厂路由、微信客户端 __wx__ 内置页继续失败；原始证据见 [空页面清单](loading-repairs/placeholder-routes.json)。不添加空 Page 伪造实现。
- 六项首次启动/导航超时独立复测，首次记录保留在 priorAttempts；朴朴结算页新增异常在当前与旧构建独立重开均未复现，首次快照仍记失败，见 [对照记录](loading-repairs-2/additional-pageerror-control.json)。京东首屏对照见 [记录](loading-repairs-2/startup-control.json)。原始数据在 logs/catalog/remaining-*。

运行方式与修补边界见 [多业务文档](../../docs/app-catalog.md)。上一轮 1410/1512、102 项快照见 [历史报告](LOADING_REPAIRS.md)。
