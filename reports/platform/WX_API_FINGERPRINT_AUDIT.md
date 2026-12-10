# 四份版本报告与运行器 wx API / 指纹覆盖审计

后续真实代理、6 台设备及全量 519 模板核对见 [2026-12-10 实测补充](./LIVE_PROXY_FINGERPRINT_ACCEPTANCE.md)；本文为此前阶段记录。

> 此文件是修复前的历史基线，保留当时观察。后续已实现的修复、回归和仍未解决的业务项请看 [当前实现与验收](./WX_API_FINGERPRINT_IMPLEMENTATION.md)。

审计日期：2026-12-10。基线：`ebb6fa9`，wxa-runner 0.11.0，实际基础库 3.18.2。

**结论：没有全部覆盖。** 四份报告比较的是小程序两个版本的变化，不能证明本运行器具备相应能力。当前存在模板字段被忽略、API 返回固定值、SDK 有函数但原生端没有实现，以及真实会话和业务 SDK 结果尚未验证等情况。

本次没有修改业务兼容实现、重启线上服务或改写生产设备。新增的脚本只运行独立临时小程序；没有执行下单、支付、代扣签约或真实账号登录。

## 证据与范围

四个链接均完整下载，HTTP 200。HTML 中的可见章节、表格及限制声明均已检查；内嵌 ECharts 库不作为应用源码。下载字节数、SHA-256 和原链接见 [sources.json](./wx-api-audit-2026-12-10/sources.json)。原始 HTML 留在本地忽略目录 `logs/audit-wx-reports/`，不复制整篇报告到仓库。

