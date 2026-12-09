# 39 个业务包的真实加载巡检

生成时间：2026-12-09T06:15:00.352Z。wxa-runner 0.11.0，本机基础库 3.18.2。

**当前没有达到“39 个业务全部跑通”。** 全部包下载完成，35 个小程序的主包和分包导入成功，另 4 个是当前运行时未支持的微信小游戏。

35 个小程序共 7850 个配置页面。对 1512 个主包/分包逐一新建浏览器上下文冷启动，1399 个通过入口执行/页面注册检查，113 个失败；15 个应用的全部加载单元通过。11028/11028 个资源地址检查返回 200。

首屏检查中，29 个检测到文本或媒体元素，6 个为空。可见内容可能是隐私弹窗、城市选择或登录页，不表示账号业务完成。真实 code API 尚未提供地址/请求格式/wxid，所有真实登录与账号业务均待联调。

## 检查方法和边界

- 下载：断点续传，记录每份完整备份 SHA-256；按 appid、版本与 pagesidx 选择主包。未导入手机账号资料。
- 导入：校验所有声明的分包入口、模板和业务页面；从 general/、firstParty/ 发现声明的插件。缓存版本不等于经线上核验的插件语义版本。
- 加载：每个主包/分包独立启动浏览器上下文，经普通 navigateTo 自动加载首个非插件页面；纯组件包调用原生注入，检查该包全部页面是否注册。没有人为预加载全项目掩盖按需加载问题。
- HTTP：逻辑入口、模板、页面与缓存插件地址；200 仅证明资源能返回。
- loadingPassed 不要求业务生命周期没有错误；JSON 中 runtimeErrors 单列。未逐页完成全部 UI 交互、真实账号、支付、手机号及设备能力 E2E。
- 快切和 code API 使用两个独立测试项目完成浏览器 E2E，code 服务为测试夹具；不能据此宣称微信真实登录通过。39 项真实 UI 快切及开发者面板验证记录另附。

## 逐业务结果

