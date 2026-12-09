# 发布包全局加载审计（2026-12-09）

目标：wx336dcaf6a1ecf632，发布包版本 965，运行器 0.11.0，基础库 3.18.2。分包应由运行器自动加载，用户不需要手工执行加载步骤。

## 本次修复与验证

- 普通导航、redirectTo、reLaunch 在创建页面前自动注册目标分包。保留上次已修复的行为。
- 新补齐同步跨包 require：由 SDK 报告的模块路径定位清单中对应分包，注入后继续原调用；不替换 SDK 的缓存、循环依赖或 require.async。仅加载已声明的分包。
- 内联脚本执行失败不再误报 injectSubPackages:ok；失败包从已加载集合移除，依赖修复后可重试，成功后仍只执行一次。bootstrap 也在执行成功后才标记完成。
- 分包 name/alias 先转换为真实 root 再注入。
- SDK 会重建 __wxConfig 并丢弃自定义字段，初始化钩子由发布包入口显式传入清单；在业务 define 之前安装，覆盖直达和后续导航。
- 发布包 E2E 12 项通过，覆盖同步跨包加载、去重、执行失败与重试、别名、冷导航、redirectTo/reLaunch、require.async、直达、缓存插件和 Worker。
- 全量回归：87 文件、1112 项通过，0 失败、0 跳过。build、lint 通过。
- 真实酒店选城往返复测通过；脚本增加面板切换后 1.2 秒等待，避免点击尚在切换的业务入口，并保留失败检查点。
- 城市页停留 30 秒：累计请求 26→27 后保持不变，最后 15 秒新增 0；包内压缩 Worker 实际返回通过。

## 清点与结果

| 检查 | 结果 |
|---|---|
| 主包 + 分包逐个隔离执行 | 127 个单元，118 完整通过，9 未通过；修复前仅 110 完整通过 |
| 页面与资源入口 | 527 路由、127 逻辑入口、127 模板入口、14 插件脚本入口，共 795 地址均返回 HTTP 200 |
| 分包清单 | 126 个，其中 15 个标记独立；另有 5 个纯 skills 包没有页面 |
| 页面注册 | 521 个非插件路由中，511 个登记在 SDK 组件注册表，10 个未登记；6 个插件页面走插件机制 |
| 真实 UI 入口 | 35 项；6 个首页面板可见，其余结果逐项列在下表 |
| 插件 | 10 个声明，7 个有缓存，3 个缺缓存；在线权限和全部真实组件未验证 |

“包通过”只证明本次脚本执行与 SDK 注册通过；HTTP 200、地址变化、pageData 非空均不能单独证明页面可见或业务成功。

## 35 个真实入口

每个入口使用新的浏览器上下文，从首页控件点击；没有提交订单、购买、账号授权或表单。H5 读取可见子 frame，不把隐藏缓存 iframe 的脚本文字当作页面显示。

