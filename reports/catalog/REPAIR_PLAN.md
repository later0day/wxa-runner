# 128 个失败加载单元：逐项修复方案

最新 4 项修复、264 单元复测和 50 项未解决问题见 [LOADING_REPAIRS_4.md](LOADING_REPAIRS_4.md)。上一轮 1512 单元全量巡检及下文原始基线均保留为历史结果。

基于 2026-12-09T08:06:57.190Z 的失败快照逐项分析，生成于 2026-12-09T09:01:12.984Z。**以下全部为待实施/待复测方案，不是 128 项已修复。**

HTTP-only 策略独立处理 TCP/UDP/QUIC/业务 WebSocket；它不能修复模块定义、页面注册、框架状态、登录权限。Promise 的 undefined 拒绝保留为未归因，不能统称为缺少票据。

模块 ID 在整个导入 serviceFiles 范围重新检索，包括 runtimeErrors。精确定义、同名候选分别列出；同名候选不自动建立别名。源码锚点包含文件、行和列，便于处理压缩后的单行代码。完整错误、继承自主包的异常与源码 SHA256 见 [repair-plan.json](repair-plan.json)。

| 原因/调查组 | 项数 |
| --- | ---: |
| configured-route-not-registered | 20 |
| wechat-native-built-in-route | 6 |
| dingdong-webpack-module | 1 |
| kuaituantuan-build-constant | 1 |
| pdd-mobx-bootstrap | 1 |
| page-error-needs-first-rejection | 64 |
| module-path-or-version-mismatch | 4 |
| tongcheng-state-owner | 5 |
| drama-page-registration | 4 |
| taro-bootstrap | 2 |
| module-present-order-or-realm | 4 |
| zhuanzhuan-export | 1 |
| meituan-react-bootstrap | 4 |
| meituan-mix-bootstrap | 2 |
| meituan-perf-bootstrap | 3 |
| smzdm-free-variable | 2 |
| taobao-component-name | 2 |
| taobao-module-runtime | 2 |

## 1. 携程 · pages/bus/

- appid：`wx0e6ed4f51db9d078`；目标：`pages/bus/index/index`；P1；状态：方案待实施与复测。
- 入口：`pages/bus/app-service.js`。
- 源码检索锚点（符号/定义位置，尚非因果堆栈）：`pages/bus/app-service.js:6053:109`（pages/bus/obook/obook.js）；`pages/bus/app-service.js:2369:99`（pages/bus/book/x.js）。
- 处理：配置存在但该轮 SDK 注册表中缺页面。按下面路由的精确定义定位工厂，核对条件注册、组件/页面类型、模板与延迟 chunk；若依赖此前已报错，先修首个错误再复测。
- 验收：对 missingRegistrations 中每个路由逐一冷开；核对 Page 注册、onLoad/onReady、内容和事件，然后验证重复导航与跨包返回。

## 2. 携程 · __wx__/

- appid：`wx0e6ed4f51db9d078`；目标：`__wx__/functional-page`；P2；状态：方案待实施与复测。
- 入口：`__wx__/app-service.js`。
- 源码检索锚点（符号/定义位置，尚非因果堆栈）：`__wx__/app-service.js:225:131`（__wx__/open-api-redirecting-page.js）；`__wx__/app-service.js:133:135`（__wx__/choose-wifi-credential-page.js）。
- 处理：这些是微信客户端内置功能页（例如 open-api-redirecting-page/choose-wifi-credential-page），并非普通业务源码页面。区分平台能力与用户页面，明确支持的能力适配；不伪造 Page 注册以消除失败数。
- 验收：从实际业务入口触发对应原生能力，支持时验证完整回调，不支持时明确 fail 并回到可操作页面。

## 3. 叮咚买菜 · pages/asyncComponentsPages/