| 业务 | appid | 版本 | 首屏检查 | 加载/注册 | 资源 HTTP |
| --- | --- | --- | --- | ---: | ---: |
| [寻道大千](apps/wx09a75a3a7bb79b59.json) | wx09a75a3a7bb79b59 | 270 | 小游戏协议未支持 | 未执行 | 未执行 |
| [携程](apps/wx0e6ed4f51db9d078.json) | wx0e6ed4f51db9d078 | 1080 | 检测到内容 | 84/86 | 619/619 |
| [朴朴超市](apps/wx122ef876a7132eb4.json) | wx122ef876a7132eb4 | 836 | 检测到内容 | 26/27 | 226/226 |
| [羊了个羊](apps/wx141bfb9b73c970a9.json) | wx141bfb9b73c970a9 | 519 | 小游戏协议未支持 | 未执行 | 未执行 |
| [微盟（官网）](apps/wx16c83f8f6cc85e69.json) | wx16c83f8f6cc85e69 | 48 | 检测到内容 | 4/4 | 21/21 |
| [叮咚买菜](apps/wx1e113254eda17715.json) | wx1e113254eda17715 | 868 | 检测到内容 | 81/82 | 503/503 |
| [快团团](apps/wx2672757b4553d5d7.json) | wx2672757b4553d5d7 | 2731 | 空白，待修复 | 25/26 | 682/682 |
| [拼多多](apps/wx32540bd863b27570.json) | wx32540bd863b27570 | 1878 | 检测到内容 | 13/17 | 147/147 |
| [同程旅行](apps/wx336dcaf6a1ecf632.json) | wx336dcaf6a1ecf632 | 965 | 检测到内容 | 118/127 | 795/795 |
| [得物App](apps/wx3c12cdd0ae8b1a7b.json) | wx3c12cdd0ae8b1a7b | 602 | 检测到内容 | 16/16 | 193/193 |
| [锅圈商城](apps/wx3d9d33ba02136837.json) | wx3d9d33ba02136837 | 503 | 检测到内容 | 20/20 | 232/232 |
| [绿泡泡短剧](apps/wx404dde55fb12df78.json) | wx404dde55fb12df78 | 125 | 空白，待修复 | 1/5 | 28/28 |
| [王者荣耀](apps/wx4a0a73ec028e47d7.json) | wx4a0a73ec028e47d7 | 242 | 检测到内容 | 4/4 | 54/54 |
| [永旺(永旺到家)](apps/wx55996449c48dd8c7.json) | wx55996449c48dd8c7 | 284 | 检测到内容 | 19/19 | 334/334 |
| [京东电器/京东MALL](apps/wx5a686db3cd9dd459.json) | wx5a686db3cd9dd459 | 716 | 检测到内容 | 61/61 | 280/280 |
| [苏宁易购](apps/wx681b1e78da02dd16.json) | wx681b1e78da02dd16 | 457 | 检测到内容 | 54/56 | 547/547 |
| [京东快递](apps/wx73247c7819d61796.json) | wx73247c7819d61796 | 971 | 检测到内容 | 38/39 | 187/187 |
| [王者荣耀小游戏](apps/wx7437b500a81a396e.json) | wx7437b500a81a396e | 51 | 小游戏协议未支持 | 未执行 | 未执行 |
| [去哪儿](apps/wx799d4d93a341b368.json) | wx799d4d93a341b368 | 3064 | 检测到内容 | 34/35 | 370/370 |
| [天猫优品](apps/wx79d6f2cfc2e818dc.json) | wx79d6f2cfc2e818dc | 394 | 检测到内容 | 15/15 | 88/88 |
| [当当购物](apps/wx7bb576902363f4ff.json) | wx7bb576902363f4ff | 1039 | 检测到内容 | 94/96 | 478/478 |
| [爱回收](apps/wx7e490492b4c23e98.json) | wx7e490492b4c23e98 | 1109 | 检测到内容 | 17/17 | 234/234 |
| [京东](apps/wx91d27dbf599dff74.json) | wx91d27dbf599dff74 | 900 | 检测到内容 | 116/130 | 639/639 |
| [小象超市](apps/wx92916b3adca84096.json) | wx92916b3adca84096 | 704 | 检测到内容 | 73/76 | 312/312 |
| [京东健康](apps/wx964d834db5f50879.json) | wx964d834db5f50879 | 139 | 空白，待修复 | 5/5 | 72/72 |
| [闲鱼](apps/wx9882f2a891880616.json) | wx9882f2a891880616 | 86 | 检测到内容 | 12/12 | 83/83 |
| [转转](apps/wx9df7443125e6f01a.json) | wx9df7443125e6f01a | 1391 | 检测到内容 | 20/21 | 123/123 |
| [七鲜超市](apps/wxb8c24a764d1e1e6d.json) | wxb8c24a764d1e1e6d | 713 | 空白，待修复 | 45/48 | 223/223 |
| [美团闪购](apps/wxc341b03f979e49ad.json) | wxc341b03f979e49ad | 440 | 检测到内容 | 29/29 | 284/284 |
| [永辉生活+](apps/wxc9cf7c95499ee604.json) | wxc9cf7c95499ee604 | 887 | 检测到内容 | 15/15 | 171/171 |
| [京喜（京喜自营）](apps/wxca1fe42a16552094.json) | wxca1fe42a16552094 | 799 | 检测到内容 | 37/38 | 174/174 |
| [欢乐斗地主](apps/wxd0e404d795ea6f80.json) | wxd0e404d795ea6f80 | 479 | 小游戏协议未支持 | 未执行 | 未执行 |
| [美团](apps/wxde8ac0a21135c07d.json) | wxde8ac0a21135c07d | 1599 | 检测到内容 | 149/171 | 1737/1737 |
| [快乐猴](apps/wxdead13c0d49270a4.json) | wxdead13c0d49270a4 | 99 | 检测到内容 | 19/19 | 93/93 |
| [京东金融/京东白条分期](apps/wxe417c6951d540ef0.json) | wxe417c6951d540ef0 | 136 | 空白，待修复 | 1/1 | 34/34 |
| [唯品会](apps/wxe9714e742209d35f.json) | wxe9714e742209d35f | 1418 | 检测到内容 | 68/101 | 577/577 |
| [什么值得买](apps/wxeb5d1f826d7998df.json) | wxeb5d1f826d7998df | 215 | 检测到内容 | 34/36 | 136/136 |
| [淘宝闪购](apps/wxece3a9a4c82f58c9.json) | wxece3a9a4c82f58c9 | 841 | 空白，待修复 | 51/57 | 336/336 |
| [拍机堂](apps/wxfb796f037077edb6.json) | wxfb796f037077edb6 | 35 | 检测到内容 | 1/1 | 16/16 |

## 未通过项

### 缺失的插件代码

