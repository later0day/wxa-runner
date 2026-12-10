# 四份 Diff：对应业务设备的指纹采集链实测

2026-12-10，基线 `02ee383`，wxa-runner 0.11.0 / 官方基础库 3.18.2。本轮新增 4 台生产设备，明确绑定各报告的 appid 和新版包，不用独立示例页代替业务小程序。没有修改原业务包、原 wx 函数实现或已有用户设备的配置。

**结论：模板能提供的字段已在四个对应应用设备中验证一致；四份报告的全部指纹能力仍不能判为全部覆盖。** 需要区分“字段有映射”“业务实际读取”“原 SDK 产生报文”“服务返回成功”“每个原生信号与业务分支均通过”。本轮已向后两层补证，剩余失败/缺数据/条件分支逐项保留。

## 新建设备与本轮结果

[设备列表](http://localhost:58075/#devices) 搜索 `Diff专项`。平台当前 14 台设备 = 原 4 台 + 上轮 6 台 + 本轮 4 台。新 4 台验收后均停止，保留配置和数据；wxid 未配置，未注入假身份。

| 设备 | 包版本 | 机型 | 模板字段核对 | 原业务读取采样与同设备 SDK 返回交叉核对 |
| --- | --- | --- | --- | --- |
| [Diff专项-京东-900](http://localhost:58075/?device=9ef7db25-3ba7-4c08-a3fc-e90bb6b7773c) | wx91d27dbf599dff74 / 900 | iPhone 11 Pro Max<iPhone12,5> | 39 项，差异 0 | 428 项，差异 0 |
| [Diff专项-拼多多-1878](http://localhost:58075/?device=66261ef5-4bdc-47b5-92e3-3c7a5cfa7551) | wx32540bd863b27570 / 1878 | iPhone 12<iPhone13,2> | 42 项，差异 0 | 319 项，差异 0 |
| [Diff专项-美团-1599](http://localhost:58075/?device=379ea251-c1cc-424f-a28e-0276c5e337f9) | wxde8ac0a21135c07d / 1599 | iPhone 15<iPhone15,4> | 42 项，差异 0 | 355 项，差异 0 |
| [Diff专项-小象-704](http://localhost:58075/?device=897a4cc9-b3f1-444b-b37b-ba862deec637) | wx92916b3adca84096 / 704 | iPhone 13<iPhone14,5> | 40 项，差异 0 | 341 项，差异 0 |

合计模板字段实例 **163 项，差异 0**；业务调用返回值采样交叉核对 **1,443 项，差异 0**。这些是观察窗口中读到的值，不是整个应用所有分支覆盖率。每个原生方法/属性组最多保存 5 次返回，避免无限记录。权限单字段读取使用 authorized/denied，旧系统聚合为布尔值；SDKVersion 是实际 3.18.2；窗口/安全区按外壳规则重算，动态几何不混入静态字段一致性统计。

每台设备先观察原业务 15 秒，再执行 SDK 探针；请求字段及应用响应另有独立 15 秒观察轮次。两轮数据分开记录。SDK 约 1.3–2.0 秒可调用，不将 15 秒采样时长称为启动性能。4/4 wx.request 代理回显与渲染层回显均为 HTTP 200，三个公开 UA 入口一致、原模板快照哈希不变。四台真实网络 offline/online、Wake Lock 获取/释放均通过，见 [events.json](./app-fingerprint-chains-2026-12-10/events.json)。

## 四个应用的原 SDK 产物与实际响应

| 应用 | 真实观察 | 能证明什么 | 尚不能证明什么 |
| --- | --- | --- | --- |
| 京东 900 | 原请求 5 次携带非空 h5st；源码核对 h5st、finger-report 1.1.2.6 及参数签名模块存在；原业务读取模板值一致。 | 原签名构造链运行并将 h5st 放入请求，没有用静态模板替代签名。 | Neptune 日志的 eid 只是字段命中，**不能当成 finger-report 返回的设备 eid**。未证明京东所有接口签名验收，Jcap 验证码/人脸仍未实测。 |
| 拼多多 1878 | pfb/wxapp 6 个响应 HTTP 200 且 success=true、errorCode=200；业务请求 rfp 7/7 非空、anti_content 9/9 非空、anti-content 7/7 非空。 | 原 lightMiniApp 指纹上报与下游 rfp/anti_content 构造链运行，服务端对这几次上报返回成功。 | 不等于 46 个槽位均有真实采样值，或所有业务接口/账号风控已通过；其他请求仍有 403/424。 |
| 美团 1599 | 两个 DFP bio/info/report 响应 code=0；两个 wxdfpid 响应 code=200 且 data.dfp 非空；mtgsig 10/10、fingerPrintData 2/2 非空。 | jsguard/DFP 上报及取回 DFP 的路径运行成功，产物进入请求。 | appletsFingerprint 非空**不证明微信官方 getRiskControlFingerprint 成功**。首页 aggregate 仍返回 403；Soter/官方原生风控未支持。 |
| 小象 704 | risk/external/fingerprint/sync 响应 code=0 且 data.fingerprint 非空；bio/info/report code=0；wxdfpid code=200 且 data.dfp 非空；mtgsig 5/5、fingerPrintData 1/1 非空。 | 原指纹同步、DFP 产出与请求携带链运行。 | 新签约 nb_fingerprint 与会员卡 purchase-process 消费点未触发；不能用主页面同步成功代替签约验证。 |

[requests.json](./app-fingerprint-chains-2026-12-10/requests.json) 仅保存字段名、类型、长度、是否非空，以及 HTTP 状态/少量业务结果码；不导出 token、cookie、用户数据或代理密码。服务端成功是对应接口返回结果的观察，不外推为每个指纹信号有效或风险策略认可。

## 四份报告点名 API：按应用逐项执行

报告显式 API 去重 29 个，按应用重复计 72 项：京东 19、拼多多 24、美团 13、小象 16。**72 项均有探针结果，不等于 72 项成功**。其中 50 项正常返回/读写/事件/画布/Wake Lock 验证，13 项明确失败，9 项仅注册监听。完整业务实际原生入口计数、API 探针和逐值比较见 [matrix.json](./app-fingerprint-chains-2026-12-10/matrix.json)。

SDK 同步/异步系统接口共用原生 getSystemInfo，原生调用日志不能精确归因到每一个公共方法；公开方法由独立探针分别验证。监听注册不算真实截图/录屏/内存告警。

### Diff专项-京东-900

| API | 实际探针结果 |
| --- | --- |
| getSystemInfo | success 回调 |
| getSystemInfoSync | 已取得同步返回 |
| getSystemInfoAsync | success 回调 |
| getDeviceInfo | 已取得同步返回 |
| getWindowInfo | 已取得同步返回 |
| getAppBaseInfo | 已取得同步返回 |
| getRendererUserAgent | success 回调 |
| getNetworkType | success 回调 |
| onNetworkStatusChange | 真实离线/在线事件已到达 |
| getConnectedWifi | 明确失败：getConnectedWifi:fail Wi-Fi not initialized; call startWifi first |
| setClipboardData | success 回调 |
| getLocation | 明确失败：getLocation:fail location not configured; configure device coordinates or setup mock |
| getStorageSync | 读写一致 |
| setStorageSync | 读写一致 |
| getStorageInfoSync | 已取得同步返回 |
| getUserProfile | 明确失败：getUserProfile:fail can only be invoked by user TAP gesture. |
| getScreenBrightness | success 回调 |
| onMemoryWarning | 仅监听注册，无真实原生事件验收 |
| createOffscreenCanvas | 画布像素一致 |

### Diff专项-拼多多-1878

| API | 实际探针结果 |
| --- | --- |
| getSystemInfo | success 回调 |
| getSystemInfoSync | 已取得同步返回 |
| getSystemInfoAsync | success 回调 |
| getDeviceInfo | 已取得同步返回 |
| getWindowInfo | 已取得同步返回 |
| getRendererUserAgent | success 回调 |
| getBatteryInfo | success 回调 |
| getNetworkType | success 回调 |
| onNetworkStatusChange | 真实离线/在线事件已到达 |
| getLocalIPAddress | 明确失败：getLocalIPAddress:fail not supported in browser runtime: local IP not configured |
| onUserCaptureScreen | 仅监听注册，无真实原生事件验收 |
| onScreenRecordingStateChanged | 仅监听注册，无真实原生事件验收 |
| getScreenRecordingState | 明确失败：getScreenRecordingState:fail not supported in browser runtime |
| getClipboardData | success 回调 |
| setClipboardData | success 回调 |
| getLocation | 明确失败：getLocation:fail location not configured; configure device coordinates or setup mock |
| getStorageSync | 读写一致 |
| setStorageSync | 读写一致 |
| getStorageInfoSync | 已取得同步返回 |
| getUserProfile | 明确失败：getUserProfile:fail can only be invoked by user TAP gesture. |
| getScreenBrightness | success 回调 |
| setKeepScreenOn | Wake Lock 获取/释放通过 |
| onMemoryWarning | 仅监听注册，无真实原生事件验收 |
| createOffscreenCanvas | 画布像素一致 |

### Diff专项-美团-1599

| API | 实际探针结果 |
| --- | --- |
| getSystemInfo | success 回调 |
| getDeviceInfo | 已取得同步返回 |
| getWindowInfo | 已取得同步返回 |
| getAppBaseInfo | 已取得同步返回 |
| getRendererUserAgent | success 回调 |
| getBatteryInfo | success 回调 |
| getNetworkType | success 回调 |
| getConnectedWifi | 明确失败：getConnectedWifi:fail Wi-Fi not initialized; call startWifi first |
| getLocalIPAddress | 明确失败：getLocalIPAddress:fail not supported in browser runtime: local IP not configured |
| onUserCaptureScreen | 仅监听注册，无真实原生事件验收 |
| onScreenRecordingStateChanged | 仅监听注册，无真实原生事件验收 |
| setClipboardData | success 回调 |
| getRiskControlFingerprint | 明确失败：getRiskControlFingerprint:fail not supported in browser runtime |

### Diff专项-小象-704

| API | 实际探针结果 |
| --- | --- |
| getSystemInfo | success 回调 |
| getSystemInfoSync | 已取得同步返回 |
| getDeviceInfo | 已取得同步返回 |
| getWindowInfo | 已取得同步返回 |
| getAppBaseInfo | 已取得同步返回 |
| getNetworkType | success 回调 |
| onNetworkStatusChange | 真实离线/在线事件已到达 |
| onUserCaptureScreen | 仅监听注册，无真实原生事件验收 |
| onScreenRecordingStateChanged | 仅监听注册，无真实原生事件验收 |
| getScreenRecordingState | 明确失败：getScreenRecordingState:fail not supported in browser runtime |
| getLocation | 明确失败：getLocation:fail location not configured; configure device coordinates or setup mock |
| getStorageSync | 读写一致 |
| setStorageSync | 读写一致 |
| getScreenBrightness | success 回调 |
| onAccelerometerChange | 仅监听注册，无真实原生事件验收 |
| startAccelerometer | 明确失败：startAccelerometer:fail not supported in browser runtime: no sensor samples |

## API 家族及非静态指纹项目

| 范围 | 实际覆盖与剩余边界 |
| --- | --- |
| 系统/设备/微信版本、语言、权限、内存、字体、电量、网络、UA | 原始模板可映射部分已在 4 个真实应用设备中交叉核对；独立 network/memory 列优先、实际代理标记优先。SDKVersion 不伪装成旧 CSV 版本。原 CSV 不含的 CPU 等值属于实现缺省，不能算真机采集覆盖。 |
| Wi-Fi、位置、本地 IP、辅助功能 | 原始 CSV 未提供完整数据，实际设备明确 fail。运行器支持显式配置，前轮受控配置 E2E 已验证，但**不是这批原始模板的真实值**。不猜位置/Wi-Fi、不把代理出口当局域网 IP。 |
| 罗盘、陀螺仪、加速度、DeviceMotion | 本轮 4 台启动接口均因桌面无样本而 fail；事件适配及停止支持已有受控测试，不能把合成事件当原生手机数据。 |
| 截屏、录屏、内存告警、WMPF 序列号/密钥 | 普通浏览器缺原生来源；录屏查询 fail、监听仅注册。没有给模板编造这些数据。 |
| 微信官方风险指纹、Soter、Jcap/yoda/人脸 | 官方凭据/认证不由模板生成；美团官方接口/Soter 明确 fail。验证码/人脸交互尚未验收，未绕过验证。 |
| Cookie、账号、会话、分享/群票据、code | 设备隔离实现不等于业务身份有效；统一 code API 尚未配置真实身份。checkSession fail，getUserProfile 无真实手势/身份。 |
| Canvas、GPU、hookFuncs、searchLies | 画布像素检查是浏览器能力，不是模板 GPU 伪装。保留原 SDK 的环境检测，不伪造完整性检测成功。原生边界观察不包装公开 wx 函数，但观察及调试仍可能影响时序。 |
| 输入/触摸、键盘、生命周期、行为序列 | 保留实际运行器/浏览器事件；本轮不能将所有输入、软键盘和 pfb 编码序列判为真机行为验收。 |

## 拼多多 46 个槽位

46 个字段名称/顺序已与原包序列化器静态核对；前 39 固定槽位，后 7 条件槽位。不是 46 个静态模板键，也不意味着固定槽位都有非空数据。运行器模板可映射的 6 类输入在当前设备实际验证，其余按来源分类：


已在**原 To() 序列化器**设只读断点，捕获 3 次实际输入；未改 SDK 源码、返回值或公开 wx 函数。46 项逐个检查后，3 个样本都是 **28 项输入已定义、18 项结构上非空**。固定槽位即使缺输入也会由原函数填默认值，条件槽位未出现可能是正常分支未触发；不是要求 46 项全部非空。

其中 jsCode/localip/wmpfNum 为 `{}`，uid/loginFlag/apiLoginFlag 为空串，pages/move/modelMove 为空数组，wxSessionState 明确为 **expired**。这些绝不能按“有键/有对象/有字符串”算有效身份或原生能力。系统、设备、电量、网络、亮度、Renderer UA 的输入值额外交叉核对 **123 项，差异 0**。证据见 [原序列化输入](./app-fingerprint-chains-2026-12-10/pdd-serializer.json)。

断点观测可能影响时序；本组输入与前面的非调试上报成功来自不同轮次，未据此宣称某条加密报文的每项都获服务端认可，也未解密/导出身份或行为明文。

| # | 字段 | 来源/覆盖类别 | 原序列化输入（首个样本） |
| --- | --- | --- | --- |
| 1 | sys | 模板可映射输入已实测；加密报文字段仍单独判断 | 结构非空（object） |
| 2 | batteryInfo | 模板可映射输入已实测；加密报文字段仍单独判断 | 结构非空（object） |
| 3 | networkType | 模板可映射输入已实测；加密报文字段仍单独判断 | 结构非空（object） |
| 4 | jsCode | 业务参数或交互采集，非静态模板，完整分支未验收 | 空对象/数组/字符串（object） |
| 5 | FKGJ | 保留原 SDK 环境/完整性检测，未伪造通过 | 结构非空（string） |
| 6 | cookie | 运行时/存储/启动上下文，非静态模板 | 结构非空（string） |
| 7 | reportVersion | 运行时/存储/启动上下文，非静态模板 | 结构非空（string） |
| 8 | uid | 依赖真实账号、会话或微信票据 | 空对象/数组/字符串（string） |
| 9 | reportTimestamp | 运行时/存储/启动上下文，非静态模板 | 结构非空（string） |
| 10 | scene | 运行时/存储/启动上下文，非静态模板 | 结构非空（string） |
| 11 | shareTicket | 依赖真实账号、会话或微信票据 | 未定义；由原函数使用缺省值 |
| 12 | app | 业务参数或交互采集，非静态模板，完整分支未验收 | 结构非空（string） |
| 13 | appVersion | 业务参数或交互采集，非静态模板，完整分支未验收 | 结构非空（string） |
| 14 | loginFlag | 依赖真实账号、会话或微信票据 | 空对象/数组/字符串（string） |
| 15 | apiLoginFlag | 依赖真实账号、会话或微信票据 | 空对象/数组/字符串（string） |
| 16 | accelerometerData | 当前浏览器缺少真机/微信原生来源 | 未定义；由原函数使用缺省值 |
| 17 | deviceMotionData | 当前浏览器缺少真机/微信原生来源 | 未定义；由原函数使用缺省值 |
| 18 | gyroscopeData | 当前浏览器缺少真机/微信原生来源 | 未定义；由原函数使用缺省值 |
| 19 | location | 原始模板缺少来源，专用 API fail | 未定义；由原函数使用缺省值 |
| 20 | pages | 运行时/存储/启动上下文，非静态模板 | 空对象/数组/字符串（array） |
| 21 | hooks | 保留原 SDK 环境/完整性检测，未伪造通过 | 未定义；由原函数使用缺省值 |
| 22 | move | 业务参数或交互采集，非静态模板，完整分支未验收 | 空对象/数组/字符串（array） |
| 23 | deviceInfo | 模板可映射输入已实测；加密报文字段仍单独判断 | 结构非空（object） |
| 24 | localip | 原始模板缺少来源，专用 API fail | 空对象/数组/字符串（object） |
| 25 | brightness | 模板可映射输入已实测；加密报文字段仍单独判断 | 结构非空（string） |
| 26 | modelMove | 业务参数或交互采集，非静态模板，完整分支未验收 | 空对象/数组/字符串（array） |
| 27 | enterOptions | 运行时/存储/启动上下文，非静态模板 | 结构非空（object） |
| 28 | serialNum | 当前浏览器缺少真机/微信原生来源 | 空对象/数组/字符串（object） |
| 29 | keysWmpf | 当前浏览器缺少真机/微信原生来源 | 空对象/数组/字符串（array） |
| 30 | sCapture | 当前浏览器缺少真机/微信原生来源 | 未定义；由原函数使用缺省值 |
| 31 | sRecord | 当前浏览器缺少真机/微信原生来源 | 未定义；由原函数使用缺省值 |
| 32 | qUrl | 业务参数或交互采集，非静态模板，完整分支未验收 | 未定义；由原函数使用缺省值 |
| 33 | wxenv | 运行时/存储/启动上下文，非静态模板 | 结构非空（string） |
| 34 | inputEvents | 业务参数或交互采集，非静态模板，完整分支未验收 | 结构非空（object） |
| 35 | ogid | 依赖真实账号、会话或微信票据 | 未定义；由原函数使用缺省值 |
| 36 | cpsSequence | 当前浏览器缺少真机/微信原生来源 | 未定义；由原函数使用缺省值 |
| 37 | grsSequence | 当前浏览器缺少真机/微信原生来源 | 未定义；由原函数使用缺省值 |
| 38 | hookFuncs | 保留原 SDK 环境/完整性检测，未伪造通过 | 结构非空（string） |
| 39 | rendererUserAgent | 模板可映射输入已实测；加密报文字段仍单独判断 | 结构非空（string） |
| 40 | record | 业务参数或交互采集，非静态模板，完整分支未验收 | 未定义；条件槽位 |
| 41 | appLifeCL | 业务参数或交互采集，非静态模板，完整分支未验收 | 未定义；条件槽位 |
| 42 | kbHeight | 业务参数或交互采集，非静态模板，完整分支未验收 | 未定义；条件槽位 |
| 43 | mmWar | 当前浏览器缺少真机/微信原生来源 | 未定义；条件槽位 |
| 44 | sLink | 业务参数或交互采集，非静态模板，完整分支未验收 | 未定义；条件槽位 |
| 45 | isOpenAccessibility | 原始模板缺少来源，专用 API fail | 未定义；条件槽位 |
| 46 | wxSessionState | 依赖真实账号、会话或微信票据 | 会话状态 expired（string） |

## 两处新增的小象指纹消费点

原包对应代码均已重新按模块定位并记录 SHA-256：

- feature-payment/pages/contract/index.js 与 deductSign/index.js：getFingerPrint → nb_fingerprint 公共参数。
- pages/skuDetail/4717.js 与 subPackages/comment/4717.js：purchase-process 的 fingerprint、signPlatform、经纬度。

这些文件存在及主包 DFP 成功不算签约消费路径通过；本轮没有发起签约、下单、支付或会员购买。完整业务触发依赖真实身份和相应订单/商品场景。所有模块记录在 matrix.json 的 sourceModules，静态标记不作为动态执行证据。

## 真实页面与未解决问题

已查看四个业务截图，不能把画面全判正常：京东有内容但图片/部分模块未完整显示，拼多多和小象仍见商品/首页骨架；美团安全基线弹窗明确展示 aggregate 接口 403。首轮原运行错误数量为 1 / 0 / 30 / 0；0 错误也不证明业务完成。截图：[京东](./app-fingerprint-chains-2026-12-10/jd-business.png)、[拼多多](./app-fingerprint-chains-2026-12-10/pdd-business.png)、[美团](./app-fingerprint-chains-2026-12-10/meituan-business.png)、[小象](./app-fingerprint-chains-2026-12-10/xiaoxiang-business.png)。

## 生产核对与复现

[deployment.json](./app-fingerprint-chains-2026-12-10/deployment.json) 记录生产 UI 的 14 行设备和 4 个专项设备的 appid/版本/停止状态，管理员页面 HTTP 200、pageErrors=0、SQLite integrity_check=ok。真实页面检查使用本机临时维护会话，结束删除，不重置管理员密码。本轮只改审计脚本/报告，未修改运行器代码、未为测试重启服务。

新京东专项设备在第二次请求观察前由 reset-storage 接口备份并清空一次，仅用于复现新设备签名构造；已有用户设备和上轮 6 台未清空。取证轮次不能合并成“每轮所有请求都通过”。

```bash
# 已部署环境：报告中的 plan.json 绑定这 4 台真实设备；本地私有输出不上传
mkdir -p logs/app-fingerprint-chains
cp reports/platform/app-fingerprint-chains-2026-12-10/plan.json logs/app-fingerprint-chains/plan.json
WXA_LIVE_AUDIT_OUTPUT=logs/app-fingerprint-chains WXA_BUSINESS_OBSERVE_MS=15000 node scripts/check-live-device-fingerprints.mjs
WXA_LIVE_AUDIT_OUTPUT=logs/app-fingerprint-chains node scripts/summarize-live-fingerprint-audit.mjs
node scripts/check-app-fingerprint-requests.mjs
node scripts/check-pdd-fingerprint-serializer.mjs
# 合并时复用明确时间戳的本轮事件证据，不将其当作重跑结果
cp reports/platform/app-fingerprint-chains-2026-12-10/events.json logs/app-fingerprint-chains/events.json
node scripts/summarize-app-fingerprint-chains.mjs
```

审计脚本成功退出表示证据完整且未观测到映射差异，不把原生能力不可用、事件仅注册或未触发业务分支变成通过。代理偶发故障保留原失败，不自动换代理或直连。全部 519 模板的来源映射与上一轮 179 项回归范围见 [此前验收](./LIVE_PROXY_FINGERPRINT_ACCEPTANCE.md)，本轮真实应用测试另行记录，不重复冒充新跑的回归数量。
