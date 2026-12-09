# 剩余 50 项逐项排查

本轮对 **15 个应用、50 个既有失败单元**重新实测。导航/注入完成后观察 **6 秒**，同步入口异常直接失败；浏览器异常和服务层捕获错误都计入结果。严格结果 **0/50 通过、50/50 失败**。没有删除任何未解决项，其余历史 1462 个单元未重跑。

## 已部署的部分修复

美团版本 1599 的 H5Dependence 在 getH5Base 读取 perf 前未初始化。现在复用原 booking 页面真实的 init 配置和包内 SDK，前置到该单例首次导出；限定完整源文件 SHA256、版本与唯一匹配。zhenguo、筛选组件、商品组件三处 perf 初始化异常消失。没有使用假 perf 或账号对象。

候选端、正式端分别进行 3 次主包导航和 3 次直接冷开，共 12 次；目标均打开，perf、lx、account、city、finger、event、page 七组引用全部等于原应用 SDK。**12 次严格结果仍均失败**：主包 utils/request.js 读缺失 openId 的错误在 6 秒内继续出现；两个组件包还各有原始空 index。不能据此称民宿业务通过。

正式服务保持 http://localhost:3000/，root 和王者/美团入口实测 HTTP 200。服务内实际返回新修补；host/frame/game 与部署目录哈希一致。128 个历史来源入口哈希全部未变。运行时实现无修改。正式工作台实际点击切换王者和美团 2/2，核对 iframe appid 和首屏内容；此项不代表业务通过。

## 此前短窗口为何会误判

原脚本在导航后只等 250ms，且通过判定遗漏了被 SDK 捕获并转发的服务层错误。本轮短窗口中有 4 项瞬时通过；延长观察并计入 runtimeErrors 后，50 项均仍有阻塞。已修改脚本默认观察 3000ms，支持 WXA_OBSERVATION_MS=6000；保存每项实际起止时间，严格检查两类错误。有限窗口仍不是完整业务 E2E。

## 每项证据及下一步

完整源码位置、SHA256、异常栈和真实响应在 [逐项 JSON](loading-repairs-5/per-item.json)、[50 项复测](loading-repairs-5/rechecked-units.json)、[源码工厂](loading-repairs-5/source-evidence.json)、[脱敏网络响应](loading-repairs-5/network-evidence.json)。下表保留所有项目，不把资源入口、空工厂或身份拒绝强行改绿。