- 同程旅行：WechatSI / wx069ba97219f66d99@0.3.4。
- 同程旅行：contactPlugin / wx104a1a20c3f81ec2@1.3.0。
- 同程旅行：wx-invoice / wx9db2c16d0633c2e7@1.0.1。
- 王者荣耀：wgfe_plugin / wx52ee71ed810744ed@1.3.0。

以上 4 个声明版本未在本应用的备份中找到。全部 39 份备份交叉检查后，WechatSI 和 contactPlugin 仅找到其他版本，不能冒充所需版本；另两个 provider 没有缓存。登录 code API 不会自动补齐插件文件或线上授权。

### 寻道大千 · wx09a75a3a7bb79b59

minigame：入口为 game.js，见对应 JSON 中 gameInventory；需要 WAGame 原生宿主及引擎/插件适配，未执行游戏 E2E。


### 携程 · wx0e6ed4f51db9d078

- `pages/bus/`：未注册 pages/bus/obook/obook, pages/bus/book/x
- `__wx__/`：未注册 __wx__/open-api-redirecting-page, __wx__/choose-wifi-credential-page

### 朴朴超市 · wx122ef876a7132eb4

首屏运行时错误：`Dr`

- `packages/packageMarketing/`：["undefined","undefined","undefined","undefined","undefined","undefined","undefined","undefined","undefined","undefined","undefined","undefined","undefined","undefined","undefined"]

### 羊了个羊 · wx141bfb9b73c970a9

minigame：入口为 game.js，见对应 JSON 中 gameInventory；需要 WAGame 原生宿主及引擎/插件适配，未执行游戏 E2E。


### 叮咚买菜 · wx1e113254eda17715

首屏运行时错误：`Cannot read properties of undefined (reading 'call')`

- `pages/asyncComponentsPages/`：page.evaluate: Error: Uncaught TypeError: Cannot read properties of undefined (reading 'call')

### 快团团 · wx2672757b4553d5d7

首屏为空，不能计作业务已跑通。

- `packageActivity/`：page.evaluate: Error: Uncaught ReferenceError: REC_UNIVERSAL_SRC is not defined

### 拼多多 · wx32540bd863b27570

- `package_activity/garden/`：page.evaluate: Error: Uncaught TypeError: Cannot read properties of undefined (reading 'mobx')
- `package_activity/farm/`：["undefined"]
- `package_activity/ranch/`：["undefined"]
- `__wx__/`：未注册 __wx__/open-api-redirecting-page, __wx__/choose-wifi-credential-page

### 同程旅行 · wx336dcaf6a1ecf632

- `page/agent/agentHotel/skills/`：{"errMsg":"injectSubPackages:fail Uncaught Error: module 'page/agent/agentHotel/skills/hotel/apis/getHotelDetail.js' is not defined, require args is '../../../hotel/apis/getHotelDetail'"}
- `page/flight/asyncpkgs/pkga/`：未注册 page/flight/asyncpkgs/pkga/pages/index
- `page/flight/asyncpkgs/pkgc/`：未注册 page/flight/asyncpkgs/pkgc/pages/index
- `page/flightcommon/async/`：未注册 page/flightcommon/async/pages/index/index
- `page/flightcommon/hometab/`：未注册 page/flightcommon/hometab/pages/index/index
- `page/hotel/pages/sky/hotel-list-sse/`：page.evaluate: Error: Uncaught Error: module 'page/config/common/agent-handoff.js' is not defined, require args is '../../../../config/common/agent-handoff.js'
- `page/mergeTrain/subGrab/`：page.evaluate: Error: Uncaught Error: module 'page/mergeTrain/mergeTraincommon/script/tUtil.js' is not defined, require args is '../../../mergeTraincommon/script/tUtil'
- `page/train/12306/`：未注册 page/train/12306/setNewPassword/setNewPassword
- `__wx__/`：未注册 __wx__/open-api-redirecting-page, __wx__/choose-wifi-credential-page

### 绿泡泡短剧 · wx404dde55fb12df78

首屏为空，不能计作业务已跑通。

- `__APP__`：未注册 pages/index/index, pages/feeds/feeds, pages/mine/mine
- `packages/sub-list/`：未注册 packages/sub-list/pages/combine/combine, packages/sub-list/pages/calendar/calendar, packages/sub-list/pages/recent/recent, packages/sub-list/pages/interaction/interaction, packages/sub-list/pages/continue/continue, packages/sub-list/pages/rank/rank
- `packages/cruise/`：未注册 packages/cruise/pages/prizes/prizes
- `packages/functional/`：未注册 packages/functional/pages/search/search, packages/functional/pages/protocol/protocol