| 类型 | 入口 | 结果 | 说明 |
|---|---|---|---|
| 首页面板 | 机票 | 面板可见 | 仅验证入口与展示，没有完成后台账号、预订、支付等业务流程。 |
| 首页面板 | 火车票 | 面板可见 | 仅验证入口与展示，没有完成后台账号、预订、支付等业务流程。 |
| 首页面板 | 酒店 | 面板可见 | 仅验证入口与展示，没有完成后台账号、预订、支付等业务流程。 |
| 首页面板 | 汽车船票 | 面板可见 | 仅验证入口与展示，没有完成后台账号、预订、支付等业务流程。 |
| 首页面板 | 打车租车 | 面板可见 | 仅验证入口与展示，没有完成后台账号、预订、支付等业务流程。 |
| 首页面板 | 门票 | 面板可见 | 仅验证入口与展示，没有完成后台账号、预订、支付等业务流程。 |
| 选择器 | 火车票选择器 | 展示页可见 | 选城列表正常；未提交查询或订单。 |
| 选择器 | 机票选择器 | 展示页可见 | 选城列表正常；深层机票同步跨包依赖也已修复。 |
| 选择器 | 酒店选择器 | 展示页可见 | 选城列表正常；另验证选择上海、再次进入并选择深圳返回。 |
| 选择器 | 汽车船票选择器 | 仍为空白，未通过 | bus webview 逻辑和页面实例均已创建，但 src 没有生成、没有嵌入网页；业务 onLoad 先等待 fnGetLoginInfo，失败 catch 为空。 |
| 选择器 | 打车租车选择器 | 外嵌网页服务/授权错误 | 航站楼入口进入 open.weixin.qq.com OAuth 页面后显示 Oops! Something went wrong:(。 |
| 选择器 | 门票选择器 | 展示页可见 | 仅验证入口与展示，没有完成后台账号、预订、支付等业务流程。 |
| 底部导航 | 首页 | 展示页可见 | 仅验证入口与展示，没有完成后台账号、预订、支付等业务流程。 |
| 底部导航 | 订单 | 显示但有错误 | 页面可见，但记录 get unionid fail；没有验证真实订单数据。 |
| 底部导航 | 我的 | 展示页可见 | 仅验证入口与展示，没有完成后台账号、预订、支付等业务流程。 |
| 底部导航 | 目的地 | 展示页可见 | 仅验证入口与展示，没有完成后台账号、预订、支付等业务流程。 |
| 产品入口 | 程心AI | 仍为空白，未通过 | 分包、页面注册和实例均正常；观察 15 秒 homeReady=false、historyPending=true，配置/会话请求尚未发出。源码链 getCommonHeader → login → getUnionid(callback) 只有成功 resolve，未登录时 Promise 不结束。 |
| 产品入口 | 低价打车 | 展示页可见 | 仅验证入口与展示，没有完成后台账号、预订、支付等业务流程。 |
| 产品入口 | 借钱 | 未发生页面跳转 | 点击后仍在首页，SDK 报 SystemError(appServiceSDKScriptError)，未验证外部业务可用。 |
| 产品入口 | 船票游船 | 外嵌网页服务/授权错误 | H5 OAuth 页面返回 Oops! Something went wrong:(。 |
| 产品入口 | 钟点房 | 页面提示账号异常 | H5 可显示，随后提示“您的账号异常，请稍后重新尝试”。 |
| 产品入口 | 旅游度假 | 仍为空白，未通过 | pubBusiness 分包已加载、页面已注册、实例已创建，页面仍为空白；渲染/业务条件原因未完全定位。 |
| 产品入口 | 签证办理 | 外嵌网页服务/授权错误 | H5 OAuth 页面返回 Oops! Something went wrong:(。 |
| 产品入口 | 公交地铁 | 未发生页面跳转 | 点击后仍在首页，SDK 报 SystemError(appServiceSDKScriptError)，未验证外部业务可用。 |
| 产品入口 | 一日游 | 展示页可见 | 仅验证入口与展示，没有完成后台账号、预订、支付等业务流程。 |
| 产品入口 | 跟团游 | 展示页可见 | 仅验证入口与展示，没有完成后台账号、预订、支付等业务流程。 |
| 产品入口 | 周边游 | 外嵌网页服务/授权错误 | H5 OAuth 页面返回 Oops! Something went wrong:(，另有 403。 |
| 产品入口 | 免押租车 | 外嵌网页服务/授权错误 | H5 OAuth 页面返回 Oops! Something went wrong:(。 |
| 产品入口 | 演出赛事 | 显示但有错误 | 演出列表可见；仍有 H5 桥 hideShareMenu 未实现等错误。 |
| 产品入口 | 电影票 | 显示但有错误 | 影片列表可见；仍有 403 和浏览器禁止跨 frame 导航的错误。 |
| 产品入口 | 港澳酒店 | 显示但有错误 | 列表框架可见，后台返回 NOT_LOGIN，页面显示暂无结果/请重试。 |
| 产品入口 | 保险服务 | 显示但有错误 | 保险产品页可见，仍记录网页脚本异常；没有投保或账号业务验证。 |
| 产品入口 | 旅途好物 | 展示页可见 | 仅验证入口与展示，没有完成后台账号、预订、支付等业务流程。 |
| 产品入口 | 短租 | 展示页可见 | 仅验证入口与展示，没有完成后台账号、预订、支付等业务流程。 |
| 产品入口 | 企业商旅 | 展示页可见 | 仅验证入口与展示，没有完成后台账号、预订、支付等业务流程。 |

## 未通过的 9 个加载单元

| 分包 | 原因 | 未登记页面数 |
|---|---|---|
| `page/agent/agentHotel/skills/` | 当前包内引用的模块路径无完全匹配的定义；加载明确失败，不标记已加载。 `page/agent/agentHotel/skills/hotel/apis/getHotelDetail.js` | 0 |
| `page/flight/asyncpkgs/pkga/` | 存在空实现页面：模块仅 use strict 或 module.exports={}，不注册页面；直达时复现 setChanges 白屏。 | 1 |
| `page/flight/asyncpkgs/pkgc/` | 存在空实现页面：模块仅 use strict 或 module.exports={}，不注册页面；直达时复现 setChanges 白屏。 | 1 |
| `page/flightcommon/async/` | 存在空实现页面：模块仅 use strict 或 module.exports={}，不注册页面；直达时复现 setChanges 白屏。 | 1 |
| `page/flightcommon/hometab/` | 存在空实现页面：模块仅 use strict 或 module.exports={}，不注册页面；直达时复现 setChanges 白屏。 | 1 |
| `page/hotel/pages/sky/hotel-list-sse/` | 当前包内引用的模块路径无完全匹配的定义；加载明确失败，不标记已加载。 `page/config/common/agent-handoff.js` | 1 |
| `page/mergeTrain/subGrab/` | 当前包内引用的模块路径无完全匹配的定义；加载明确失败，不标记已加载。 `page/mergeTrain/mergeTraincommon/script/tUtil.js` | 2 |
| `page/train/12306/` | 存在空实现页面：模块仅 use strict 或 module.exports={}，不注册页面；直达时复现 setChanges 白屏。 | 1 |
| `__wx__/` | 两个微信系统页面未在组件注册表中登记；直达暴露 SDK 页面栈含 null 导致测试 API pageData 读取失败，未通过。 | 2 |

3 处模块路径有相近定义，但路径不同，不能直接把它们视为同一模块：

- agentHotel 引用 `skills/hotel/apis/getHotelDetail.js`，现有定义在 `skills/hotelSkill/apis/getHotelDetail.js`。
- hotel-list-sse 引用 `page/config/common/agent-handoff.js`，现有定义在 `page/hotel/config/common/agent-handoff.js`。
- subGrab 引用 `page/mergeTrain/mergeTraincommon/script/tUtil.js`，现有定义在 `page/mergeTraincommon/script/tUtil.js`。

空页面的包虽然还包含可用组件，但其占位页面没有 Page/Component 注册。5 个占位页面已经逐个直达验证，均复现 setChanges 白屏；本次没有替它们编造页面或把它们移出 manifest。系统页另保留 SDK 页面栈 null 的诊断，不算通过。

## 程心 AI 白屏的单独定位

该入口已加载 techcenter/app-service.js，SDK 注册存在，页面实例存在，渲染层没有 setChanges 异常。3/8/15 秒采样均为 homeReady=false、historyPending=true，且配置/会话请求尚未发出。包内源码的 getCommonHeader 等待 login，login 又只通过 getUnionid 的成功回调 resolve，缺少失败 reject/超时分支。当前未接真实 code，界面因此无法满足配置与历史会话就绪条件。源代码分析与运行时等待状态一致；未把它标为通过，也未伪造身份。

旅游度假仍白屏的更深业务/渲染原因未完全定位，报告只确认了分包、页面注册与实例创建阶段。

## 插件与独立包边界

| 插件 | 所属包 | 缓存 |
|---|---|---|
| WechatSI | `/page/AC/` | 缺失；未验证 |
| esecurity-plugin | `/page/activetemplate/` | 存在；资源入口可用，线上能力未实测 |
| miniprogram-skit | `/page/activetemplate/` | 存在；资源入口可用，线上能力未实测 |
| studentVerify | `/page/home/subPackages/pub/` | 存在；资源入口可用，线上能力未实测 |
| wxatradecommentplugin | `/page/home/subPackages/pub/` | 存在；资源入口可用，线上能力未实测 |
| gateway-challenge | `/page/home/subPackages/pub/` | 存在；资源入口可用，线上能力未实测 |
| contactPlugin | `/page/home/miniTransit/` | 缺失；未验证 |
| sendCoupon | `/page/home/subPackages/finger/` | 存在；资源入口可用，线上能力未实测 |
| wx-invoice | `/page/home/subPackages/wxinvoice/` | 缺失；未验证 |
| live-player-plugin | `/page/live/` | 存在；资源入口可用，线上能力未实测 |

15 个独立包的脚本注入已覆盖，但预览仍先运行主包，不能等同于微信原生的隔离上下文、独立下载或独立启动。Skyline 继续使用 WebView 模板预览；原生渲染差异也没有由此次检查消除。

## 127 个加载单元逐项结果

注册数按 SDK 组件注册表统计，不包括插件页面；纯组件/skills 包没有页面时，0/0 不代表完成了其业务测试。

| 包 | 独立声明 | 页面注册 | 执行与注册 | 自动补载的其他包 |
|---|---|---|---|---|
| `__APP__` | 否 | 18/18 | 通过 | — |
| `page/AC/` | 否 | 19/19 | 通过 | — |
| `page/activetemplate/` | 否 | 33/33 | 通过 | — |
| `page/agent/agentSearch/skills/` | 是 | 0/0 | 通过 | — |
| `page/agent/agentSearch/pages/` | 是 | 4/4 | 通过 | — |
| `page/agent/agentFlight/skills/` | 是 | 0/0 | 通过 | — |
| `page/agent/agentFlight/pages/` | 是 | 6/6 | 通过 | — |
| `page/agent/agentHotel/skills/` | 是 | 0/0 | 未通过 | — |
| `page/agent/agentHotel/pages/` | 是 | 6/6 | 通过 | — |
| `page/agent/agentTrain/skills/` | 是 | 0/0 | 通过 | — |
| `page/agent/agentTrain/pages/` | 是 | 8/8 | 通过 | — |
| `page/agent/agentTravel/skills/` | 是 | 0/0 | 通过 | — |
| `page/agent/agentTravel/pages/` | 是 | 2/2 | 通过 | — |
| `page/bus/` | 否 | 13/13 | 通过 | — |
| `page/common/` | 否 | 7/7 | 通过 | — |
| `page/flight/views/` | 否 | 3/3 | 通过 | `page/flight/sky/app-service.js` |
| `page/flight/sky/` | 否 | 6/6 | 通过 | — |
| `page/flight/previews/` | 否 | 4/4 | 通过 | — |
| `page/flight/order/` | 否 | 12/12 | 通过 | `page/flight/previews/app-service.js` |
| `page/flight/pay/` | 否 | 5/5 | 通过 | — |
| `page/flight/asyncpkgs/pkga/` | 否 | 0/1 | 未通过 | — |
| `page/flight/asyncpkgs/pkgc/` | 否 | 0/1 | 未通过 | — |
| `page/flightcommon/components/business/pages/` | 否 | 2/2 | 通过 | — |
| `page/flightcommon/async/` | 否 | 5/6 | 未通过 | — |
| `page/flightcommon/hometab/` | 否 | 0/1 | 未通过 | — |
| `page/flightcommonPages/` | 否 | 8/8 | 通过 | — |
| `page/home/subPackages/pub/` | 否 | 3/3 | 通过 | — |
| `page/home/miniTransit/` | 否 | 2/2 | 通过 | — |
| `page/home/subPackages/finger/` | 否 | 4/4 | 通过 | — |
| `page/home/subPackages/businessCard/` | 否 | 2/2 | 通过 | — |
| `page/home/subPackages/care/` | 否 | 1/1 | 通过 | — |
| `page/home/subPackages/wxinvoice/` | 否 | 1/1 | 通过 | — |
| `page/home/subPackages/mall/` | 否 | 2/2 | 通过 | — |
| `page/home/mallstore/` | 否 | 3/3 | 通过 | — |
| `page/home/my/` | 否 | 1/1 | 通过 | — |
| `page/home/mallhome/` | 否 | 1/1 | 通过 | — |
| `page/home/ordernew/` | 否 | 15/15 | 通过 | — |
| `page/home/mallassist/` | 否 | 3/3 | 通过 | — |
| `page/home/mallshop/` | 否 | 2/2 | 通过 | — |
| `page/home/feedback/` | 否 | 1/1 | 通过 | — |
| `page/home/news/` | 否 | 7/7 | 通过 | — |
| `page/home/subPackages/gift/` | 否 | 1/1 | 通过 | — |
| `page/hotel/pages/inlandnew/customerservice/` | 否 | 1/1 | 通过 | — |
| `page/hotel/pages/inlandnew/vitalviews/newlistfuture/` | 否 | 1/1 | 通过 | — |
| `page/hotel/pages/transform/` | 否 | 1/1 | 通过 | — |
| `page/hotel/asyncmod/` | 否 | 1/1 | 通过 | — |
| `page/hotel/pages/webcore/` | 否 | 4/4 | 通过 | — |
| `page/hotel/pages/webview/` | 否 | 2/2 | 通过 | — |
| `page/hotel/pages/pay/` | 否 | 1/1 | 通过 | — |
| `page/hotel/pages/map/` | 否 | 1/1 | 通过 | — |
| `page/hotel/pages/common/` | 否 | 2/2 | 通过 | — |
| `page/hotel/pages/sky/sug/` | 否 | 2/2 | 通过 | — |
| `page/hotel/pages/sky/sugs/` | 否 | 1/1 | 通过 | — |
| `page/hotel/pages/inlandnew/vitalviews/newlist/` | 否 | 2/2 | 通过 | — |
| `page/hotel/pages/sky/list/` | 否 | 2/2 | 通过 | — |
| `page/hotel/pages/sky/listmap/` | 否 | 1/1 | 通过 | — |
| `page/hotel/pages/sky/listmapv2/` | 否 | 1/1 | 通过 | — |
| `page/hotel/pages/sky/commonlist/` | 否 | 1/1 | 通过 | `page/hotel/pages/sky/list/app-service.js` |
| `page/hotel/pages/sky/detail/` | 否 | 2/2 | 通过 | — |
| `page/hotel/pages/sky/myhotel/` | 否 | 8/8 | 通过 | — |
| `page/hotel/pages/sky/brand-filter/` | 否 | 1/1 | 通过 | — |
| `page/hotel/pages/inlandnew/vitalviews/newlistmap/` | 否 | 1/1 | 通过 | — |
| `page/hotel/pages/inlandnew/vitalviews/list/` | 否 | 1/1 | 通过 | — |
| `page/hotel/pages/inlandnew/vitalviews/detail/` | 否 | 3/3 | 通过 | — |
| `page/hotel/pages/inlandnew/booking/` | 否 | 10/10 | 通过 | — |
| `page/hotel/pages/sky/booking/` | 否 | 1/1 | 通过 | — |
| `page/hotel/pages/sky/booking-cart/` | 否 | 1/1 | 通过 | — |
| `page/hotel/pages/inland/` | 否 | 17/17 | 通过 | — |
| `page/hotel/pages/promotions/` | 否 | 4/4 | 通过 | — |
| `page/hotel/pages/outland/` | 否 | 3/3 | 通过 | — |
| `page/hotel/pages/feifang/` | 否 | 1/1 | 通过 | — |
| `page/hotel/pages/sweepcode/` | 是 | 3/3 | 通过 | — |
| `page/hotel/pages/sky/orderdetail/` | 否 | 5/5 | 通过 | — |
| `page/hotel/pages/sky/orderpages/` | 否 | 2/2 | 通过 | — |
| `page/hotel/pages/sky/orderresult/` | 否 | 2/2 | 通过 | — |
| `page/hotel/pages/sky/orderwaiting/` | 否 | 3/3 | 通过 | — |
| `page/hotel/pages/sky/aiassistant/` | 否 | 1/1 | 通过 | — |
| `page/hotel/pages/sky/ai/` | 否 | 2/2 | 通过 | — |
| `page/hotel/pages/sky/privatelist/` | 否 | 1/1 | 通过 | — |
| `page/hotel/pages/sky/interestmap/` | 否 | 1/1 | 通过 | — |
| `page/hotel/pages/sky/hotel-list-sse/` | 否 | 0/1 | 未通过 | — |
| `page/iflight/flightList/` | 否 | 4/4 | 通过 | — |
| `page/iflight/productList/` | 否 | 1/1 | 通过 | — |
| `page/iflight/views/` | 否 | 12/12 | 通过 | — |
| `page/iflight/bookSkyline/` | 否 | 6/6 | 通过 | — |
| `page/iflight/auxPaySkyline/` | 否 | 1/1 | 通过 | `page/iflight/bookSkyline/app-service.js` |
| `page/independent/` | 是 | 6/6 | 通过 | — |
| `page/intercity/page/` | 否 | 4/4 | 通过 | — |
| `page/intercity/pay/` | 否 | 1/1 | 通过 | — |
| `page/live/` | 否 | 1/1 | 通过 | — |
| `page/marketing/aeView/` | 是 | 1/1 | 通过 | — |
| `page/mergeTrain/wisdomsky/` | 否 | 3/3 | 通过 | — |
| `page/mergeTrain/webapp/` | 否 | 19/19 | 通过 | — |
| `page/mergeTrain/detail/` | 否 | 1/1 | 通过 | — |
| `page/mergeTrain/baodi/` | 否 | 4/4 | 通过 | — |
| `page/mergeTrain/subBook/` | 否 | 1/1 | 通过 | — |
| `page/mergeTrain/subGrab/` | 否 | 0/2 | 未通过 | — |
| `page/mergeTrain/skyline/grab/` | 否 | 4/4 | 通过 | — |
| `page/mergeTrain/skyline/guarantee/` | 否 | 2/2 | 通过 | — |
| `page/mergeTrain/wisdomcomponets/` | 否 | 1/1 | 通过 | `page/mergeTrain/preload/app-service.js` |
| `page/mergeTrain/newpassenger/` | 否 | 4/4 | 通过 | — |
| `page/mergeTrain/12306/` | 否 | 3/3 | 通过 | — |
| `page/mergeTrain/activity/` | 否 | 3/3 | 通过 | — |
| `page/mergeTrain/preload/` | 否 | 2/2 | 通过 | — |
| `page/mergeTrain/subtrain/` | 否 | 4/4 | 通过 | `page/mergeTrain/preload/app-service.js` |
| `page/mergeTrain/wisdomtravel/` | 否 | 10/10 | 通过 | — |
| `page/mergeTrain/wisdomnew/pay/` | 否 | 1/1 | 通过 | `page/mergeTrain/wisdomtravel/app-service.js` |
| `page/mergeTrain/wisdomnew/book/` | 否 | 1/1 | 通过 | — |
| `page/mergeTrain/wisdomsub/` | 否 | 3/3 | 通过 | — |
| `page/newbus/` | 否 | 8/8 | 通过 | — |
| `page/newusecar/` | 否 | 18/18 | 通过 | — |
| `page/oldPage/` | 否 | 2/2 | 通过 | — |
| `page/pubBusiness/` | 否 | 15/15 | 通过 | — |
| `page/publicSkyline/` | 是 | 1/1 | 通过 | — |
| `page/scenery/` | 否 | 5/5 | 通过 | `page/top/app-service.js` |
| `page/search/` | 否 | 2/2 | 通过 | — |
| `page/ship/` | 否 | 1/1 | 通过 | — |
| `page/techcenter/` | 否 | 16/16 | 通过 | — |
| `page/top/` | 否 | 11/11 | 通过 | — |
| `page/train/webapp/` | 否 | 5/5 | 通过 | — |
| `page/train/detail/` | 否 | 1/1 | 通过 | — |
| `page/train/12306/` | 否 | 0/1 | 未通过 | — |
| `page/train/preload/` | 否 | 2/2 | 通过 | — |
| `page/train/numbersearch/` | 否 | 1/1 | 通过 | — |
| `page/train/subtrain/` | 否 | 2/2 | 通过 | — |
| `page/usecar/` | 否 | 10/10 | 通过 | — |
| `__wx__/` | 是 | 1/3 | 未通过 | — |

## 复跑与证据

```bash
pnpm test:miniapp:loading
pnpm test:miniapp:sections
pnpm test:miniapp:navigation
pnpm test:miniapp:stability
WXA_CHROME=/root/.cache/ms-playwright/chromium-1248/chrome-linux64/chrome pnpm test
```

前两个审计命令遇到未通过项会返回非零退出码，并把完整结果写入 logs/loading-audit/。当前保留的包内引用、空实现和真实账号限制没有隐藏。

- [逐路由、逐包、HTTP、前后对比、等待状态与稳定性 JSON](loading-2026-12-09.json)
- [35 个真实入口的路由、文本与异常 JSON](loading-sections-2026-12-09.json)
- [机票面板截图](loading-2026-12-09/flight-panel.png)
- [酒店城市列表截图](loading-2026-12-09/hotel-city.png)
- [汽车票选择器空白截图](loading-2026-12-09/bus-webview-blank.png)
- [AI 空白截图](loading-2026-12-09/ai-blank.png)
- [微信 OAuth 错误截图](loading-2026-12-09/oauth-error.png)

真实微信 code、手机号、服务市场与线上插件授权仍按约定留待真实 code API 接入。此报告不声明 527 个业务页或全部购买流程已通过 E2E。
