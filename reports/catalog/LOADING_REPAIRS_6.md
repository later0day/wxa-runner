# 50 项复测与按需加载修复

本轮保留全部 **50 项、15 个应用**，逐项冷启动复测；7615/7615 个逻辑入口、模板及页面 HTTP 地址检查通过。原严格规则要求配置中的所有路径都注册成页面、目标框架正确且没有浏览器/服务层运行错误，结果仍为 **0/50 全部满足**。资源入口、原始空工厂和账号错误仍保留，未通过改规则减少失败数。其余历史 1462 单元未重跑。

## 已修复并部署

- 手机编译包的组件被其他组件提前 require 时，工厂使用自己声明的路径注册，返回后恢复调用者上下文，保留 SDK 缓存。小象地址弹层原先遗漏的注册已恢复；正式端三个包分别 **55/55、44/44、43/43**，共 **142/142** 个真实组件注册成功，6秒探针无运行错误。原始 empty 页面仍为空。
- 增加按需 Page 入口，应用于已核对版本的美团9个包与转转post包。先注册工厂及公共组件，导航前自动执行目标 Page；坏入口被实际访问时继续抛出原始异常；保留失败避免编译运行时缓存部分导出使第二次访问静默白屏。美团 preview、闪购普通页及转转发布页不再受同包其他坏页连带阻断。
- 闪购使用 shangou/app.js 初始化真实 Cat；sgmsc-sub-3 滑动删除组件使用包内 BaseContext.rpxToPx，修正原先调用没有该方法的 wx 对象。该修补限定版本、文件完整SHA256及唯一匹配。
- 酒店列表资源包不再被无参数 archer.page() 空壳入口提前阻断；正式端注入后 **127/127** 个真实组件注册。直接导航错误 index 仍失败。

## 逐页与资源验证

转转 postparams 的二次访问问题已在真实包复现：修复前首次抛 typeCheck，第二次返回 navigateTo:ok 并进入未注册页面；修复后两次均保留原始异常，页面栈留在原页。[正式端前后记录](loading-repairs-6/failed-page-repeat.json)。新增回归使用保留部分导出的编译运行时，旧宿主失败、新宿主通过；同时验证后续正常页面仍可导航。

- 对美团受影响的 **58 个页面**分别冷启动后导航。初次2个启动超时均保留并独立重试；最终 **54/58** 注册成功。剩余4个为两处 caution（mix/Base缺失）、store-info-comment（Widget缺失）、storenew/store（原始use strict空工厂）。注册成功的页面仍可能因账号或业务参数失败。
- 转转5页在正式端逐页验证：**4/5** 注册成功；postparams 仍因真实 typeCheck 导出缺失失败。其余4页不再被它阻断。
- 额外 23 个资源注入探针中，识别的 **413/413** 个 component:true 组件均在相应 SDK 注册表中找到。零组件的SDK入口只记录模块定义/注入，不能据此称功能通过。民宿商品包的一次启动停滞保留，独立重试后注入成功；不以清空失败记录制造通过。
- 正式端复测8个美团首目标、转转5页、小象3包和酒店资源包；工作台实际点击小象、美团、同程3个切换按钮，核对iframe appid和页面。小象首屏本轮仍是“定位中”，未验证配送/下单。
- 真实基础库3.18.2回归 **8文件、42项通过、0跳过**：健康页面/组件渲染、点击更新、嵌套组件提前require、冷开/导航/返回、重复导航不重复注册、坏页连续两次保留原始异常且后续正常页仍可导航、旧编译包/插件/Glass Easel行为。运行时文件服务哈希与磁盘一致，128个来源入口SHA256均未变。

## 50项逐条结果

[逐项JSON](loading-repairs-6/per-item.json) · [严格50项快照](loading-repairs-6/rechecked-units.json) · [63个页面探针与原始超时](loading-repairs-6/page-probes.json) · [资源注册](loading-repairs-6/resource-probes.json) · [正式端](loading-repairs-6/production-probes.json) · [部署与哈希](loading-repairs-6/validation.json)