### 京东电器/京东MALL · wx5a686db3cd9dd459

首屏运行时错误：`[object Object]`


### 苏宁易购 · wx681b1e78da02dd16

- `packageSuxiaotuan/`：["undefined"]
- `__wx__/`：未注册 __wx__/open-api-redirecting-page, __wx__/choose-wifi-credential-page

### 京东快递 · wx73247c7819d61796

首屏运行时错误：`[object Object]`；`[object Object]`

- `__wx__/`：未注册 __wx__/open-api-redirecting-page, __wx__/choose-wifi-credential-page

### 王者荣耀小游戏 · wx7437b500a81a396e

minigame：入口为 game.js，见对应 JSON 中 gameInventory；需要 WAGame 原生宿主及引擎/插件适配，未执行游戏 E2E。


### 去哪儿 · wx799d4d93a341b368

- `pages/travel/`：page.evaluate: Error: Uncaught Error: module 'common/utils/date/math.js' is not defined, require args is '../../../common/utils/date/math'

### 当当购物 · wx7bb576902363f4ff

- `pages/getDeposit/`：["undefined"]
- `pages/security/`：["undefined"]

### 爱回收 · wx7e490492b4c23e98

首屏运行时错误：`[object Object]`；`[object Object]`；`[object Object]`


### 京东 · wx91d27dbf599dff74

首屏运行时错误：`module 'pages/union/pluginModule.js' is not defined, require args is 'pages/union/pluginModule.js'`；`Cannot read properties of undefined (reading 'limiter')`；`接口返回错误:[object Object]`

- `pages/taro/`：{"errMsg":"injectSubPackages:fail Uncaught NativeGlobal is not defined"}
- `pages/order_center/index/`：page.evaluate: Error: Uncaught NativeGlobal is not defined
- `pages/order_center/list/`：page.evaluate: Error: Uncaught Error: globalThis.__taroRegisterRecursiveComponent is not a function
- `pages/order_center/detail/`：page.evaluate: Error: Uncaught Error: globalThis.__taroRegisterRecursiveComponent is not a function
- `pages/order_center/shared-async/`：未注册 pages/order_center/shared-async/index
- `pages/gold/item_popup/`：{"errMsg":"injectSubPackages:fail Uncaught NativeGlobal is not defined"}
- `pages/content/`：未注册 pages/content/preload/index
- `pages/prewarehouse/`：page.evaluate: Error: Uncaught TypeError: Cannot assign to read only property 'console' of object '#<Window>'
- `pages/common-components-2/`：未注册 pages/common-components-2/first_reportuv/first_reportuv_sdk
- `pages/o2o/`：{"errMsg":"injectSubPackages:fail Uncaught NativeGlobal is not defined"}
- `pages/hourly_lbs/`：未注册 pages/hourly_lbs/hourly_lbs
- `pages/jdwebm/`：未注册 pages/jdwebm/index
- `pages/common-js-lib/`：未注册 pages/common-js-lib/hourly_order/hourly_order, pages/common-js-lib/plugins/index, pages/common-js-lib/sdk/apm, pages/common-js-lib/ad/index, pages/common-js-lib/message_center/message_center, pages/common-js-lib/set_gid/set_gid
- `__wx__/`：未注册 __wx__/open-api-redirecting-page, __wx__/choose-wifi-credential-page

### 小象超市 · wx92916b3adca84096

首屏运行时错误：`module 'asyncPackages/hotStartup/9e6c.js' is not defined, require args is './9e6c'`

- `asyncPackages/hotStartup/`：page.evaluate: Error: Uncaught Error: module 'asyncPackages/hotStartup/9e6c.js' is not defined, require args is './9e6c'
- `asyncPackages/hotStartupSecond/`：未注册 asyncPackages/hotStartupSecond/pages/empty/index
- `asyncPackages/coldStartup/`：未注册 asyncPackages/coldStartup/pages/empty/index

### 京东健康 · wx964d834db5f50879

首屏为空，不能计作业务已跑通。


### 闲鱼 · wx9882f2a891880616

首屏运行时错误：`[object Object]`；`[object Object]`；`[object Object]`；`[object Object]`；`[object Object]`


### 转转 · wx9df7443125e6f01a

- `subPages/post/`：page.evaluate: Error: Uncaught TypeError: (0 , m.typeCheck) is not a function

### 七鲜超市 · wxb8c24a764d1e1e6d