| # | 应用 / 分包 | 具体位置与证据 | 下一步 |
| --- | --- | --- | --- |
| 1 | 携程<br>`pages/bus/` | **原始空工厂**<br>`pages/bus/obook/obook.js; pages/bus/book/x.js`<br>两个工厂仅有 use strict，均没有注册语句；汽车票主页面实际可见，失败的是这两个附属配置路径。 | 核对同版本完整源包或确认路径已弃用；在确认前保留缺失注册，不能伪造页面。 |
| 2 | 朴朴超市<br>`packages/packageLive/` | **页面参数及身份响应**<br>`packages/packageLive/pages/liveRoom/index; initLiveRoom`<br>裸路径没有 room_id，真实请求 /client/live/hub/room/undefined 返回 HTTP 200、errcode 40001、直播间不存在；静默登录另返 errcode 400000、code不能为空。catch 设置 FAIL 后继续 throw。 | 从真实直播入口带入有效 room_id 再测；登录 code 按既定安排后接。不能用 HTTP 200 或短窗口没报错认定成功。 |
| 3 | 快团团<br>`packageActivity/` | **包内缺失引用**<br>`packageActivity/b/b/a.js`<br>页面 data.comprehensive 直接读未声明的 REC_UNIVERSAL_SRC.helpSellListComprehensive；扫描全部 JS 只在原 chunk 和拼接入口找到这一使用，没有找到该键的真实定义。 | 找回同版本常量或实际共享模块导出；不能猜推荐来源 ID 或塞空对象。 |
| 4 | 拼多多<br>`package_activity/garden/` | **包内缺失引用**<br>`package_activity/garden/common.js / webpack module 0`<br>module 0 直接导出 getApp().cartoon.mobx，而当前宿主未提供 cartoon。包内 project.config 标识 mobile-cartoon-activity 和另一 appid wx77b94bccfe715880；尚不能仅据此断言版本错配。 | 核对该活动 SDK 的真实宿主接入与 MobX 提供方；不把其他活动的 MobX 或假 cartoon 对象直接塞入。 |
| 5 | 拼多多<br>`package_activity/farm/` | **业务登录失败**<br>`package_activity/farm/vendors.js → requireLogin`<br>原生异步栈定位 requireLogin 的失败回调：跳转 /pages/auth/auth 后无参数 reject；随后到风控页。接口实测包含 HTTP 424/error_code 40001。HTTP-only Socket 失败与后续真实 HTTP 已分别记录。 | 后续接真实 code 和业务会话，并测试风控/活动入口；不把身份拒绝当成资源加载器丢代码。 |
| 6 | 拼多多<br>`package_activity/ranch/` | **业务登录失败**<br>`package_activity/ranch/vendors.js → requireLogin`<br>原生异步栈定位 requireLogin 的失败回调：跳转 /pages/auth/auth 后无参数 reject；随后到风控页。接口实测包含 HTTP 424/error_code 40001。HTTP-only Socket 失败与后续真实 HTTP 已分别记录。 | 后续接真实 code 和业务会话，并测试风控/活动入口；不把身份拒绝当成资源加载器丢代码。 |
| 7 | 拼多多<br>`__wx__/` | **SDK 保留路径兼容**<br>`__wx__/open-api-redirecting-page.js; __wx__/choose-wifi-credential-page.js`<br>两个原始工厂确有 Page({})，模块已定义；逐一直接导航仍未进入当前 SDK 注册表。增加旧式 define 缺失的元信息也无效，该实验未部署。不能仅凭名称认定已实现微信原生能力。 | 继续核对 SDK 对 wx:// 与 __wx__/ 的保留路径、组件空间和原生页面实现；维持失败，不能复制空 Page 充数。 |
| 8 | 同程旅行<br>`page/flight/asyncpkgs/pkga/` | **原始空工厂**<br>`page/flight/asyncpkgs/pkga/pages/index.js`<br>该配置路径的原始工厂为空，或仅导出空对象；不是漏下载 app-service。逐个工厂长度和哈希见 source-evidence.json。 | 找回对应真实页面实现，或用真实业务入口证明其仅用于分包资源；当前不把配置页缺失改成通过。 |
| 9 | 同程旅行<br>`page/flight/asyncpkgs/pkgc/` | **原始空工厂**<br>`page/flight/asyncpkgs/pkgc/pages/index.js`<br>该配置路径的原始工厂为空，或仅导出空对象；不是漏下载 app-service。逐个工厂长度和哈希见 source-evidence.json。 | 找回对应真实页面实现，或用真实业务入口证明其仅用于分包资源；当前不把配置页缺失改成通过。 |
| 10 | 同程旅行<br>`page/flightcommon/async/` | **原始空工厂**<br>`page/flightcommon/async/pages/index/index.js`<br>该配置路径的原始工厂为空，或仅导出空对象；不是漏下载 app-service。逐个工厂长度和哈希见 source-evidence.json。 | 找回对应真实页面实现，或用真实业务入口证明其仅用于分包资源；当前不把配置页缺失改成通过。 |
| 11 | 同程旅行<br>`page/flightcommon/hometab/` | **原始空工厂**<br>`page/flightcommon/hometab/pages/index/index.js`<br>该配置路径的原始工厂为空，或仅导出空对象；不是漏下载 app-service。逐个工厂长度和哈希见 source-evidence.json。 | 找回对应真实页面实现，或用真实业务入口证明其仅用于分包资源；当前不把配置页缺失改成通过。 |
| 12 | 同程旅行<br>`page/train/12306/` | **原始空工厂**<br>`page/train/12306/setNewPassword/setNewPassword.js`<br>该配置路径的原始工厂为空，或仅导出空对象；不是漏下载 app-service。逐个工厂长度和哈希见 source-evidence.json。 | 找回对应真实页面实现，或用真实业务入口证明其仅用于分包资源；当前不把配置页缺失改成通过。 |
| 13 | 苏宁易购<br>`packageSuxiaotuan/` | **登录状态拒绝**<br>`utils/checkLogin.js; quan/index.onShow`<br>CDP 栈为 onShow → checkLogin → checkAuthStatus → reject(undefined)；真实 authStatus 两次返回 status=UNKNOWN。另有 pmp.gif 的旧 TLS 上报错误，未把上报失败混为主因。 | 接真实身份后重新验证状态；业务层应保留拒绝原因并呈现登录入口，不伪造已登录状态。 |
| 14 | 苏宁易购<br>`__wx__/` | **SDK 保留路径兼容**<br>`__wx__/open-api-redirecting-page.js; __wx__/choose-wifi-credential-page.js`<br>两个原始工厂确有 Page({})，模块已定义；逐一直接导航仍未进入当前 SDK 注册表。增加旧式 define 缺失的元信息也无效，该实验未部署。不能仅凭名称认定已实现微信原生能力。 | 继续核对 SDK 对 wx:// 与 __wx__/ 的保留路径、组件空间和原生页面实现；维持失败，不能复制空 Page 充数。 |
| 15 | 当当购物<br>`pages/getDeposit/` | **业务身份拒绝**<br>`components/minaLogin/index; pages/getDeposit/creditStatement`<br>两个入口进入 minaLogin 链；真实 /mapi/mina/index.php HTTP 200 的 errorCode=96、errorMsg=请先登录。不是普通请求缺文件。 | code 接入后完成真实业务会话换取，分别验证安全中心和押金页；不能将 200 响应当作业务成功。 |
| 16 | 当当购物<br>`pages/security/` | **业务身份拒绝**<br>`components/minaLogin/index; pages/security/index`<br>两个入口进入 minaLogin 链；真实 /mapi/mina/index.php HTTP 200 的 errorCode=96、errorMsg=请先登录。不是普通请求缺文件。 | code 接入后完成真实业务会话换取，分别验证安全中心和押金页；不能将 200 响应当作业务成功。 |
| 17 | 京东<br>`pages/order_center/shared-async/` | **配置中的资源/SDK 入口**<br>`pages/order_center/shared-async/index.js`<br>入口只 require 6 个真实弹窗/组件模块，没有 Page 注册。 | 从订单页触发这些组件验证，不能把 shared-async/index 当成订单页面。 |
| 18 | 京东<br>`pages/content/` | **配置中的资源/SDK 入口**<br>`pages/content/preload/index.js`<br>视频主页面有真实注册；缺失的 preload/index 只导入 preload.js 并打印预加载配置。 | 验证视频入口及其预加载效果；保留辅助配置路径未注册的严格结果。 |
| 19 | 京东<br>`pages/common-components-2/` | **配置中的资源/SDK 入口**<br>`pages/common-components-2/first_reportuv/first_reportuv_sdk.js`<br>倒计时组件有真实注册；缺失的是导出 initReportPv 的上报 SDK 文件。 | 从真实组件/页面调用 SDK 并核对上报，不应给 SDK 文件添加 Page。 |
| 20 | 京东<br>`pages/hourly_lbs/` | **配置中的资源/SDK 入口**<br>`pages/hourly_lbs/hourly_lbs.js`<br>模块末尾导出 lbsInstance=E.getInstance()，正文是地址 SDK；没有页面注册。 | 验证真实地址消费者和定位/选择地址交互；该导出模块不能按 UI 页面补齐。 |
| 21 | 京东<br>`pages/common-js-lib/` | **配置中的资源/SDK 入口**<br>`pages/common-js-lib/{hourly_order,plugins,sdk/apm,ad,message_center,set_gid}/*.js`<br>6 个缺失路径分别为订单接口类、插件导出、APM 初始化、广告初始化、消息中心、群标识工具；有真实逻辑但不注册 UI。 | 从各真实消费页面测试这些 API；保留 6 个配置路径的注册缺口。 |
| 22 | 京东<br>`pages/jdwebm/` | **配置中的资源/SDK 入口**<br>`pages/jdwebm/index.js`<br>只导入 loadWebm 并打印其导出，不注册页面。 | 验证视频消费者对真实解码模块的调用，不创建伪造 WebM 页面。 |
| 23 | 小象超市<br>`asyncPackages/hotStartup/` | **原始空工厂**<br>`asyncPackages/hotStartup/pages/empty/index.js`<br>三个启动资源包各自的 pages/empty/index.js 工厂正文均为 0 字节，没有 Page/Component 调用。 | 按资源包验证真实组件消费者；这些 empty 路径没有可展示业务，严格页面注册结果继续保留。 |
| 24 | 小象超市<br>`asyncPackages/hotStartupSecond/` | **原始空工厂**<br>`asyncPackages/hotStartupSecond/pages/empty/index.js`<br>三个启动资源包各自的 pages/empty/index.js 工厂正文均为 0 字节，没有 Page/Component 调用。 | 按资源包验证真实组件消费者；这些 empty 路径没有可展示业务，严格页面注册结果继续保留。 |
| 25 | 小象超市<br>`asyncPackages/coldStartup/` | **原始空工厂**<br>`asyncPackages/coldStartup/pages/empty/index.js`<br>三个启动资源包各自的 pages/empty/index.js 工厂正文均为 0 字节，没有 Page/Component 调用。 | 按资源包验证真实组件消费者；这些 empty 路径没有可展示业务，严格页面注册结果继续保留。 |
| 26 | 转转<br>`subPages/post/` | **包内缺失引用**<br>`subPages/post/postparams.js; webpack b671 → 0be8`<br>3 个方法装饰器调用 m.typeCheck；0be8 聚合 mutex/错误提示/WX 回调装饰器，但无 typeCheck 导出。全 JS 搜索只找到这 3 处调用的原 chunk 和拼接副本。 | 需同版本 typeCheck 的真实实现/正确导出模块；不能用空装饰器绕过参数校验。 |
| 27 | 七鲜超市<br>`pages/jdwebm/` | **配置中的资源/SDK 入口**<br>`pages/jdwebm/index.js`<br>Webpack 实际启动模块 36298 调用解码模块并传 business=sf_wxapp，没有 Page；源码没有丢失该入口。 | 验证真实视频消费者的解码能力，不能把初始化模块注册成空页面。 |
| 28 | 京喜（京喜自营）<br>`async-lib/` | **配置中的资源/SDK 入口**<br>`async-lib/index.js`<br>模块仅加载 ./api 并 exports.default={}，不是页面定义。 | 从真实业务验证这些 API；配置页缺失仍保留。 |
| 29 | 美团<br>`waimai-mt-sub-101/` | **包内缺失引用**<br>`waimai-mt-sub-101/packages/preview/caution.js`<br>完整原工厂仅调用 mp-perf.page(mix({},Base))；没有导入或定义 mix、Base。实际 preview.js 有完整实现，但被前面的 caution 执行错误阻断。 | 需找回同版本 caution 的真实 Base 和混合逻辑；不跳过错误工厂，也不借用其他业务页面。 |
| 30 | 美团<br>`mobikeDynamic/` | **共享身份请求链**<br>`主包 utils/request.js; mobikeDynamic/pages/card_sale/index`<br>共享请求代码在 getWxIds 异步返回后直接读 t.openId/t.openIdCipher；CDP 捕获 t 为 undefined 后抛 TypeError。单车还进入 account 真实登录入口；活动也受相同请求链阻断。 | 保留真实身份失败并补异常分支；code 服务接入后验证 openId/session 与实际活动/订单入参，不构造凭据。 |
| 31 | 美团<br>`mobike/` | **共享身份请求链**<br>`主包 utils/request.js; mobike/pages/casher/index`<br>共享请求代码在 getWxIds 异步返回后直接读 t.openId/t.openIdCipher；CDP 捕获 t 为 undefined 后抛 TypeError。单车还进入 account 真实登录入口；活动也受相同请求链阻断。 | 保留真实身份失败并补异常分支；code 服务接入后验证 openId/session 与实际活动/订单入参，不构造凭据。 |
| 32 | 美团<br>`zhenguo/` | **初始化已修，身份链仍失败**<br>`zhenguo/wp-h5-pages/index.js → pages/h5-common.js; 主包 utils/request.js`<br>已把真实 booking 页使用的 H5Dependence.init 配置前置，消除 perf 未初始化；冷开/导航 12 次的 7 组 SDK 引用均正确且目标页打开。6 秒内主包共享请求仍读取缺失的 openId，因此严格结果仍失败。 | 保持初始化修补；后续接真实 code 获得身份，并保留 getWxIds 的失败原因，不能制造 openId 或吞掉错误。 |
| 33 | 美团<br>`zhenguo-component-filter/` | **原始空工厂**<br>`zhenguo-component-filter/index.js`<br>前置真实 H5 SDK 后原 perf 错误消失；该包自己的 index.js 仍只有 use strict，没有注册。 | 验证包内真实组件及其消费页面；若要求该 index 可导航，需要真实页面实现。 |
| 34 | 美团<br>`zhenguo-component-product/` | **原始空工厂**<br>`zhenguo-component-product/index.js`<br>前置真实 H5 SDK 后原 perf 错误消失；该包自己的 index.js 仍只有 use strict，没有注册。 | 验证包内真实组件及其消费页面；若要求该 index 可导航，需要真实页面实现。 |
| 35 | 美团<br>`zhenguo-component-booking/` | **原始空工厂**<br>`zhenguo-component-booking/index.js`<br>该入口只有 use strict，没有注册。 | 验证包内真实组件及其消费页面；若要求该 index 可导航，需要真实页面实现。 |
| 36 | 美团<br>`waimai-mt-sub-1/` | **包内缺失引用**<br>`waimai-mt-sub-1/packages/preview/caution.js`<br>完整原工厂仅调用 mp-perf.page(mix({},Base))；没有导入或定义 mix、Base。实际 preview.js 有完整实现，但被前面的 caution 执行错误阻断。 | 需找回同版本 caution 的真实 Base 和混合逻辑；不跳过错误工厂，也不借用其他业务页面。 |
| 37 | 美团<br>`sgmsc-sub-main/` | **宿主初始化及 Widget 接口缺口**<br>`sgmsc-sub-main/adapter/monitor/owl.js → utils/base/widget.js`<br>首次读取 getApp().sgAdapter.Cat 失败。隔离实验加载真实 shangou/app.js 后，6/6 个包均继续失败在原始 Widget(...) 注册接口；只修 Cat 不能运行整包。 | 需要实现/恢复 Widget 的真实注册、属性、生命周期与模板语义，再接入 shangou 初始化；未部署只消除首个异常的半修补。 |
| 38 | 美团<br>`sgmsc-sub-1/` | **宿主初始化及 Widget 接口缺口**<br>`sgmsc-sub-main/adapter/monitor/owl.js → utils/base/widget.js`<br>首次读取 getApp().sgAdapter.Cat 失败。隔离实验加载真实 shangou/app.js 后，6/6 个包均继续失败在原始 Widget(...) 注册接口；只修 Cat 不能运行整包。 | 需要实现/恢复 Widget 的真实注册、属性、生命周期与模板语义，再接入 shangou 初始化；未部署只消除首个异常的半修补。 |
| 39 | 美团<br>`sgmsc-sub-2/` | **宿主初始化及 Widget 接口缺口**<br>`sgmsc-sub-main/adapter/monitor/owl.js → utils/base/widget.js`<br>首次读取 getApp().sgAdapter.Cat 失败。隔离实验加载真实 shangou/app.js 后，6/6 个包均继续失败在原始 Widget(...) 注册接口；只修 Cat 不能运行整包。 | 需要实现/恢复 Widget 的真实注册、属性、生命周期与模板语义，再接入 shangou 初始化；未部署只消除首个异常的半修补。 |
| 40 | 美团<br>`sgmsc-sub-3/` | **宿主初始化及 Widget 接口缺口**<br>`sgmsc-sub-main/adapter/monitor/owl.js → utils/base/widget.js`<br>首次读取 getApp().sgAdapter.Cat 失败。隔离实验加载真实 shangou/app.js 后，6/6 个包均继续失败在原始 Widget(...) 注册接口；只修 Cat 不能运行整包。 | 需要实现/恢复 Widget 的真实注册、属性、生命周期与模板语义，再接入 shangou 初始化；未部署只消除首个异常的半修补。 |
| 41 | 美团<br>`sgmsc-sub-5/` | **宿主初始化及 Widget 接口缺口**<br>`sgmsc-sub-main/adapter/monitor/owl.js → utils/base/widget.js`<br>首次读取 getApp().sgAdapter.Cat 失败。隔离实验加载真实 shangou/app.js 后，6/6 个包均继续失败在原始 Widget(...) 注册接口；只修 Cat 不能运行整包。 | 需要实现/恢复 Widget 的真实注册、属性、生命周期与模板语义，再接入 shangou 初始化；未部署只消除首个异常的半修补。 |
| 42 | 美团<br>`sgmsc-sub-6/` | **宿主初始化及 Widget 接口缺口**<br>`sgmsc-sub-main/adapter/monitor/owl.js → utils/base/widget.js`<br>首次读取 getApp().sgAdapter.Cat 失败。隔离实验加载真实 shangou/app.js 后，6/6 个包均继续失败在原始 Widget(...) 注册接口；只修 Cat 不能运行整包。 | 需要实现/恢复 Widget 的真实注册、属性、生命周期与模板语义，再接入 shangou 初始化；未部署只消除首个异常的半修补。 |
| 43 | 美团<br>`hotel-list-sub-packages/` | **无参数页面注册**<br>`hotel-list-sub-packages/index.js`<br>原始入口 require mtpt-async-entry.js 与 asyncLoadEntry.js 后直接调用 archer.page()；参数 undefined 在框架读取 onLoad 时抛错。 | 找回同版本真实页面配置，或证明它只用于加载资源后改用对应验证规则；不以 page({}) 掩盖缺少配置。 |
| 44 | 美团<br>`hotel-common/` | **配置中的资源/SDK 入口**<br>`hotel-common/alita-sub/alita-common/enter/index.js`<br>hotel-common/index 的原始 Page({}) 有注册；缺失的 enter/index 是转导出 ../index 各字段的 barrel，不调用 Page。 | 验证真实页面对 Alita 公共模块的调用，保留该配置路径未注册。 |
| 45 | 美团<br>`pepper/` | **共享身份请求链**<br>`主包 utils/request.js; pepper/pages/activities/join-group-assist-activity/index`<br>共享请求代码在 getWxIds 异步返回后直接读 t.openId/t.openIdCipher；CDP 捕获 t 为 undefined 后抛 TypeError。单车还进入 account 真实登录入口；活动也受相同请求链阻断。 | 保留真实身份失败并补异常分支；code 服务接入后验证 openId/session 与实际活动/订单入参，不构造凭据。 |
| 46 | 唯品会<br>`vipshop/checkout/` | **业务身份拒绝**<br>`checkout getAmount → get_total/v2`<br>真实 /vips-mobile/rest/checkout/wap/amount/get_total/v2 返回 code=11003、user token not present；getAmount 的 catch 后 Promise.reject() 不传理由，并跳转真实登录页。 | 取得业务 token 后再走真实购物车/结算入口；不能仅补订单参数或把结算错误吞掉。 |
| 47 | 唯品会<br>`vipshop/sharePrice/` | **身份及活动/响应结构**<br>`checkLoginStatus; getProductRank`<br>CDP 确认 checkLoginStatus.fail 引发 reject(null)，另捕获 getProductRank 读取缺失 goodsList。真实 fightInfo HTTP 200 返回 code=10404、活动太火爆了，请稍后重试，且没有 data。 | 从真实活动入口带入有效活动/商品参数并取得业务身份；对失败响应走业务错误状态，不能补造 goodsList。 |
| 48 | 唯品会<br>`vipshop/outlet/` | **业务认证 Promise**<br>`outlet/pages/index/index.initOnShowData → modules/auth.promise`<br>CDP 异步链进入 initOnShowData 的 auth.promise 后无理由拒绝；同次商品分类接口可返回业务 200，说明不是所有数据都失败。实际路由还会进入 outlet/zone。 | 验证真实认证流程和跳转后的页面；不能将商品接口正常误认为 auth Promise 已成功。 |
| 49 | 唯品会<br>`vipshop/shareActivity/oldBringNewV2/` | **业务登录失败**<br>`pages/home/home._checkLogin → checkLoginStatus.fail`<br>CDP 定位到 fail 回调先 setData({isUnLogin:true})，随后 reject(null)；这是业务明确的未登录分支。 | 保留未登录 UI，code 接入后取得真实会话并从真实活动入口复测。 |
| 50 | 淘宝闪购<br>`elecheck/` | **配置中的资源/SDK 入口**<br>`elecheck/pages/index.js → elecheck/index.js`<br>页面入口只通过 Mor chunk IhZC 加载 ../index.js；后者为混淆的安全/心跳初始化模块，可见 heartbeat init success 等字符串，没有找到真实 Page 注册。 | 通过合法业务入口核对安全模块输出和依赖；不能用空 Page 替换安全模块。 |