| 报告 | 本地 appid | 报告新版 / 已安装版本 | 需要关注的内容 |
| --- | --- | --- | --- |
| [京东 899→900](http://47.242.209.41/v/eae5203938be404d91c3e0a79f5ad86954678dc7c145439f94bc37aabaa9fe00) | wx91d27dbf599dff74 | 900 / 900 | h5st、指纹 SDK 和登录构造稳定；登录网关灰度选择改变；Jcap 插件实现不在该报告分析范围内。 |
| [拼多多 1877→1878](http://47.242.209.41/v/312ff846a89e4535845040d08c5372451389895a5aa14311a415fec66b3046b9) | wx32540bd863b27570 | 1878 / 1878 | pfb/wxapp 的 46 个字段、传感器和行为采集、rfp / anti_content / 3ak；新增信用付回跳查询业务。 |
| [美团 1598→1599](http://47.242.209.41/v/974e49874e2441c3b8c969c5475bcca87170666e83cf43f497ed599f2fd4638c) | wxde8ac0a21135c07d | 1599 / 1599 | jsguard、DFP、微信官方风险指纹、行为采集与 Soter；点餐会员礼和平台券改变。 |
| [小象 703→704](http://47.242.209.41/v/7333a4739b9f4ae3bebd9ea8198adbffff62e1538f174991af59a6c9cb8609cd) | wx92916b3adca84096 | 704 / 704 | DFP SDK 稳定，但代扣签约和会员卡签约新增指纹消费位置，还涉及经纬度、平台参数和新的业务分支。 |

报告明确点名的 wx API 去重后为 **29 个**，按报告分别为 19 / 24 / 13 / 16 个。清单见 [report-api-inventory.json](./wx-api-audit-2026-12-10/report-api-inventory.json)。这只是报告的显式名称集合，不是四个应用完整调用图。Soter、传感器等按 API 家族描述的内容在下表扩展检查；业务 SDK 的 `getFingerPrint/getFingerAsync/getAntiContent` 不冒充 wx API。拼多多和小象提到 `getRiskControlFingerprint` 是“未引入”，已从它们的正向调用清单排除。

本次新增的实际验证：

- 原始 CSV 全量重新解析：2,252 行有效，519 个唯一模板，1,733 行重复，0 个解析错误；唯一模板的 system_info 共出现 44 个顶层键。
- 真实 Chromium + 基础库 3.18.2：32 个 API 调用探针、12 个事件注册观察、Storage 写读删除、离屏 2D Canvas 像素检查。**探针完成不代表能力全部通过**；事件注册后观察 50ms 也不证明真实事件可触发。
- 拼多多本地 1878 主包的 `To()` 序列化器：46 个字段名称与顺序全部与报告一致，单独核对了报告的清单准确性。
- 既有 `tests/platform/fingerprints.test.ts` 和 `tests/unit/apis.test.ts` 共 46 项通过、0 跳过。这些测试没有覆盖全部 46 个 pfb 字段，也没有证明四个应用的风控业务成功。

完整原始观察见 [probe.json](./wx-api-audit-2026-12-10/probe.json)。复现命令：`node scripts/audit-wx-report-coverage.mjs`；要求已构建 core/runtime、安装基础库 3.18.2 和 Chromium。可设置 WXA_CHROME、WXA_FINGERPRINT_CSV、WXA_APPS_ROOT、WXA_AUDIT_OUTPUT。默认输出在忽略目录，避免覆盖本次历史证据。脚本退出 0 表示审计执行完成。

## wx API 覆盖矩阵

“部分”表示已能调用，但数据来源、字段、状态或事件行为仍不完整。“未实现”不等同于函数不存在：不少 SDK 包装仍会收到没有有效载荷的 `:ok`。

| API / 家族 | 目前结论 | 证据与实际影响 |
| --- | --- | --- |
| getSystemInfoSync、getSystemInfo、getSystemInfoAsync | 部分 | 机型、系统、微信版本等可映射；3.18.2 的同步/旧异步包装会筛字段。本次同一配置中 batteryLevel、network、isOpenAccessibility 出现在 getSystemInfoAsync，却没有出现在同步返回中，不能靠原始 JSON 展开保证三条路径等价。 |
| getDeviceInfo | 部分 | 实测品牌、机型、平台和 CSV 内存生效；专用实现只挑选有限字段，abi/cpuType 等缺省为固定值。 |
| getWindowInfo | 部分，包含设计上的重算 | 屏幕、像素比、状态栏和安全区生效；windowHeight/screenTop 随模拟器外壳计算，safeArea 左右和宽度重建，不逐字复制 CSV 的窗口尺寸。 |
| getAppBaseInfo | 部分 | 微信版本、语言等已有映射；SDKVersion 正确返回实际 3.18.2，不能改成 CSV 的旧基础库版本。host 等缺失时使用默认值。 |
| getAppAuthorizeSetting、getSystemSetting | 部分 | 有专用处理器，但 3.18.2 会经 getSystemInfo 的单字段 type 读取。实测授权结果存在布尔值与 denied 字符串混合，不能仅凭直接调用处理器的测试认定返回枚举完整。 |
| getBatteryInfo、getBatteryInfoSync | 部分 | level=62、isCharging=false 的自定义配置经 SDK 实测生效；原始 CSV 有 batteryLevel，但没有独立充电状态来源，缺省 isCharging=true。 |
| getNetworkType | 部分，已复现字段丢失 | CSV 独立网络列优先正确；system_info.network 中的 signalStrength、hasSystemProxy、weakNet 等没有统一映射。157 个包含 signalStrength 的唯一模板全部与专用 API 返回不一致。 |
| onNetworkStatusChange / offNetworkStatusChange | 不完整 | SDK 可登记监听，但平台没有与模板网络状态配套的变更源与派发实现；本次未验证真实网络切换。 |
| getConnectedWifi | 未实现 | SDK success 只有 errMsg，没有 wifi 数据；原生注册表没有处理器。 |
| getLocalIPAddress | 未实现 | SDK success 只有 errMsg，没有 localip/netmask；不会从模板读取。不能把代理出口 IP 当成本地 IP。 |
| getRendererUserAgent | 部分，UA 不一致 | SDK 自己读取浏览器 navigator；实际返回 Linux/HeadlessChrome 加固定 iPhone、MicroMessenger/8.0.50 后缀，未使用模板 UA。本次模板同时是 Android / 微信 8.0.60。 |
| getScreenBrightness、setScreenBrightness | 固定值 / 空操作 | 返回始终 0.8；模板 brightness=0.23 被忽略，设置为 0.41 后仍是 0.8。 |
| setKeepScreenOn | 空操作 | 处理器返回成功，没有维护屏幕常亮状态。 |
| getLocation | 固定值 | 已在 fixture 声明 requiredPrivateInfos，真实 SDK 回调仍固定为 39.908823 / 116.39747；配置中的上海坐标无效。此结果不是权限声明错误造成。 |
| getStorageSync、setStorageSync、getStorageInfoSync；getStorageInfo 等 | 有实现，本次读写验证通过 | SDK 实际写入对象、读取一致、删除成功。现有平台按设备保存；本轮不是存储容量、崩溃恢复和双设备隔离的全套重测。 |
| getClipboardData、setClipboardData | 部分 | 内部剪贴板变量；写操作尝试 navigator.clipboard，读取内部变量。读取空串已实测，不能等同于读取真实手机剪贴板。 |
| getUserProfile | Mock / 有手势条件 | 普通调用被 SDK 的 TAP 手势检查拒绝；后端用户信息仍是 mockUser，不能据此声称获得真实微信用户信息。 |
| onUserCaptureScreen / offUserCaptureScreen | 缺少真实事件来源 | SDK 监听可登记；没有手机原生截屏事件的采集与桥接。 |
| getScreenRecordingState | 未实现 | success 只有 errMsg，没有录屏状态。 |
| onScreenRecordingStateChanged / offScreenRecordingStateChanged | 缺少真实事件来源 | 只确认监听注册，不具备微信原生录屏状态源。 |
| onMemoryWarning / offMemoryWarning | 缺少真实事件来源 | 没有低内存事件桥接。浏览器 OOM 不会因此变成已处理的微信内存告警。 |
| startAccelerometer、stopAccelerometer、onAccelerometerChange、offAccelerometerChange | 未实现原生采样 | start 回调成功，但底层 enableAccelerometer 没有处理器；没有设备加速度采样源。 |
| startGyroscope、stopGyroscope、onGyroscopeChange、offGyroscopeChange | 未实现原生采样 | 底层 enableGyroscope 没有处理器。 |
| startCompass、stopCompass、onCompassChange、offCompassChange | 未实现原生采样 | 底层 enableCompass 没有处理器。 |
| startDeviceMotionListening、stopDeviceMotionListening、onDeviceMotionChange、offDeviceMotionChange | 未实现原生采样 | 底层 enableDeviceMotionChangeListening 没有处理器。 |
| createOffscreenCanvas | 基本绘制已验证 | 4×4 离屏 Canvas 画红色，实际读取像素 [255,0,0,255]。浏览器 Canvas/GPU 的结果不受 CSV 指纹模板控制。 |
| getLaunchOptionsSync、getEnterOptionsSync；getCurrentPages | SDK / 运行器支持，语义需区分 | 实测入口包含真实 fixture 路径和 scene=1001；真实微信分享 ticket、群上下文与外部启动场景仍不能由模板补出。getCurrentPages 是全局函数，不是 wx 方法。 |
| on/offAppShow、on/offAppHide | 部分 | Host 已将 document.visibilitychange 派发为前后台事件；本次只检查注册，没有完成 pfb 生命周期报文回归。 |
| on/offKeyboardHeightChange、on/offWindowResize | 待专项动态验证 | 注册存在；本次未触发软键盘、折叠屏、双屏和窗口变化，也不能据此认定 kbHeight 已有正确来源。 |
| checkIsOpenAccessibility | 未实现 | 本地 PDD 采集器实际调用此 API；SDK success 没有 open。将 isOpenAccessibility 放入普通 systemInfo 不能替代专用 API。 |
| getRiskControlFingerprint | 当前 SDK 环境不可用 | 本次 wx 上不存在该函数，原生注册表也无实现。美团报告中的引用不等于在浏览器可用；不能用随机字符串或 CSV 伪造微信官方结果。 |
| checkSession、login | 依赖真实服务，未验收 | PDD wxSessionState 实际来自 checkSession，而非名为 getWXSessionState 的 API。fixture 的 checkSession 成功属于 mock 模式；不能当作生产会话有效。统一 code API 的配置和真实业务登录仍需单独实测。 |
| checkIsSupportSoterAuthentication、checkIsSoterEnrolledInDevice、startSoterAuthentication | 未实现真实生物认证 | 前两项经合法参数调用都只有空 success，原生无处理器；start 未执行认证。浏览器不能借模板获得手机指纹/人脸认证结果。 |
| getDeviceBenchmarkInfo | 部分 / 缺省结果 | PDD 源码含此引用；本次 SDK 返回 benchmarkLevel=-1、modelLevel=0，没有使用模板 benchmarkLevel=1。 |
| requestPayment；代扣签约桥、实时活动、服务号订阅 | 受限 / 未验收 | requestPayment 明确 fail。mtpay.requestDeductSign、createLiveActivity 等是报告中的业务封装/桥接线索，不能直接算成已实现 wx API；本次未触发真实支付或签约。 |

关键实现位置：`packages/core/src/runtime/host/api/system.ts`、`misc.ts`、`registry.ts`、`map.ts`、`Host.ts`、`runtime/frame.ts`；HTTP 模板 UA 位于 `packages/core/src/platform/proxy.ts`。`ApiRegistry.invoke()` 对未注册项返回默认成功是当前误判覆盖的主要来源。真实 SDK 探针与直接调用原生处理器的结果已分别保存，避免混用。

## 指纹模板实际覆盖

CSV 四列的解析和去重已经验证，但“模板导入成功”不代表每个字段在专用 wx API 中生效。

| 数据 | 本次结论 |
| --- | --- |
| user_agent | 设备业务 HTTP 转发使用此值；逻辑层/Renderer navigator UA 没有同步，因此存在多处观察结果不一致。第一版没有浏览器底层指纹伪装，也不应把导入 UA 描述为完整浏览器伪装。 |
| system_info：机型、系统、微信版本、语言、内存等 | 已有映射；具体 API 会筛字段、重算窗口或使用缺省值，不能按原始对象键数计算覆盖率。 |
| SDKVersion | 保存来源值，但运行时返回真实基础库版本；本次旧值 2.10.0 被正确替换为 3.18.2。 |
| network | 独立列优先于 system_info.network.networkType。嵌套 network 在 361 个唯一模板中存在；其中 157 个含 signalStrength、348 个含 hasSystemProxy。专用 API 没有从这些嵌套键读取。实际数据中的代理标记都与 false 相等，所以现有样本未暴露差异；补入 true 的对照探针已复现被误返回 false。 |
| memory_size | 独立列优先于 system_info.memorySize；已验证实际 getDeviceInfo 返回 6144。不能把这个内存数值视作浏览器可用内存限制或 OOM 事件。 |
| safeArea、windowWidth/windowHeight、screenTop | 原始值保留；外壳按设备屏幕和导航重新计算有效窗口与安全区，属于明确的映射规则，不能说与原始 CSV 全等。 |
| 权限、系统开关、字体、host | 有部分映射，但旧接口布尔值、新接口枚举、SDK 单字段读取和缺省值需要跨 API 对照；本次已观察到授权类型混合。 |
| fontSizeScaleFactor、devicePixelRatio、mode、microphoneEnabled、translateLanguage、appName、通知细项等 | 原始对象保留不等于专用 API 已支持。完整键名与出现次数在 probe.csv.fields；这些附加字段未逐项通过 SDK 返回和业务采集结果验证。 |
| 传感器、亮度、Wi-Fi 详情、本地 IP、截屏录屏、行为、账号、会话 | 当前 CSV 没有独立完整数据源；多数也没有相应运行器状态实现。后几类是动态上下文，不能一律补成静态模板字段。 |

## 拼多多 pfb 46 字段逐项对照

字段名称和顺序来自报告，并已与本地 1878 源码静态交叉确认。下面记录的是运行器数据来源和缺口，**没有解读线上真实用户报文，也没有验证服务器接受这些值**。前 39 个是固定序列化槽位，并不表示它们属于静态设备指纹；40–46 是条件字段。

| # | 字段 | 数据来源及当前覆盖 |
| --- | --- | --- |
| 1 | sys | 系统 API 聚合；部分映射，受 SDK 筛选、默认值影响。 |
| 2 | batteryInfo | 电量 API；level 可配置，充电状态在原始模板中缺来源。 |
| 3 | networkType | 网络 API；独立网络列有效，嵌套信号等丢失。 |
| 4 | jsCode | 业务 SDK 传入/生成；不是 CSV 静态属性，未验证有效报文值。 |
| 5 | FKGJ | SDK 参数/衍生值；不能仅按字段名推断含义或伪造，待调用链实测。 |
| 6 | cookie | SDK/会话数据；平台有存储隔离实现，本轮未验证该报文字段的实际内容。 |
| 7 | reportVersion | SDK 常量；源码确认 1.3.1，不由模板控制。 |
| 8 | uid | 账号/业务登录态；真实登录未验收。 |
| 9 | reportTimestamp | 运行时时钟；非模板，未核对线上报文与服务端时钟。 |
| 10 | scene | 入口场景；fixture 确认 scene=1001，其他外部启动场景待测。 |
| 11 | shareTicket | 微信分享上下文；没有真实票据验证，不能模板生成。 |
| 12 | app | SDK 调用参数/应用身份；本地包 appid 正确，未核对该实际报文字段。 |
| 13 | appVersion | 应用版本上下文；包是 1878，但不能据此证明报文已有正确值。 |
| 14 | loginFlag | SDK/业务状态；非设备模板，真实登录流程待测。 |
| 15 | apiLoginFlag | SDK/接口登录状态；非模板，待真实业务验证。 |
| 16 | accelerometerData | 加速度采样缺失。 |
| 17 | deviceMotionData | 设备运动采样缺失。 |
| 18 | gyroscopeData | 陀螺仪采样缺失。 |
| 19 | location | 定位目前固定北京，不读取模板坐标。 |
| 20 | pages | SDK 从当前页面栈收集；平台有页面栈，未检查 pfb 中的实际值。 |
| 21 | hooks | SDK 的 _hooks 经处理输出；属于运行时环境检测，非模板，不应伪造为检测通过。 |
| 22 | move | 实际触摸行为；运行器有输入桥接，但没有完成采集器轨迹回归。 |
| 23 | deviceInfo | 专用设备 API；部分映射，CPU/ABI/性能字段不完整。 |
| 24 | localip | API 没有返回 localip/netmask。 |
| 25 | brightness | 固定 0.8；模板与设置值都未生效。 |
| 26 | modelMove | SDK 行为数据；待真实交互后核对，非模板。 |
| 27 | enterOptions | 当前入口路径/query/scene 已验证，真实微信外部上下文待测。 |
| 28 | serialNum | 源码来自 wmpfNum / wmpf 序列号能力；浏览器无真实 WMPF 设备序列号。 |
| 29 | keysWmpf | 源码来自 wmpfKeys；不是 CSV 字段，浏览器不具备 WMPF 环境。 |
| 30 | sCapture | SDK 接收的截屏相关状态；原生截屏事件来源缺失。 |
| 31 | sRecord | SDK 接收的录屏相关状态；录屏状态与事件来源缺失。 |
| 32 | qUrl | SDK 调用方传入；具体业务条件/实际值待测，不根据名字猜成设备字段。 |
| 33 | wxenv | 源码来自 wx.env.USER_DATA_PATH；运行器提供自己的设备文件路径，不是手机 WMPF 原始路径。 |
| 34 | inputEvents | SDK 输入事件数据；待输入交互和编码报文核对，非模板。 |
| 35 | ogid | SDK/业务 openGid 上下文；没有真实群会话验证，非模板。 |
| 36 | cpsSequence | 罗盘序列；采样源缺失。 |
| 37 | grsSequence | 陀螺仪序列；采样源缺失。 |
| 38 | hookFuncs | SDK 函数完整性检测结果；应反映实际运行器函数，非模板字段，不伪造为原生。 |
| 39 | rendererUserAgent | 实测桌面 Chrome UA，未与模板 HTTP UA 一致。 |
| 40 | record | 有值时才序列化的 SDK 数据；具体来源和值待继续追踪，未判通过。 |
| 41 | appLifeCL | SDK 生命周期列表；Host 有前后台桥接，未完成实际报文回归。 |
| 42 | kbHeight | SDK 键盘高度；注册存在，软键盘状态/报文未验证。 |
| 43 | mmWar | SDK 内存告警值；没有原生内存告警来源。 |
| 44 | sLink | SDK 调用方传入的条件值；具体调用条件未验收，非静态模板。 |
| 45 | isOpenAccessibility | 来自 checkIsOpenAccessibility 的 open；空 success 无此属性，当前有缺口。 |
| 46 | wxSessionState | 源码实际调用 checkSession，生成 valid/expired/error 等；不是独立 wx API。fixture mock 成功不等于真实生产会话 valid。 |

这些字段不能统一标为“46/46 已覆盖”，也不能通过给模板补 46 个键来实现。rfp、anti_content、3ak 是原业务 SDK 的产物；其依赖采集、实际账号会话、远程配置与返回值，需要用原始业务流程核对，不用静态模板冒充。

## 四个应用还需要分别验证的内容

- **京东**：模板 UA/Renderer UA、定位与网络数据、亮度、内存/截屏监听等缺口会进入指纹采集；h5st 模块没变不证明签名链在运行器成立。报告未分析的 Jcap 仍是单独验证项。本地确有 provider wx8568bdcce6406770、声明版本 3.0.4、缓存版本 16 的插件记录，但“插件文件存在”不代表验证码流程已运行成功。
- **拼多多**：46 个槽位的静态清单已确认；传感器、localip、亮度、录屏、无障碍与 Renderer UA 存在明确问题；行为、会话与 SDK 结果待动态报文验证。报告中不存在微信官方风险指纹调用，不能把它误列为拼多多的现有依赖。
- **美团**：除共同缺口外，当前 SDK 环境没有 getRiskControlFingerprint，Soter 原生端为空实现。还需要单独验证 jsguard/DFP 的失败处理与真实结果流转；登录/金融 openIdToken/x-auth-token 也不是模板属性。
- **小象**：共同 DFP 输入缺口仍在；新增签约流程会消费 nb_fingerprint、fingerprint、经纬度和 signPlatform，不能因为 SDK 文件未变就忽略新增调用分支。报告已声明无法静态证明服务端是否强制校验这些值，本审计同样不把参数出现等同于服务器验收成功。支付、代扣签约和实时活动仍未实测。

## 修复与验收优先级

1. **先消除假成功**：针对报告涉及的缺失能力制定明确的 unsupported/fail 策略，验证业务是否按原逻辑回退。不能直接全局改所有未注册 API，以免破坏基础库内部可忽略调用。
2. **统一可配置状态**：HTTP UA 与公开系统 API 的 UA 来源、嵌套网络字段、亮度 get/set 状态、定位配置、权限类型与实际 SDK 读取路径。保留实际 SDKVersion；代理检测应有明确来源，不能把真实代理状态隐藏为模板 false。
3. **明确硬件与平台限制**：传感器、截屏录屏、内存告警、WMPF、官方风险指纹与 Soter，按真实环境支持情况返回明确结果；如增加测试模拟，应显式标记模拟，不能宣称真实硬件采集。
4. **按应用回归采集链**：在可控账号与服务条件下核对每个字段来源、事件、失败回退，以及原 SDK 产物是否确实进入业务请求。敏感值应脱敏保存；不以首屏有内容、HTTP 200、空 success 或字段非空作为业务通过标准。

本审计完成了报告逐项核对与缺口复现；上述兼容修复、真实登录/风控/支付验证均未在本轮完成。