首屏为空，不能计作业务已跑通。

首屏运行时错误：`Cannot assign to read only property 'console' of object '#<Window>'`

- `async-components/`：page.evaluate: Error: Uncaught TypeError: Cannot read properties of undefined (reading 'globalData')
- `pages/7club/`：page.evaluate: Error: Uncaught TypeError: Cannot read properties of undefined (reading 'globalData')
- `pages/jdwebm/`：未注册 pages/jdwebm/index

### 京喜（京喜自营） · wxca1fe42a16552094

首屏运行时错误：`[object Object]`；`[object Object]`；`11`

- `async-lib/`：未注册 async-lib/index

### 欢乐斗地主 · wxd0e404d795ea6f80

minigame：入口为 game.js，见对应 JSON 中 gameInventory；需要 WAGame 原生宿主及引擎/插件适配，未执行游戏 E2E。


### 美团 · wxde8ac0a21135c07d

首屏运行时错误：`Cannot read properties of undefined (reading 'openId')`；`Cannot read properties of undefined (reading 'openId')`；`Cannot read properties of undefined (reading 'openId')`；`Cannot read properties of undefined (reading 'openId')`；`Cannot read properties of undefined (reading 'openId')`；`Cannot read properties of undefined (reading 'openId')`；`Cannot read properties of undefined (reading 'openId')`；`Cannot read properties of undefined (reading 'openId')`；`Cannot read properties of undefined (reading 'openId')`；`Cannot read properties of undefined (reading 'openId')`

- `gnc/`：page.evaluate: Error: Uncaught TypeError: Cannot read properties of undefined (reading 'reactCompHelper')
- `waimai-mt-sub-101/`：page.evaluate: Error: Uncaught ReferenceError: mix is not defined
- `mobikeDynamic/`：["undefined","undefined"]
- `mobike/`：["undefined","undefined","undefined","undefined"]
- `zhenguo/`：page.evaluate: Error: Uncaught TypeError: Cannot read properties of undefined (reading 'perf')
- `zhenguo-component-filter/`：page.evaluate: Error: Uncaught TypeError: Cannot read properties of undefined (reading 'perf')
- `zhenguo-component-product/`：page.evaluate: Error: Uncaught TypeError: Cannot read properties of undefined (reading 'perf')
- `zhenguo-component-booking/`：未注册 zhenguo-component-booking/index
- `waimai-mt-sub-1/`：page.evaluate: Error: Uncaught ReferenceError: mix is not defined
- `sub_medicine4/`：page.evaluate: Error: Uncaught Error: module 'sub_medicine4/medicine4/sub-packages/channel/global-search/sub-pages/guide/components/search-message-toast/index.js' is not defined, require args is './sub-pages/guide/components/search-message-toast/index.js'
- `sgmsc-sub-main/`：page.evaluate: Error: Uncaught TypeError: Cannot read properties of undefined (reading 'Cat')
- `sgmsc-sub-1/`：page.evaluate: Error: Uncaught TypeError: Cannot read properties of undefined (reading 'Cat')
- `sgmsc-sub-2/`：page.evaluate: Error: Uncaught TypeError: Cannot read properties of undefined (reading 'Cat')
- `sgmsc-sub-3/`：page.evaluate: Error: Uncaught TypeError: Cannot read properties of undefined (reading 'Cat')
- `sgmsc-sub-5/`：page.evaluate: Error: Uncaught TypeError: Cannot read properties of undefined (reading 'Cat')
- `sgmsc-sub-6/`：page.evaluate: Error: Uncaught TypeError: Cannot read properties of undefined (reading 'Cat')
- `hotel-poi-list/`：page.evaluate: Error: Uncaught TypeError: Cannot read properties of undefined (reading 'reactCompHelper')
- `hotel-list-sub-packages/`：page.evaluate: Error: Uncaught TypeError: Cannot read properties of undefined (reading 'onLoad')
- `hotel-common/`：未注册 hotel-common/alita-sub/alita-common/enter/index
- `gc/`：page.evaluate: Error: Uncaught TypeError: Cannot read properties of undefined (reading 'reactCompHelper')
- `pepper/`：["undefined"]
- `mc-one-base/`：page.evaluate: Error: Uncaught TypeError: Cannot read properties of undefined (reading 'reactCompHelper')

### 京东金融/京东白条分期 · wxe417c6951d540ef0

首屏为空，不能计作业务已跑通。


### 唯品会 · wxe9714e742209d35f