- appid：`wx1e113254eda17715`；目标：`pages/asyncComponentsPages/sizeAlertComp/sizeAlertComp`；P1；状态：方案待实施与复测。
- 入口：`pages/asyncComponentsPages/app-service.js`。
- 源码检索锚点（符号/定义位置，尚非因果堆栈）：`pages/asyncComponentsPages/app-service.js:1:7472`（.call(）；`app-service.js:1:7472`（.call(）；`pages/shuaiGuoPackage/app-service.js:1:7472`（.call(）；`pages/mainPackage/vip/app-service.js:1:7472`（.call(）；`pages/productDetail/app-service.js:1:7472`（.call(）；`pages/recipesDetail/app-service.js:1:7472`（.call(）；`pages/home/app-service.js:1:7472`（.call(）；`pages/spellLuckRedPacket/app-service.js:1:7472`（.call(）。
- 处理：定位叮咚 webpack 中访问未定义模块工厂的 ID；对照 chunk 清单检查依赖注册顺序、缺失 chunk 和版本。先补真实模块工厂，再执行页面入口。
- 验收：sizeAlertComp 组件包在新上下文加载成功，并检查组件实际渲染及重复加载不重复执行。

## 4. 快团团 · packageActivity/

- appid：`wx2672757b4553d5d7`；目标：`packageActivity/pages/toServicePage/index`；P1；状态：方案待实施与复测。
- 入口：`packageActivity/app-service.js`。
- 源码检索锚点（符号/定义位置，尚非因果堆栈）：`packageActivity/app-service.js:9160:38`（REC_UNIVERSAL_SRC）；`packageCenter/app-service.js:2879:82`（REC_UNIVERSAL_SRC）；`packageSupply/app-service.js:4450:17`（REC_UNIVERSAL_SRC）。
- 处理：包中引用了未定义的构建常量 REC_UNIVERSAL_SRC。检查原始编译产物和打包注入；只有能从同版本配置确认值时才补构建定义，否则重新提供匹配版本包。
- 验收：packageActivity 冷开，追踪实际使用该常量的跳转/资源地址；禁止随意填空字符串。

## 5. 拼多多 · package_activity/garden/

- appid：`wx32540bd863b27570`；目标：`package_activity/garden/pages/index/index`；P1；状态：方案待实施与复测。
- 入口：`package_activity/garden/app-service.js`。
- 源码检索锚点（符号/定义位置，尚非因果堆栈）：`package_activity/garden/app-service.js:8979:260`（mobx）；`package_activity/farm/app-service.js:1908:2148`（mobx）；`package_activity/ranch/app-service.js:10261:34016`（mobx）。
- 处理：核对 garden 公共状态库的导出对象和初始化时序；检查主包/分包公共 vendor 是否同版本。补真实模块而不是空 mobx 对象。
- 验收：garden 冷开后触发一次状态变化并观察 UI 更新，同时验证失败网络分支。

## 6. 拼多多 · package_activity/farm/

- appid：`wx32540bd863b27570`；目标：`package_activity/farm/pages/sharetransfer/index`；P1；状态：方案待实施与复测。
- 入口：`package_activity/farm/app-service.js`。
- 当前快照缺少精确业务堆栈；不得编造报错行。
- 处理：页面级异常仍是真实失败。若 Promise 拒绝 reason 为 undefined（唯品会等），需在业务子上下文记录拒绝创建堆栈、首个失败请求与页面生命周期；不能从 undefined 推断为缺登录或缺包，也不能全局吞异常。
- 验收：重复三次独立冷开并保存页面、异常和真实响应；只有定位到首个因果错误后再确定补宿主、补代码或业务回退方案。

## 7. 拼多多 · package_activity/ranch/

- appid：`wx32540bd863b27570`；目标：`package_activity/ranch/pages/index/index`；P1；状态：方案待实施与复测。
- 入口：`package_activity/ranch/app-service.js`。
- 当前快照缺少精确业务堆栈；不得编造报错行。
- 处理：页面级异常仍是真实失败。若 Promise 拒绝 reason 为 undefined（唯品会等），需在业务子上下文记录拒绝创建堆栈、首个失败请求与页面生命周期；不能从 undefined 推断为缺登录或缺包，也不能全局吞异常。
- 验收：重复三次独立冷开并保存页面、异常和真实响应；只有定位到首个因果错误后再确定补宿主、补代码或业务回退方案。

## 8. 拼多多 · __wx__/

- appid：`wx32540bd863b27570`；目标：`__wx__/functional-page`；P2；状态：方案待实施与复测。
- 入口：`__wx__/app-service.js`。
- 源码检索锚点（符号/定义位置，尚非因果堆栈）：`__wx__/app-service.js:1128:137`（__wx__/open-api-redirecting-page.js）；`__wx__/app-service.js:1131:141`（__wx__/choose-wifi-credential-page.js）。
- 处理：这些是微信客户端内置功能页（例如 open-api-redirecting-page/choose-wifi-credential-page），并非普通业务源码页面。区分平台能力与用户页面，明确支持的能力适配；不伪造 Page 注册以消除失败数。
- 验收：从实际业务入口触发对应原生能力，支持时验证完整回调，不支持时明确 fail 并回到可操作页面。

## 9. 同程旅行 · page/agent/agentHotel/skills/

- appid：`wx336dcaf6a1ecf632`；目标：`无页面：原生注入`；P1；状态：方案待实施与复测。
- 入口：`page/agent/agentHotel/skills/app-service.js`。
- 当前快照缺少精确业务堆栈；不得编造报错行。
- 模块 `page/agent/agentHotel/skills/hotel/apis/getHotelDetail.js`：当前导入索引无精确定义；同名候选 `page/agent/agentHotel/skills/hotelSkill/apis/getHotelDetail.js` @ `page/agent/agentHotel/skills/app-service.js:65:197`。
- 处理：当前 ID 无精确定义，但同名模块存在其他目录。逐调用点核对相对路径、真实模块签名和原始包版本；确认语义相同后修正打包/解析。不能按 basename 自动建立别名，否则可能引用不同业务模块。
- 验收：全新上下文直接打开该目标；记录该 ID 的 define/require 顺序和上下文，验证入口只执行一次、相关组件渲染且无模块异常；再验证正常跨包跳转。

## 10. 同程旅行 · page/flight/asyncpkgs/pkga/

- appid：`wx336dcaf6a1ecf632`；目标：`page/flight/asyncpkgs/pkga/pages/index`；P1；状态：方案待实施与复测。
- 入口：`page/flight/asyncpkgs/pkga/app-service.js`。
- 源码检索锚点（符号/定义位置，尚非因果堆栈）：`page/flight/asyncpkgs/pkga/app-service.js:84:143`（page/flight/asyncpkgs/pkga/pages/index.js）。
- 处理：定位 setChanges 接收者及其 store/组件创建过程，核对 flight 公共初始化与页面 lifetimes 的执行顺序。不能用空 setChanges 掩盖缺失状态树。
- 验收：五个受影响分包独立冷开并改变一次业务状态，验证绑定组件实际更新。

## 11. 同程旅行 · page/flight/asyncpkgs/pkgc/

- appid：`wx336dcaf6a1ecf632`；目标：`page/flight/asyncpkgs/pkgc/pages/index`；P1；状态：方案待实施与复测。
- 入口：`page/flight/asyncpkgs/pkgc/app-service.js`。
- 源码检索锚点（符号/定义位置，尚非因果堆栈）：`page/flight/asyncpkgs/pkgc/app-service.js:3153:143`（page/flight/asyncpkgs/pkgc/pages/index.js）。
- 处理：定位 setChanges 接收者及其 store/组件创建过程，核对 flight 公共初始化与页面 lifetimes 的执行顺序。不能用空 setChanges 掩盖缺失状态树。
- 验收：五个受影响分包独立冷开并改变一次业务状态，验证绑定组件实际更新。

## 12. 同程旅行 · page/flightcommon/async/

- appid：`wx336dcaf6a1ecf632`；目标：`page/flightcommon/async/pages/index/index`；P1；状态：方案待实施与复测。
- 入口：`page/flightcommon/async/app-service.js`。
- 源码检索锚点（符号/定义位置，尚非因果堆栈）：`page/flightcommon/async/app-service.js:2117:149`（page/flightcommon/async/pages/index/index.js）。
- 处理：定位 setChanges 接收者及其 store/组件创建过程，核对 flight 公共初始化与页面 lifetimes 的执行顺序。不能用空 setChanges 掩盖缺失状态树。
- 验收：五个受影响分包独立冷开并改变一次业务状态，验证绑定组件实际更新。

## 13. 同程旅行 · page/flightcommon/hometab/

- appid：`wx336dcaf6a1ecf632`；目标：`page/flightcommon/hometab/pages/index/index`；P1；状态：方案待实施与复测。
- 入口：`page/flightcommon/hometab/app-service.js`。
- 源码检索锚点（符号/定义位置，尚非因果堆栈）：`page/flightcommon/hometab/app-service.js:864:153`（page/flightcommon/hometab/pages/index/index.js）。
- 处理：定位 setChanges 接收者及其 store/组件创建过程，核对 flight 公共初始化与页面 lifetimes 的执行顺序。不能用空 setChanges 掩盖缺失状态树。
- 验收：五个受影响分包独立冷开并改变一次业务状态，验证绑定组件实际更新。

## 14. 同程旅行 · page/hotel/pages/sky/hotel-list-sse/

- appid：`wx336dcaf6a1ecf632`；目标：`page/hotel/pages/sky/hotel-list-sse/index`；P1；状态：方案待实施与复测。
- 入口：`page/hotel/pages/sky/hotel-list-sse/app-service.js`。
- 当前快照缺少精确业务堆栈；不得编造报错行。
- 模块 `page/config/common/agent-handoff.js`：当前导入索引无精确定义；同名候选 `page/hotel/config/common/agent-handoff.js` @ `app-service.js:3808:163`；`page/hotelfw/lib/agent-handoff.js` @ `app-service.js:4094:163`。
- 处理：当前 ID 无精确定义，但同名模块存在其他目录。逐调用点核对相对路径、真实模块签名和原始包版本；确认语义相同后修正打包/解析。不能按 basename 自动建立别名，否则可能引用不同业务模块。
- 验收：全新上下文直接打开该目标；记录该 ID 的 define/require 顺序和上下文，验证入口只执行一次、相关组件渲染且无模块异常；再验证正常跨包跳转。

## 15. 同程旅行 · page/mergeTrain/subGrab/

- appid：`wx336dcaf6a1ecf632`；目标：`page/mergeTrain/subGrab/grab/book/book`；P1；状态：方案待实施与复测。
- 入口：`page/mergeTrain/subGrab/app-service.js`。
- 当前快照缺少精确业务堆栈；不得编造报错行。
- 模块 `page/mergeTrain/mergeTraincommon/script/tUtil.js`：当前导入索引无精确定义；同名候选 `page/mergeTraincommon/script/tUtil.js` @ `app-service.js:4180:174`；`page/traincommon/script/tUtil.js` @ `app-service.js:4210:164`。
- 处理：当前 ID 无精确定义，但同名模块存在其他目录。逐调用点核对相对路径、真实模块签名和原始包版本；确认语义相同后修正打包/解析。不能按 basename 自动建立别名，否则可能引用不同业务模块。
- 验收：全新上下文直接打开该目标；记录该 ID 的 define/require 顺序和上下文，验证入口只执行一次、相关组件渲染且无模块异常；再验证正常跨包跳转。

## 16. 同程旅行 · page/train/12306/

- appid：`wx336dcaf6a1ecf632`；目标：`page/train/12306/setNewPassword/setNewPassword`；P1；状态：方案待实施与复测。
- 入口：`page/train/12306/app-service.js`。
- 源码检索锚点（符号/定义位置，尚非因果堆栈）：`page/train/12306/app-service.js:656:159`（page/train/12306/setNewPassword/setNewPassword.js）。
- 处理：定位 setChanges 接收者及其 store/组件创建过程，核对 flight 公共初始化与页面 lifetimes 的执行顺序。不能用空 setChanges 掩盖缺失状态树。
- 验收：五个受影响分包独立冷开并改变一次业务状态，验证绑定组件实际更新。

## 17. 同程旅行 · __wx__/

- appid：`wx336dcaf6a1ecf632`；目标：`__wx__/functional-page`；P2；状态：方案待实施与复测。
- 入口：`__wx__/app-service.js`。
- 源码检索锚点（符号/定义位置，尚非因果堆栈）：`__wx__/app-service.js:181:131`（__wx__/open-api-redirecting-page.js）；`__wx__/app-service.js:89:135`（__wx__/choose-wifi-credential-page.js）。
- 处理：这些是微信客户端内置功能页（例如 open-api-redirecting-page/choose-wifi-credential-page），并非普通业务源码页面。区分平台能力与用户页面，明确支持的能力适配；不伪造 Page 注册以消除失败数。
- 验收：从实际业务入口触发对应原生能力，支持时验证完整回调，不支持时明确 fail 并回到可操作页面。

## 18. 绿泡泡短剧 · __APP__

- appid：`wx404dde55fb12df78`；目标：`pages/index/index`；P1；状态：方案待实施与复测。
- 入口：`app-service.js`。
- 源码检索锚点（符号/定义位置，尚非因果堆栈）：`app-service.js:10548:240`（pages/index/index.js）；`app-service.js:8634:268`（pages/feeds/feeds.js）；`app-service.js:12190:7260`（pages/mine/mine.js）。
- 处理：绿泡泡主包/三个业务分包代码可读，但配置路由没有进入 SDK 注册表。沿各路由工厂和公共 Page 包装器追踪条件注册、版本配置与初始化；先核对真实工厂是否执行，避免加假页面。
- 验收：对 missingRegistrations 中每个路由逐一冷开；核对 Page 注册、onLoad/onReady、内容和事件，然后验证重复导航与跨包返回。

## 19. 绿泡泡短剧 · packages/sub-list/

- appid：`wx404dde55fb12df78`；目标：`packages/sub-list/pages/combine/combine`；P1；状态：方案待实施与复测。
- 入口：`packages/sub-list/app-service.js`。
- 源码检索锚点（符号/定义位置，尚非因果堆栈）：`packages/sub-list/app-service.js:1409:4919`（packages/sub-list/pages/combine/combine.js）；`packages/sub-list/app-service.js:1079:3071`（packages/sub-list/pages/calendar/calendar.js）；`packages/sub-list/app-service.js:2215:1720`（packages/sub-list/pages/recent/recent.js）；`packages/sub-list/app-service.js:559:356`（packages/sub-list/pages/interaction/interaction.js）；`packages/sub-list/app-service.js:1685:1712`（packages/sub-list/pages/continue/continue.js）；`packages/sub-list/app-service.js:1914:3975`（packages/sub-list/pages/rank/rank.js）。
- 处理：绿泡泡主包/三个业务分包代码可读，但配置路由没有进入 SDK 注册表。沿各路由工厂和公共 Page 包装器追踪条件注册、版本配置与初始化；先核对真实工厂是否执行，避免加假页面。
- 验收：对 missingRegistrations 中每个路由逐一冷开；核对 Page 注册、onLoad/onReady、内容和事件，然后验证重复导航与跨包返回。

## 20. 绿泡泡短剧 · packages/cruise/

- appid：`wx404dde55fb12df78`；目标：`packages/cruise/pages/prizes/prizes`；P1；状态：方案待实施与复测。
- 入口：`packages/cruise/app-service.js`。
- 源码检索锚点（符号/定义位置，尚非因果堆栈）：`packages/cruise/app-service.js:417:300`（packages/cruise/pages/prizes/prizes.js）。
- 处理：绿泡泡主包/三个业务分包代码可读，但配置路由没有进入 SDK 注册表。沿各路由工厂和公共 Page 包装器追踪条件注册、版本配置与初始化；先核对真实工厂是否执行，避免加假页面。
- 验收：对 missingRegistrations 中每个路由逐一冷开；核对 Page 注册、onLoad/onReady、内容和事件，然后验证重复导航与跨包返回。

## 21. 绿泡泡短剧 · packages/functional/

- appid：`wx404dde55fb12df78`；目标：`packages/functional/pages/search/search`；P1；状态：方案待实施与复测。
- 入口：`packages/functional/app-service.js`。
- 源码检索锚点（符号/定义位置，尚非因果堆栈）：`packages/functional/app-service.js:573:344`（packages/functional/pages/search/search.js）；`packages/functional/app-service.js:1113:17414`（packages/functional/pages/protocol/protocol.js）。
- 处理：绿泡泡主包/三个业务分包代码可读，但配置路由没有进入 SDK 注册表。沿各路由工厂和公共 Page 包装器追踪条件注册、版本配置与初始化；先核对真实工厂是否执行，避免加假页面。
- 验收：对 missingRegistrations 中每个路由逐一冷开；核对 Page 注册、onLoad/onReady、内容和事件，然后验证重复导航与跨包返回。

## 22. 苏宁易购 · packageMid/

- appid：`wx681b1e78da02dd16`；目标：`packageMid/pages/wechatCoupon/index`；P1；状态：方案待实施与复测。
- 入口：`packageMid/app-service.js`。
- 当前快照缺少精确业务堆栈；不得编造报错行。
- 处理：页面级异常仍是真实失败。若 Promise 拒绝 reason 为 undefined（唯品会等），需在业务子上下文记录拒绝创建堆栈、首个失败请求与页面生命周期；不能从 undefined 推断为缺登录或缺包，也不能全局吞异常。
- 验收：重复三次独立冷开并保存页面、异常和真实响应；只有定位到首个因果错误后再确定补宿主、补代码或业务回退方案。

## 23. 苏宁易购 · packageRecorder/

- appid：`wx681b1e78da02dd16`；目标：`packageRecorder/pages/record/stream`；P1；状态：方案待实施与复测。
- 入口：`packageRecorder/app-service.js`。
- 当前快照缺少精确业务堆栈；不得编造报错行。
- 处理：页面级异常仍是真实失败。若 Promise 拒绝 reason 为 undefined（唯品会等），需在业务子上下文记录拒绝创建堆栈、首个失败请求与页面生命周期；不能从 undefined 推断为缺登录或缺包，也不能全局吞异常。
- 验收：重复三次独立冷开并保存页面、异常和真实响应；只有定位到首个因果错误后再确定补宿主、补代码或业务回退方案。

## 24. 苏宁易购 · packageSuxiaotuan/

- appid：`wx681b1e78da02dd16`；目标：`packageSuxiaotuan/pages/tuike/quan/index`；P1；状态：方案待实施与复测。
- 入口：`packageSuxiaotuan/app-service.js`。
- 当前快照缺少精确业务堆栈；不得编造报错行。
- 处理：页面级异常仍是真实失败。若 Promise 拒绝 reason 为 undefined（唯品会等），需在业务子上下文记录拒绝创建堆栈、首个失败请求与页面生命周期；不能从 undefined 推断为缺登录或缺包，也不能全局吞异常。
- 验收：重复三次独立冷开并保存页面、异常和真实响应；只有定位到首个因果错误后再确定补宿主、补代码或业务回退方案。

## 25. 苏宁易购 · __wx__/

- appid：`wx681b1e78da02dd16`；目标：`__wx__/functional-page`；P2；状态：方案待实施与复测。
- 入口：`__wx__/app-service.js`。
- 源码检索锚点（符号/定义位置，尚非因果堆栈）：`__wx__/app-service.js:179:131`（__wx__/open-api-redirecting-page.js）；`__wx__/app-service.js:87:135`（__wx__/choose-wifi-credential-page.js）。
- 处理：这些是微信客户端内置功能页（例如 open-api-redirecting-page/choose-wifi-credential-page），并非普通业务源码页面。区分平台能力与用户页面，明确支持的能力适配；不伪造 Page 注册以消除失败数。
- 验收：从实际业务入口触发对应原生能力，支持时验证完整回调，不支持时明确 fail 并回到可操作页面。

## 26. 京东快递 · __wx__/

- appid：`wx73247c7819d61796`；目标：`__wx__/functional-page`；P2；状态：方案待实施与复测。
- 入口：`__wx__/app-service.js`。
- 源码检索锚点（符号/定义位置，尚非因果堆栈）：`__wx__/app-service.js:174:131`（__wx__/open-api-redirecting-page.js）；`__wx__/app-service.js:82:135`（__wx__/choose-wifi-credential-page.js）。
- 处理：这些是微信客户端内置功能页（例如 open-api-redirecting-page/choose-wifi-credential-page），并非普通业务源码页面。区分平台能力与用户页面，明确支持的能力适配；不伪造 Page 注册以消除失败数。
- 验收：从实际业务入口触发对应原生能力，支持时验证完整回调，不支持时明确 fail 并回到可操作页面。

## 27. 去哪儿 · pages/travel/

- appid：`wx799d4d93a341b368`；目标：`pages/travel/index/index`；P1；状态：方案待实施与复测。
- 入口：`pages/travel/app-service.js`。
- 当前快照缺少精确业务堆栈；不得编造报错行。
- 模块 `common/utils/date/math.js`：当前导入索引无精确定义；同名候选 `pages/outlet/commonNNC/date/math.js` @ `pages/outlet/app-service.js:987:174`；`pages/outlet/utils/date/math.js` @ `pages/outlet/app-service.js:1097:171`；`pages/ghotel/utils/date/math.js` @ `pages/ghotel/app-service.js:2290:170`。
- 处理：当前 ID 无精确定义，但同名模块存在其他目录。逐调用点核对相对路径、真实模块签名和原始包版本；确认语义相同后修正打包/解析。不能按 basename 自动建立别名，否则可能引用不同业务模块。
- 验收：全新上下文直接打开该目标；记录该 ID 的 define/require 顺序和上下文，验证入口只执行一次、相关组件渲染且无模块异常；再验证正常跨包跳转。

## 28. 当当购物 · pages/security/

- appid：`wx7bb576902363f4ff`；目标：`pages/security/index`；P1；状态：方案待实施与复测。
- 入口：`pages/security/app-service.js`。
- 当前快照缺少精确业务堆栈；不得编造报错行。
- 处理：页面级异常仍是真实失败。若 Promise 拒绝 reason 为 undefined（唯品会等），需在业务子上下文记录拒绝创建堆栈、首个失败请求与页面生命周期；不能从 undefined 推断为缺登录或缺包，也不能全局吞异常。
- 验收：重复三次独立冷开并保存页面、异常和真实响应；只有定位到首个因果错误后再确定补宿主、补代码或业务回退方案。

## 29. 京东 · pages/order_center/detail/

- appid：`wx91d27dbf599dff74`；目标：`pages/order_center/detail/index`；P1；状态：方案待实施与复测。
- 入口：`pages/order_center/detail/app-service.js`。
- 源码检索锚点（符号/定义位置，尚非因果堆栈）：`pages/order_center/index/app-service.js:8859:1155`（__taroRegisterRecursiveComponent=function）。
- 处理：京东 order_center/index 包包含真实 Taro 递归组件初始化函数。追踪 detail/list 的引导依赖；把该初始化提取为可复用的依赖入口，或按原包声明加载 index 引导后再执行消费者。不得添加空函数绕过组件注册。
- 验收：分别从首页直接冷开 detail/list，检查递归组件实际创建、内容渲染；再走 index→detail 和返回路径，确认初始化一次且不重复 onLaunch。

## 30. 京东 · pages/order_center/list/

- appid：`wx91d27dbf599dff74`；目标：`pages/order_center/list/index`；P1；状态：方案待实施与复测。
- 入口：`pages/order_center/list/app-service.js`。
- 源码检索锚点（符号/定义位置，尚非因果堆栈）：`pages/order_center/index/app-service.js:8859:1155`（__taroRegisterRecursiveComponent=function）。
- 处理：京东 order_center/index 包包含真实 Taro 递归组件初始化函数。追踪 detail/list 的引导依赖；把该初始化提取为可复用的依赖入口，或按原包声明加载 index 引导后再执行消费者。不得添加空函数绕过组件注册。
- 验收：分别从首页直接冷开 detail/list，检查递归组件实际创建、内容渲染；再走 index→detail 和返回路径，确认初始化一次且不重复 onLaunch。

## 31. 京东 · pages/order_center/shared-async/

- appid：`wx91d27dbf599dff74`；目标：`pages/order_center/shared-async/index`；P1；状态：方案待实施与复测。
- 入口：`pages/order_center/shared-async/app-service.js`。
- 源码检索锚点（符号/定义位置，尚非因果堆栈）：`pages/order_center/shared-async/app-service.js:94:141`（pages/order_center/shared-async/index.js）。
- 模块 `pages/union/pluginModule.js`：精确定义 `pages/union/app-service.js:231:162`。此错误是背景证据，不足以单独认定本单元的直接原因。
- 处理：配置存在但该轮 SDK 注册表中缺页面。按下面路由的精确定义定位工厂，核对条件注册、组件/页面类型、模板与延迟 chunk；若依赖此前已报错，先修首个错误再复测。
- 验收：对 missingRegistrations 中每个路由逐一冷开；核对 Page 注册、onLoad/onReady、内容和事件，然后验证重复导航与跨包返回。

## 32. 京东 · pages/content/

- appid：`wx91d27dbf599dff74`；目标：`pages/content/mnvideo/pages/index/index`；P1；状态：方案待实施与复测。
- 入口：`pages/content/app-service.js`。
- 源码检索锚点（符号/定义位置，尚非因果堆栈）：`pages/content/app-service.js:12613:121`（pages/content/preload/index.js）。
- 模块 `pages/union/pluginModule.js`：精确定义 `pages/union/app-service.js:231:162`。此错误是背景证据，不足以单独认定本单元的直接原因。
- 处理：配置存在但该轮 SDK 注册表中缺页面。按下面路由的精确定义定位工厂，核对条件注册、组件/页面类型、模板与延迟 chunk；若依赖此前已报错，先修首个错误再复测。
- 验收：对 missingRegistrations 中每个路由逐一冷开；核对 Page 注册、onLoad/onReady、内容和事件，然后验证重复导航与跨包返回。

## 33. 京东 · pages/common-components-2/

- appid：`wx91d27dbf599dff74`；目标：`pages/common-components-2/count-down/count-down`；P1；状态：方案待实施与复测。
- 入口：`pages/common-components-2/app-service.js`。
- 源码检索锚点（符号/定义位置，尚非因果堆栈）：`pages/common-components-2/app-service.js:17358:185`（pages/common-components-2/first_reportuv/first_reportuv_sdk.js）。
- 模块 `pages/union/pluginModule.js`：精确定义 `pages/union/app-service.js:231:162`。此错误是背景证据，不足以单独认定本单元的直接原因。
- 处理：配置存在但该轮 SDK 注册表中缺页面。按下面路由的精确定义定位工厂，核对条件注册、组件/页面类型、模板与延迟 chunk；若依赖此前已报错，先修首个错误再复测。
- 验收：对 missingRegistrations 中每个路由逐一冷开；核对 Page 注册、onLoad/onReady、内容和事件，然后验证重复导航与跨包返回。

## 34. 京东 · pages/hourly_lbs/

- appid：`wx91d27dbf599dff74`；目标：`pages/hourly_lbs/hourly_lbs`；P1；状态：方案待实施与复测。
- 入口：`pages/hourly_lbs/app-service.js`。
- 源码检索锚点（符号/定义位置，尚非因果堆栈）：`pages/hourly_lbs/app-service.js:84:121`（pages/hourly_lbs/hourly_lbs.js）。
- 模块 `pages/union/pluginModule.js`：精确定义 `pages/union/app-service.js:231:162`。此错误是背景证据，不足以单独认定本单元的直接原因。
- 处理：配置存在但该轮 SDK 注册表中缺页面。按下面路由的精确定义定位工厂，核对条件注册、组件/页面类型、模板与延迟 chunk；若依赖此前已报错，先修首个错误再复测。
- 验收：对 missingRegistrations 中每个路由逐一冷开；核对 Page 注册、onLoad/onReady、内容和事件，然后验证重复导航与跨包返回。

## 35. 京东 · pages/common-js-lib/

- appid：`wx91d27dbf599dff74`；目标：`pages/common-js-lib/hourly_order/hourly_order`；P1；状态：方案待实施与复测。
- 入口：`pages/common-js-lib/app-service.js`。
- 源码检索锚点（符号/定义位置，尚非因果堆栈）：`pages/common-js-lib/app-service.js:138:157`（pages/common-js-lib/hourly_order/hourly_order.js）；`pages/common-js-lib/app-service.js:230:133`（pages/common-js-lib/plugins/index.js）；`pages/common-js-lib/app-service.js:276:121`（pages/common-js-lib/sdk/apm.js）；`pages/common-js-lib/app-service.js:92:123`（pages/common-js-lib/ad/index.js）；`pages/common-js-lib/app-service.js:184:165`（pages/common-js-lib/message_center/message_center.js）；`pages/common-js-lib/app-service.js:322:137`（pages/common-js-lib/set_gid/set_gid.js）。
- 模块 `pages/union/pluginModule.js`：精确定义 `pages/union/app-service.js:231:162`。此错误是背景证据，不足以单独认定本单元的直接原因。
- 处理：配置存在但该轮 SDK 注册表中缺页面。按下面路由的精确定义定位工厂，核对条件注册、组件/页面类型、模板与延迟 chunk；若依赖此前已报错，先修首个错误再复测。
- 验收：对 missingRegistrations 中每个路由逐一冷开；核对 Page 注册、onLoad/onReady、内容和事件，然后验证重复导航与跨包返回。

## 36. 京东 · pages/jdwebm/

- appid：`wx91d27dbf599dff74`；目标：`pages/jdwebm/index`；P1；状态：方案待实施与复测。
- 入口：`pages/jdwebm/app-service.js`。
- 源码检索锚点（符号/定义位置，尚非因果堆栈）：`pages/jdwebm/app-service.js:86:103`（pages/jdwebm/index.js）。
- 模块 `pages/union/pluginModule.js`：精确定义 `pages/union/app-service.js:231:162`。此错误是背景证据，不足以单独认定本单元的直接原因。
- 处理：配置存在但该轮 SDK 注册表中缺页面。按下面路由的精确定义定位工厂，核对条件注册、组件/页面类型、模板与延迟 chunk；若依赖此前已报错，先修首个错误再复测。
- 验收：对 missingRegistrations 中每个路由逐一冷开；核对 Page 注册、onLoad/onReady、内容和事件，然后验证重复导航与跨包返回。

## 37. 京东 · __wx__/

- appid：`wx91d27dbf599dff74`；目标：`__wx__/functional-page`；P2；状态：方案待实施与复测。
- 入口：`__wx__/app-service.js`。
- 源码检索锚点（符号/定义位置，尚非因果堆栈）：`__wx__/app-service.js:174:131`（__wx__/open-api-redirecting-page.js）；`__wx__/app-service.js:82:135`（__wx__/choose-wifi-credential-page.js）。
- 模块 `pages/union/pluginModule.js`：精确定义 `pages/union/app-service.js:231:162`。此错误是背景证据，不足以单独认定本单元的直接原因。
- 处理：这些是微信客户端内置功能页（例如 open-api-redirecting-page/choose-wifi-credential-page），并非普通业务源码页面。区分平台能力与用户页面，明确支持的能力适配；不伪造 Page 注册以消除失败数。
- 验收：从实际业务入口触发对应原生能力，支持时验证完整回调，不支持时明确 fail 并回到可操作页面。

## 38. 小象超市 · asyncPackages/hotStartup/

- appid：`wx92916b3adca84096`；目标：`asyncPackages/hotStartup/pages/empty/index`；P1；状态：方案待实施与复测。
- 入口：`asyncPackages/hotStartup/app-service.js`。
- 当前快照缺少精确业务堆栈；不得编造报错行。
- 模块 `asyncPackages/hotStartup/9e6c.js`：精确定义 `asyncPackages/hotStartup/app-service.js:6326:250`。
- 处理：缺失 ID 在本地 serviceFiles 中有精确定义。核对首次 require 与 define 的先后、定义所属上下文和跨包 require.async；小象 9e6c 同包先 require 后 define，京东 pluginModule 则在 union 包。设计分阶段定义/启动或确定的依赖注入，保留 SDK 模块缓存和页面路由上下文，不需重复下载已有文件。
- 验收：全新上下文直接打开该目标；记录该 ID 的 define/require 顺序和上下文，验证入口只执行一次、相关组件渲染且无模块异常；再验证正常跨包跳转。

## 39. 小象超市 · asyncPackages/hotStartupSecond/

- appid：`wx92916b3adca84096`；目标：`asyncPackages/hotStartupSecond/pages/empty/index`；P1；状态：方案待实施与复测。
- 入口：`asyncPackages/hotStartupSecond/app-service.js`。
- 源码检索锚点（符号/定义位置，尚非因果堆栈）：`asyncPackages/hotStartupSecond/app-service.js:3615:300`（asyncPackages/hotStartupSecond/pages/empty/index.js）。
- 模块 `asyncPackages/hotStartup/9e6c.js`：精确定义 `asyncPackages/hotStartup/app-service.js:6326:250`。
- 处理：缺失 ID 在本地 serviceFiles 中有精确定义。核对首次 require 与 define 的先后、定义所属上下文和跨包 require.async；小象 9e6c 同包先 require 后 define，京东 pluginModule 则在 union 包。设计分阶段定义/启动或确定的依赖注入，保留 SDK 模块缓存和页面路由上下文，不需重复下载已有文件。
- 验收：全新上下文直接打开该目标；记录该 ID 的 define/require 顺序和上下文，验证入口只执行一次、相关组件渲染且无模块异常；再验证正常跨包跳转。

## 40. 小象超市 · asyncPackages/coldStartup/

- appid：`wx92916b3adca84096`；目标：`asyncPackages/coldStartup/pages/empty/index`；P1；状态：方案待实施与复测。
- 入口：`asyncPackages/coldStartup/app-service.js`。
- 源码检索锚点（符号/定义位置，尚非因果堆栈）：`asyncPackages/coldStartup/app-service.js:5184:280`（asyncPackages/coldStartup/pages/empty/index.js）。
- 模块 `asyncPackages/hotStartup/9e6c.js`：精确定义 `asyncPackages/hotStartup/app-service.js:6326:250`。
- 处理：缺失 ID 在本地 serviceFiles 中有精确定义。核对首次 require 与 define 的先后、定义所属上下文和跨包 require.async；小象 9e6c 同包先 require 后 define，京东 pluginModule 则在 union 包。设计分阶段定义/启动或确定的依赖注入，保留 SDK 模块缓存和页面路由上下文，不需重复下载已有文件。
- 验收：全新上下文直接打开该目标；记录该 ID 的 define/require 顺序和上下文，验证入口只执行一次、相关组件渲染且无模块异常；再验证正常跨包跳转。

## 41. 转转 · subPages/post/

- appid：`wx9df7443125e6f01a`；目标：`subPages/post/post`；P1；状态：方案待实施与复测。
- 入口：`subPages/post/app-service.js`。
- 源码检索锚点（符号/定义位置，尚非因果堆栈）：`subPages/post/app-service.js:1511:10620`（typeCheck）。
- 处理：核对 subPages/post 导入模块的 typeCheck 导出形式，检查 CJS/ESM 默认导出互操作和包版本一致性。按实际导出修复适配，不能把判断函数强制返回 true。
- 验收：发布页冷开，并用合法/非法输入验证判断分支和 UI 提示。

## 42. 七鲜超市 · pages/jdwebm/

- appid：`wxb8c24a764d1e1e6d`；目标：`pages/jdwebm/index`；P1；状态：方案待实施与复测。
- 入口：`pages/jdwebm/app-service.js`。
- 源码检索锚点（符号/定义位置，尚非因果堆栈）：`pages/jdwebm/app-service.js:83:103`（pages/jdwebm/index.js）。
- 处理：配置存在但该轮 SDK 注册表中缺页面。按下面路由的精确定义定位工厂，核对条件注册、组件/页面类型、模板与延迟 chunk；若依赖此前已报错，先修首个错误再复测。
- 验收：对 missingRegistrations 中每个路由逐一冷开；核对 Page 注册、onLoad/onReady、内容和事件，然后验证重复导航与跨包返回。

## 43. 京喜（京喜自营） · async-lib/

- appid：`wxca1fe42a16552094`；目标：`async-lib/index`；P1；状态：方案待实施与复测。
- 入口：`async-lib/app-service.js`。
- 源码检索锚点（符号/定义位置，尚非因果堆栈）：`async-lib/app-service.js:89:97`（async-lib/index.js）。
- 处理：配置存在但该轮 SDK 注册表中缺页面。按下面路由的精确定义定位工厂，核对条件注册、组件/页面类型、模板与延迟 chunk；若依赖此前已报错，先修首个错误再复测。
- 验收：对 missingRegistrations 中每个路由逐一冷开；核对 Page 注册、onLoad/onReady、内容和事件，然后验证重复导航与跨包返回。

## 44. 美团 · gnc/

- appid：`wxde8ac0a21135c07d`；目标：`gnc/pages/asked/index`；P1；状态：方案待实施与复测。
- 入口：`gnc/app-service.js`。
- 源码检索锚点（符号/定义位置，尚非因果堆栈）：`gnc/app-service.js:21251:581`（reactCompHelper）；`zhenguo/app-service.js:294:51768`（reactCompHelper）；`hotel-poi-list/app-service.js:222:132`（reactCompHelper）；`gc/app-service.js:30682:131`（reactCompHelper）；`mc-one-base-skyline/app-service.js:2:111183`（reactCompHelper）；`new-gcpoi-skyline/app-service.js:34:1720`（reactCompHelper）；`mc-one-base/app-service.js:69:187683`（reactCompHelper）。
- 处理：核对 gnc/gc/mc-one-base 引用对象所属的 React 引导模块和初始化返回值。先执行真实框架入口再注册依赖组件；检查跨分包公共运行时是否被隔离或遗漏。
- 验收：对三个分包逐个全新上下文打开，验证组件树与点击响应，不能只检查 Page 已注册。

## 45. 美团 · waimai-mt-sub-101/

- appid：`wxde8ac0a21135c07d`；目标：`waimai-mt-sub-101/packages/preview/preview`；P1；状态：方案待实施与复测。
- 入口：`waimai-mt-sub-101/app-service.js`。
- 源码检索锚点（符号/定义位置，尚非因果堆栈）：`waimai-mt-sub-101/app-service.js:5676:277`（mix）；`app-service.js:2287:2646`（mix）；`finance/app-service.js:290:203`（mix）；`finance-ext/app-service.js:417:215`（mix）；`gnc/app-service.js:1:36893`（mix）；`movie/app-service.js:2325:142`（mix）；`waimai-mt-sub-102/app-service.js:1845:1903`（mix）；`kangaroo-chat/app-service.js:92:142942`（mix）。
- 处理：定位 mix 的调用和赋值上下文，确认原生插件/公共包注入契约。若完整包有初始化，补确定的依赖顺序；若没有，需匹配版本构建，不能把 mix 伪造成全局空对象。
- 验收：waimai-mt-sub-1/101、fkmp 冷开无自由变量错误，真实网络回调和页面渲染均完成。

## 46. 美团 · mobikeDynamic/

- appid：`wxde8ac0a21135c07d`；目标：`mobikeDynamic/pages/card_sale/index`；P1；状态：方案待实施与复测。
- 入口：`mobikeDynamic/app-service.js`。
- 当前快照缺少精确业务堆栈；不得编造报错行。
- 处理：页面级异常仍是真实失败。若 Promise 拒绝 reason 为 undefined（唯品会等），需在业务子上下文记录拒绝创建堆栈、首个失败请求与页面生命周期；不能从 undefined 推断为缺登录或缺包，也不能全局吞异常。
- 验收：重复三次独立冷开并保存页面、异常和真实响应；只有定位到首个因果错误后再确定补宿主、补代码或业务回退方案。

## 47. 美团 · mobike/

- appid：`wxde8ac0a21135c07d`；目标：`mobike/pages/casher/index`；P1；状态：方案待实施与复测。
- 入口：`mobike/app-service.js`。
- 当前快照缺少精确业务堆栈；不得编造报错行。
- 处理：页面级异常仍是真实失败。若 Promise 拒绝 reason 为 undefined（唯品会等），需在业务子上下文记录拒绝创建堆栈、首个失败请求与页面生命周期；不能从 undefined 推断为缺登录或缺包，也不能全局吞异常。
- 验收：重复三次独立冷开并保存页面、异常和真实响应；只有定位到首个因果错误后再确定补宿主、补代码或业务回退方案。

## 48. 美团 · zhenguo/

- appid：`wxde8ac0a21135c07d`；目标：`zhenguo/wp-h5-pages/pages/h5/index`；P1；状态：方案待实施与复测。
- 入口：`zhenguo/app-service.js`。
- 源码检索锚点（符号/定义位置，尚非因果堆栈）：`zhenguo/app-service.js:190:2096`（perf）；`app-service.js:39:316706`（perf）；`intelligent-order-ext/app-service.js:39:316706`（perf）；`intelligent-order-home/app-service.js:39:316706`（perf）；`account/account-ext/app-service.js:482:1432`（perf）；`async-common/app-service.js:14:8318`（perf）；`debug-panel/app-service.js:41:41901`（perf）；`finance/app-service.js:39:316706`（perf）。
- 处理：追踪榛果公共运行时提供 perf 的对象；区分宿主原生性能 API 与业务依赖未初始化。仅实现已确认的宿主契约，或者补真实公共包入口。
- 验收：zhenguo 及过滤、商品组件冷开；记录首次异常与公共运行时初始化顺序。

## 49. 美团 · zhenguo-component-filter/

- appid：`wxde8ac0a21135c07d`；目标：`zhenguo-component-filter/index`；P1；状态：方案待实施与复测。
- 入口：`zhenguo-component-filter/app-service.js`。
- 源码检索锚点（符号/定义位置，尚非因果堆栈）：`app-service.js:39:316706`（perf）；`intelligent-order-ext/app-service.js:39:316706`（perf）；`intelligent-order-home/app-service.js:39:316706`（perf）；`account/account-ext/app-service.js:482:1432`（perf）；`async-common/app-service.js:14:8318`（perf）；`debug-panel/app-service.js:41:41901`（perf）；`finance/app-service.js:39:316706`（perf）；`fission/app-service.js:65:948`（perf）。
- 处理：追踪榛果公共运行时提供 perf 的对象；区分宿主原生性能 API 与业务依赖未初始化。仅实现已确认的宿主契约，或者补真实公共包入口。
- 验收：zhenguo 及过滤、商品组件冷开；记录首次异常与公共运行时初始化顺序。

## 50. 美团 · zhenguo-component-product/

- appid：`wxde8ac0a21135c07d`；目标：`zhenguo-component-product/index`；P1；状态：方案待实施与复测。
- 入口：`zhenguo-component-product/app-service.js`。
- 源码检索锚点（符号/定义位置，尚非因果堆栈）：`app-service.js:39:316706`（perf）；`intelligent-order-ext/app-service.js:39:316706`（perf）；`intelligent-order-home/app-service.js:39:316706`（perf）；`account/account-ext/app-service.js:482:1432`（perf）；`async-common/app-service.js:14:8318`（perf）；`debug-panel/app-service.js:41:41901`（perf）；`finance/app-service.js:39:316706`（perf）；`fission/app-service.js:65:948`（perf）。
- 处理：追踪榛果公共运行时提供 perf 的对象；区分宿主原生性能 API 与业务依赖未初始化。仅实现已确认的宿主契约，或者补真实公共包入口。
- 验收：zhenguo 及过滤、商品组件冷开；记录首次异常与公共运行时初始化顺序。

## 51. 美团 · zhenguo-component-booking/

- appid：`wxde8ac0a21135c07d`；目标：`zhenguo-component-booking/index`；P1；状态：方案待实施与复测。
- 入口：`zhenguo-component-booking/app-service.js`。
- 源码检索锚点（符号/定义位置，尚非因果堆栈）：`zhenguo-component-booking/app-service.js:3:739`（zhenguo-component-booking/index.js）。
- 处理：配置存在但该轮 SDK 注册表中缺页面。按下面路由的精确定义定位工厂，核对条件注册、组件/页面类型、模板与延迟 chunk；若依赖此前已报错，先修首个错误再复测。
- 验收：对 missingRegistrations 中每个路由逐一冷开；核对 Page 注册、onLoad/onReady、内容和事件，然后验证重复导航与跨包返回。

## 52. 美团 · waimai-mt-sub-1/

- appid：`wxde8ac0a21135c07d`；目标：`waimai-mt-sub-1/packages/preview/preview`；P1；状态：方案待实施与复测。
- 入口：`waimai-mt-sub-1/app-service.js`。
- 源码检索锚点（符号/定义位置，尚非因果堆栈）：`waimai-mt-sub-1/app-service.js:5814:273`（mix）；`app-service.js:2287:2646`（mix）；`finance/app-service.js:290:203`（mix）；`finance-ext/app-service.js:417:215`（mix）；`gnc/app-service.js:1:36893`（mix）；`movie/app-service.js:2325:142`（mix）；`waimai-mt-sub-101/app-service.js:5676:277`（mix）；`waimai-mt-sub-102/app-service.js:1845:1903`（mix）。
- 处理：定位 mix 的调用和赋值上下文，确认原生插件/公共包注入契约。若完整包有初始化，补确定的依赖顺序；若没有，需匹配版本构建，不能把 mix 伪造成全局空对象。
- 验收：waimai-mt-sub-1/101、fkmp 冷开无自由变量错误，真实网络回调和页面渲染均完成。

## 53. 美团 · sub_medicine4/

- appid：`wxde8ac0a21135c07d`；目标：`sub_medicine4/medicine4/pages/msc/store-search-v2/index`；P1；状态：方案待实施与复测。
- 入口：`sub_medicine4/app-service.js`。
- 当前快照缺少精确业务堆栈；不得编造报错行。
- 模块 `sub_medicine4/medicine4/sub-packages/channel/global-search/sub-pages/guide/components/search-message-toast/index.js`：精确定义 `sub_medicine4/app-service.js:7608:291`。
- 处理：缺失 ID 在本地 serviceFiles 中有精确定义。核对首次 require 与 define 的先后、定义所属上下文和跨包 require.async；小象 9e6c 同包先 require 后 define，京东 pluginModule 则在 union 包。设计分阶段定义/启动或确定的依赖注入，保留 SDK 模块缓存和页面路由上下文，不需重复下载已有文件。
- 验收：全新上下文直接打开该目标；记录该 ID 的 define/require 顺序和上下文，验证入口只执行一次、相关组件渲染且无模块异常；再验证正常跨包跳转。

## 54. 美团 · sgmsc-sub-main/

- appid：`wxde8ac0a21135c07d`；目标：`sgmsc-sub-main/pages/index/index`；P1；状态：方案待实施与复测。
- 入口：`sgmsc-sub-main/app-service.js`。
- 当前快照缺少精确业务堆栈；不得编造报错行。
- 处理：配置存在但该轮 SDK 注册表中缺页面。按下面路由的精确定义定位工厂，核对条件注册、组件/页面类型、模板与延迟 chunk；若依赖此前已报错，先修首个错误再复测。
- 验收：对 missingRegistrations 中每个路由逐一冷开；核对 Page 注册、onLoad/onReady、内容和事件，然后验证重复导航与跨包返回。

## 55. 美团 · sgmsc-sub-1/

- appid：`wxde8ac0a21135c07d`；目标：`sgmsc-sub-1/pages/detail-pop/index`；P1；状态：方案待实施与复测。
- 入口：`sgmsc-sub-1/app-service.js`。
- 当前快照缺少精确业务堆栈；不得编造报错行。
- 处理：配置存在但该轮 SDK 注册表中缺页面。按下面路由的精确定义定位工厂，核对条件注册、组件/页面类型、模板与延迟 chunk；若依赖此前已报错，先修首个错误再复测。
- 验收：对 missingRegistrations 中每个路由逐一冷开；核对 Page 注册、onLoad/onReady、内容和事件，然后验证重复导航与跨包返回。

## 56. 美团 · sgmsc-sub-2/

- appid：`wxde8ac0a21135c07d`；目标：`sgmsc-sub-2/pages/spec-pop/index`；P1；状态：方案待实施与复测。
- 入口：`sgmsc-sub-2/app-service.js`。
- 当前快照缺少精确业务堆栈；不得编造报错行。
- 处理：配置存在但该轮 SDK 注册表中缺页面。按下面路由的精确定义定位工厂，核对条件注册、组件/页面类型、模板与延迟 chunk；若依赖此前已报错，先修首个错误再复测。
- 验收：对 missingRegistrations 中每个路由逐一冷开；核对 Page 注册、onLoad/onReady、内容和事件，然后验证重复导航与跨包返回。

## 57. 美团 · sgmsc-sub-3/

- appid：`wxde8ac0a21135c07d`；目标：`sgmsc-sub-3/sub-packages/trade/bigphoto-preview/index`；P1；状态：方案待实施与复测。
- 入口：`sgmsc-sub-3/app-service.js`。
- 当前快照缺少精确业务堆栈；不得编造报错行。
- 处理：配置存在但该轮 SDK 注册表中缺页面。按下面路由的精确定义定位工厂，核对条件注册、组件/页面类型、模板与延迟 chunk；若依赖此前已报错，先修首个错误再复测。
- 验收：对 missingRegistrations 中每个路由逐一冷开；核对 Page 注册、onLoad/onReady、内容和事件，然后验证重复导航与跨包返回。

## 58. 美团 · sgmsc-sub-5/

- appid：`wxde8ac0a21135c07d`；目标：`sgmsc-sub-5/shopcart/index`；P1；状态：方案待实施与复测。
- 入口：`sgmsc-sub-5/app-service.js`。
- 当前快照缺少精确业务堆栈；不得编造报错行。
- 处理：配置存在但该轮 SDK 注册表中缺页面。按下面路由的精确定义定位工厂，核对条件注册、组件/页面类型、模板与延迟 chunk；若依赖此前已报错，先修首个错误再复测。
- 验收：对 missingRegistrations 中每个路由逐一冷开；核对 Page 注册、onLoad/onReady、内容和事件，然后验证重复导航与跨包返回。

## 59. 美团 · sgmsc-sub-6/

- appid：`wxde8ac0a21135c07d`；目标：`sgmsc-sub-6/async-components/index`；P1；状态：方案待实施与复测。
- 入口：`sgmsc-sub-6/app-service.js`。
- 当前快照缺少精确业务堆栈；不得编造报错行。
- 处理：配置存在但该轮 SDK 注册表中缺页面。按下面路由的精确定义定位工厂，核对条件注册、组件/页面类型、模板与延迟 chunk；若依赖此前已报错，先修首个错误再复测。
- 验收：对 missingRegistrations 中每个路由逐一冷开；核对 Page 注册、onLoad/onReady、内容和事件，然后验证重复导航与跨包返回。

## 60. 美团 · hotel-list-sub-packages/

- appid：`wxde8ac0a21135c07d`；目标：`hotel-list-sub-packages/index`；P1；状态：方案待实施与复测。
- 入口：`hotel-list-sub-packages/app-service.js`。
- 当前快照缺少精确业务堆栈；不得编造报错行。
- 处理：配置存在但该轮 SDK 注册表中缺页面。按下面路由的精确定义定位工厂，核对条件注册、组件/页面类型、模板与延迟 chunk；若依赖此前已报错，先修首个错误再复测。
- 验收：对 missingRegistrations 中每个路由逐一冷开；核对 Page 注册、onLoad/onReady、内容和事件，然后验证重复导航与跨包返回。

## 61. 美团 · hotel-poi-list/

- appid：`wxde8ac0a21135c07d`；目标：`hotel-poi-list/pages/mainlist/index`；P1；状态：方案待实施与复测。
- 入口：`hotel-poi-list/app-service.js`。
- 源码检索锚点（符号/定义位置，尚非因果堆栈）：`hotel-poi-list/app-service.js:222:132`（reactCompHelper）；`gnc/app-service.js:21251:581`（reactCompHelper）；`zhenguo/app-service.js:294:51768`（reactCompHelper）；`gc/app-service.js:30682:131`（reactCompHelper）；`mc-one-base-skyline/app-service.js:2:111183`（reactCompHelper）；`new-gcpoi-skyline/app-service.js:34:1720`（reactCompHelper）；`mc-one-base/app-service.js:69:187683`（reactCompHelper）。
- 处理：核对 gnc/gc/mc-one-base 引用对象所属的 React 引导模块和初始化返回值。先执行真实框架入口再注册依赖组件；检查跨分包公共运行时是否被隔离或遗漏。
- 验收：对三个分包逐个全新上下文打开，验证组件树与点击响应，不能只检查 Page 已注册。

## 62. 美团 · hotel-common/

- appid：`wxde8ac0a21135c07d`；目标：`hotel-common/hotel-common/index`；P1；状态：方案待实施与复测。
- 入口：`hotel-common/app-service.js`。
- 源码检索锚点（符号/定义位置，尚非因果堆栈）：`hotel-common/app-service.js:62:800`（hotel-common/alita-sub/alita-common/enter/index.js）。
- 处理：配置存在但该轮 SDK 注册表中缺页面。按下面路由的精确定义定位工厂，核对条件注册、组件/页面类型、模板与延迟 chunk；若依赖此前已报错，先修首个错误再复测。
- 验收：对 missingRegistrations 中每个路由逐一冷开；核对 Page 注册、onLoad/onReady、内容和事件，然后验证重复导航与跨包返回。

## 63. 美团 · gc/

- appid：`wxde8ac0a21135c07d`；目标：`gc/pages/deal/dealdetail/dealdetail`；P1；状态：方案待实施与复测。
- 入口：`gc/app-service.js`。
- 源码检索锚点（符号/定义位置，尚非因果堆栈）：`gc/app-service.js:30682:131`（reactCompHelper）；`gnc/app-service.js:21251:581`（reactCompHelper）；`zhenguo/app-service.js:294:51768`（reactCompHelper）；`hotel-poi-list/app-service.js:222:132`（reactCompHelper）；`mc-one-base-skyline/app-service.js:2:111183`（reactCompHelper）；`new-gcpoi-skyline/app-service.js:34:1720`（reactCompHelper）；`mc-one-base/app-service.js:69:187683`（reactCompHelper）。
- 处理：核对 gnc/gc/mc-one-base 引用对象所属的 React 引导模块和初始化返回值。先执行真实框架入口再注册依赖组件；检查跨分包公共运行时是否被隔离或遗漏。
- 验收：对三个分包逐个全新上下文打开，验证组件树与点击响应，不能只检查 Page 已注册。

## 64. 美团 · pepper/

- appid：`wxde8ac0a21135c07d`；目标：`pepper/pages/activities/join-group-assist-activity/index`；P1；状态：方案待实施与复测。
- 入口：`pepper/app-service.js`。
- 当前快照缺少精确业务堆栈；不得编造报错行。
- 处理：页面级异常仍是真实失败。若 Promise 拒绝 reason 为 undefined（唯品会等），需在业务子上下文记录拒绝创建堆栈、首个失败请求与页面生命周期；不能从 undefined 推断为缺登录或缺包，也不能全局吞异常。
- 验收：重复三次独立冷开并保存页面、异常和真实响应；只有定位到首个因果错误后再确定补宿主、补代码或业务回退方案。

## 65. 美团 · mc-one-base/

- appid：`wxde8ac0a21135c07d`；目标：`mc-one-base/components-extra/index`；P1；状态：方案待实施与复测。
- 入口：`mc-one-base/app-service.js`。
- 源码检索锚点（符号/定义位置，尚非因果堆栈）：`mc-one-base/app-service.js:69:187683`（reactCompHelper）；`gnc/app-service.js:21251:581`（reactCompHelper）；`zhenguo/app-service.js:294:51768`（reactCompHelper）；`hotel-poi-list/app-service.js:222:132`（reactCompHelper）；`gc/app-service.js:30682:131`（reactCompHelper）；`mc-one-base-skyline/app-service.js:2:111183`（reactCompHelper）；`new-gcpoi-skyline/app-service.js:34:1720`（reactCompHelper）。
- 处理：核对 gnc/gc/mc-one-base 引用对象所属的 React 引导模块和初始化返回值。先执行真实框架入口再注册依赖组件；检查跨分包公共运行时是否被隔离或遗漏。
- 验收：对三个分包逐个全新上下文打开，验证组件树与点击响应，不能只检查 Page 已注册。

## 66. 唯品会 · vipshop/asyncSub/package3/

- appid：`wxe9714e742209d35f`；目标：`vipshop/asyncSub/package3/pages/index/index`；P1；状态：方案待实施与复测。
- 入口：`vipshop/asyncSub/package3/app-service.js`。
- 当前快照缺少精确业务堆栈；不得编造报错行。
- 处理：页面级异常仍是真实失败。若 Promise 拒绝 reason 为 undefined（唯品会等），需在业务子上下文记录拒绝创建堆栈、首个失败请求与页面生命周期；不能从 undefined 推断为缺登录或缺包，也不能全局吞异常。
- 验收：重复三次独立冷开并保存页面、异常和真实响应；只有定位到首个因果错误后再确定补宿主、补代码或业务回退方案。

## 67. 唯品会 · vipshop/asyncSub/zhuque/

- appid：`wxe9714e742209d35f`；目标：`vipshop/asyncSub/zhuque/pages/index/index`；P1；状态：方案待实施与复测。
- 入口：`vipshop/asyncSub/zhuque/app-service.js`。
- 当前快照缺少精确业务堆栈；不得编造报错行。
- 处理：页面级异常仍是真实失败。若 Promise 拒绝 reason 为 undefined（唯品会等），需在业务子上下文记录拒绝创建堆栈、首个失败请求与页面生命周期；不能从 undefined 推断为缺登录或缺包，也不能全局吞异常。
- 验收：重复三次独立冷开并保存页面、异常和真实响应；只有定位到首个因果错误后再确定补宿主、补代码或业务回退方案。

## 68. 唯品会 · vipshop/asyncSub/mqtt/

- appid：`wxe9714e742209d35f`；目标：`vipshop/asyncSub/mqtt/pages/index/index`；P1；状态：方案待实施与复测。
- 入口：`vipshop/asyncSub/mqtt/app-service.js`。
- 当前快照缺少精确业务堆栈；不得编造报错行。
- 处理：页面级异常仍是真实失败。若 Promise 拒绝 reason 为 undefined（唯品会等），需在业务子上下文记录拒绝创建堆栈、首个失败请求与页面生命周期；不能从 undefined 推断为缺登录或缺包，也不能全局吞异常。
- 验收：重复三次独立冷开并保存页面、异常和真实响应；只有定位到首个因果错误后再确定补宿主、补代码或业务回退方案。

## 69. 唯品会 · vipshop/goodShopping/

- appid：`wxe9714e742209d35f`；目标：`vipshop/goodShopping/pages/goodShoppingMain/goodShoppingMain`；P1；状态：方案待实施与复测。
- 入口：`vipshop/goodShopping/app-service.js`。
- 当前快照缺少精确业务堆栈；不得编造报错行。
- 处理：页面级异常仍是真实失败。若 Promise 拒绝 reason 为 undefined（唯品会等），需在业务子上下文记录拒绝创建堆栈、首个失败请求与页面生命周期；不能从 undefined 推断为缺登录或缺包，也不能全局吞异常。
- 验收：重复三次独立冷开并保存页面、异常和真实响应；只有定位到首个因果错误后再确定补宿主、补代码或业务回退方案。

## 70. 唯品会 · vipshop/checkout/

- appid：`wxe9714e742209d35f`；目标：`vipshop/checkout/pages/pay_page/index`；P1；状态：方案待实施与复测。
- 入口：`vipshop/checkout/app-service.js`。
- 当前快照缺少精确业务堆栈；不得编造报错行。
- 处理：页面级异常仍是真实失败。若 Promise 拒绝 reason 为 undefined（唯品会等），需在业务子上下文记录拒绝创建堆栈、首个失败请求与页面生命周期；不能从 undefined 推断为缺登录或缺包，也不能全局吞异常。
- 验收：重复三次独立冷开并保存页面、异常和真实响应；只有定位到首个因果错误后再确定补宿主、补代码或业务回退方案。

## 71. 唯品会 · vipshop/public/

- appid：`wxe9714e742209d35f`；目标：`vipshop/public/pages/lowVersion/index`；P1；状态：方案待实施与复测。
- 入口：`vipshop/public/app-service.js`。
- 当前快照缺少精确业务堆栈；不得编造报错行。
- 处理：页面级异常仍是真实失败。若 Promise 拒绝 reason 为 undefined（唯品会等），需在业务子上下文记录拒绝创建堆栈、首个失败请求与页面生命周期；不能从 undefined 推断为缺登录或缺包，也不能全局吞异常。
- 验收：重复三次独立冷开并保存页面、异常和真实响应；只有定位到首个因果错误后再确定补宿主、补代码或业务回退方案。

## 72. 唯品会 · vipshop/list/

- appid：`wxe9714e742209d35f`；目标：`vipshop/list/pages/searchList/searchList`；P1；状态：方案待实施与复测。
- 入口：`vipshop/list/app-service.js`。
- 当前快照缺少精确业务堆栈；不得编造报错行。
- 处理：页面级异常仍是真实失败。若 Promise 拒绝 reason 为 undefined（唯品会等），需在业务子上下文记录拒绝创建堆栈、首个失败请求与页面生命周期；不能从 undefined 推断为缺登录或缺包，也不能全局吞异常。
- 验收：重复三次独立冷开并保存页面、异常和真实响应；只有定位到首个因果错误后再确定补宿主、补代码或业务回退方案。

## 73. 唯品会 · vipshop/microProductGoodShop/

- appid：`wxe9714e742209d35f`；目标：`vipshop/microProductGoodShop/pages/microProductGoodShop`；P1；状态：方案待实施与复测。
- 入口：`vipshop/microProductGoodShop/app-service.js`。
- 当前快照缺少精确业务堆栈；不得编造报错行。
- 处理：页面级异常仍是真实失败。若 Promise 拒绝 reason 为 undefined（唯品会等），需在业务子上下文记录拒绝创建堆栈、首个失败请求与页面生命周期；不能从 undefined 推断为缺登录或缺包，也不能全局吞异常。
- 验收：重复三次独立冷开并保存页面、异常和真实响应；只有定位到首个因果错误后再确定补宿主、补代码或业务回退方案。

## 74. 唯品会 · vipshop/microProductdetail/

- appid：`wxe9714e742209d35f`；目标：`vipshop/microProductdetail/pages/index`；P1；状态：方案待实施与复测。
- 入口：`vipshop/microProductdetail/app-service.js`。
- 当前快照缺少精确业务堆栈；不得编造报错行。
- 处理：页面级异常仍是真实失败。若 Promise 拒绝 reason 为 undefined（唯品会等），需在业务子上下文记录拒绝创建堆栈、首个失败请求与页面生命周期；不能从 undefined 推断为缺登录或缺包，也不能全局吞异常。
- 验收：重复三次独立冷开并保存页面、异常和真实响应；只有定位到首个因果错误后再确定补宿主、补代码或业务回退方案。

## 75. 唯品会 · vipshop/gDiamond/

- appid：`wxe9714e742209d35f`；目标：`vipshop/gDiamond/pages/gDiamond/index`；P1；状态：方案待实施与复测。
- 入口：`vipshop/gDiamond/app-service.js`。
- 当前快照缺少精确业务堆栈；不得编造报错行。
- 处理：页面级异常仍是真实失败。若 Promise 拒绝 reason 为 undefined（唯品会等），需在业务子上下文记录拒绝创建堆栈、首个失败请求与页面生命周期；不能从 undefined 推断为缺登录或缺包，也不能全局吞异常。
- 验收：重复三次独立冷开并保存页面、异常和真实响应；只有定位到首个因果错误后再确定补宿主、补代码或业务回退方案。

## 76. 唯品会 · vipshop/address/

- appid：`wxe9714e742209d35f`；目标：`vipshop/address/pages/address_list/index`；P1；状态：方案待实施与复测。
- 入口：`vipshop/address/app-service.js`。
- 当前快照缺少精确业务堆栈；不得编造报错行。
- 处理：页面级异常仍是真实失败。若 Promise 拒绝 reason 为 undefined（唯品会等），需在业务子上下文记录拒绝创建堆栈、首个失败请求与页面生命周期；不能从 undefined 推断为缺登录或缺包，也不能全局吞异常。
- 验收：重复三次独立冷开并保存页面、异常和真实响应；只有定位到首个因果错误后再确定补宿主、补代码或业务回退方案。

## 77. 唯品会 · vipshop/debugger/

- appid：`wxe9714e742209d35f`；目标：`vipshop/debugger/pages/preview/index`；P1；状态：方案待实施与复测。
- 入口：`vipshop/debugger/app-service.js`。
- 当前快照缺少精确业务堆栈；不得编造报错行。
- 处理：页面级异常仍是真实失败。若 Promise 拒绝 reason 为 undefined（唯品会等），需在业务子上下文记录拒绝创建堆栈、首个失败请求与页面生命周期；不能从 undefined 推断为缺登录或缺包，也不能全局吞异常。
- 验收：重复三次独立冷开并保存页面、异常和真实响应；只有定位到首个因果错误后再确定补宿主、补代码或业务回退方案。

## 78. 唯品会 · vipshop/tmp/

- appid：`wxe9714e742209d35f`；目标：`vipshop/tmp/pages/tmp`；P1；状态：方案待实施与复测。
- 入口：`vipshop/tmp/app-service.js`。
- 当前快照缺少精确业务堆栈；不得编造报错行。
- 处理：页面级异常仍是真实失败。若 Promise 拒绝 reason 为 undefined（唯品会等），需在业务子上下文记录拒绝创建堆栈、首个失败请求与页面生命周期；不能从 undefined 推断为缺登录或缺包，也不能全局吞异常。
- 验收：重复三次独立冷开并保存页面、异常和真实响应；只有定位到首个因果错误后再确定补宿主、补代码或业务回退方案。

## 79. 唯品会 · vipshop/userEducation/

- appid：`wxe9714e742209d35f`；目标：`vipshop/userEducation/pages/index`；P1；状态：方案待实施与复测。
- 入口：`vipshop/userEducation/app-service.js`。
- 当前快照缺少精确业务堆栈；不得编造报错行。
- 处理：页面级异常仍是真实失败。若 Promise 拒绝 reason 为 undefined（唯品会等），需在业务子上下文记录拒绝创建堆栈、首个失败请求与页面生命周期；不能从 undefined 推断为缺登录或缺包，也不能全局吞异常。
- 验收：重复三次独立冷开并保存页面、异常和真实响应；只有定位到首个因果错误后再确定补宿主、补代码或业务回退方案。

## 80. 唯品会 · vipshop/customer/

- appid：`wxe9714e742209d35f`；目标：`vipshop/customer/pages/landing/index`；P1；状态：方案待实施与复测。
- 入口：`vipshop/customer/app-service.js`。
- 当前快照缺少精确业务堆栈；不得编造报错行。
- 处理：页面级异常仍是真实失败。若 Promise 拒绝 reason 为 undefined（唯品会等），需在业务子上下文记录拒绝创建堆栈、首个失败请求与页面生命周期；不能从 undefined 推断为缺登录或缺包，也不能全局吞异常。
- 验收：重复三次独立冷开并保存页面、异常和真实响应；只有定位到首个因果错误后再确定补宿主、补代码或业务回退方案。

## 81. 唯品会 · vipshop/livePlayer/

- appid：`wxe9714e742209d35f`；目标：`vipshop/livePlayer/pages/home/home`；P1；状态：方案待实施与复测。
- 入口：`vipshop/livePlayer/app-service.js`。
- 当前快照缺少精确业务堆栈；不得编造报错行。
- 处理：页面级异常仍是真实失败。若 Promise 拒绝 reason 为 undefined（唯品会等），需在业务子上下文记录拒绝创建堆栈、首个失败请求与页面生命周期；不能从 undefined 推断为缺登录或缺包，也不能全局吞异常。
- 验收：重复三次独立冷开并保存页面、异常和真实响应；只有定位到首个因果错误后再确定补宿主、补代码或业务回退方案。

## 82. 唯品会 · vipshop/robot/

- appid：`wxe9714e742209d35f`；目标：`vipshop/robot/pages/dnm/index`；P1；状态：方案待实施与复测。
- 入口：`vipshop/robot/app-service.js`。
- 当前快照缺少精确业务堆栈；不得编造报错行。
- 处理：页面级异常仍是真实失败。若 Promise 拒绝 reason 为 undefined（唯品会等），需在业务子上下文记录拒绝创建堆栈、首个失败请求与页面生命周期；不能从 undefined 推断为缺登录或缺包，也不能全局吞异常。
- 验收：重复三次独立冷开并保存页面、异常和真实响应；只有定位到首个因果错误后再确定补宿主、补代码或业务回退方案。

## 83. 唯品会 · vipshop/limitedSubsidy/

- appid：`wxe9714e742209d35f`；目标：`vipshop/limitedSubsidy/pages/index`；P1；状态：方案待实施与复测。
- 入口：`vipshop/limitedSubsidy/app-service.js`。
- 当前快照缺少精确业务堆栈；不得编造报错行。
- 处理：页面级异常仍是真实失败。若 Promise 拒绝 reason 为 undefined（唯品会等），需在业务子上下文记录拒绝创建堆栈、首个失败请求与页面生命周期；不能从 undefined 推断为缺登录或缺包，也不能全局吞异常。
- 验收：重复三次独立冷开并保存页面、异常和真实响应；只有定位到首个因果错误后再确定补宿主、补代码或业务回退方案。

## 84. 唯品会 · vipshop/shareAction/

- appid：`wxe9714e742209d35f`；目标：`vipshop/shareAction/pages/index`；P1；状态：方案待实施与复测。
- 入口：`vipshop/shareAction/app-service.js`。
- 当前快照缺少精确业务堆栈；不得编造报错行。
- 处理：页面级异常仍是真实失败。若 Promise 拒绝 reason 为 undefined（唯品会等），需在业务子上下文记录拒绝创建堆栈、首个失败请求与页面生命周期；不能从 undefined 推断为缺登录或缺包，也不能全局吞异常。
- 验收：重复三次独立冷开并保存页面、异常和真实响应；只有定位到首个因果错误后再确定补宿主、补代码或业务回退方案。

## 85. 唯品会 · vipshop/shareActivity/complaint/

- appid：`wxe9714e742209d35f`；目标：`vipshop/shareActivity/complaint/index`；P1；状态：方案待实施与复测。
- 入口：`vipshop/shareActivity/complaint/app-service.js`。
- 当前快照缺少精确业务堆栈；不得编造报错行。
- 处理：页面级异常仍是真实失败。若 Promise 拒绝 reason 为 undefined（唯品会等），需在业务子上下文记录拒绝创建堆栈、首个失败请求与页面生命周期；不能从 undefined 推断为缺登录或缺包，也不能全局吞异常。
- 验收：重复三次独立冷开并保存页面、异常和真实响应；只有定位到首个因果错误后再确定补宿主、补代码或业务回退方案。

## 86. 唯品会 · vipshop/shareActivity/subBrowerTask/

- appid：`wxe9714e742209d35f`；目标：`vipshop/shareActivity/subBrowerTask/index`；P1；状态：方案待实施与复测。
- 入口：`vipshop/shareActivity/subBrowerTask/app-service.js`。
- 当前快照缺少精确业务堆栈；不得编造报错行。
- 处理：页面级异常仍是真实失败。若 Promise 拒绝 reason 为 undefined（唯品会等），需在业务子上下文记录拒绝创建堆栈、首个失败请求与页面生命周期；不能从 undefined 推断为缺登录或缺包，也不能全局吞异常。
- 验收：重复三次独立冷开并保存页面、异常和真实响应；只有定位到首个因果错误后再确定补宿主、补代码或业务回退方案。

## 87. 唯品会 · vipshop/shareActivity/shareAct/

- appid：`wxe9714e742209d35f`；目标：`vipshop/shareActivity/shareAct/pages/index`；P1；状态：方案待实施与复测。
- 入口：`vipshop/shareActivity/shareAct/app-service.js`。
- 当前快照缺少精确业务堆栈；不得编造报错行。
- 处理：页面级异常仍是真实失败。若 Promise 拒绝 reason 为 undefined（唯品会等），需在业务子上下文记录拒绝创建堆栈、首个失败请求与页面生命周期；不能从 undefined 推断为缺登录或缺包，也不能全局吞异常。
- 验收：重复三次独立冷开并保存页面、异常和真实响应；只有定位到首个因果错误后再确定补宿主、补代码或业务回退方案。

## 88. 唯品会 · vipshop/shareActivity/redPackCoverTask/

- appid：`wxe9714e742209d35f`；目标：`vipshop/shareActivity/redPackCoverTask/pages/home/home`；P1；状态：方案待实施与复测。
- 入口：`vipshop/shareActivity/redPackCoverTask/app-service.js`。
- 当前快照缺少精确业务堆栈；不得编造报错行。
- 处理：页面级异常仍是真实失败。若 Promise 拒绝 reason 为 undefined（唯品会等），需在业务子上下文记录拒绝创建堆栈、首个失败请求与页面生命周期；不能从 undefined 推断为缺登录或缺包，也不能全局吞异常。
- 验收：重复三次独立冷开并保存页面、异常和真实响应；只有定位到首个因果错误后再确定补宿主、补代码或业务回退方案。

## 89. 唯品会 · vipshop/shareActivity/redPackCoverV2/

- appid：`wxe9714e742209d35f`；目标：`vipshop/shareActivity/redPackCoverV2/pages/index`；P1；状态：方案待实施与复测。
- 入口：`vipshop/shareActivity/redPackCoverV2/app-service.js`。
- 当前快照缺少精确业务堆栈；不得编造报错行。
- 处理：页面级异常仍是真实失败。若 Promise 拒绝 reason 为 undefined（唯品会等），需在业务子上下文记录拒绝创建堆栈、首个失败请求与页面生命周期；不能从 undefined 推断为缺登录或缺包，也不能全局吞异常。
- 验收：重复三次独立冷开并保存页面、异常和真实响应；只有定位到首个因果错误后再确定补宿主、补代码或业务回退方案。

## 90. 唯品会 · vipshop/shareActivity/redPackCoverQun/

- appid：`wxe9714e742209d35f`；目标：`vipshop/shareActivity/redPackCoverQun/pages/index`；P1；状态：方案待实施与复测。
- 入口：`vipshop/shareActivity/redPackCoverQun/app-service.js`。
- 当前快照缺少精确业务堆栈；不得编造报错行。
- 处理：页面级异常仍是真实失败。若 Promise 拒绝 reason 为 undefined（唯品会等），需在业务子上下文记录拒绝创建堆栈、首个失败请求与页面生命周期；不能从 undefined 推断为缺登录或缺包，也不能全局吞异常。
- 验收：重复三次独立冷开并保存页面、异常和真实响应；只有定位到首个因果错误后再确定补宿主、补代码或业务回退方案。

## 91. 唯品会 · vipshop/outlet/

- appid：`wxe9714e742209d35f`；目标：`vipshop/outlet/pages/index/index`；P1；状态：方案待实施与复测。
- 入口：`vipshop/outlet/app-service.js`。
- 当前快照缺少精确业务堆栈；不得编造报错行。
- 处理：页面级异常仍是真实失败。若 Promise 拒绝 reason 为 undefined（唯品会等），需在业务子上下文记录拒绝创建堆栈、首个失败请求与页面生命周期；不能从 undefined 推断为缺登录或缺包，也不能全局吞异常。
- 验收：重复三次独立冷开并保存页面、异常和真实响应；只有定位到首个因果错误后再确定补宿主、补代码或业务回退方案。

## 92. 唯品会 · vipshop/liveAsync/

- appid：`wxe9714e742209d35f`；目标：`vipshop/liveAsync/pages/liveSearch/index`；P1；状态：方案待实施与复测。
- 入口：`vipshop/liveAsync/app-service.js`。
- 当前快照缺少精确业务堆栈；不得编造报错行。
- 处理：页面级异常仍是真实失败。若 Promise 拒绝 reason 为 undefined（唯品会等），需在业务子上下文记录拒绝创建堆栈、首个失败请求与页面生命周期；不能从 undefined 推断为缺登录或缺包，也不能全局吞异常。
- 验收：重复三次独立冷开并保存页面、异常和真实响应；只有定位到首个因果错误后再确定补宿主、补代码或业务回退方案。

## 93. 唯品会 · vipshop/candy/

- appid：`wxe9714e742209d35f`；目标：`vipshop/candy/pages/home/home`；P1；状态：方案待实施与复测。
- 入口：`vipshop/candy/app-service.js`。
- 当前快照缺少精确业务堆栈；不得编造报错行。
- 处理：页面级异常仍是真实失败。若 Promise 拒绝 reason 为 undefined（唯品会等），需在业务子上下文记录拒绝创建堆栈、首个失败请求与页面生命周期；不能从 undefined 推断为缺登录或缺包，也不能全局吞异常。
- 验收：重复三次独立冷开并保存页面、异常和真实响应；只有定位到首个因果错误后再确定补宿主、补代码或业务回退方案。

## 94. 唯品会 · vipshop/shareActivity/inviteEarnV2/

- appid：`wxe9714e742209d35f`；目标：`vipshop/shareActivity/inviteEarnV2/pages/home/home`；P1；状态：方案待实施与复测。
- 入口：`vipshop/shareActivity/inviteEarnV2/app-service.js`。
- 当前快照缺少精确业务堆栈；不得编造报错行。
- 处理：页面级异常仍是真实失败。若 Promise 拒绝 reason 为 undefined（唯品会等），需在业务子上下文记录拒绝创建堆栈、首个失败请求与页面生命周期；不能从 undefined 推断为缺登录或缺包，也不能全局吞异常。
- 验收：重复三次独立冷开并保存页面、异常和真实响应；只有定位到首个因果错误后再确定补宿主、补代码或业务回退方案。

## 95. 唯品会 · vipshop/shareActivity/oldBringNewV2/

- appid：`wxe9714e742209d35f`；目标：`vipshop/shareActivity/oldBringNewV2/pages/home/home`；P1；状态：方案待实施与复测。
- 入口：`vipshop/shareActivity/oldBringNewV2/app-service.js`。
- 当前快照缺少精确业务堆栈；不得编造报错行。
- 处理：页面级异常仍是真实失败。若 Promise 拒绝 reason 为 undefined（唯品会等），需在业务子上下文记录拒绝创建堆栈、首个失败请求与页面生命周期；不能从 undefined 推断为缺登录或缺包，也不能全局吞异常。
- 验收：重复三次独立冷开并保存页面、异常和真实响应；只有定位到首个因果错误后再确定补宿主、补代码或业务回退方案。

## 96. 唯品会 · vipshop/shareActivity/groupWelfareCenter/

- appid：`wxe9714e742209d35f`；目标：`vipshop/shareActivity/groupWelfareCenter/pages/home/home`；P1；状态：方案待实施与复测。
- 入口：`vipshop/shareActivity/groupWelfareCenter/app-service.js`。
- 当前快照缺少精确业务堆栈；不得编造报错行。
- 处理：页面级异常仍是真实失败。若 Promise 拒绝 reason 为 undefined（唯品会等），需在业务子上下文记录拒绝创建堆栈、首个失败请求与页面生命周期；不能从 undefined 推断为缺登录或缺包，也不能全局吞异常。
- 验收：重复三次独立冷开并保存页面、异常和真实响应；只有定位到首个因果错误后再确定补宿主、补代码或业务回退方案。

## 97. 唯品会 · vipshop/communityBuy/

- appid：`wxe9714e742209d35f`；目标：`vipshop/communityBuy/pages/shop/index`；P1；状态：方案待实施与复测。
- 入口：`vipshop/communityBuy/app-service.js`。
- 当前快照缺少精确业务堆栈；不得编造报错行。
- 处理：页面级异常仍是真实失败。若 Promise 拒绝 reason 为 undefined（唯品会等），需在业务子上下文记录拒绝创建堆栈、首个失败请求与页面生命周期；不能从 undefined 推断为缺登录或缺包，也不能全局吞异常。
- 验收：重复三次独立冷开并保存页面、异常和真实响应；只有定位到首个因果错误后再确定补宿主、补代码或业务回退方案。

## 98. 唯品会 · vipshop/shareActivity/cartShare/

- appid：`wxe9714e742209d35f`；目标：`vipshop/shareActivity/cartShare/pages/fight/fight`；P1；状态：方案待实施与复测。
- 入口：`vipshop/shareActivity/cartShare/app-service.js`。
- 当前快照缺少精确业务堆栈；不得编造报错行。
- 处理：页面级异常仍是真实失败。若 Promise 拒绝 reason 为 undefined（唯品会等），需在业务子上下文记录拒绝创建堆栈、首个失败请求与页面生命周期；不能从 undefined 推断为缺登录或缺包，也不能全局吞异常。
- 验收：重复三次独立冷开并保存页面、异常和真实响应；只有定位到首个因果错误后再确定补宿主、补代码或业务回退方案。

## 99. 唯品会 · miniprogram_npm/@wxnpm/wx-img-clipper/

- appid：`wxe9714e742209d35f`；目标：`miniprogram_npm/@wxnpm/wx-img-clipper/clipper`；P1；状态：方案待实施与复测。
- 入口：`miniprogram_npm/@wxnpm/wx-img-clipper/app-service.js`。
- 当前快照缺少精确业务堆栈；不得编造报错行。
- 处理：页面级异常仍是真实失败。若 Promise 拒绝 reason 为 undefined（唯品会等），需在业务子上下文记录拒绝创建堆栈、首个失败请求与页面生命周期；不能从 undefined 推断为缺登录或缺包，也不能全局吞异常。
- 验收：重复三次独立冷开并保存页面、异常和真实响应；只有定位到首个因果错误后再确定补宿主、补代码或业务回退方案。

## 100. 唯品会 · vipshop/jimei/

- appid：`wxe9714e742209d35f`；目标：`vipshop/jimei/pages/index/index`；P1；状态：方案待实施与复测。
- 入口：`vipshop/jimei/app-service.js`。
- 当前快照缺少精确业务堆栈；不得编造报错行。
- 处理：页面级异常仍是真实失败。若 Promise 拒绝 reason 为 undefined（唯品会等），需在业务子上下文记录拒绝创建堆栈、首个失败请求与页面生命周期；不能从 undefined 推断为缺登录或缺包，也不能全局吞异常。
- 验收：重复三次独立冷开并保存页面、异常和真实响应；只有定位到首个因果错误后再确定补宿主、补代码或业务回退方案。

## 101. 唯品会 · vipshop/wxk/

- appid：`wxe9714e742209d35f`；目标：`vipshop/wxk/pages/index/index`；P1；状态：方案待实施与复测。
- 入口：`vipshop/wxk/app-service.js`。
- 当前快照缺少精确业务堆栈；不得编造报错行。
- 处理：页面级异常仍是真实失败。若 Promise 拒绝 reason 为 undefined（唯品会等），需在业务子上下文记录拒绝创建堆栈、首个失败请求与页面生命周期；不能从 undefined 推断为缺登录或缺包，也不能全局吞异常。
- 验收：重复三次独立冷开并保存页面、异常和真实响应；只有定位到首个因果错误后再确定补宿主、补代码或业务回退方案。

## 102. 唯品会 · vipshop/gdTradeUnion/

- appid：`wxe9714e742209d35f`；目标：`vipshop/gdTradeUnion/pages/index/index`；P1；状态：方案待实施与复测。
- 入口：`vipshop/gdTradeUnion/app-service.js`。
- 当前快照缺少精确业务堆栈；不得编造报错行。
- 处理：页面级异常仍是真实失败。若 Promise 拒绝 reason 为 undefined（唯品会等），需在业务子上下文记录拒绝创建堆栈、首个失败请求与页面生命周期；不能从 undefined 推断为缺登录或缺包，也不能全局吞异常。
- 验收：重复三次独立冷开并保存页面、异常和真实响应；只有定位到首个因果错误后再确定补宿主、补代码或业务回退方案。

## 103. 唯品会 · vipshop/shareActivity/awardStepBack/

- appid：`wxe9714e742209d35f`；目标：`vipshop/shareActivity/awardStepBack/pages/home/home`；P1；状态：方案待实施与复测。
- 入口：`vipshop/shareActivity/awardStepBack/app-service.js`。
- 当前快照缺少精确业务堆栈；不得编造报错行。
- 处理：页面级异常仍是真实失败。若 Promise 拒绝 reason 为 undefined（唯品会等），需在业务子上下文记录拒绝创建堆栈、首个失败请求与页面生命周期；不能从 undefined 推断为缺登录或缺包，也不能全局吞异常。
- 验收：重复三次独立冷开并保存页面、异常和真实响应；只有定位到首个因果错误后再确定补宿主、补代码或业务回退方案。

## 104. 唯品会 · vipshop/shareActivity/posterLogin/

- appid：`wxe9714e742209d35f`；目标：`vipshop/shareActivity/posterLogin/pages/index`；P1；状态：方案待实施与复测。
- 入口：`vipshop/shareActivity/posterLogin/app-service.js`。
- 当前快照缺少精确业务堆栈；不得编造报错行。
- 处理：页面级异常仍是真实失败。若 Promise 拒绝 reason 为 undefined（唯品会等），需在业务子上下文记录拒绝创建堆栈、首个失败请求与页面生命周期；不能从 undefined 推断为缺登录或缺包，也不能全局吞异常。
- 验收：重复三次独立冷开并保存页面、异常和真实响应；只有定位到首个因果错误后再确定补宿主、补代码或业务回退方案。

## 105. 唯品会 · vipshop/shareActivity/fdsPage/

- appid：`wxe9714e742209d35f`；目标：`vipshop/shareActivity/fdsPage/index`；P1；状态：方案待实施与复测。
- 入口：`vipshop/shareActivity/fdsPage/app-service.js`。
- 当前快照缺少精确业务堆栈；不得编造报错行。
- 处理：页面级异常仍是真实失败。若 Promise 拒绝 reason 为 undefined（唯品会等），需在业务子上下文记录拒绝创建堆栈、首个失败请求与页面生命周期；不能从 undefined 推断为缺登录或缺包，也不能全局吞异常。
- 验收：重复三次独立冷开并保存页面、异常和真实响应；只有定位到首个因果错误后再确定补宿主、补代码或业务回退方案。

## 106. 唯品会 · vipshop/faceDetect/

- appid：`wxe9714e742209d35f`；目标：`vipshop/faceDetect/pages/home/home`；P1；状态：方案待实施与复测。
- 入口：`vipshop/faceDetect/app-service.js`。
- 当前快照缺少精确业务堆栈；不得编造报错行。
- 处理：页面级异常仍是真实失败。若 Promise 拒绝 reason 为 undefined（唯品会等），需在业务子上下文记录拒绝创建堆栈、首个失败请求与页面生命周期；不能从 undefined 推断为缺登录或缺包，也不能全局吞异常。
- 验收：重复三次独立冷开并保存页面、异常和真实响应；只有定位到首个因果错误后再确定补宿主、补代码或业务回退方案。

## 107. 唯品会 · vipshop/myAssets/

- appid：`wxe9714e742209d35f`；目标：`vipshop/myAssets/pages/myAssets/myAssets`；P1；状态：方案待实施与复测。
- 入口：`vipshop/myAssets/app-service.js`。
- 当前快照缺少精确业务堆栈；不得编造报错行。
- 处理：页面级异常仍是真实失败。若 Promise 拒绝 reason 为 undefined（唯品会等），需在业务子上下文记录拒绝创建堆栈、首个失败请求与页面生命周期；不能从 undefined 推断为缺登录或缺包，也不能全局吞异常。
- 验收：重复三次独立冷开并保存页面、异常和真实响应；只有定位到首个因果错误后再确定补宿主、补代码或业务回退方案。

## 108. 唯品会 · vipshop/shareActivity/shareGetCoupon/

- appid：`wxe9714e742209d35f`；目标：`vipshop/shareActivity/shareGetCoupon/pages/index`；P1；状态：方案待实施与复测。
- 入口：`vipshop/shareActivity/shareGetCoupon/app-service.js`。
- 当前快照缺少精确业务堆栈；不得编造报错行。
- 处理：页面级异常仍是真实失败。若 Promise 拒绝 reason 为 undefined（唯品会等），需在业务子上下文记录拒绝创建堆栈、首个失败请求与页面生命周期；不能从 undefined 推断为缺登录或缺包，也不能全局吞异常。
- 验收：重复三次独立冷开并保存页面、异常和真实响应；只有定位到首个因果错误后再确定补宿主、补代码或业务回退方案。

## 109. 唯品会 · vipshop/shareActivity/productWish/

- appid：`wxe9714e742209d35f`；目标：`vipshop/shareActivity/productWish/pages/index`；P1；状态：方案待实施与复测。
- 入口：`vipshop/shareActivity/productWish/app-service.js`。
- 当前快照缺少精确业务堆栈；不得编造报错行。
- 处理：页面级异常仍是真实失败。若 Promise 拒绝 reason 为 undefined（唯品会等），需在业务子上下文记录拒绝创建堆栈、首个失败请求与页面生命周期；不能从 undefined 推断为缺登录或缺包，也不能全局吞异常。
- 验收：重复三次独立冷开并保存页面、异常和真实响应；只有定位到首个因果错误后再确定补宿主、补代码或业务回退方案。

## 110. 唯品会 · vipshop/main/

- appid：`wxe9714e742209d35f`；目标：`vipshop/main/channel/index`；P1；状态：方案待实施与复测。
- 入口：`vipshop/main/app-service.js`。
- 当前快照缺少精确业务堆栈；不得编造报错行。
- 处理：页面级异常仍是真实失败。若 Promise 拒绝 reason 为 undefined（唯品会等），需在业务子上下文记录拒绝创建堆栈、首个失败请求与页面生命周期；不能从 undefined 推断为缺登录或缺包，也不能全局吞异常。
- 验收：重复三次独立冷开并保存页面、异常和真实响应；只有定位到首个因果错误后再确定补宿主、补代码或业务回退方案。

## 111. 唯品会 · vipshop/goodSaveMoney/

- appid：`wxe9714e742209d35f`；目标：`vipshop/goodSaveMoney/pages/main/index`；P1；状态：方案待实施与复测。
- 入口：`vipshop/goodSaveMoney/app-service.js`。
- 当前快照缺少精确业务堆栈；不得编造报错行。
- 处理：页面级异常仍是真实失败。若 Promise 拒绝 reason 为 undefined（唯品会等），需在业务子上下文记录拒绝创建堆栈、首个失败请求与页面生命周期；不能从 undefined 推断为缺登录或缺包，也不能全局吞异常。
- 验收：重复三次独立冷开并保存页面、异常和真实响应；只有定位到首个因果错误后再确定补宿主、补代码或业务回退方案。

## 112. 唯品会 · vipshop/carbonPlatform/

- appid：`wxe9714e742209d35f`；目标：`vipshop/carbonPlatform/pages/getWxRunPage/index`；P1；状态：方案待实施与复测。
- 入口：`vipshop/carbonPlatform/app-service.js`。
- 当前快照缺少精确业务堆栈；不得编造报错行。
- 处理：页面级异常仍是真实失败。若 Promise 拒绝 reason 为 undefined（唯品会等），需在业务子上下文记录拒绝创建堆栈、首个失败请求与页面生命周期；不能从 undefined 推断为缺登录或缺包，也不能全局吞异常。
- 验收：重复三次独立冷开并保存页面、异常和真实响应；只有定位到首个因果错误后再确定补宿主、补代码或业务回退方案。

## 113. 唯品会 · vipshop/studentVerify/

- appid：`wxe9714e742209d35f`；目标：`vipshop/studentVerify/pages/verifyPage/index`；P1；状态：方案待实施与复测。
- 入口：`vipshop/studentVerify/app-service.js`。
- 当前快照缺少精确业务堆栈；不得编造报错行。
- 处理：页面级异常仍是真实失败。若 Promise 拒绝 reason 为 undefined（唯品会等），需在业务子上下文记录拒绝创建堆栈、首个失败请求与页面生命周期；不能从 undefined 推断为缺登录或缺包，也不能全局吞异常。
- 验收：重复三次独立冷开并保存页面、异常和真实响应；只有定位到首个因果错误后再确定补宿主、补代码或业务回退方案。

## 114. 唯品会 · vipshop/present/

- appid：`wxe9714e742209d35f`；目标：`vipshop/present/pages/receivePresent/index`；P1；状态：方案待实施与复测。
- 入口：`vipshop/present/app-service.js`。
- 当前快照缺少精确业务堆栈；不得编造报错行。
- 处理：页面级异常仍是真实失败。若 Promise 拒绝 reason 为 undefined（唯品会等），需在业务子上下文记录拒绝创建堆栈、首个失败请求与页面生命周期；不能从 undefined 推断为缺登录或缺包，也不能全局吞异常。
- 验收：重复三次独立冷开并保存页面、异常和真实响应；只有定位到首个因果错误后再确定补宿主、补代码或业务回退方案。

## 115. 唯品会 · vipshop/aftersale/

- appid：`wxe9714e742209d35f`；目标：`vipshop/aftersale/pages/changeReturn/index`；P1；状态：方案待实施与复测。
- 入口：`vipshop/aftersale/app-service.js`。
- 当前快照缺少精确业务堆栈；不得编造报错行。
- 处理：页面级异常仍是真实失败。若 Promise 拒绝 reason 为 undefined（唯品会等），需在业务子上下文记录拒绝创建堆栈、首个失败请求与页面生命周期；不能从 undefined 推断为缺登录或缺包，也不能全局吞异常。
- 验收：重复三次独立冷开并保存页面、异常和真实响应；只有定位到首个因果错误后再确定补宿主、补代码或业务回退方案。

## 116. 唯品会 · vipshop/multiTrigger/

- appid：`wxe9714e742209d35f`；目标：`vipshop/multiTrigger/pages/multiTrigger/index`；P1；状态：方案待实施与复测。
- 入口：`vipshop/multiTrigger/app-service.js`。
- 当前快照缺少精确业务堆栈；不得编造报错行。
- 处理：页面级异常仍是真实失败。若 Promise 拒绝 reason 为 undefined（唯品会等），需在业务子上下文记录拒绝创建堆栈、首个失败请求与页面生命周期；不能从 undefined 推断为缺登录或缺包，也不能全局吞异常。
- 验收：重复三次独立冷开并保存页面、异常和真实响应；只有定位到首个因果错误后再确定补宿主、补代码或业务回退方案。

## 117. 唯品会 · vipshop/surprice/

- appid：`wxe9714e742209d35f`；目标：`vipshop/surprice/pages/preview/index`；P1；状态：方案待实施与复测。
- 入口：`vipshop/surprice/app-service.js`。
- 当前快照缺少精确业务堆栈；不得编造报错行。
- 处理：页面级异常仍是真实失败。若 Promise 拒绝 reason 为 undefined（唯品会等），需在业务子上下文记录拒绝创建堆栈、首个失败请求与页面生命周期；不能从 undefined 推断为缺登录或缺包，也不能全局吞异常。
- 验收：重复三次独立冷开并保存页面、异常和真实响应；只有定位到首个因果错误后再确定补宿主、补代码或业务回退方案。

## 118. 唯品会 · vipshop/productDetailAsync/

- appid：`wxe9714e742209d35f`；目标：`vipshop/productDetailAsync/pages/index/index`；P1；状态：方案待实施与复测。
- 入口：`vipshop/productDetailAsync/app-service.js`。
- 当前快照缺少精确业务堆栈；不得编造报错行。
- 处理：页面级异常仍是真实失败。若 Promise 拒绝 reason 为 undefined（唯品会等），需在业务子上下文记录拒绝创建堆栈、首个失败请求与页面生命周期；不能从 undefined 推断为缺登录或缺包，也不能全局吞异常。
- 验收：重复三次独立冷开并保存页面、异常和真实响应；只有定位到首个因果错误后再确定补宿主、补代码或业务回退方案。

## 119. 唯品会 · skills/

- appid：`wxe9714e742209d35f`；目标：`skills/pages/index/index`；P1；状态：方案待实施与复测。
- 入口：`skills/app-service.js`。
- 当前快照缺少精确业务堆栈；不得编造报错行。
- 处理：页面级异常仍是真实失败。若 Promise 拒绝 reason 为 undefined（唯品会等），需在业务子上下文记录拒绝创建堆栈、首个失败请求与页面生命周期；不能从 undefined 推断为缺登录或缺包，也不能全局吞异常。
- 验收：重复三次独立冷开并保存页面、异常和真实响应；只有定位到首个因果错误后再确定补宿主、补代码或业务回退方案。

## 120. 唯品会 · independent/

- appid：`wxe9714e742209d35f`；目标：`independent/pages/anniversary/index`；P1；状态：方案待实施与复测。
- 入口：`independent/app-service.js`。
- 当前快照缺少精确业务堆栈；不得编造报错行。
- 处理：页面级异常仍是真实失败。若 Promise 拒绝 reason 为 undefined（唯品会等），需在业务子上下文记录拒绝创建堆栈、首个失败请求与页面生命周期；不能从 undefined 推断为缺登录或缺包，也不能全局吞异常。
- 验收：重复三次独立冷开并保存页面、异常和真实响应；只有定位到首个因果错误后再确定补宿主、补代码或业务回退方案。

## 121. 什么值得买 · pages/focus_service/

- appid：`wxeb5d1f826d7998df`；目标：`pages/focus_service/index`；P1；状态：方案待实施与复测。
- 入口：`pages/focus_service/app-service.js`。
- 源码检索锚点（符号/定义位置，尚非因果堆栈）：`pages/focus_service/app-service.js:1:6111`（app）；`app-service.js:1:6111`（app）；`packageGuide/app-service.js:1:6111`（app）；`pages/search/app-service.js:1:6111`（app）；`pages/search_haojia/app-service.js:1:6111`（app）；`pages/lanmu/app-service.js:1:6111`（app）；`pages/classify_page/app-service.js:1:6111`（app）；`pages/category_list/app-service.js:1:6111`（app）。
- 处理：focus_service/help_home 在业务工厂中引用自由变量 app。追踪是否缺少 getApp 绑定或构建注入；需修正业务源码/匹配完整构建。运行器不应为所有业务写入同名全局变量。
- 验收：两个路由独立冷开；验证 getApp 身份、页面初始化、请求参数以及切换应用后的隔离。

## 122. 什么值得买 · pages/help_home/

- appid：`wxeb5d1f826d7998df`；目标：`pages/help_home/help_log`；P1；状态：方案待实施与复测。
- 入口：`pages/help_home/app-service.js`。
- 源码检索锚点（符号/定义位置，尚非因果堆栈）：`pages/help_home/app-service.js:1:6111`（app）；`app-service.js:1:6111`（app）；`packageGuide/app-service.js:1:6111`（app）；`pages/search/app-service.js:1:6111`（app）；`pages/search_haojia/app-service.js:1:6111`（app）；`pages/lanmu/app-service.js:1:6111`（app）；`pages/classify_page/app-service.js:1:6111`（app）；`pages/category_list/app-service.js:1:6111`（app）。
- 处理：focus_service/help_home 在业务工厂中引用自由变量 app。追踪是否缺少 getApp 绑定或构建注入；需修正业务源码/匹配完整构建。运行器不应为所有业务写入同名全局变量。
- 验收：两个路由独立冷开；验证 getApp 身份、页面初始化、请求参数以及切换应用后的隔离。

## 123. 淘宝闪购 · __APP__

- appid：`wxece3a9a4c82f58c9`；目标：`pages/index/index`；P1；状态：方案待实施与复测。
- 入口：`app-service.js`。
- 源码检索锚点（符号/定义位置，尚非因果堆栈）：`app-service.js:6299:117`（pages/baxia/webview/index.js）。
- 处理：配置存在但该轮 SDK 注册表中缺页面。按下面路由的精确定义定位工厂，核对条件注册、组件/页面类型、模板与延迟 chunk；若依赖此前已报错，先修首个错误再复测。
- 验收：对 missingRegistrations 中每个路由逐一冷开；核对 Page 注册、onLoad/onReady、内容和事件，然后验证重复导航与跨包返回。

## 124. 淘宝闪购 · pintuan-order/

- appid：`wxece3a9a4c82f58c9`；目标：`pintuan-order/pagesOrder/pages/comfirmOrder/index`；P1；状态：方案待实施与复测。
- 入口：`pintuan-order/app-service.js`。
- 源码检索锚点（符号/定义位置，尚非因果堆栈）：`pintuan-order/app-service.js:1:15197`（toLowerCase）；`app-service.js:1:15197`（toLowerCase）；`pages/api-debug/app-service.js:1:15197`（toLowerCase）；`pages/mini-detector/app-service.js:1:15197`（toLowerCase）；`404/app-service.js:1:15197`（toLowerCase）；`ele-takeout-index/app-service.js:1:15197`（toLowerCase）；`pages/location/app-service.js:1:15197`（toLowerCase）；`pages/address/app-service.js:1:15197`（toLowerCase）。
- 处理：追踪拼团组件向注册/渲染器传入的名称或类型，确定哪个参数为 undefined；核对组件映射与框架引导，不能靠 String(undefined) 继续渲染。
- 验收：pintuan-order/pages-pintuan 冷开并验证相关组件有内容、事件可触发。

## 125. 淘宝闪购 · pages-pintuan/

- appid：`wxece3a9a4c82f58c9`；目标：`pages-pintuan/pagesMain/pages/home/index`；P1；状态：方案待实施与复测。
- 入口：`pages-pintuan/app-service.js`。
- 源码检索锚点（符号/定义位置，尚非因果堆栈）：`pages-pintuan/app-service.js:1:15197`（toLowerCase）；`app-service.js:1:15197`（toLowerCase）；`pages/api-debug/app-service.js:1:15197`（toLowerCase）；`pages/mini-detector/app-service.js:1:15197`（toLowerCase）；`404/app-service.js:1:15197`（toLowerCase）；`ele-takeout-index/app-service.js:1:15197`（toLowerCase）；`pages/location/app-service.js:1:15197`（toLowerCase）；`pages/address/app-service.js:1:15197`（toLowerCase）。
- 处理：追踪拼团组件向注册/渲染器传入的名称或类型，确定哪个参数为 undefined；核对组件映射与框架引导，不能靠 String(undefined) 继续渲染。
- 验收：pintuan-order/pages-pintuan 冷开并验证相关组件有内容、事件可触发。

## 126. 淘宝闪购 · elecheck/

- appid：`wxece3a9a4c82f58c9`；目标：`elecheck/pages/index`；P1；状态：方案待实施与复测。
- 入口：`elecheck/app-service.js`。
- 源码检索锚点（符号/定义位置，尚非因果堆栈）：`elecheck/app-service.js:90:107`（elecheck/pages/index.js）。
- 处理：配置存在但该轮 SDK 注册表中缺页面。按下面路由的精确定义定位工厂，核对条件注册、组件/页面类型、模板与延迟 chunk；若依赖此前已报错，先修首个错误再复测。
- 验收：对 missingRegistrations 中每个路由逐一冷开；核对 Page 注册、onLoad/onReady、内容和事件，然后验证重复导航与跨包返回。

## 127. 淘宝闪购 · ele-order-detail/

- appid：`wxece3a9a4c82f58c9`；目标：`ele-order-detail/pages/index/index`；P1；状态：方案待实施与复测。
- 入口：`ele-order-detail/app-service.js`。
- 源码检索锚点（符号/定义位置，尚非因果堆栈）：`ele-order-detail/app-service.js:463:13481`（__moduleCache__）；`ele-cmp/app-service.js:437:161`（__moduleCache__）；`ele-estore/app-service.js:780:38762`（__moduleCache__）。
- 处理：核对闪购框架运行时的模块缓存所属对象与引导入口，定位跨包加载前后首次变为 undefined 的位置。补真实运行时依赖，不能创建空缓存冒充初始化完成。
- 验收：ele-order-detail/ele-cmp 独立冷开以及跨包跳转，模块工厂只运行一次。

## 128. 淘宝闪购 · ele-cmp/

- appid：`wxece3a9a4c82f58c9`；目标：`ele-cmp/pages/index/index`；P1；状态：方案待实施与复测。
- 入口：`ele-cmp/app-service.js`。
- 源码检索锚点（符号/定义位置，尚非因果堆栈）：`ele-cmp/app-service.js:437:161`（__moduleCache__）；`ele-order-detail/app-service.js:463:13481`（__moduleCache__）；`ele-estore/app-service.js:780:38762`（__moduleCache__）。
- 处理：核对闪购框架运行时的模块缓存所属对象与引导入口，定位跨包加载前后首次变为 undefined 的位置。补真实运行时依赖，不能创建空缓存冒充初始化完成。
- 验收：ele-order-detail/ele-cmp 独立冷开以及跨包跳转，模块工厂只运行一次。