## 诊断边界与验证

重现本轮严格检查（需要设置本机 Chrome 路径）：

```bash
WXA_CATALOG_URL=http://localhost:3000 \
WXA_CATALOG_OUTPUT=logs/catalog/recheck-remaining \
WXA_FAILURES_FILE=reports/catalog/loading-repairs-5/remaining-failures.json \
WXA_OBSERVATION_MS=6000 WXA_ASYNC_STACKS=1 WXA_LOADING_JOBS=2 \
WXA_CHROME=/path/to/chrome node scripts/check-app-catalog.mjs
```

- 原生 CDP 记录 11 个异步入口；网络独立实测 13 个入口。朴朴的 room/undefined 返回“直播间不存在”；唯品结算返回 11003/user token not present；当当返回 96/请先登录；苏宁 authStatus=UNKNOWN。唯品砍价另有 getProductRank.goodsList 结构错误，未全部归成登录。
- 6 个闪购 MSC 包均验证真实 shangou/app.js 能提供 Cat，但随后仍缺 Widget 接口；未部署 Widget=Page 或只抹掉首个错误的方案。拼多多/苏宁两个保留页逐路由直开仍不注册，补旧 define 元信息也无效，实验结果保留。
- 真实 SDK 回归 **5 文件、33 项通过、0 跳过**；[输出](loading-repairs-5/regression.txt)。配置修补与核心自动加载分别验证，未把账号、交易、内部微信能力算作成功。
- [冷开/导航逐次记录](loading-repairs-5/cold-repeats.json)、[框架实验](loading-repairs-5/framework-experiments.json)、[原生异步栈](loading-repairs-5/native-async-stacks.json)、[部署和来源完整性](loading-repairs-5/validation.json)。
- 当前轮仍是 **50 项未解决、3 个包的初始化问题部分修复**。code 服务按既定安排后接；需要真实业务凭据或缺失的真实代码时，清单写明所缺内容，不伪造返回。

历史报告：[第 4 轮](LOADING_REPAIRS_4.md)。