- `vipshop/asyncSub/package3/`：["undefined"]
- `vipshop/asyncSub/package/`：["undefined"]
- `vipshop/asyncSub/package2/`：["undefined"]
- `vipshop/asyncSub/zhuque/`：["undefined"]
- `vipshop/asyncSub/qqmap/`：["undefined"]
- `vipshop/asyncSub/cart/`：["undefined"]
- `vipshop/asynPackage/`：["undefined"]
- `vipshop/user/`：["undefined"]
- `vipshop/shop/`：["undefined"]
- `vipshop/public/`：["undefined"]
- `vipshop/checkout/`：["undefined"]
- `vipshop/login/`：["undefined"]
- `vipshop/microProductdetail/`：["undefined"]
- `vipshop/searchbypic/`：["undefined"]
- `vipshop/gDiamond/`：["undefined"]
- `vipshop/coin/`：["undefined"]
- `vipshop/debugger/`：["undefined"]
- `vipshop/userEducation/`：["undefined"]
- `vipshop/msgCenter/`：["undefined"]
- `vipshop/customer/`：["undefined"]
- `vipshop/allowance/`：["undefined"]
- `vipshop/livePlayer/`：["undefined"]
- `vipshop/inviteEarn/`：["undefined"]
- `vipshop/shareActivity/complaint/`：["undefined"]
- `vipshop/shareActivity/shareAct/`：["undefined"]
- `vipshop/shareActivity/redPackCoverTask/`：["undefined"]
- `vipshop/outlet/`：["undefined"]
- `vipshop/shareActivity/oldBringNewV2/`：["null","undefined"]
- `vipshop/jimei/`：["undefined"]
- `vipshop/shareActivity/awardStepBack/`：["undefined"]
- `vipshop/studentVerify/`：["undefined"]
- `vipshop/multiTrigger/`：["undefined"]
- `skills/`：["undefined"]

### 什么值得买 · wxeb5d1f826d7998df

- `pages/focus_service/`：page.evaluate: Error: Uncaught ReferenceError: app is not defined
- `pages/help_home/`：page.evaluate: Error: Uncaught ReferenceError: app is not defined

### 淘宝闪购 · wxece3a9a4c82f58c9

首屏为空，不能计作业务已跑通。

首屏运行时错误：`Cannot read properties of undefined (reading 'params')`；`[object Object]`

- `__APP__`：未注册 pages/baxia/webview/index
- `pages-pintuan/`：page.evaluate: Error: Uncaught TypeError: Cannot read properties of undefined (reading 'toLowerCase')
- `pintuan-order/`：page.evaluate: Error: Uncaught TypeError: Cannot read properties of undefined (reading 'toLowerCase')
- `elecheck/`：未注册 elecheck/pages/index
- `ele-order-detail/`：page.evaluate: Error: Uncaught TypeError: Cannot read properties of undefined (reading '__moduleCache__')
- `ele-cmp/`：page.evaluate: Error: Uncaught TypeError: Cannot read properties of undefined (reading '__moduleCache__')

## 本轮修复及待修复

已修复：旧 page-frame.html 内联模板入口；general/ 中遗漏的插件缓存；同一公共端口下逻辑层、页面、Worker、文件、代理、WebSocket 的 appid 路径隔离；开发者扩展及流量面板入口；统一 wx.login code API 适配；webpack 延迟入口在其他分包到达时丢失页面上下文。

仍需修复：部分业务依赖 NativeGlobal 或额外的递归组件注册能力；部分同步依赖在导入代码中找不到定义；部分页面注册占位/旧路由、渲染层及业务初始化和接口错误。不能统一归因于缺少登录。朴朴的重复 Page 注册已修复，首屏显示真实商品和隐私提示，仍有运行时错误，具体见逐项结果。

没有提前加载全部分包。只识别编译代码中明确初始化的 wx chunk 数组，保留 webpack 队列与 SDK require 缓存/异步流程，为 chunk 初始化及 runtime.O 的延迟入口保留调度时的页面上下文，并在执行后或抛错后恢复调用方上下文。相关真实业务全部重新冷启动巡检，另有真实 SDK 回归用例。

小游戏中欢乐斗地主还发现 1 个声明分包无对应 game.js；其余游戏入口齐全也不代表浏览器已经能执行。

运行、code API 配置与重测命令见 [多业务工作台文档](../../docs/app-catalog.md)。完整本地原始结果在 logs/catalog/apps/，本目录 JSON 保留每个加载单元的结果与失败原因。