| # | 应用 / 分包 | 本轮实际处理 | 保留的阻塞与下一步 |
| --- | --- | --- | --- |
| 1 | 携程<br>`pages/bus/` | **资源注入已查明，严格检查仍失败**<br>额外冷启动注入：71 个真实模块定义，识别组件 10/10 注册； | 两个工厂仅有 use strict，均没有注册语句；汽车票主页面实际可见，失败的是这两个附属配置路径。<br>后续：核对同版本完整源包或确认路径已弃用；在确认前保留缺失注册，不能伪造页面。 |
| 2 | 朴朴超市<br>`packages/packageLive/` | **已复测，原阻塞仍存在**<br>在全新浏览器上下文复测导航，保留浏览器异常、服务层错误和实际页面状态。 | 裸路径没有 room_id，真实请求 /client/live/hub/room/undefined 返回 HTTP 200、errcode 40001、直播间不存在；静默登录另返 errcode 400000、code不能为空。catch 设置 FAIL 后继续 throw。<br>后续：从真实直播入口带入有效 room_id 再测；登录 code 按既定安排后接。不能用 HTTP 200 或短窗口没报错认定成功。 |
| 3 | 快团团<br>`packageActivity/` | **已复测，原阻塞仍存在**<br>在全新浏览器上下文复测导航，保留浏览器异常、服务层错误和实际页面状态。 | 页面 data.comprehensive 直接读未声明的 REC_UNIVERSAL_SRC.helpSellListComprehensive；扫描全部 JS 只在原 chunk 和拼接入口找到这一使用，没有找到该键的真实定义。<br>后续：找回同版本常量或实际共享模块导出；不能猜推荐来源 ID 或塞空对象。 |
| 4 | 拼多多<br>`package_activity/garden/` | **已复测，原阻塞仍存在**<br>在全新浏览器上下文复测导航，保留浏览器异常、服务层错误和实际页面状态。 | module 0 直接导出 getApp().cartoon.mobx，而当前宿主未提供 cartoon。包内 project.config 标识 mobile-cartoon-activity 和另一 appid wx77b94bccfe715880；尚不能仅据此断言版本错配。<br>后续：核对该活动 SDK 的真实宿主接入与 MobX 提供方；不把其他活动的 MobX 或假 cartoon 对象直接塞入。 |
| 5 | 拼多多<br>`package_activity/farm/` | **已复测，原阻塞仍存在**<br>在全新浏览器上下文复测导航，保留浏览器异常、服务层错误和实际页面状态。 | 原生异步栈定位 requireLogin 的失败回调：跳转 /pages/auth/auth 后无参数 reject；随后到风控页。接口实测包含 HTTP 424/error_code 40001。HTTP-only Socket 失败与后续真实 HTTP 已分别记录。<br>后续：后续接真实 code 和业务会话，并测试风控/活动入口；不把身份拒绝当成资源加载器丢代码。 |
| 6 | 拼多多<br>`package_activity/ranch/` | **已复测，原阻塞仍存在**<br>在全新浏览器上下文复测导航，保留浏览器异常、服务层错误和实际页面状态。 | 原生异步栈定位 requireLogin 的失败回调：跳转 /pages/auth/auth 后无参数 reject；随后到风控页。接口实测包含 HTTP 424/error_code 40001。HTTP-only Socket 失败与后续真实 HTTP 已分别记录。<br>后续：后续接真实 code 和业务会话，并测试风控/活动入口；不把身份拒绝当成资源加载器丢代码。 |
| 7 | 拼多多<br>`__wx__/` | **SDK 保留页仍未解决**<br>逐工厂确认 Page({}) 已实际执行，路由开始标记被消费；抓取所有被捕获异常，未发现 Page 构造异常。进一步核对应用及库组件空间、__wx__ 与 wx:// 路径。 | open-api-redirecting-page、choose-wifi-credential-page 仍未注册；现有 SDK/宿主没有提供完整原生页面链。<br>后续：需要对应原生能力的真实实现及注册协议；不能再以重跑 Page({})、改名称或补元信息视为修复。 |
| 8 | 同程旅行<br>`page/flight/asyncpkgs/pkga/` | **资源注入已查明，严格检查仍失败**<br>额外冷启动注入：2 个真实模块定义，识别组件 0/0 注册； | 该配置路径的原始工厂为空，或仅导出空对象；不是漏下载 app-service。逐个工厂长度和哈希见 source-evidence.json。<br>后续：找回对应真实页面实现，或用真实业务入口证明其仅用于分包资源；当前不把配置页缺失改成通过。 |
| 9 | 同程旅行<br>`page/flight/asyncpkgs/pkgc/` | **资源注入已查明，严格检查仍失败**<br>额外冷启动注入：40 个真实模块定义，识别组件 32/32 注册； | 该配置路径的原始工厂为空，或仅导出空对象；不是漏下载 app-service。逐个工厂长度和哈希见 source-evidence.json。<br>后续：找回对应真实页面实现，或用真实业务入口证明其仅用于分包资源；当前不把配置页缺失改成通过。 |
| 10 | 同程旅行<br>`page/flightcommon/async/` | **资源注入已查明，严格检查仍失败**<br>额外冷启动注入：71 个真实模块定义，识别组件 41/41 注册； | 该配置路径的原始工厂为空，或仅导出空对象；不是漏下载 app-service。逐个工厂长度和哈希见 source-evidence.json。<br>后续：找回对应真实页面实现，或用真实业务入口证明其仅用于分包资源；当前不把配置页缺失改成通过。 |
| 11 | 同程旅行<br>`page/flightcommon/hometab/` | **资源注入已查明，严格检查仍失败**<br>额外冷启动注入：33 个真实模块定义，识别组件 18/18 注册； | 该配置路径的原始工厂为空，或仅导出空对象；不是漏下载 app-service。逐个工厂长度和哈希见 source-evidence.json。<br>后续：找回对应真实页面实现，或用真实业务入口证明其仅用于分包资源；当前不把配置页缺失改成通过。 |
| 12 | 同程旅行<br>`page/train/12306/` | **资源注入已查明，严格检查仍失败**<br>额外冷启动注入：10 个真实模块定义，识别组件 8/8 注册； | 该配置路径的原始工厂为空，或仅导出空对象；不是漏下载 app-service。逐个工厂长度和哈希见 source-evidence.json。<br>后续：找回对应真实页面实现，或用真实业务入口证明其仅用于分包资源；当前不把配置页缺失改成通过。 |
| 13 | 苏宁易购<br>`packageSuxiaotuan/` | **已复测，原阻塞仍存在**<br>在全新浏览器上下文复测导航，保留浏览器异常、服务层错误和实际页面状态。 | CDP 栈为 onShow → checkLogin → checkAuthStatus → reject(undefined)；真实 authStatus 两次返回 status=UNKNOWN。另有 pmp.gif 的旧 TLS 上报错误，未把上报失败混为主因。<br>后续：接真实身份后重新验证状态；业务层应保留拒绝原因并呈现登录入口，不伪造已登录状态。 |
| 14 | 苏宁易购<br>`__wx__/` | **SDK 保留页仍未解决**<br>逐工厂确认 Page({}) 已实际执行，路由开始标记被消费；抓取所有被捕获异常，未发现 Page 构造异常。进一步核对应用及库组件空间、__wx__ 与 wx:// 路径。 | open-api-redirecting-page、choose-wifi-credential-page 仍未注册；现有 SDK/宿主没有提供完整原生页面链。<br>后续：需要对应原生能力的真实实现及注册协议；不能再以重跑 Page({})、改名称或补元信息视为修复。 |
| 15 | 当当购物<br>`pages/getDeposit/` | **已复测，原阻塞仍存在**<br>在全新浏览器上下文复测导航，保留浏览器异常、服务层错误和实际页面状态。 | 两个入口进入 minaLogin 链；真实 /mapi/mina/index.php HTTP 200 的 errorCode=96、errorMsg=请先登录。不是普通请求缺文件。<br>后续：code 接入后完成真实业务会话换取，分别验证安全中心和押金页；不能将 200 响应当作业务成功。 |
| 16 | 当当购物<br>`pages/security/` | **已复测，原阻塞仍存在**<br>在全新浏览器上下文复测导航，保留浏览器异常、服务层错误和实际页面状态。 | 两个入口进入 minaLogin 链；真实 /mapi/mina/index.php HTTP 200 的 errorCode=96、errorMsg=请先登录。不是普通请求缺文件。<br>后续：code 接入后完成真实业务会话换取，分别验证安全中心和押金页；不能将 200 响应当作业务成功。 |
| 17 | 京东<br>`pages/order_center/shared-async/` | **资源注入已查明，严格检查仍失败**<br>额外冷启动注入：7 个真实模块定义，识别组件 0/0 注册； | 入口只 require 6 个真实弹窗/组件模块，没有 Page 注册。本轮另记录服务层错误：Cannot read properties of undefined (reading 'limiter')；接口返回错误:[object Object]<br>后续：从订单页触发这些组件验证，不能把 shared-async/index 当成订单页面。 |
| 18 | 京东<br>`pages/content/` | **资源注入已查明，严格检查仍失败**<br>额外冷启动注入：24 个真实模块定义，识别组件 6/6 注册； | 视频主页面有真实注册；缺失的 preload/index 只导入 preload.js 并打印预加载配置。本轮另记录服务层错误：Cannot read properties of undefined (reading 'limiter')；接口返回错误:[object Object]<br>后续：验证视频入口及其预加载效果；保留辅助配置路径未注册的严格结果。 |
| 19 | 京东<br>`pages/common-components-2/` | **资源注入已查明，严格检查仍失败**<br>额外冷启动注入：51 个真实模块定义，识别组件 15/15 注册； | 倒计时组件有真实注册；缺失的是导出 initReportPv 的上报 SDK 文件。本轮另记录服务层错误：Cannot read properties of undefined (reading 'limiter')；接口返回错误:[object Object]<br>后续：从真实组件/页面调用 SDK 并核对上报，不应给 SDK 文件添加 Page。 |
| 20 | 京东<br>`pages/hourly_lbs/` | **资源注入已查明，严格检查仍失败**<br>额外冷启动注入：2 个真实模块定义，识别组件 0/0 注册； | 模块末尾导出 lbsInstance=E.getInstance()，正文是地址 SDK；没有页面注册。本轮另记录服务层错误：Cannot read properties of undefined (reading 'limiter')；接口返回错误:[object Object]<br>后续：验证真实地址消费者和定位/选择地址交互；该导出模块不能按 UI 页面补齐。 |
| 21 | 京东<br>`pages/common-js-lib/` | **资源注入已查明，严格检查仍失败**<br>额外冷启动注入：11 个真实模块定义，识别组件 0/0 注册； | 6 个缺失路径分别为订单接口类、插件导出、APM 初始化、广告初始化、消息中心、群标识工具；有真实逻辑但不注册 UI。本轮另记录服务层错误：Cannot read properties of undefined (reading 'limiter')；接口返回错误:[object Object]<br>后续：从各真实消费页面测试这些 API；保留 6 个配置路径的注册缺口。 |
| 22 | 京东<br>`pages/jdwebm/` | **资源注入已查明，严格检查仍失败**<br>额外冷启动注入：3 个真实模块定义，识别组件 0/0 注册； | 只导入 loadWebm 并打印其导出，不注册页面。本轮另记录服务层错误：Cannot read properties of undefined (reading 'limiter')；接口返回错误:[object Object]<br>后续：验证视频消费者对真实解码模块的调用，不创建伪造 WebM 页面。 |
| 23 | 小象超市<br>`asyncPackages/hotStartup/` | **组件注册修复已部署**<br>嵌套工厂按自己声明的路径注册；正式端 55/55 组件注册。 | pages/empty/index 原始工厂仍为空；没有伪造导航页面。<br>后续：资源加载和注册已验证；业务组件交互与账号流程需要分别验证。 |
| 24 | 小象超市<br>`asyncPackages/hotStartupSecond/` | **组件注册修复已部署**<br>嵌套工厂按自己声明的路径注册；正式端 44/44 组件注册。 | pages/empty/index 原始工厂仍为空；没有伪造导航页面。<br>后续：资源加载和注册已验证；业务组件交互与账号流程需要分别验证。 |
| 25 | 小象超市<br>`asyncPackages/coldStartup/` | **组件注册修复已部署**<br>嵌套工厂按自己声明的路径注册；正式端 43/43 组件注册。 | pages/empty/index 原始工厂仍为空；没有伪造导航页面。<br>后续：资源加载和注册已验证；业务组件交互与账号流程需要分别验证。 |
| 26 | 转转<br>`subPages/post/` | **连带阻断修复已部署**<br>整个 post 分包采用页面入口按需执行；正式端发布、发布成功、分类、品牌 4/5 页成功注册和导航。 | postparams 单独实测仍报 m.typeCheck 不是函数；原包缺少真实导出。<br>后续：找回对应 typeCheck 实现；发布全流程还需要真实身份、图片和业务参数。 |
| 27 | 七鲜超市<br>`pages/jdwebm/` | **资源注入已查明，严格检查仍失败**<br>额外冷启动注入：1 个真实模块定义，识别组件 0/0 注册； | Webpack 实际启动模块 36298 调用解码模块并传 business=sf_wxapp，没有 Page；源码没有丢失该入口。本轮另记录服务层错误：[object Object]<br>后续：验证真实视频消费者的解码能力，不能把初始化模块注册成空页面。 |
| 28 | 京喜（京喜自营）<br>`async-lib/` | **资源注入已查明，严格检查仍失败**<br>额外冷启动注入：4 个真实模块定义，识别组件 0/0 注册； | 模块仅加载 ./api 并 exports.default={}，不是页面定义。本轮另记录服务层错误：[object Object]；11<br>后续：从真实业务验证这些 API；配置页缺失仍保留。 |
| 29 | 美团<br>`waimai-mt-sub-101/` | **连带阻断修复已部署**<br>按导航执行 Page 入口，preview 原页面在正式端可以注册、导航，并进入业务自己的后续预览页。 | 实际访问 caution 仍报 mix 未定义；主包 openId 请求仍失败，预览会提示获取数据失败。<br>后续：caution 需要真实 Base/mix 实现；带真实订单参数、身份复测交易预览。 |
| 30 | 美团<br>`mobikeDynamic/` | **已复测，原阻塞仍存在**<br>在全新浏览器上下文复测导航，保留浏览器异常、服务层错误和实际页面状态。 | 共享请求代码在 getWxIds 异步返回后直接读 t.openId/t.openIdCipher；CDP 捕获 t 为 undefined 后抛 TypeError。单车还进入 account 真实登录入口；活动也受相同请求链阻断。<br>后续：保留真实身份失败并补异常分支；code 服务接入后验证 openId/session 与实际活动/订单入参，不构造凭据。 |
| 31 | 美团<br>`mobike/` | **已复测，原阻塞仍存在**<br>在全新浏览器上下文复测导航，保留浏览器异常、服务层错误和实际页面状态。 | 共享请求代码在 getWxIds 异步返回后直接读 t.openId/t.openIdCipher；CDP 捕获 t 为 undefined 后抛 TypeError。单车还进入 account 真实登录入口；活动也受相同请求链阻断。<br>后续：保留真实身份失败并补异常分支；code 服务接入后验证 openId/session 与实际活动/订单入参，不构造凭据。 |
| 32 | 美团<br>`zhenguo/` | **已复测，原阻塞仍存在**<br>在全新浏览器上下文复测导航，保留浏览器异常、服务层错误和实际页面状态。 | 已把真实 booking 页使用的 H5Dependence.init 配置前置，消除 perf 未初始化；冷开/导航 12 次的 7 组 SDK 引用均正确且目标页打开。6 秒内主包共享请求仍读取缺失的 openId，因此严格结果仍失败。<br>后续：保持初始化修补；后续接真实 code 获得身份，并保留 getWxIds 的失败原因，不能制造 openId 或吞掉错误。 |
| 33 | 美团<br>`zhenguo-component-filter/` | **资源注入已查明，严格检查仍失败**<br>额外冷启动注入：20 个真实模块定义，识别组件 14/14 注册； | 前置真实 H5 SDK 后原 perf 错误消失；该包自己的 index.js 仍只有 use strict，没有注册。本轮另记录服务层错误：Cannot read properties of undefined (reading 'openId')<br>后续：验证包内真实组件及其消费页面；若要求该 index 可导航，需要真实页面实现。 |
| 34 | 美团<br>`zhenguo-component-product/` | **资源注入已查明，严格检查仍失败**<br>额外冷启动注入：37 个真实模块定义，识别组件 0/0 注册； | 前置真实 H5 SDK 后原 perf 错误消失；该包自己的 index.js 仍只有 use strict，没有注册。本轮另记录服务层错误：Cannot read properties of undefined (reading 'openId')；[mt-weapp-request failed]: https://hreport.meituan.com/delivery/api/configFile, Cannot read properties of undefined (reading 'openId')<br>后续：验证包内真实组件及其消费页面；若要求该 index 可导航，需要真实页面实现。 |
| 35 | 美团<br>`zhenguo-component-booking/` | **资源注入已查明，严格检查仍失败**<br>额外冷启动注入：2 个真实模块定义，识别组件 0/0 注册； | 该入口只有 use strict，没有注册。本轮另记录服务层错误：Cannot read properties of undefined (reading 'openId')；[mt-weapp-request failed]: https://hreport.meituan.com/delivery/api/configFile, Cannot read properties of undefined (reading 'openId')<br>后续：验证包内真实组件及其消费页面；若要求该 index 可导航，需要真实页面实现。 |
| 36 | 美团<br>`waimai-mt-sub-1/` | **连带阻断修复已部署**<br>按导航执行 Page 入口，preview 原页面在正式端可以注册、导航，并进入业务自己的后续预览页。 | 实际访问 caution 仍报 mix 未定义；主包 openId 请求仍失败，预览会提示获取数据失败。<br>后续：caution 需要真实 Base/mix 实现；带真实订单参数、身份复测交易预览。 |
| 37 | 美团<br>`sgmsc-sub-main/` | **公共初始化和连带阻断修复已部署**<br>用 shangou/app.js 的真实 Cat 提供方，并按页面执行入口；正式端该包首个目标均成功注册、导航。 | store-info-comment 的 Widget 接口仍未提供；同包 storenew/store 原始工厂仅 use strict。业务仍存在未接 code 的 openId 错误。<br>后续：普通页加载已恢复；这两个具体原始入口及真实业务数据仍保留待解决。 |
| 38 | 美团<br>`sgmsc-sub-1/` | **公共初始化和连带阻断修复已部署**<br>用 shangou/app.js 的真实 Cat 提供方，并按页面执行入口；正式端该包首个目标均成功注册、导航。 | store-info-comment 的 Widget 接口仍未提供；同包 storenew/store 原始工厂仅 use strict。业务仍存在未接 code 的 openId 错误。<br>后续：普通页加载已恢复；这两个具体原始入口及真实业务数据仍保留待解决。 |
| 39 | 美团<br>`sgmsc-sub-2/` | **公共初始化和连带阻断修复已部署**<br>用 shangou/app.js 的真实 Cat 提供方，并按页面执行入口；正式端该包首个目标均成功注册、导航。 | store-info-comment 的 Widget 接口仍未提供；同包 storenew/store 原始工厂仅 use strict。业务仍存在未接 code 的 openId 错误。<br>后续：普通页加载已恢复；这两个具体原始入口及真实业务数据仍保留待解决。 |
| 40 | 美团<br>`sgmsc-sub-3/` | **公共初始化和连带阻断修复已部署**<br>用 shangou/app.js 的真实 Cat 提供方，并按页面执行入口；另将滑动删除组件的 rpxToPx 指向包内真实 BaseContext；正式端该包首个目标均成功注册、导航。 | store-info-comment 的 Widget 接口仍未提供；同包 storenew/store 原始工厂仅 use strict。业务仍存在未接 code 的 openId 错误。<br>后续：普通页加载已恢复；这两个具体原始入口及真实业务数据仍保留待解决。 |
| 41 | 美团<br>`sgmsc-sub-5/` | **公共初始化和连带阻断修复已部署**<br>用 shangou/app.js 的真实 Cat 提供方，并按页面执行入口；正式端该包首个目标均成功注册、导航。 | store-info-comment 的 Widget 接口仍未提供；同包 storenew/store 原始工厂仅 use strict。业务仍存在未接 code 的 openId 错误。<br>后续：普通页加载已恢复；这两个具体原始入口及真实业务数据仍保留待解决。 |
| 42 | 美团<br>`sgmsc-sub-6/` | **公共初始化和连带阻断修复已部署**<br>用 shangou/app.js 的真实 Cat 提供方，并按页面执行入口；正式端该包首个目标均成功注册、导航。 | store-info-comment 的 Widget 接口仍未提供；同包 storenew/store 原始工厂仅 use strict。业务仍存在未接 code 的 openId 错误。<br>后续：普通页加载已恢复；这两个具体原始入口及真实业务数据仍保留待解决。 |
| 43 | 美团<br>`hotel-list-sub-packages/` | **资源连带阻断修复已部署**<br>将错误空壳 index 的执行移到实际导航；正式端注入成功，127/127 个真实组件全部注册。 | 直接导航 index 仍会调用无参数 archer.page() 而失败；共享身份请求仍有错误。<br>后续：通过真实酒店列表入口验证这些组件及实际查询；不能把无参数 page() 改成假页面。 |
| 44 | 美团<br>`hotel-common/` | **资源注入已查明，严格检查仍失败**<br>额外冷启动注入：14 个真实模块定义，识别组件 0/0 注册； | hotel-common/index 的原始 Page({}) 有注册；缺失的 enter/index 是转导出 ../index 各字段的 barrel，不调用 Page。本轮另记录服务层错误：Cannot read properties of undefined (reading 'openId')；[mt-weapp-request failed]: https://hreport.meituan.com/delivery/api/configFile, Cannot read properties of undefined (reading 'openId')<br>后续：验证真实页面对 Alita 公共模块的调用，保留该配置路径未注册。 |
| 45 | 美团<br>`pepper/` | **已复测，原阻塞仍存在**<br>在全新浏览器上下文复测导航，保留浏览器异常、服务层错误和实际页面状态。 | 共享请求代码在 getWxIds 异步返回后直接读 t.openId/t.openIdCipher；CDP 捕获 t 为 undefined 后抛 TypeError。单车还进入 account 真实登录入口；活动也受相同请求链阻断。<br>后续：保留真实身份失败并补异常分支；code 服务接入后验证 openId/session 与实际活动/订单入参，不构造凭据。 |
| 46 | 唯品会<br>`vipshop/checkout/` | **已复测，原阻塞仍存在**<br>在全新浏览器上下文复测导航，保留浏览器异常、服务层错误和实际页面状态。 | 真实 /vips-mobile/rest/checkout/wap/amount/get_total/v2 返回 code=11003、user token not present；getAmount 的 catch 后 Promise.reject() 不传理由，并跳转真实登录页。<br>后续：取得业务 token 后再走真实购物车/结算入口；不能仅补订单参数或把结算错误吞掉。 |
| 47 | 唯品会<br>`vipshop/sharePrice/` | **已复测，原阻塞仍存在**<br>在全新浏览器上下文复测导航，保留浏览器异常、服务层错误和实际页面状态。 | CDP 确认 checkLoginStatus.fail 引发 reject(null)，另捕获 getProductRank 读取缺失 goodsList。真实 fightInfo HTTP 200 返回 code=10404、活动太火爆了，请稍后重试，且没有 data。<br>后续：从真实活动入口带入有效活动/商品参数并取得业务身份；对失败响应走业务错误状态，不能补造 goodsList。 |
| 48 | 唯品会<br>`vipshop/outlet/` | **已复测，原阻塞仍存在**<br>在全新浏览器上下文复测导航，保留浏览器异常、服务层错误和实际页面状态。 | CDP 异步链进入 initOnShowData 的 auth.promise 后无理由拒绝；同次商品分类接口可返回业务 200，说明不是所有数据都失败。实际路由还会进入 outlet/zone。<br>后续：验证真实认证流程和跳转后的页面；不能将商品接口正常误认为 auth Promise 已成功。 |
| 49 | 唯品会<br>`vipshop/shareActivity/oldBringNewV2/` | **已复测，原阻塞仍存在**<br>在全新浏览器上下文复测导航，保留浏览器异常、服务层错误和实际页面状态。 | CDP 定位到 fail 回调先 setData({isUnLogin:true})，随后 reject(null)；这是业务明确的未登录分支。<br>后续：保留未登录 UI，code 接入后取得真实会话并从真实活动入口复测。 |
| 50 | 淘宝闪购<br>`elecheck/` | **资源注入已查明，严格检查仍失败**<br>额外冷启动注入：5 个真实模块定义，识别组件 0/0 注册； | 页面入口只通过 Mor chunk IhZC 加载 ../index.js；后者为混淆的安全/心跳初始化模块，可见 heartbeat init success 等字符串，没有找到真实 Page 注册。本轮另记录服务层错误：[object Object]<br>后续：通过合法业务入口核对安全模块输出和依赖；不能用空 Page 替换安全模块。 |

## 重现

```bash
WXA_CATALOG_URL=http://localhost:3000 \
WXA_CATALOG_OUTPUT=logs/catalog/recheck-remaining \
WXA_FAILURES_FILE=reports/catalog/loading-repairs-6/remaining-failures.json \
WXA_OBSERVATION_MS=6000 WXA_ASYNC_STACKS=1 WXA_LOADING_JOBS=2 \
WXA_CHROME=/path/to/chrome node scripts/check-app-catalog.mjs
```

常规脚本现在额外记录待执行的页面入口、实际组件注册清单，并在导航异常时保留捕获到的原始异常和服务状态。严格结果继续包含未导航的配置路径，按需入口尚未执行也如实列出。

账号流程沿用用户决定：code API 后接。朴朴还需要有效room_id；唯品活动需要有效活动/商品参数；微信原生保留页需要真实接口及注册链；缺失常量、装饰器和原始空实现需要真实源码。上述内容未通过占位数据或空Page伪装为完成。

[上一轮证据](LOADING_REPAIRS_5.md)保留原始工厂、原生异步栈及真实后端拒绝；本轮全新观察优先，以逐项表明确写出的范围为准。
