# 四份 Diff 的全量指纹来源与当前模板覆盖清单

日期：2026-12-11。来源重新获取均 HTTP 200，SHA-256 与旧快照一致；当前模板 520 个（原 CSV 去重 519 个，加 1 个参考模板）。

## 清单口径与完整性

完整保留四份报告全部 **541 条表格记录 + 338 段表格外正文**，而不只抽取敏感 API 表。每条有稳定 ID，提供来源 URL、哈希及关联项。索引包含 232 条配置字段/API/事件/业务条目，其中 228 条具有报告直接引用，另 4 条为运行器配置扩展；同一信号可有字段与 API 两种视图，232 不能当作去重后的设备属性总数。

拼多多 **39 个固定槽 + 7 个条件槽 = 46 项**逐个保留；不将 sys/deviceInfo 的一个非空对象当作其全部子项有效，也不将 SDK 常量、身份、签名、挑战、行为和原生凭据当作模板字段。

[机器可读完整快照](inventory.json)（含所有原文、引用、每个字段的模板计数及全部 46 槽）。页面通过管理 API 动态计算当前模板清单，本文是生成时快照。

| 报告 | 版本 | 表格 | 表格记录 | 表格外正文 |
| --- | --- | ---: | ---: | ---: |
| [京东](http://47.242.209.41/v/eae5203938be404d91c3e0a79f5ad86954678dc7c145439f94bc37aabaa9fe00) | 899 → 900 | 8 | 229 | 55 |
| [拼多多](http://47.242.209.41/v/312ff846a89e4535845040d08c5372451389895a5aa14311a415fec66b3046b9) | 1877 → 1878 | 17 | 188 | 79 |
| [美团](http://47.242.209.41/v/974e49874e2441c3b8c969c5475bcca87170666e83cf43f497ed599f2fd4638c) | 1598 → 1599 | 7 | 41 | 77 |
| [小象超市](http://47.242.209.41/v/7333a4739b9f4ae3bebd9ea8198adbffff62e1538f174991af59a6c9cb8609cd) | 703 → 704 | 15 | 83 | 127 |

## 当前已支持的模板字段（全部实际字段路径）

下表列出现有模板出现过的全部 63 条路径，包含对象及其子项；不等于 63 个独立检测项。0/false 算有配置，空字符串/空对象不算有值；显示配置情况不表示值已实采或业务接受。

当前模板内没有 Wi-Fi SSID/BSSID、定位坐标、本地 IP、真实用户资料和传感器序列。设备环境中的代理城市估算、随机 LAN 与统一 off 不算模板已有数据。

| 路径 | 出现模板数 | 非空模板数 | 使用方式 | 边界 |
| --- | ---: | ---: | --- | --- |
| memorySize | 520 | 520 | 模板映射 | 独立内存列优先于 systemInfo.memorySize。 |
| network | 520 | 520 | 模板映射 | 独立网络列优先；离线状态与实际代理绑定覆盖相应模板值。 |
| systemInfo | 520 | 520 | 仅聚合透传 / 无专用 API 映射证明 | 保留来源字段不等于专用 API 采用，需单独核对消费者。 |
| systemInfo.albumAuthorized | 518 | 518 | 模板映射 | 按 API 契约映射；旧接口布尔与新接口枚举转换。配置值不是操作系统实采证明。 |
| systemInfo.appName | 213 | 213 | 模板映射 | 微信版本/语言等来自模板；enableDebug 可在设备会话中修改。 |
| systemInfo.batteryLevel | 519 | 519 | 模板映射 | 支持模板或嵌套 battery；无数据默认 100/true，不算实采。 |
| systemInfo.benchmarkLevel | 520 | 520 | 模板映射 | 设备信息接口按模板映射；缺值会使用运行器默认值。 |
| systemInfo.bluetoothAuthorized | 518 | 518 | 模板映射 | 按 API 契约映射；旧接口布尔与新接口枚举转换。配置值不是操作系统实采证明。 |
| systemInfo.bluetoothEnabled | 518 | 518 | 模板映射 | 按 API 契约映射；旧接口布尔与新接口枚举转换。配置值不是操作系统实采证明。 |
| systemInfo.brand | 520 | 520 | 模板映射 | 设备信息接口按模板映射；缺值会使用运行器默认值。 |
| systemInfo.cameraAuthorized | 518 | 518 | 模板映射 | 按 API 契约映射；旧接口布尔与新接口枚举转换。配置值不是操作系统实采证明。 |
| systemInfo.deviceOrientation | 520 | 520 | 模板映射 | 按 API 契约映射；旧接口布尔与新接口枚举转换。配置值不是操作系统实采证明。 |
| systemInfo.devicePixelRatio | 520 | 520 | 来源别名 / pixelRatio 为公开字段 | 保留来源字段不等于专用 API 采用，需单独核对消费者。 |
| systemInfo.enableDebug | 520 | 520 | 模板映射 | 微信版本/语言等来自模板；enableDebug 可在设备会话中修改。 |
| systemInfo.errMsg | 3 | 3 | 协议元数据 / 非指纹 | 实际 errMsg 由当前 API 调用生成。 |
| systemInfo.fontSizeScaleFactor | 520 | 520 | 模板映射 | 微信版本/语言等来自模板；enableDebug 可在设备会话中修改。 |
| systemInfo.fontSizeSetting | 520 | 520 | 模板映射 | 微信版本/语言等来自模板；enableDebug 可在设备会话中修改。 |
| systemInfo.host | 520 | 520 | 模板映射 | 微信版本/语言等来自模板；enableDebug 可在设备会话中修改。 |
| systemInfo.host.appId | 520 | 0 | 模板映射 | 微信版本/语言等来自模板；enableDebug 可在设备会话中修改。 |
| systemInfo.host.env | 520 | 520 | 模板映射 | 微信版本/语言等来自模板；enableDebug 可在设备会话中修改。 |
| systemInfo.host.version | 520 | 520 | 模板映射 | 微信版本/语言等来自模板；enableDebug 可在设备会话中修改。 |
| systemInfo.language | 520 | 520 | 模板映射 | 微信版本/语言等来自模板；enableDebug 可在设备会话中修改。 |
| systemInfo.locationAuthorized | 519 | 519 | 模板映射 | 按 API 契约映射；旧接口布尔与新接口枚举转换。配置值不是操作系统实采证明。 |
| systemInfo.locationEnabled | 519 | 519 | 模板映射 | 按 API 契约映射；旧接口布尔与新接口枚举转换。配置值不是操作系统实采证明。 |
| systemInfo.locationReducedAccuracy | 519 | 519 | 模板映射 | 按 API 契约映射；旧接口布尔与新接口枚举转换。配置值不是操作系统实采证明。 |
| systemInfo.memorySize | 520 | 520 | 来源值 / 独立 memorySize 列优先 | 保留来源字段不等于专用 API 采用，需单独核对消费者。 |
| systemInfo.microphoneAuthorized | 518 | 518 | 模板映射 | 按 API 契约映射；旧接口布尔与新接口枚举转换。配置值不是操作系统实采证明。 |
| systemInfo.microphoneEnabled | 404 | 404 | 模板映射 | 按 API 契约映射；旧接口布尔与新接口枚举转换。配置值不是操作系统实采证明。 |
| systemInfo.mode | 520 | 520 | 模板映射 | 设备信息接口按模板映射；缺值会使用运行器默认值。 |
| systemInfo.model | 520 | 520 | 模板映射 | 设备信息接口按模板映射；缺值会使用运行器默认值。 |
| systemInfo.network | 362 | 362 | 模板映射 | 独立网络列优先；离线状态与实际代理绑定覆盖相应模板值。 |
| systemInfo.network.errMsg | 349 | 349 | 协议元数据 / 非指纹 | 独立网络列优先；离线状态与实际代理绑定覆盖相应模板值。 |
| systemInfo.network.hasSystemProxy | 349 | 349 | 实际设备代理绑定覆盖模板 | 独立网络列优先；离线状态与实际代理绑定覆盖相应模板值。 |
| systemInfo.network.isConnected | 13 | 13 | 模板映射 | 独立网络列优先；离线状态与实际代理绑定覆盖相应模板值。 |
| systemInfo.network.networkType | 362 | 362 | 模板映射 | 独立网络列优先；离线状态与实际代理绑定覆盖相应模板值。 |
| systemInfo.network.signalStrength | 158 | 158 | 模板映射 | 独立网络列优先；离线状态与实际代理绑定覆盖相应模板值。 |
| systemInfo.network.weakNet | 274 | 274 | 模板映射 | 独立网络列优先；离线状态与实际代理绑定覆盖相应模板值。 |
| systemInfo.notificationAlertAuthorized | 519 | 519 | 模板映射 | 按 API 契约映射；旧接口布尔与新接口枚举转换。配置值不是操作系统实采证明。 |
| systemInfo.notificationAuthorized | 519 | 519 | 模板映射 | 按 API 契约映射；旧接口布尔与新接口枚举转换。配置值不是操作系统实采证明。 |
| systemInfo.notificationBadgeAuthorized | 519 | 519 | 模板映射 | 按 API 契约映射；旧接口布尔与新接口枚举转换。配置值不是操作系统实采证明。 |
| systemInfo.notificationSoundAuthorized | 519 | 519 | 模板映射 | 按 API 契约映射；旧接口布尔与新接口枚举转换。配置值不是操作系统实采证明。 |
| systemInfo.phoneCalendarAuthorized | 518 | 518 | 模板映射 | 按 API 契约映射；旧接口布尔与新接口枚举转换。配置值不是操作系统实采证明。 |
| systemInfo.pixelRatio | 520 | 520 | 模板参与 / 几何重算 | 屏幕/状态栏/安全区参与外壳计算，窗口高度随导航栏和 tabBar 变化；不直接照抄旧采集窗口。 |
| systemInfo.platform | 520 | 520 | 模板映射 | 设备信息接口按模板映射；缺值会使用运行器默认值。 |
| systemInfo.safeArea | 520 | 520 | 模板参与 / 几何重算 | 屏幕/状态栏/安全区参与外壳计算，窗口高度随导航栏和 tabBar 变化；不直接照抄旧采集窗口。 |
| systemInfo.safeArea.bottom | 520 | 520 | 模板参与 / 几何重算 | 屏幕/状态栏/安全区参与外壳计算，窗口高度随导航栏和 tabBar 变化；不直接照抄旧采集窗口。 |
| systemInfo.safeArea.height | 520 | 520 | 模板参与 / 几何重算 | 屏幕/状态栏/安全区参与外壳计算，窗口高度随导航栏和 tabBar 变化；不直接照抄旧采集窗口。 |
| systemInfo.safeArea.left | 520 | 520 | 模板参与 / 几何重算 | 屏幕/状态栏/安全区参与外壳计算，窗口高度随导航栏和 tabBar 变化；不直接照抄旧采集窗口。 |
| systemInfo.safeArea.right | 520 | 520 | 模板参与 / 几何重算 | 屏幕/状态栏/安全区参与外壳计算，窗口高度随导航栏和 tabBar 变化；不直接照抄旧采集窗口。 |
| systemInfo.safeArea.top | 520 | 520 | 模板参与 / 几何重算 | 屏幕/状态栏/安全区参与外壳计算，窗口高度随导航栏和 tabBar 变化；不直接照抄旧采集窗口。 |
| systemInfo.safeArea.width | 520 | 520 | 模板参与 / 几何重算 | 屏幕/状态栏/安全区参与外壳计算，窗口高度随导航栏和 tabBar 变化；不直接照抄旧采集窗口。 |
| systemInfo.screenHeight | 520 | 520 | 模板参与 / 几何重算 | 屏幕/状态栏/安全区参与外壳计算，窗口高度随导航栏和 tabBar 变化；不直接照抄旧采集窗口。 |
| systemInfo.screenTop | 510 | 510 | 模板参与 / 几何重算 | 屏幕/状态栏/安全区参与外壳计算，窗口高度随导航栏和 tabBar 变化；不直接照抄旧采集窗口。 |
| systemInfo.screenWidth | 520 | 520 | 模板参与 / 几何重算 | 屏幕/状态栏/安全区参与外壳计算，窗口高度随导航栏和 tabBar 变化；不直接照抄旧采集窗口。 |
| systemInfo.SDKVersion | 520 | 520 | 运行器 / 实际状态 | 始终为实际基础库版本；模板中的旧版本只作来源信息。 |
| systemInfo.statusBarHeight | 520 | 520 | 模板参与 / 几何重算 | 屏幕/状态栏/安全区参与外壳计算，窗口高度随导航栏和 tabBar 变化；不直接照抄旧采集窗口。 |
| systemInfo.system | 520 | 520 | 模板映射 | 设备信息接口按模板映射；缺值会使用运行器默认值。 |
| systemInfo.translateLanguage | 346 | 346 | 模板映射 | 微信版本/语言等来自模板；enableDebug 可在设备会话中修改。 |
| systemInfo.version | 520 | 520 | 模板映射 | 微信版本/语言等来自模板；enableDebug 可在设备会话中修改。 |
| systemInfo.wifiEnabled | 520 | 520 | 模板映射 | 按 API 契约映射；旧接口布尔与新接口枚举转换。配置值不是操作系统实采证明。 |
| systemInfo.windowHeight | 520 | 520 | 模板参与 / 几何重算 | 屏幕/状态栏/安全区参与外壳计算，窗口高度随导航栏和 tabBar 变化；不直接照抄旧采集窗口。 |
| systemInfo.windowWidth | 520 | 520 | 模板参与 / 几何重算 | 屏幕/状态栏/安全区参与外壳计算，窗口高度随导航栏和 tabBar 变化；不直接照抄旧采集窗口。 |
| userAgent | 520 | 520 | 模板映射 | 用于 wx Renderer UA、逻辑层 UA 和业务 HTTP UA；不等于浏览器底层指纹伪装。 |

## 全部指纹、wx API、事件和业务关联条目

“模板有值”仅表示列出的来源路径中至少一条有值；复合对象的完整性与接口特殊要求仍需核对。模式分别为模板映射、几何重算、条件配置、运行时状态、固定模拟、事件、身份、原业务 SDK 和原生不可用。

| 条目 | 类别 | 来源模式 | 模板有值 / 520 | API / 路径 | 说明 | 原文 ID |
| --- | --- | --- | --- | --- | --- | --- |
| template.brand | 系统与设备 | 模板映射 | 520 | getDeviceInfo, getSystemInfoSync, systemInfo.brand | 设备信息接口按模板映射；缺值会使用运行器默认值。 | jd-T07-R001, jd-T07-R002, pdd-T09-R001, pdd-T09-R004, meituan-T02-R006, xiaoxiang-T10-R001 |
| template.model | 系统与设备 | 模板映射 | 520 | getDeviceInfo, getSystemInfoSync, systemInfo.model | 设备信息接口按模板映射；缺值会使用运行器默认值。 | jd-T07-R001, jd-T07-R002, pdd-T09-R001, pdd-T09-R004, meituan-T02-R006, xiaoxiang-T10-R001 |
| template.system | 系统与设备 | 模板映射 | 520 | getDeviceInfo, getSystemInfoSync, systemInfo.system | 设备信息接口按模板映射；缺值会使用运行器默认值。 | jd-T07-R001, jd-T07-R002, pdd-T09-R001, pdd-T09-R004, meituan-T02-R006, xiaoxiang-T10-R001 |
| template.platform | 系统与设备 | 模板映射 | 520 | getDeviceInfo, getSystemInfoSync, systemInfo.platform | 设备信息接口按模板映射；缺值会使用运行器默认值。 | jd-T07-R001, jd-T07-R002, pdd-T09-R001, pdd-T09-R004, meituan-T02-R006, xiaoxiang-T10-R001 |
| template.benchmarkLevel | 系统与设备 | 模板映射 | 520 | getDeviceInfo, getSystemInfoSync, systemInfo.benchmarkLevel | 设备信息接口按模板映射；缺值会使用运行器默认值。 | jd-T07-R001, jd-T07-R002, pdd-T09-R001, pdd-T09-R004, meituan-T02-R006, xiaoxiang-T10-R001 |
| template.abi | 系统与设备 | 模板映射 | 0 | getDeviceInfo, getSystemInfoSync, systemInfo.abi | 设备信息接口按模板映射；缺值会使用运行器默认值。 | jd-T07-R001, jd-T07-R002, pdd-T09-R001, pdd-T09-R004, meituan-T02-R006, xiaoxiang-T10-R001 |
| template.deviceAbi | 系统与设备 | 模板映射 | 0 | getDeviceInfo, getSystemInfoSync, systemInfo.deviceAbi | 设备信息接口按模板映射；缺值会使用运行器默认值。 | jd-T07-R001, jd-T07-R002, pdd-T09-R001, pdd-T09-R004, meituan-T02-R006, xiaoxiang-T10-R001 |
| template.cpuType | 系统与设备 | 模板映射 | 0 | getDeviceInfo, getSystemInfoSync, systemInfo.cpuType | 设备信息接口按模板映射；缺值会使用运行器默认值。 | jd-T07-R001, jd-T07-R002, pdd-T09-R001, pdd-T09-R004, meituan-T02-R006, xiaoxiang-T10-R001 |
| template.mode | 系统与设备 | 模板映射 | 520 | getDeviceInfo, getSystemInfoSync, systemInfo.mode | 设备信息接口按模板映射；缺值会使用运行器默认值。 | jd-T07-R001, jd-T07-R002, pdd-T09-R001, pdd-T09-R004, meituan-T02-R006, xiaoxiang-T10-R001 |
| template.version | 系统与设备 | 模板映射 | 520 | getAppBaseInfo, getSystemInfoSync, systemInfo.version | 微信版本/语言等来自模板；enableDebug 可在设备会话中修改。 | jd-T03-R001, jd-T06-R006, jd-T07-R001, jd-T07-R002, pdd-T09-R001, meituan-T02-R006, xiaoxiang-T01-R001, xiaoxiang-T03-R004, xiaoxiang-T10-R001 |
| template.language | 系统与设备 | 模板映射 | 520 | getAppBaseInfo, getSystemInfoSync, systemInfo.language | 微信版本/语言等来自模板；enableDebug 可在设备会话中修改。 | jd-T07-R001, jd-T07-R002, pdd-T09-R001, meituan-T02-R006, xiaoxiang-T10-R001 |
| template.theme | 系统与设备 | 模板映射 | 0 | getAppBaseInfo, getSystemInfoSync, systemInfo.theme | 微信版本/语言等来自模板；enableDebug 可在设备会话中修改。 | jd-T07-R001, jd-T07-R002, pdd-T09-R001, meituan-T02-R006, xiaoxiang-T10-R001 |
| template.fontSizeSetting | 系统与设备 | 模板映射 | 520 | getAppBaseInfo, getSystemInfoSync, systemInfo.fontSizeSetting | 微信版本/语言等来自模板；enableDebug 可在设备会话中修改。 | jd-T07-R001, jd-T07-R002, pdd-T09-R001, meituan-T02-R006, xiaoxiang-T10-R001 |
| template.fontSizeScaleFactor | 系统与设备 | 模板映射 | 520 | getAppBaseInfo, getSystemInfoSync, systemInfo.fontSizeScaleFactor | 微信版本/语言等来自模板；enableDebug 可在设备会话中修改。 | jd-T07-R001, jd-T07-R002, pdd-T09-R001, meituan-T02-R006, xiaoxiang-T10-R001 |
| template.appName | 系统与设备 | 模板映射 | 213 | getAppBaseInfo, getSystemInfoSync, systemInfo.appName | 微信版本/语言等来自模板；enableDebug 可在设备会话中修改。 | jd-T07-R001, jd-T07-R002, pdd-T09-R001, meituan-T02-R006, xiaoxiang-T10-R001 |
| template.translateLanguage | 系统与设备 | 模板映射 | 346 | getAppBaseInfo, getSystemInfoSync, systemInfo.translateLanguage | 微信版本/语言等来自模板；enableDebug 可在设备会话中修改。 | jd-T07-R001, jd-T07-R002, pdd-T09-R001, meituan-T02-R006, xiaoxiang-T10-R001 |
| template.host | 系统与设备 | 模板映射 | 520 | getAppBaseInfo, getSystemInfoSync, systemInfo.host | 微信版本/语言等来自模板；enableDebug 可在设备会话中修改。 | jd-T07-R001, jd-T07-R002, pdd-T09-R001, meituan-T02-R006, xiaoxiang-T02-R003, xiaoxiang-T10-R001, xiaoxiang-T14-R003, xiaoxiang-P095 |
| template.enableDebug | 系统与设备 | 模板映射 | 520 | getAppBaseInfo, getSystemInfoSync, systemInfo.enableDebug | 微信版本/语言等来自模板；enableDebug 可在设备会话中修改。 | jd-T07-R001, jd-T07-R002, pdd-T09-R001, meituan-T02-R006, xiaoxiang-T10-R001 |
| template.albumAuthorized | 权限与开关 | 模板映射 | 518 | getAppAuthorizeSetting, getSystemSetting, getSystemInfoSync, systemInfo.albumAuthorized | 按 API 契约映射；旧接口布尔与新接口枚举转换。配置值不是操作系统实采证明。 | jd-T07-R001, pdd-T09-R001, xiaoxiang-T10-R001 |
| template.bluetoothAuthorized | 权限与开关 | 模板映射 | 518 | getAppAuthorizeSetting, getSystemSetting, getSystemInfoSync, systemInfo.bluetoothAuthorized | 按 API 契约映射；旧接口布尔与新接口枚举转换。配置值不是操作系统实采证明。 | jd-T07-R001, pdd-T09-R001, xiaoxiang-T10-R001 |
| template.cameraAuthorized | 权限与开关 | 模板映射 | 518 | getAppAuthorizeSetting, getSystemSetting, getSystemInfoSync, systemInfo.cameraAuthorized | 按 API 契约映射；旧接口布尔与新接口枚举转换。配置值不是操作系统实采证明。 | jd-T07-R001, pdd-T09-R001, xiaoxiang-T10-R001 |
| template.locationAuthorized | 权限与开关 | 模板映射 | 519 | getAppAuthorizeSetting, getSystemSetting, getSystemInfoSync, systemInfo.locationAuthorized | 按 API 契约映射；旧接口布尔与新接口枚举转换。配置值不是操作系统实采证明。 | jd-T07-R001, pdd-T09-R001, xiaoxiang-T10-R001 |
| template.locationReducedAccuracy | 权限与开关 | 模板映射 | 519 | getAppAuthorizeSetting, getSystemSetting, getSystemInfoSync, systemInfo.locationReducedAccuracy | 按 API 契约映射；旧接口布尔与新接口枚举转换。配置值不是操作系统实采证明。 | jd-T07-R001, pdd-T09-R001, xiaoxiang-T10-R001 |
| template.microphoneAuthorized | 权限与开关 | 模板映射 | 518 | getAppAuthorizeSetting, getSystemSetting, getSystemInfoSync, systemInfo.microphoneAuthorized | 按 API 契约映射；旧接口布尔与新接口枚举转换。配置值不是操作系统实采证明。 | jd-T07-R001, pdd-T09-R001, xiaoxiang-T10-R001 |
| template.notificationAuthorized | 权限与开关 | 模板映射 | 519 | getAppAuthorizeSetting, getSystemSetting, getSystemInfoSync, systemInfo.notificationAuthorized | 按 API 契约映射；旧接口布尔与新接口枚举转换。配置值不是操作系统实采证明。 | jd-T07-R001, pdd-T09-R001, xiaoxiang-T10-R001 |
| template.notificationAlertAuthorized | 权限与开关 | 模板映射 | 519 | getAppAuthorizeSetting, getSystemSetting, getSystemInfoSync, systemInfo.notificationAlertAuthorized | 按 API 契约映射；旧接口布尔与新接口枚举转换。配置值不是操作系统实采证明。 | jd-T07-R001, pdd-T09-R001, xiaoxiang-T10-R001 |
| template.notificationBadgeAuthorized | 权限与开关 | 模板映射 | 519 | getAppAuthorizeSetting, getSystemSetting, getSystemInfoSync, systemInfo.notificationBadgeAuthorized | 按 API 契约映射；旧接口布尔与新接口枚举转换。配置值不是操作系统实采证明。 | jd-T07-R001, pdd-T09-R001, xiaoxiang-T10-R001 |
| template.notificationSoundAuthorized | 权限与开关 | 模板映射 | 519 | getAppAuthorizeSetting, getSystemSetting, getSystemInfoSync, systemInfo.notificationSoundAuthorized | 按 API 契约映射；旧接口布尔与新接口枚举转换。配置值不是操作系统实采证明。 | jd-T07-R001, pdd-T09-R001, xiaoxiang-T10-R001 |
| template.phoneCalendarAuthorized | 权限与开关 | 模板映射 | 518 | getAppAuthorizeSetting, getSystemSetting, getSystemInfoSync, systemInfo.phoneCalendarAuthorized | 按 API 契约映射；旧接口布尔与新接口枚举转换。配置值不是操作系统实采证明。 | jd-T07-R001, pdd-T09-R001, xiaoxiang-T10-R001 |
| template.bluetoothEnabled | 权限与开关 | 模板映射 | 518 | getAppAuthorizeSetting, getSystemSetting, getSystemInfoSync, systemInfo.bluetoothEnabled | 按 API 契约映射；旧接口布尔与新接口枚举转换。配置值不是操作系统实采证明。 | jd-T07-R001, pdd-T09-R001, xiaoxiang-T10-R001 |
| template.locationEnabled | 权限与开关 | 模板映射 | 519 | getAppAuthorizeSetting, getSystemSetting, getSystemInfoSync, systemInfo.locationEnabled | 按 API 契约映射；旧接口布尔与新接口枚举转换。配置值不是操作系统实采证明。 | jd-T07-R001, pdd-T09-R001, xiaoxiang-T10-R001 |
| template.wifiEnabled | 权限与开关 | 模板映射 | 520 | getAppAuthorizeSetting, getSystemSetting, getSystemInfoSync, systemInfo.wifiEnabled | 按 API 契约映射；旧接口布尔与新接口枚举转换。配置值不是操作系统实采证明。 | jd-T07-R001, pdd-T09-R001, xiaoxiang-T10-R001 |
| template.microphoneEnabled | 权限与开关 | 模板映射 | 404 | getAppAuthorizeSetting, getSystemSetting, getSystemInfoSync, systemInfo.microphoneEnabled | 按 API 契约映射；旧接口布尔与新接口枚举转换。配置值不是操作系统实采证明。 | jd-T07-R001, pdd-T09-R001, xiaoxiang-T10-R001 |
| template.deviceOrientation | 权限与开关 | 模板映射 | 520 | getAppAuthorizeSetting, getSystemSetting, getSystemInfoSync, systemInfo.deviceOrientation | 按 API 契约映射；旧接口布尔与新接口枚举转换。配置值不是操作系统实采证明。 | jd-T07-R001, pdd-T09-R001, xiaoxiang-T10-R001 |
| template.pixelRatio | 屏幕与几何 | 模板参与 / 几何重算 | 520 | getWindowInfo, getSystemInfoSync, systemInfo.pixelRatio | 屏幕/状态栏/安全区参与外壳计算，窗口高度随导航栏和 tabBar 变化；不直接照抄旧采集窗口。 | jd-T07-R001, jd-T07-R002, pdd-T09-R001, pdd-T09-R005, meituan-T02-R006, xiaoxiang-T10-R001 |
| template.screenWidth | 屏幕与几何 | 模板参与 / 几何重算 | 520 | getWindowInfo, getSystemInfoSync, systemInfo.screenWidth | 屏幕/状态栏/安全区参与外壳计算，窗口高度随导航栏和 tabBar 变化；不直接照抄旧采集窗口。 | jd-T07-R001, jd-T07-R002, pdd-T09-R001, pdd-T09-R005, meituan-T02-R006, xiaoxiang-T10-R001 |
| template.screenHeight | 屏幕与几何 | 模板参与 / 几何重算 | 520 | getWindowInfo, getSystemInfoSync, systemInfo.screenHeight | 屏幕/状态栏/安全区参与外壳计算，窗口高度随导航栏和 tabBar 变化；不直接照抄旧采集窗口。 | jd-T07-R001, jd-T07-R002, pdd-T09-R001, pdd-T09-R005, meituan-T02-R006, xiaoxiang-T10-R001 |
| template.statusBarHeight | 屏幕与几何 | 模板参与 / 几何重算 | 520 | getWindowInfo, getSystemInfoSync, systemInfo.statusBarHeight | 屏幕/状态栏/安全区参与外壳计算，窗口高度随导航栏和 tabBar 变化；不直接照抄旧采集窗口。 | jd-T07-R001, jd-T07-R002, pdd-T09-R001, pdd-T09-R005, meituan-T02-R006, xiaoxiang-T10-R001 |
| template.safeArea | 屏幕与几何 | 模板参与 / 几何重算 | 520 | getWindowInfo, getSystemInfoSync, systemInfo.safeArea | 屏幕/状态栏/安全区参与外壳计算，窗口高度随导航栏和 tabBar 变化；不直接照抄旧采集窗口。 | jd-T07-R001, jd-T07-R002, pdd-T09-R001, pdd-T09-R005, meituan-T02-R006, xiaoxiang-T10-R001 |
| template.windowWidth | 屏幕与几何 | 模板参与 / 几何重算 | 520 | getWindowInfo, getSystemInfoSync, systemInfo.windowWidth | 屏幕/状态栏/安全区参与外壳计算，窗口高度随导航栏和 tabBar 变化；不直接照抄旧采集窗口。 | jd-T07-R001, jd-T07-R002, pdd-T09-R001, pdd-T09-R005, meituan-T02-R006, xiaoxiang-T10-R001 |
| template.windowHeight | 屏幕与几何 | 模板参与 / 几何重算 | 520 | getWindowInfo, getSystemInfoSync, systemInfo.windowHeight | 屏幕/状态栏/安全区参与外壳计算，窗口高度随导航栏和 tabBar 变化；不直接照抄旧采集窗口。 | jd-T07-R001, jd-T07-R002, pdd-T09-R001, pdd-T09-R005, meituan-T02-R006, xiaoxiang-T10-R001 |
| template.screenTop | 屏幕与几何 | 模板参与 / 几何重算 | 510 | getWindowInfo, getSystemInfoSync, systemInfo.screenTop | 屏幕/状态栏/安全区参与外壳计算，窗口高度随导航栏和 tabBar 变化；不直接照抄旧采集窗口。 | jd-T07-R001, jd-T07-R002, pdd-T09-R001, pdd-T09-R005, meituan-T02-R006, xiaoxiang-T10-R001 |
| template.safeAreaInsets | 屏幕与几何 | 模板参与 / 几何重算 | 0 | getWindowInfo, getSystemInfoSync, systemInfo.safeAreaInsets | 屏幕/状态栏/安全区参与外壳计算，窗口高度随导航栏和 tabBar 变化；不直接照抄旧采集窗口。 | jd-T07-R001, jd-T07-R002, pdd-T09-R001, pdd-T09-R005, meituan-T02-R006, xiaoxiang-T10-R001 |
| template.windowTop | 屏幕与几何 | 模板参与 / 几何重算 | 0 | getWindowInfo, getSystemInfoSync, systemInfo.windowTop | 屏幕/状态栏/安全区参与外壳计算，窗口高度随导航栏和 tabBar 变化；不直接照抄旧采集窗口。 | jd-T07-R001, jd-T07-R002, pdd-T09-R001, pdd-T09-R005, meituan-T02-R006, xiaoxiang-T10-R001 |
| template.windowBottom | 屏幕与几何 | 模板参与 / 几何重算 | 0 | getWindowInfo, getSystemInfoSync, systemInfo.windowBottom | 屏幕/状态栏/安全区参与外壳计算，窗口高度随导航栏和 tabBar 变化；不直接照抄旧采集窗口。 | jd-T07-R001, jd-T07-R002, pdd-T09-R001, pdd-T09-R005, meituan-T02-R006, xiaoxiang-T10-R001 |
| ua | 系统与设备 | 模板映射 | 520 | getRendererUserAgent, userAgent | 用于 wx Renderer UA、逻辑层 UA 和业务 HTTP UA；不等于浏览器底层指纹伪装。 | jd-T07-R003, pdd-T05-R002, pdd-T06-R039, pdd-T09-R006, meituan-T02-R006 |
| memory | 系统与设备 | 模板映射 | 520 | getDeviceInfo, memorySize | 独立内存列优先于 systemInfo.memorySize。 | jd-T07-R002, pdd-T09-R004, meituan-T02-R006, xiaoxiang-T10-R001 |
| sdk | 系统与设备 | 运行器 / 实际状态 | 520 | getAppBaseInfo, systemInfo.SDKVersion | 始终为实际基础库版本；模板中的旧版本只作来源信息。 | jd-T07-R002, meituan-T02-R006, xiaoxiang-T10-R001 |
| network | 网络与代理 | 模板映射 | 520 | getNetworkType, network, systemInfo.network, systemInfo.networkType | 独立网络列优先；离线状态与实际代理绑定覆盖相应模板值。 | jd-T07-R004, pdd-T06-R003, pdd-T09-R008, meituan-T02-R002, meituan-T02-R007, xiaoxiang-T10-R003, xiaoxiang-P110 |
| battery | 电量与亮度 | 模板映射 | 519 | getBatteryInfo, systemInfo.batteryLevel, systemInfo.isCharging, systemInfo.battery | 支持模板或嵌套 battery；无数据默认 100/true，不算实采。 | pdd-T06-R002, pdd-T09-R007, meituan-T02-R007, xiaoxiang-P110 |
| brightness | 电量与亮度 | 模板映射 | 0 | getScreenBrightness, systemInfo.brightness, systemInfo.screenBrightness | 模板初始值，设备独立保存修改；无数据默认 0.8。 | jd-T07-R009, pdd-T06-R025, pdd-T09-R021, xiaoxiang-T10-R007, xiaoxiang-P110 |
| location | 位置与 Wi-Fi | 条件配置 | 0 | getLocation, systemInfo.location, systemInfo.locations | 可配置坐标；设备可启用代理出口城市估算，精度 50km；模板覆盖数不包含设备派生配置。 | jd-T03-R024, jd-T03-R025, jd-T07-R005, jd-T07-R016, pdd-T06-R019, pdd-T09-R016, xiaoxiang-T05-R003, xiaoxiang-T05-R007, xiaoxiang-T08-R001, xiaoxiang-T10-R005 |
| wifi | 位置与 Wi-Fi | 条件配置 | 0 | startWifi, getConnectedWifi, systemInfo.wifi | 需完整 SSID/BSSID 并先 startWifi；仅 network=wifi 不算 Wi-Fi 详情有值。 | jd-T07-R004, meituan-T02-R007, xiaoxiang-P110 |
| localip | 网络与代理 | 条件配置 | 0 | getLocalIPAddress, systemInfo.localIPAddress, systemInfo.localip | 支持显式模板配置或设备持久化随机 LAN；不是代理出口 IP。 | pdd-T05-R003, pdd-T06-R024, pdd-T09-R010, pdd-T10-R013, pdd-T10-R014, meituan-T02-R007, xiaoxiang-T10-R008, xiaoxiang-P110 |
| accessibility | 原生能力 | 条件配置 | 0 | checkIsOpenAccessibility, systemInfo.isOpenAccessibility | 配置布尔状态可返回；没有配置明确失败。 | jd-T07-R013, pdd-T05-R003, pdd-T06-R045, pdd-T10-R011, xiaoxiang-T10-R008 |
| recording | 录屏与事件 | 固定模拟 | 不适用 | getScreenRecordingState | 统一 off；固定模拟策略，不由模板覆盖，不代表真实录屏检测。 | pdd-T06-R031, pdd-T09-R013, xiaoxiang-P110 |
| sensor.accelerometer | 传感器 | 实际事件依赖 | 不适用 | startAccelerometer, onAccelerometerChange, startGyroscope, startCompass, startDeviceMotionListening | 浏览器事件桥和单位转换；无实际样本明确失败，不能用静态模板替代。 | pdd-T05-R005, pdd-T10-R019, meituan-T02-R005, xiaoxiang-T10-R002, xiaoxiang-T10-R008 |
| sensor.accelerometerData | 传感器 | 实际事件依赖 | 不适用 | startAccelerometer, onAccelerometerChange, startGyroscope, startCompass, startDeviceMotionListening | 浏览器事件桥和单位转换；无实际样本明确失败，不能用静态模板替代。 | pdd-T06-R016, xiaoxiang-T10-R002 |
| sensor.deviceMotion | 传感器 | 实际事件依赖 | 不适用 | startAccelerometer, onAccelerometerChange, startGyroscope, startCompass, startDeviceMotionListening | 浏览器事件桥和单位转换；无实际样本明确失败，不能用静态模板替代。 | pdd-T05-R005, pdd-T10-R020, meituan-T02-R005, xiaoxiang-T10-R002, xiaoxiang-T10-R008 |
| sensor.deviceMotionData | 传感器 | 实际事件依赖 | 不适用 | startAccelerometer, onAccelerometerChange, startGyroscope, startCompass, startDeviceMotionListening | 浏览器事件桥和单位转换；无实际样本明确失败，不能用静态模板替代。 | pdd-T06-R017, xiaoxiang-T10-R002 |
| sensor.gyroscope | 传感器 | 实际事件依赖 | 不适用 | startAccelerometer, onAccelerometerChange, startGyroscope, startCompass, startDeviceMotionListening | 浏览器事件桥和单位转换；无实际样本明确失败，不能用静态模板替代。 | pdd-T10-R017, meituan-T02-R005, xiaoxiang-T10-R002, xiaoxiang-T10-R008 |
| sensor.gyroscopeData | 传感器 | 实际事件依赖 | 不适用 | startAccelerometer, onAccelerometerChange, startGyroscope, startCompass, startDeviceMotionListening | 浏览器事件桥和单位转换；无实际样本明确失败，不能用静态模板替代。 | pdd-T06-R018, xiaoxiang-T10-R002 |
| sensor.compass | 传感器 | 实际事件依赖 | 不适用 | startAccelerometer, onAccelerometerChange, startGyroscope, startCompass, startDeviceMotionListening | 浏览器事件桥和单位转换；无实际样本明确失败，不能用静态模板替代。 | jd-T07-R014, pdd-T10-R018, meituan-T02-R005, xiaoxiang-T10-R002, xiaoxiang-T10-R008 |
| sensor.compassSequence | 传感器 | 实际事件依赖 | 不适用 | startAccelerometer, onAccelerometerChange, startGyroscope, startCompass, startDeviceMotionListening | 浏览器事件桥和单位转换；无实际样本明确失败，不能用静态模板替代。 | pdd-T05-R005, xiaoxiang-T10-R002 |
| sensor.gyroScopeSequence | 传感器 | 实际事件依赖 | 不适用 | startAccelerometer, onAccelerometerChange, startGyroscope, startCompass, startDeviceMotionListening | 浏览器事件桥和单位转换；无实际样本明确失败，不能用静态模板替代。 | pdd-T05-R005, xiaoxiang-T10-R002 |
| sensor.cpsSequence | 传感器 | 实际事件依赖 | 不适用 | startAccelerometer, onAccelerometerChange, startGyroscope, startCompass, startDeviceMotionListening | 浏览器事件桥和单位转换；无实际样本明确失败，不能用静态模板替代。 | pdd-T06-R036, xiaoxiang-T10-R002 |
| sensor.grsSequence | 传感器 | 实际事件依赖 | 不适用 | startAccelerometer, onAccelerometerChange, startGyroscope, startCompass, startDeviceMotionListening | 浏览器事件桥和单位转换；无实际样本明确失败，不能用静态模板替代。 | pdd-T06-R037, xiaoxiang-T10-R002 |
| sensor.getFingerSensor | 传感器 | 实际事件依赖 | 不适用 | startAccelerometer, onAccelerometerChange, startGyroscope, startCompass, startDeviceMotionListening | 浏览器事件桥和单位转换；无实际样本明确失败，不能用静态模板替代。 | meituan-T02-R002, xiaoxiang-T10-R002 |
| capture.sCapture | 录屏与事件 | 实际事件依赖 | 不适用 | onUserCaptureScreen, onScreenRecordingStateChanged | 监听注册不等于真实截图/录屏事件发生；不伪造事件。 | pdd-T05-R006, pdd-T06-R030, pdd-T09-R011, pdd-T09-R012, meituan-T02-R008, xiaoxiang-T10-R004, xiaoxiang-P110 |
| capture.record | 录屏与事件 | 实际事件依赖 | 不适用 | onUserCaptureScreen, onScreenRecordingStateChanged | 监听注册不等于真实截图/录屏事件发生；不伪造事件。 | pdd-T05-R006, pdd-T06-R040, pdd-T09-R011, pdd-T09-R012, meituan-T02-R008, xiaoxiang-T10-R004, xiaoxiang-P110 |
| capture.onUserCaptureScreen | 录屏与事件 | 实际事件依赖 | 不适用 | onUserCaptureScreen, onScreenRecordingStateChanged | 监听注册不等于真实截图/录屏事件发生；不伪造事件。 | pdd-T05-R006, pdd-T09-R011, pdd-T09-R012, meituan-T02-R008, xiaoxiang-T10-R004, xiaoxiang-P110 |
| capture.onScreenRecordingStateChanged | 录屏与事件 | 实际事件依赖 | 不适用 | onUserCaptureScreen, onScreenRecordingStateChanged | 监听注册不等于真实截图/录屏事件发生；不伪造事件。 | pdd-T05-R006, pdd-T09-R011, pdd-T09-R012, meituan-T02-R008, xiaoxiang-T10-R004, xiaoxiang-P110 |
| behavior.touch | 行为与生命周期 | 实际事件依赖 | 不适用 | onMemoryWarning, onWindowResize, onKeyboardHeightChange | 来自业务采集器及真实浏览器交互/生命周期；空数组、注册成功与默认 0 不能算有效采样。 | jd-T07-R009, pdd-T05-R004, pdd-T09-R023 |
| behavior.touchmove | 行为与生命周期 | 实际事件依赖 | 不适用 | onMemoryWarning, onWindowResize, onKeyboardHeightChange | 来自业务采集器及真实浏览器交互/生命周期；空数组、注册成功与默认 0 不能算有效采样。 | jd-T07-R009, jd-T07-R011, pdd-T09-R023, pdd-T10-R015, meituan-T02-R005, xiaoxiang-T10-R008, xiaoxiang-P110 |
| behavior.move | 行为与生命周期 | 实际事件依赖 | 不适用 | onMemoryWarning, onWindowResize, onKeyboardHeightChange | 来自业务采集器及真实浏览器交互/生命周期；空数组、注册成功与默认 0 不能算有效采样。 | jd-T07-R009, pdd-T06-R022, pdd-T09-R023 |
| behavior.modelMove | 行为与生命周期 | 实际事件依赖 | 不适用 | onMemoryWarning, onWindowResize, onKeyboardHeightChange | 来自业务采集器及真实浏览器交互/生命周期；空数组、注册成功与默认 0 不能算有效采样。 | jd-T07-R009, pdd-T06-R026, pdd-T09-R023 |
| behavior.inputEvents | 行为与生命周期 | 实际事件依赖 | 不适用 | onMemoryWarning, onWindowResize, onKeyboardHeightChange | 来自业务采集器及真实浏览器交互/生命周期；空数组、注册成功与默认 0 不能算有效采样。 | jd-T07-R009, pdd-T05-R004, pdd-T06-R034, pdd-T09-R023, pdd-T10-R016 |
| behavior.CRC32 | 行为与生命周期 | 实际事件依赖 | 不适用 | onMemoryWarning, onWindowResize, onKeyboardHeightChange | 来自业务采集器及真实浏览器交互/生命周期；空数组、注册成功与默认 0 不能算有效采样。 | jd-T07-R009, pdd-T05-R004, pdd-T09-R023 |
| behavior.kbHeight | 行为与生命周期 | 实际事件依赖 | 不适用 | onMemoryWarning, onWindowResize, onKeyboardHeightChange | 来自业务采集器及真实浏览器交互/生命周期；空数组、注册成功与默认 0 不能算有效采样。 | jd-T07-R009, pdd-T06-R042, pdd-T09-R023 |
| behavior.WINDOW_RESIZE | 行为与生命周期 | 实际事件依赖 | 不适用 | onMemoryWarning, onWindowResize, onKeyboardHeightChange | 来自业务采集器及真实浏览器交互/生命周期；空数组、注册成功与默认 0 不能算有效采样。 | jd-T07-R009, pdd-T05-R006, pdd-T09-R023 |
| behavior.appLifeCL | 行为与生命周期 | 实际事件依赖 | 不适用 | onMemoryWarning, onWindowResize, onKeyboardHeightChange | 来自业务采集器及真实浏览器交互/生命周期；空数组、注册成功与默认 0 不能算有效采样。 | jd-T07-R009, pdd-T06-R041, pdd-T09-R023 |
| behavior.mmWar | 行为与生命周期 | 实际事件依赖 | 不适用 | onMemoryWarning, onWindowResize, onKeyboardHeightChange | 来自业务采集器及真实浏览器交互/生命周期；空数组、注册成功与默认 0 不能算有效采样。 | jd-T07-R009, pdd-T06-R043, pdd-T09-R023 |
| behavior.onMemoryWarning | 行为与生命周期 | 实际事件依赖 | 不适用 | onMemoryWarning, onWindowResize, onKeyboardHeightChange | 来自业务采集器及真实浏览器交互/生命周期；空数组、注册成功与默认 0 不能算有效采样。 | jd-T07-R009, pdd-T09-R023 |
| storage.storage | 存储与剪贴板 | 运行器 / 实际状态 | 不适用 | getStorageSync, setStorageSync, getStorageInfoSync, getClipboardData, setClipboardData | 设备隔离存储、Cookie 和虚拟剪贴板；由业务运行产生，不是模板字段。 | jd-T07-R006, jd-T07-R007, jd-T07-R015, jd-T08-R002, pdd-T03-R005, pdd-T05-R007, pdd-T07-R006, pdd-T09-R014, pdd-T09-R015, pdd-T09-R017, pdd-T09-R018, pdd-T09-R019, meituan-T02-R009, xiaoxiang-T10-R006 |
| storage.storageinfo | 存储与剪贴板 | 运行器 / 实际状态 | 不适用 | getStorageSync, setStorageSync, getStorageInfoSync, getClipboardData, setClipboardData | 设备隔离存储、Cookie 和虚拟剪贴板；由业务运行产生，不是模板字段。 | jd-T07-R006, jd-T07-R007, pdd-T09-R014, pdd-T09-R015, pdd-T09-R017, pdd-T09-R018, pdd-T09-R019, meituan-T02-R009, xiaoxiang-T10-R006, xiaoxiang-P110 |
| storage.cookie | 存储与剪贴板 | 运行器 / 实际状态 | 不适用 | getStorageSync, setStorageSync, getStorageInfoSync, getClipboardData, setClipboardData | 设备隔离存储、Cookie 和虚拟剪贴板；由业务运行产生，不是模板字段。 | jd-T06-R010, jd-T07-R006, jd-T07-R007, pdd-T06-R006, pdd-T09-R014, pdd-T09-R015, pdd-T09-R017, pdd-T09-R018, pdd-T09-R019, meituan-T02-R009, xiaoxiang-T10-R006 |
| storage.getStorageSync | 存储与剪贴板 | 运行器 / 实际状态 | 不适用 | getStorageSync, setStorageSync, getStorageInfoSync, getClipboardData, setClipboardData | 设备隔离存储、Cookie 和虚拟剪贴板；由业务运行产生，不是模板字段。 | jd-T07-R006, jd-T07-R007, pdd-T09-R014, pdd-T09-R015, pdd-T09-R017, pdd-T09-R018, pdd-T09-R019, meituan-T02-R009, xiaoxiang-T10-R006 |
| storage.setStorageSync | 存储与剪贴板 | 运行器 / 实际状态 | 不适用 | getStorageSync, setStorageSync, getStorageInfoSync, getClipboardData, setClipboardData | 设备隔离存储、Cookie 和虚拟剪贴板；由业务运行产生，不是模板字段。 | jd-T07-R006, jd-T07-R007, pdd-T09-R014, pdd-T09-R015, pdd-T09-R017, pdd-T09-R018, pdd-T09-R019, meituan-T02-R009, xiaoxiang-T10-R006 |
| storage.getStorageInfoSync | 存储与剪贴板 | 运行器 / 实际状态 | 不适用 | getStorageSync, setStorageSync, getStorageInfoSync, getClipboardData, setClipboardData | 设备隔离存储、Cookie 和虚拟剪贴板；由业务运行产生，不是模板字段。 | jd-T07-R006, jd-T07-R007, pdd-T09-R014, pdd-T09-R015, pdd-T09-R017, pdd-T09-R018, pdd-T09-R019, meituan-T02-R009, xiaoxiang-T10-R006 |
| storage.getClipboardData | 存储与剪贴板 | 运行器 / 实际状态 | 不适用 | getStorageSync, setStorageSync, getStorageInfoSync, getClipboardData, setClipboardData | 设备隔离存储、Cookie 和虚拟剪贴板；由业务运行产生，不是模板字段。 | jd-T07-R006, jd-T07-R007, pdd-T09-R014, pdd-T09-R015, pdd-T09-R017, pdd-T09-R018, pdd-T09-R019, meituan-T02-R009, xiaoxiang-T10-R006 |
| storage.setClipboardData | 存储与剪贴板 | 运行器 / 实际状态 | 不适用 | getStorageSync, setStorageSync, getStorageInfoSync, getClipboardData, setClipboardData | 设备隔离存储、Cookie 和虚拟剪贴板；由业务运行产生，不是模板字段。 | jd-T07-R006, jd-T07-R007, pdd-T09-R014, pdd-T09-R015, pdd-T09-R017, pdd-T09-R018, pdd-T09-R019, meituan-T02-R009, xiaoxiang-T10-R006 |
| canvas.createOffscreenCanvas | 业务 SDK 与风控 | 运行器 / 实际状态 | 不适用 | createOffscreenCanvas | 浏览器实际画布；不承诺微信真机 GPU/WebGL 指纹一致。 | jd-T07-R010, pdd-T09-R024 |
| wake.setKeepScreenOn | 业务 SDK 与风控 | 条件配置 | 不适用 | setKeepScreenOn | 使用浏览器 Wake Lock；不支持或无权限明确失败。 | pdd-T09-R022 |
| identity.jsCode | 身份与会话 | 真实身份依赖 | 不适用 | login, checkSession, getUserProfile | 真实 code API/身份和业务会话来源；code API 已配置不等于账号、会话、用户资料或金融身份全部有效。 | jd-T01-R004, jd-T03-R002, jd-T06-R002, jd-T06-R003, jd-T07-R008, pdd-T06-R004, pdd-T09-R020, xiaoxiang-T05-R009, xiaoxiang-T13-R001 |
| identity.uid | 身份与会话 | 真实身份依赖 | 不适用 | login, checkSession, getUserProfile | 真实 code API/身份和业务会话来源；code API 已配置不等于账号、会话、用户资料或金融身份全部有效。 | jd-T01-R004, jd-T03-R002, jd-T06-R002, jd-T06-R003, jd-T07-R008, pdd-T05-R008, pdd-T06-R008, pdd-T09-R020, xiaoxiang-T05-R009, xiaoxiang-T13-R001 |
| identity.ogid | 身份与会话 | 真实身份依赖 | 不适用 | login, checkSession, getUserProfile | 真实 code API/身份和业务会话来源；code API 已配置不等于账号、会话、用户资料或金融身份全部有效。 | jd-T01-R004, jd-T03-R002, jd-T06-R002, jd-T06-R003, jd-T07-R008, pdd-T06-R035, pdd-T09-R020, xiaoxiang-T05-R009, xiaoxiang-T13-R001 |
| identity.loginFlag | 身份与会话 | 真实身份依赖 | 不适用 | login, checkSession, getUserProfile | 真实 code API/身份和业务会话来源；code API 已配置不等于账号、会话、用户资料或金融身份全部有效。 | jd-T01-R004, jd-T03-R002, jd-T06-R002, jd-T06-R003, jd-T07-R008, pdd-T06-R014, pdd-T09-R020, xiaoxiang-T05-R009, xiaoxiang-T13-R001 |
| identity.apiLoginFlag | 身份与会话 | 真实身份依赖 | 不适用 | login, checkSession, getUserProfile | 真实 code API/身份和业务会话来源；code API 已配置不等于账号、会话、用户资料或金融身份全部有效。 | jd-T01-R004, jd-T03-R002, jd-T06-R002, jd-T06-R003, jd-T07-R008, pdd-T06-R015, pdd-T09-R020, xiaoxiang-T05-R009, xiaoxiang-T13-R001 |
| identity.wxSessionState | 身份与会话 | 真实身份依赖 | 不适用 | login, checkSession, getUserProfile | 真实 code API/身份和业务会话来源；code API 已配置不等于账号、会话、用户资料或金融身份全部有效。 | jd-T01-R004, jd-T03-R002, jd-T06-R002, jd-T06-R003, jd-T07-R008, pdd-T06-R046, pdd-T09-R020, xiaoxiang-T05-R009, xiaoxiang-T13-R001 |
| identity.shareTicket | 身份与会话 | 真实身份依赖 | 不适用 | login, checkSession, getUserProfile | 真实 code API/身份和业务会话来源；code API 已配置不等于账号、会话、用户资料或金融身份全部有效。 | jd-T01-R004, jd-T03-R002, jd-T06-R002, jd-T06-R003, jd-T07-R008, pdd-T06-R011, pdd-T09-R020, xiaoxiang-T05-R009, xiaoxiang-T13-R001 |
| identity.openId | 身份与会话 | 真实身份依赖 | 不适用 | login, checkSession, getUserProfile | 真实 code API/身份和业务会话来源；code API 已配置不等于账号、会话、用户资料或金融身份全部有效。 | jd-T01-R004, jd-T03-R002, jd-T06-R002, jd-T06-R003, jd-T07-R008, pdd-T09-R020, xiaoxiang-T05-R009, xiaoxiang-T13-R001 |
| identity.unionId | 身份与会话 | 真实身份依赖 | 不适用 | login, checkSession, getUserProfile | 真实 code API/身份和业务会话来源；code API 已配置不等于账号、会话、用户资料或金融身份全部有效。 | jd-T01-R004, jd-T03-R002, jd-T06-R002, jd-T06-R003, jd-T07-R008, pdd-T09-R020, xiaoxiang-T05-R009, xiaoxiang-T13-R001 |
| identity.openIdToken | 身份与会话 | 真实身份依赖 | 不适用 | login, checkSession, getUserProfile | 真实 code API/身份和业务会话来源；code API 已配置不等于账号、会话、用户资料或金融身份全部有效。 | jd-T01-R004, jd-T03-R002, jd-T06-R002, jd-T06-R003, jd-T07-R008, pdd-T09-R020, meituan-T03-R004, meituan-T03-R005, meituan-T03-R006, meituan-P005, meituan-P035, meituan-P056, meituan-P060, xiaoxiang-T05-R009, xiaoxiang-T13-R001 |
| identity.x-auth-token | 身份与会话 | 真实身份依赖 | 不适用 | login, checkSession, getUserProfile | 真实 code API/身份和业务会话来源；code API 已配置不等于账号、会话、用户资料或金融身份全部有效。 | jd-T01-R004, jd-T03-R002, jd-T06-R002, jd-T06-R003, jd-T07-R008, pdd-T09-R020, meituan-T03-R004, meituan-P060, xiaoxiang-T05-R009, xiaoxiang-T13-R001 |
| identity.weappsilentlogin | 身份与会话 | 真实身份依赖 | 不适用 | login, checkSession, getUserProfile | 真实 code API/身份和业务会话来源；code API 已配置不等于账号、会话、用户资料或金融身份全部有效。 | jd-T01-R004, jd-T03-R002, jd-T06-R002, jd-T06-R003, jd-T07-R008, pdd-T09-R020, meituan-T03-R001, xiaoxiang-T05-R009, xiaoxiang-T13-R001 |
| identity.riskcheck | 身份与会话 | 真实身份依赖 | 不适用 | login, checkSession, getUserProfile | 真实 code API/身份和业务会话来源；code API 已配置不等于账号、会话、用户资料或金融身份全部有效。 | jd-T01-R004, jd-T03-R002, jd-T06-R002, jd-T06-R003, jd-T07-R008, pdd-T09-R020, meituan-T03-R002, meituan-P062, xiaoxiang-T05-R009, xiaoxiang-T13-R001 |
| identity.getUserProfile | 身份与会话 | 真实身份依赖 | 不适用 | login, checkSession, getUserProfile | 真实 code API/身份和业务会话来源；code API 已配置不等于账号、会话、用户资料或金融身份全部有效。 | jd-T01-R004, jd-T03-R002, jd-T06-R002, jd-T06-R003, jd-T07-R008, pdd-T09-R020, xiaoxiang-T05-R009, xiaoxiang-T13-R001 |
| launch.scene | 业务 SDK 与风控 | 原业务 SDK / 上下文 | 不适用 |  | 原程序常量、时钟、页面栈及启动上下文；模板不覆盖，不伪造分享票据。 | pdd-T06-R010 |
| launch.qUrl | 业务 SDK 与风控 | 原业务 SDK / 上下文 | 不适用 |  | 原程序常量、时钟、页面栈及启动上下文；模板不覆盖，不伪造分享票据。 | pdd-T06-R032 |
| launch.sLink | 业务 SDK 与风控 | 原业务 SDK / 上下文 | 不适用 |  | 原程序常量、时钟、页面栈及启动上下文；模板不覆盖，不伪造分享票据。 | pdd-T06-R044 |
| launch.enterOptions | 业务 SDK 与风控 | 原业务 SDK / 上下文 | 不适用 |  | 原程序常量、时钟、页面栈及启动上下文；模板不覆盖，不伪造分享票据。 | pdd-T06-R027 |
| launch.pages | 业务 SDK 与风控 | 原业务 SDK / 上下文 | 不适用 |  | 原程序常量、时钟、页面栈及启动上下文；模板不覆盖，不伪造分享票据。 | jd-T02-R002, jd-T02-R003, jd-T02-R004, jd-T02-R005, jd-T02-R006, jd-T02-R007, jd-T02-R008, jd-T02-R009, jd-T02-R010, jd-T02-R011, jd-T02-R012, jd-T02-R013, jd-T02-R014, jd-T02-R015, jd-T02-R016, jd-T02-R017, jd-T02-R018, jd-T02-R019, jd-T02-R020, jd-T02-R021, jd-T02-R022, jd-T02-R023, jd-T02-R024, jd-T02-R025, jd-T02-R026, jd-T02-R027, jd-T02-R028, jd-T02-R029, jd-T02-R030, jd-T02-R031, jd-T02-R032, jd-T02-R033, jd-T02-R034, jd-T02-R035, jd-T02-R036, jd-T02-R038, jd-T02-R039, jd-T02-R040, jd-T02-R041, jd-T02-R042, jd-T02-R043, jd-T02-R044, jd-T02-R045, jd-T02-R046, jd-T02-R047, jd-T02-R048, jd-T02-R049, jd-T02-R050, jd-T02-R051, jd-T02-R052, jd-T02-R053, jd-T02-R054, jd-T02-R055, jd-T02-R056, jd-T02-R057, jd-T02-R058, jd-T02-R059, jd-T02-R060, jd-T02-R061, jd-T02-R062, jd-T02-R063, jd-T02-R064, jd-T02-R065, jd-T02-R066, jd-T02-R067, jd-T02-R068, jd-T02-R069, jd-T02-R070, jd-T02-R071, jd-T02-R072, jd-T02-R073, jd-T02-R074, jd-T02-R075, jd-T02-R076, jd-T02-R077, jd-T02-R078, jd-T02-R079, jd-T02-R080, jd-T02-R081, jd-T02-R082, jd-T02-R083, jd-T02-R084, jd-T02-R085, jd-T02-R086, jd-T02-R087, jd-T02-R088, jd-T02-R089, jd-T02-R090, jd-T02-R091, jd-T02-R092, jd-T02-R093, jd-T02-R094, jd-T02-R095, jd-T02-R096, jd-T02-R097, jd-T02-R098, jd-T02-R099, jd-T02-R100, jd-T02-R101, jd-T02-R102, jd-T02-R103, jd-T02-R104, jd-T02-R105, jd-T02-R106, jd-T02-R107, jd-T02-R108, jd-T02-R109, jd-T02-R110, jd-T02-R111, jd-T02-R112, jd-T02-R113, jd-T02-R114, jd-T02-R115, jd-T02-R116, jd-T02-R117, jd-T02-R118, jd-T02-R119, jd-T02-R120, jd-T02-R121, jd-T02-R122, jd-T02-R123, jd-T02-R124, jd-T02-R125, jd-T02-R126, jd-T02-R127, jd-T02-R129, jd-T02-R130, jd-T03-R004, jd-T03-R006, jd-T03-R007, jd-T03-R008, jd-T03-R009, jd-T03-R010, jd-T03-R011, jd-T03-R012, jd-T03-R013, jd-T03-R014, jd-T03-R015, jd-T03-R016, jd-T03-R017, jd-T03-R018, jd-T03-R019, jd-T03-R020, jd-T03-R021, jd-T03-R022, jd-T03-R023, jd-T03-R024, jd-T03-R025, jd-T03-R026, jd-T03-R027, jd-T03-R028, jd-T03-R029, jd-T03-R030, jd-T03-R031, jd-T03-R032, jd-T03-R033, jd-T03-R034, jd-T03-R035, jd-T03-R036, jd-T03-R037, jd-T03-R038, jd-T03-R039, jd-T03-R040, jd-T03-R041, jd-T03-R042, jd-T03-R043, jd-T03-R044, jd-T03-R045, jd-T03-R046, jd-T03-R047, jd-T03-R048, jd-T03-R049, jd-T03-R050, jd-T03-R051, jd-T03-R052, jd-T03-R053, jd-T03-R054, jd-T03-R055, pdd-T01-R001, pdd-T06-R020, pdd-T16-R004, meituan-T02-R004, xiaoxiang-T03-R002, xiaoxiang-T04-R002, xiaoxiang-T04-R003, xiaoxiang-T04-R004, xiaoxiang-T05-R003, xiaoxiang-T05-R005, xiaoxiang-T05-R006, xiaoxiang-T07-R006 |
| launch.app | 业务 SDK 与风控 | 原业务 SDK / 上下文 | 不适用 |  | 原程序常量、时钟、页面栈及启动上下文；模板不覆盖，不伪造分享票据。 | jd-T03-R001, jd-T05-R001, jd-T05-R004, jd-T06-R006, jd-T08-R003, pdd-T01-R001, pdd-T06-R012, pdd-T15-R001, pdd-T15-R002, pdd-T15-R003, pdd-T16-R002, pdd-T16-R003, pdd-T16-R004, meituan-T01-R001, meituan-T01-R003, meituan-T02-R001, meituan-T02-R002, meituan-T02-R003, meituan-T03-R005, meituan-T05-R001, meituan-T06-R001, meituan-P054, xiaoxiang-T01-R001, xiaoxiang-T03-R004, xiaoxiang-T05-R003, xiaoxiang-T08-R001, xiaoxiang-T14-R001, xiaoxiang-P072, xiaoxiang-P073, xiaoxiang-P075, xiaoxiang-P077 |
| launch.appVersion | 业务 SDK 与风控 | 原业务 SDK / 上下文 | 不适用 |  | 原程序常量、时钟、页面栈及启动上下文；模板不覆盖，不伪造分享票据。 | pdd-T06-R013 |
| launch.reportVersion | 业务 SDK 与风控 | 原业务 SDK / 上下文 | 不适用 |  | 原程序常量、时钟、页面栈及启动上下文；模板不覆盖，不伪造分享票据。 | pdd-T05-R001, pdd-T06-R007, pdd-P060 |
| launch.reportTimestamp | 业务 SDK 与风控 | 原业务 SDK / 上下文 | 不适用 |  | 原程序常量、时钟、页面栈及启动上下文；模板不覆盖，不伪造分享票据。 | pdd-T06-R009 |
| launch.wxenv | 业务 SDK 与风控 | 原业务 SDK / 上下文 | 不适用 |  | 原程序常量、时钟、页面栈及启动上下文；模板不覆盖，不伪造分享票据。 | pdd-T06-R033 |
| integrity.hooks | 业务 SDK 与风控 | 原业务 SDK / 上下文 | 不适用 |  | 原业务完整性/WMPF 检查结果；空对象和空列表不代表有效或检测通过。 | pdd-T06-R021 |
| integrity.hookFuncs | 业务 SDK 与风控 | 原业务 SDK / 上下文 | 不适用 |  | 原业务完整性/WMPF 检查结果；空对象和空列表不代表有效或检测通过。 | pdd-T05-R003, pdd-T06-R038, pdd-T10-R009 |
| integrity.searchLies | 业务 SDK 与风控 | 原业务 SDK / 上下文 | 不适用 |  | 原业务完整性/WMPF 检查结果；空对象和空列表不代表有效或检测通过。 | pdd-T05-R003, pdd-T10-R010 |
| integrity.wmpf | 业务 SDK 与风控 | 原业务 SDK / 上下文 | 不适用 |  | 原业务完整性/WMPF 检查结果；空对象和空列表不代表有效或检测通过。 | pdd-T05-R003, pdd-T10-R012, xiaoxiang-T10-R008 |
| integrity.serialNum | 业务 SDK 与风控 | 原业务 SDK / 上下文 | 不适用 |  | 原业务完整性/WMPF 检查结果；空对象和空列表不代表有效或检测通过。 | pdd-T06-R028 |
| integrity.keysWmpf | 业务 SDK 与风控 | 原业务 SDK / 上下文 | 不适用 |  | 原业务完整性/WMPF 检查结果；空对象和空列表不代表有效或检测通过。 | pdd-T06-R029 |
| integrity.FKGJ | 业务 SDK 与风控 | 原业务 SDK / 上下文 | 不适用 |  | 原业务完整性/WMPF 检查结果；空对象和空列表不代表有效或检测通过。 | pdd-T06-R005 |
| native.getRiskControlFingerprint | 原生能力 | 原生能力不可用 | 不适用 | getRiskControlFingerprint, startSoterAuthentication | 微信原生风险凭据/生物认证不可用；不生成替代凭据，支持能力列表可为空。 | pdd-T08-R004, meituan-T02-R003, meituan-P052, xiaoxiang-T12-R003 |
| native.Soter | 原生能力 | 原生能力不可用 | 不适用 | getRiskControlFingerprint, startSoterAuthentication | 微信原生风险凭据/生物认证不可用；不生成替代凭据，支持能力列表可为空。 | pdd-T08-R004, meituan-T02-R003, meituan-T02-R010, meituan-P052, xiaoxiang-T12-R003 |
| signature.h5st | 业务 SDK 与风控 | 原业务 SDK / 上下文 | 不适用 |  | 原业务签名算法与上下文计算；有值不代表服务端验签/风控接受。 | jd-T01-R001, jd-T03-R002, jd-T06-R001 |
| signature.params-sign | 业务 SDK 与风控 | 原业务 SDK / 上下文 | 不适用 |  | 原业务签名算法与上下文计算；有值不代表服务端验签/风控接受。 | jd-T06-R004 |
| signature.mtgsig | 业务 SDK 与风控 | 原业务 SDK / 上下文 | 不适用 |  | 原业务签名算法与上下文计算；有值不代表服务端验签/风控接受。 | meituan-T03-R003, meituan-P062 |
| signature.wxMtgsigToken | 业务 SDK 与风控 | 原业务 SDK / 上下文 | 不适用 |  | 原业务签名算法与上下文计算；有值不代表服务端验签/风控接受。 | xiaoxiang-T03-R005, xiaoxiang-P114 |
| signature.anti_content | 业务 SDK 与风控 | 原业务 SDK / 上下文 | 不适用 |  | 原业务签名算法与上下文计算；有值不代表服务端验签/风控接受。 | pdd-T05-R009, pdd-T07-R002, pdd-T07-R003, pdd-T10-R001, pdd-P040, pdd-P044 |
| signature.anti-content | 业务 SDK 与风控 | 原业务 SDK / 上下文 | 不适用 |  | 原业务签名算法与上下文计算；有值不代表服务端验签/风控接受。 | pdd-T05-R009, pdd-T07-R002, pdd-T10-R002 |
| signature.risk_request | 业务 SDK 与风控 | 原业务 SDK / 上下文 | 不适用 |  | 原业务签名算法与上下文计算；有值不代表服务端验签/风控接受。 | pdd-T05-R009, pdd-T07-R003 |
| signature.xcx_version | 业务 SDK 与风控 | 原业务 SDK / 上下文 | 不适用 |  | 原业务签名算法与上下文计算；有值不代表服务端验签/风控接受。 | pdd-T03-R002, pdd-T07-R003 |
| dfp.rfp | 业务 SDK 与风控 | 原业务 SDK / 上下文 | 不适用 |  | 原业务指纹 SDK 生成/上报；不将服务器 token、原生凭据或 SDK 运行结果写成静态模板。 | jd-T07-R013, pdd-T05-R008, pdd-T05-R010, pdd-T07-R002, pdd-T10-R003, pdd-P040, pdd-P044 |
| dfp.getFinger | 业务 SDK 与风控 | 原业务 SDK / 上下文 | 不适用 |  | 原业务指纹 SDK 生成/上报；不将服务器 token、原生凭据或 SDK 运行结果写成静态模板。 | jd-T07-R014, pdd-T10-R021, xiaoxiang-T10-R009, xiaoxiang-P108 |
| dfp.getFingerAsync | 业务 SDK 与风控 | 原业务 SDK / 上下文 | 不适用 |  | 原业务指纹 SDK 生成/上报；不将服务器 token、原生凭据或 SDK 运行结果写成静态模板。 | pdd-T05-R008 |
| dfp.getFingerPrint | 业务 SDK 与风控 | 原业务 SDK / 上下文 | 不适用 |  | 原业务指纹 SDK 生成/上报；不将服务器 token、原生凭据或 SDK 运行结果写成静态模板。 | meituan-T02-R001, meituan-P052, xiaoxiang-T05-R001, xiaoxiang-T11-R001 |
| dfp.getFingerExt | 业务 SDK 与风控 | 原业务 SDK / 上下文 | 不适用 |  | 原业务指纹 SDK 生成/上报；不将服务器 token、原生凭据或 SDK 运行结果写成静态模板。 | xiaoxiang-P108 |
| dfp.getSiua | 业务 SDK 与风控 | 原业务 SDK / 上下文 | 不适用 |  | 原业务指纹 SDK 生成/上报；不将服务器 token、原生凭据或 SDK 运行结果写成静态模板。 | xiaoxiang-P108 |
| dfp.getWxFingerprintToken | 业务 SDK 与风控 | 原业务 SDK / 上下文 | 不适用 |  | 原业务指纹 SDK 生成/上报；不将服务器 token、原生凭据或 SDK 运行结果写成静态模板。 | xiaoxiang-T05-R003, xiaoxiang-T08-R001, xiaoxiang-T11-R002 |
| dfp.fingerprint | 业务 SDK 与风控 | 原业务 SDK / 上下文 | 不适用 |  | 原业务指纹 SDK 生成/上报；不将服务器 token、原生凭据或 SDK 运行结果写成静态模板。 | jd-T07-R014, pdd-T10-R022, xiaoxiang-T02-R004, xiaoxiang-T05-R003, xiaoxiang-T08-R001, xiaoxiang-T10-R009, xiaoxiang-T11-R002, xiaoxiang-T12-R002, xiaoxiang-T13-R004, xiaoxiang-T15-R004, xiaoxiang-P054, xiaoxiang-P057, xiaoxiang-P111 |
| dfp.Fingerprint | 业务 SDK 与风控 | 原业务 SDK / 上下文 | 不适用 |  | 原业务指纹 SDK 生成/上报；不将服务器 token、原生凭据或 SDK 运行结果写成静态模板。 | pdd-T10-R023, xiaoxiang-T10-R009 |
| dfp.fingerSdk | 业务 SDK 与风控 | 原业务 SDK / 上下文 | 不适用 |  | 原业务指纹 SDK 生成/上报；不将服务器 token、原生凭据或 SDK 运行结果写成静态模板。 | pdd-T05-R008 |
| dfp.jsguard | 业务 SDK 与风控 | 原业务 SDK / 上下文 | 不适用 |  | 原业务指纹 SDK 生成/上报；不将服务器 token、原生凭据或 SDK 运行结果写成静态模板。 | pdd-T08-R001, meituan-T02-R001, meituan-P052, xiaoxiang-T13-R002, xiaoxiang-P056, xiaoxiang-P109 |
| dfp.jsdfp | 业务 SDK 与风控 | 原业务 SDK / 上下文 | 不适用 |  | 原业务指纹 SDK 生成/上报；不将服务器 token、原生凭据或 SDK 运行结果写成静态模板。 | meituan-T02-R002, meituan-P052 |
| dfp.dfp | 业务 SDK 与风控 | 原业务 SDK / 上下文 | 不适用 |  | 原业务指纹 SDK 生成/上报；不将服务器 token、原生凭据或 SDK 运行结果写成静态模板。 | pdd-T08-R002 |
| dfp.dfpcc | 业务 SDK 与风控 | 原业务 SDK / 上下文 | 不适用 |  | 原业务指纹 SDK 生成/上报；不将服务器 token、原生凭据或 SDK 运行结果写成静态模板。 | pdd-T08-R003 |
| dfp.shuzilm | 业务 SDK 与风控 | 原业务 SDK / 上下文 | 不适用 |  | 原业务指纹 SDK 生成/上报；不将服务器 token、原生凭据或 SDK 运行结果写成静态模板。 | pdd-T08-R005 |
| dfp.fdevid | 业务 SDK 与风控 | 原业务 SDK / 上下文 | 不适用 |  | 原业务指纹 SDK 生成/上报；不将服务器 token、原生凭据或 SDK 运行结果写成静态模板。 | pdd-T08-R006 |
| dfp.dfp_finger | 业务 SDK 与风控 | 原业务 SDK / 上下文 | 不适用 |  | 原业务指纹 SDK 生成/上报；不将服务器 token、原生凭据或 SDK 运行结果写成静态模板。 | xiaoxiang-P108 |
| dfp.dfp_finger_length | 业务 SDK 与风控 | 原业务 SDK / 上下文 | 不适用 |  | 原业务指纹 SDK 生成/上报；不将服务器 token、原生凭据或 SDK 运行结果写成静态模板。 | meituan-T02-R002, xiaoxiang-P108 |
| dfp.dfp_finger_type | 业务 SDK 与风控 | 原业务 SDK / 上下文 | 不适用 |  | 原业务指纹 SDK 生成/上报；不将服务器 token、原生凭据或 SDK 运行结果写成静态模板。 | 配置扩展：报告未逐字列出 |
| dfp.eid | 业务 SDK 与风控 | 原业务 SDK / 上下文 | 不适用 |  | 原业务指纹 SDK 生成/上报；不将服务器 token、原生凭据或 SDK 运行结果写成静态模板。 | jd-T03-R002 |
| dfp.x-api-eid-token | 业务 SDK 与风控 | 原业务 SDK / 上下文 | 不适用 |  | 原业务指纹 SDK 生成/上报；不将服务器 token、原生凭据或 SDK 运行结果写成静态模板。 | 配置扩展：报告未逐字列出 |
| dfp.fm.min-1.1.2.6 | 业务 SDK 与风控 | 原业务 SDK / 上下文 | 不适用 |  | 原业务指纹 SDK 生成/上报；不将服务器 token、原生凭据或 SDK 运行结果写成静态模板。 | jd-T06-R005 |
| dfp.js-security-jdxcx | 业务 SDK 与风控 | 原业务 SDK / 上下文 | 不适用 |  | 原业务指纹 SDK 生成/上报；不将服务器 token、原生凭据或 SDK 运行结果写成静态模板。 | jd-T06-R001 |
| dfp.wxFingerprintToken | 业务 SDK 与风控 | 原业务 SDK / 上下文 | 不适用 |  | 原业务指纹 SDK 生成/上报；不将服务器 token、原生凭据或 SDK 运行结果写成静态模板。 | xiaoxiang-T02-R004, xiaoxiang-T03-R005, xiaoxiang-P114 |
| dfp.fingerPrintData | 业务 SDK 与风控 | 原业务 SDK / 上下文 | 不适用 |  | 原业务指纹 SDK 生成/上报；不将服务器 token、原生凭据或 SDK 运行结果写成静态模板。 | 配置扩展：报告未逐字列出 |
| dfp.3ak | 业务 SDK 与风控 | 原业务 SDK / 上下文 | 不适用 |  | 原业务指纹 SDK 生成/上报；不将服务器 token、原生凭据或 SDK 运行结果写成静态模板。 | pdd-T05-R007, pdd-T07-R001, pdd-P040 |
| dfp._stm | 业务 SDK 与风控 | 原业务 SDK / 上下文 | 不适用 |  | 原业务指纹 SDK 生成/上报；不将服务器 token、原生凭据或 SDK 运行结果写成静态模板。 | pdd-T05-R007 |
| dfp.pfb | 业务 SDK 与风控 | 原业务 SDK / 上下文 | 不适用 |  | 原业务指纹 SDK 生成/上报；不将服务器 token、原生凭据或 SDK 运行结果写成静态模板。 | pdd-T05-R001, pdd-P060 |
| dfp.getAntiContent | 业务 SDK 与风控 | 原业务 SDK / 上下文 | 不适用 |  | 原业务指纹 SDK 生成/上报；不将服务器 token、原生凭据或 SDK 运行结果写成静态模板。 | pdd-T05-R009 |
| challenge.captcha | 业务 SDK 与风控 | 原业务 SDK / 上下文 | 不适用 |  | 真实挑战、插件、任务和恢复流程依赖业务上下文；静态声明与进入页面不等于验收。 | jd-T07-R012, pdd-T10-R004, meituan-T02-R011, xiaoxiang-T10-R008 |
| challenge.risk | 业务 SDK 与风控 | 原业务 SDK / 上下文 | 不适用 |  | 真实挑战、插件、任务和恢复流程依赖业务上下文；静态声明与进入页面不等于验收。 | jd-T07-R012, pdd-T10-R007, xiaoxiang-T10-R010 |
| challenge.Risk | 业务 SDK 与风控 | 原业务 SDK / 上下文 | 不适用 |  | 真实挑战、插件、任务和恢复流程依赖业务上下文；静态声明与进入页面不等于验收。 | jd-T07-R012, pdd-T10-R008, xiaoxiang-T10-R010 |
| challenge.JcapPlugin | 业务 SDK 与风控 | 原业务 SDK / 上下文 | 不适用 |  | 真实挑战、插件、任务和恢复流程依赖业务上下文；静态声明与进入页面不等于验收。 | jd-T06-R006, jd-T06-R007, jd-T08-R003, pdd-T08-R007 |
| challenge.jcapWebview | 业务 SDK 与风控 | 原业务 SDK / 上下文 | 不适用 |  | 真实挑战、插件、任务和恢复流程依赖业务上下文；静态声明与进入页面不等于验收。 | jd-T06-R007 |
| challenge.my_pages | 业务 SDK 与风控 | 原业务 SDK / 上下文 | 不适用 |  | 真实挑战、插件、任务和恢复流程依赖业务上下文；静态声明与进入页面不等于验收。 | jd-T06-R007 |
| challenge.uap | 业务 SDK 与风控 | 原业务 SDK / 上下文 | 不适用 |  | 真实挑战、插件、任务和恢复流程依赖业务上下文；静态声明与进入页面不等于验收。 | jd-T06-R008 |
| challenge.getFingerPrint | 业务 SDK 与风控 | 原业务 SDK / 上下文 | 不适用 |  | 真实挑战、插件、任务和恢复流程依赖业务上下文；静态声明与进入页面不等于验收。 | meituan-T02-R001, meituan-P052, xiaoxiang-T05-R001, xiaoxiang-T11-R001 |
| challenge.verify_auth_token | 业务 SDK 与风控 | 原业务 SDK / 上下文 | 不适用 |  | 真实挑战、插件、任务和恢复流程依赖业务上下文；静态声明与进入页面不等于验收。 | pdd-T05-R011, pdd-T10-R005 |
| challenge.verifyAuthToken | 业务 SDK 与风控 | 原业务 SDK / 上下文 | 不适用 |  | 真实挑战、插件、任务和恢复流程依赖业务上下文；静态声明与进入页面不等于验收。 | pdd-T10-R006 |
| challenge.RISK_CONTROL_ROUTE | 业务 SDK 与风控 | 原业务 SDK / 上下文 | 不适用 |  | 真实挑战、插件、任务和恢复流程依赖业务上下文；静态声明与进入页面不等于验收。 | pdd-T05-R011 |
| challenge.yoda | 业务 SDK 与风控 | 原业务 SDK / 上下文 | 不适用 |  | 真实挑战、插件、任务和恢复流程依赖业务上下文；静态声明与进入页面不等于验收。 | meituan-T02-R004 |
| challenge.VerifyAuthToken | 业务 SDK 与风控 | 原业务 SDK / 上下文 | 不适用 |  | 真实挑战、插件、任务和恢复流程依赖业务上下文；静态声明与进入页面不等于验收。 | pdd-T05-R011 |
| consume.nb_fingerprint | 业务消费链 | 原业务 SDK / 上下文 | 不适用 |  | 小象新增签约/会员卡/支付消费点，需真实 DFP、位置、平台与业务上下文；不能靠静态模板判通过。 | xiaoxiang-T05-R001, xiaoxiang-T11-R001, xiaoxiang-T13-R004, xiaoxiang-P057 |
| consume.fingerprint | 业务消费链 | 原业务 SDK / 上下文 | 不适用 |  | 小象新增签约/会员卡/支付消费点，需真实 DFP、位置、平台与业务上下文；不能靠静态模板判通过。 | jd-T07-R014, pdd-T10-R022, xiaoxiang-T02-R004, xiaoxiang-T05-R003, xiaoxiang-T08-R001, xiaoxiang-T10-R009, xiaoxiang-T11-R002, xiaoxiang-T12-R002, xiaoxiang-T13-R004, xiaoxiang-T15-R004, xiaoxiang-P054, xiaoxiang-P057, xiaoxiang-P111 |
| consume.signPlatform | 业务消费链 | 原业务 SDK / 上下文 | 不适用 |  | 小象新增签约/会员卡/支付消费点，需真实 DFP、位置、平台与业务上下文；不能靠静态模板判通过。 | xiaoxiang-T02-R004, xiaoxiang-T05-R003, xiaoxiang-T08-R001, xiaoxiang-T11-R002, xiaoxiang-T13-R004 |
| consume.getMemberSign | 业务消费链 | 原业务 SDK / 上下文 | 不适用 |  | 小象新增签约/会员卡/支付消费点，需真实 DFP、位置、平台与业务上下文；不能靠静态模板判通过。 | xiaoxiang-T05-R003, xiaoxiang-T05-R004, xiaoxiang-T08-R001, xiaoxiang-T11-R002 |
| consume.setCommonParams | 业务消费链 | 原业务 SDK / 上下文 | 不适用 |  | 小象新增签约/会员卡/支付消费点，需真实 DFP、位置、平台与业务上下文；不能靠静态模板判通过。 | xiaoxiang-T11-R001 |
| consume.contract/deductSign | 业务消费链 | 原业务 SDK / 上下文 | 不适用 |  | 小象新增签约/会员卡/支付消费点，需真实 DFP、位置、平台与业务上下文；不能靠静态模板判通过。 | xiaoxiang-T11-R001 |
| consume.purchase-process | 业务消费链 | 原业务 SDK / 上下文 | 不适用 |  | 小象新增签约/会员卡/支付消费点，需真实 DFP、位置、平台与业务上下文；不能靠静态模板判通过。 | xiaoxiang-T02-R004, xiaoxiang-T05-R003, xiaoxiang-T08-R001, xiaoxiang-T11-R002, xiaoxiang-T13-R004 |
| consume.payByDeductSign | 业务消费链 | 原业务 SDK / 上下文 | 不适用 |  | 小象新增签约/会员卡/支付消费点，需真实 DFP、位置、平台与业务上下文；不能靠静态模板判通过。 | xiaoxiang-T02-R002, xiaoxiang-T03-R001, xiaoxiang-T03-R003, xiaoxiang-T08-R002, xiaoxiang-P050 |
| consume.requestDeductSign | 业务消费链 | 原业务 SDK / 上下文 | 不适用 |  | 小象新增签约/会员卡/支付消费点，需真实 DFP、位置、平台与业务上下文；不能靠静态模板判通过。 | xiaoxiang-T03-R001, xiaoxiang-T05-R002, xiaoxiang-T08-R002, xiaoxiang-T13-R003 |
| consume.paySignInfo | 业务消费链 | 原业务 SDK / 上下文 | 不适用 |  | 小象新增签约/会员卡/支付消费点，需真实 DFP、位置、平台与业务上下文；不能靠静态模板判通过。 | xiaoxiang-T02-R002, xiaoxiang-T03-R001, xiaoxiang-T08-R002, xiaoxiang-T13-R003 |
| consume.withOrderMemberCardSignAndPay | 业务消费链 | 原业务 SDK / 上下文 | 不适用 |  | 小象新增签约/会员卡/支付消费点，需真实 DFP、位置、平台与业务上下文；不能靠静态模板判通过。 | xiaoxiang-T02-R002, xiaoxiang-T03-R001, xiaoxiang-T08-R002, xiaoxiang-T13-R003 |
| consume.buyScene | 业务消费链 | 原业务 SDK / 上下文 | 不适用 |  | 小象新增签约/会员卡/支付消费点，需真实 DFP、位置、平台与业务上下文；不能靠静态模板判通过。 | xiaoxiang-T02-R004, xiaoxiang-T05-R003, xiaoxiang-T08-R001 |
| consume.poiId | 业务消费链 | 原业务 SDK / 上下文 | 不适用 |  | 小象新增签约/会员卡/支付消费点，需真实 DFP、位置、平台与业务上下文；不能靠静态模板判通过。 | xiaoxiang-T05-R003, xiaoxiang-T08-R001 |
| consume.cardId | 业务消费链 | 原业务 SDK / 上下文 | 不适用 |  | 小象新增签约/会员卡/支付消费点，需真实 DFP、位置、平台与业务上下文；不能靠静态模板判通过。 | xiaoxiang-T05-R003, xiaoxiang-T08-R001 |
| telemetry.JDReport | 业务 SDK 与风控 | 原业务 SDK / 上下文 | 不适用 |  | 原 SDK 埋点、采样和周期策略；mock 原生报告只保留本地。 | jd-T06-R009 |
| telemetry.cokeSwith__ | 业务 SDK 与风控 | 原业务 SDK / 上下文 | 不适用 |  | 原 SDK 埋点、采样和周期策略；mock 原生报告只保留本地。 | jd-T06-R010 |
| telemetry.guardSample | 业务 SDK 与风控 | 原业务 SDK / 上下文 | 不适用 |  | 原 SDK 埋点、采样和周期策略；mock 原生报告只保留本地。 | xiaoxiang-P110 |
| telemetry.rfp_is_empty | 业务 SDK 与风控 | 原业务 SDK / 上下文 | 不适用 |  | 原 SDK 埋点、采样和周期策略；mock 原生报告只保留本地。 | pdd-T05-R010 |
| telemetry._pack | 业务 SDK 与风控 | 原业务 SDK / 上下文 | 不适用 |  | 原 SDK 埋点、采样和周期策略；mock 原生报告只保留本地。 | pdd-T05-R010 |
| telemetry.reportKeyValue | 业务 SDK 与风控 | 原业务 SDK / 上下文 | 不适用 |  | 原 SDK 埋点、采样和周期策略；mock 原生报告只保留本地。 | 配置扩展：报告未逐字列出 |
| telemetry.wxPaySdkInfo | 业务 SDK 与风控 | 原业务 SDK / 上下文 | 不适用 |  | 原 SDK 埋点、采样和周期策略；mock 原生报告只保留本地。 | xiaoxiang-T03-R005, xiaoxiang-P114 |
| telemetry.h5Fingerprint | 业务 SDK 与风控 | 原业务 SDK / 上下文 | 不适用 |  | 原 SDK 埋点、采样和周期策略；mock 原生报告只保留本地。 | xiaoxiang-P114 |
| telemetry.getFingerPrint | 业务 SDK 与风控 | 原业务 SDK / 上下文 | 不适用 |  | 原 SDK 埋点、采样和周期策略；mock 原生报告只保留本地。 | meituan-T02-R001, meituan-P052, xiaoxiang-T05-R001, xiaoxiang-T11-R001 |
| telemetry.guardSample | 业务 SDK 与风控 | 原业务 SDK / 上下文 | 不适用 |  | 原 SDK 埋点、采样和周期策略；mock 原生报告只保留本地。 | xiaoxiang-P110 |
| api.createOffscreenCanvas | wx API | 运行器 / 实际状态 | 不适用 | createOffscreenCanvas | 浏览器实际画布；不承诺微信真机 GPU/WebGL 指纹一致。 | jd-T07-R010, pdd-T09-R024 |
| api.getAppBaseInfo | wx API | 模板映射 | 520 | getAppBaseInfo, systemInfo | 聚合/分组系统接口：含模板值、默认值和运行时派生值；非空不能证明完整。 | jd-T07-R002, meituan-T02-R006, xiaoxiang-T10-R001 |
| api.getBatteryInfo | wx API | 模板映射 | 519 | getBatteryInfo, systemInfo.batteryLevel, systemInfo.isCharging, systemInfo.battery | 支持模板或嵌套 battery；无数据默认 100/true，不算实采。 | pdd-T09-R007, meituan-T02-R007 |
| api.getClipboardData | wx API | 运行器 / 实际状态 | 不适用 | getClipboardData | 设备隔离存储、Cookie 和虚拟剪贴板；由业务运行产生，不是模板字段。 | pdd-T09-R014 |
| api.getConnectedWifi | wx API | 条件配置 | 0 | getConnectedWifi, systemInfo.wifi | 需完整 SSID/BSSID 并先 startWifi；仅 network=wifi 不算 Wi-Fi 详情有值。 | jd-T07-R004, meituan-T02-R007 |
| api.getDeviceInfo | wx API | 模板映射 | 520 | getDeviceInfo, systemInfo | 聚合/分组系统接口：含模板值、默认值和运行时派生值；非空不能证明完整。 | jd-T07-R002, pdd-T09-R004, meituan-T02-R006, xiaoxiang-T10-R001 |
| api.getLocalIPAddress | wx API | 条件配置 | 0 | getLocalIPAddress, systemInfo.localIPAddress, systemInfo.localip | 支持显式模板配置或设备持久化随机 LAN；不是代理出口 IP。 | pdd-T09-R010, meituan-T02-R007 |
| api.getLocation | wx API | 条件配置 | 0 | getLocation, systemInfo.location, systemInfo.locations | 可配置坐标；设备可启用代理出口城市估算，精度 50km；模板覆盖数不包含设备派生配置。 | jd-T07-R005, pdd-T09-R016, xiaoxiang-T10-R005 |
| api.getNetworkType | wx API | 模板映射 | 520 | getNetworkType, network, systemInfo.network, systemInfo.networkType | 独立网络列优先；离线状态与实际代理绑定覆盖相应模板值。 | jd-T07-R004, pdd-T09-R008, meituan-T02-R007, xiaoxiang-T10-R003 |
| api.getRendererUserAgent | wx API | 模板映射 | 520 | getRendererUserAgent, userAgent | 用于 wx Renderer UA、逻辑层 UA 和业务 HTTP UA；不等于浏览器底层指纹伪装。 | jd-T07-R003, pdd-T09-R006, meituan-T02-R006 |
| api.getRiskControlFingerprint | wx API | 原生能力不可用 | 不适用 | getRiskControlFingerprint | 微信原生风险凭据/生物认证不可用；不生成替代凭据，支持能力列表可为空。 | pdd-T08-R004, meituan-T02-R003, meituan-P052, xiaoxiang-T12-R003 |
| api.getScreenBrightness | wx API | 模板映射 | 0 | getScreenBrightness, systemInfo.brightness, systemInfo.screenBrightness | 模板初始值，设备独立保存修改；无数据默认 0.8。 | jd-T07-R009, pdd-T09-R021, xiaoxiang-T10-R007, xiaoxiang-P110 |
| api.getScreenRecordingState | wx API | 固定模拟 | 不适用 | getScreenRecordingState | 统一 off；固定模拟策略，不由模板覆盖，不代表真实录屏检测。 | pdd-T09-R013, xiaoxiang-P110 |
| api.getStorageInfoSync | wx API | 运行器 / 实际状态 | 不适用 | getStorageInfoSync | 设备隔离存储、Cookie 和虚拟剪贴板；由业务运行产生，不是模板字段。 | jd-T07-R006, pdd-T09-R019 |
| api.getStorageSync | wx API | 运行器 / 实际状态 | 不适用 | getStorageSync | 设备隔离存储、Cookie 和虚拟剪贴板；由业务运行产生，不是模板字段。 | jd-T07-R006, pdd-T09-R017, xiaoxiang-T10-R006 |
| api.getSystemInfo | wx API | 模板映射 | 520 | getSystemInfo, systemInfo | 聚合/分组系统接口：含模板值、默认值和运行时派生值；非空不能证明完整。 | jd-T07-R001, pdd-T09-R003, meituan-T02-R006, xiaoxiang-T10-R001 |
| api.getSystemInfoAsync | wx API | 模板映射 | 520 | getSystemInfoAsync, systemInfo | 聚合/分组系统接口：含模板值、默认值和运行时派生值；非空不能证明完整。 | jd-T07-R001, pdd-T09-R002 |
| api.getSystemInfoSync | wx API | 模板映射 | 520 | getSystemInfoSync, systemInfo | 聚合/分组系统接口：含模板值、默认值和运行时派生值；非空不能证明完整。 | jd-T07-R001, pdd-T09-R001, xiaoxiang-T10-R001 |
| api.getUserProfile | wx API | 真实身份依赖 | 不适用 | getUserProfile | 真实 code API/身份和业务会话来源；code API 已配置不等于账号、会话、用户资料或金融身份全部有效。 | jd-T07-R008, pdd-T09-R020 |
| api.getWindowInfo | wx API | 模板映射 | 520 | getWindowInfo, systemInfo | 聚合/分组系统接口：含模板值、默认值和运行时派生值；非空不能证明完整。 | jd-T07-R002, pdd-T09-R005, meituan-T02-R006, xiaoxiang-T10-R001 |
| api.onAccelerometerChange | wx API | 实际事件依赖 | 不适用 | onAccelerometerChange | 浏览器事件桥和单位转换；无实际样本明确失败，不能用静态模板替代。 | xiaoxiang-T10-R002 |
| api.onMemoryWarning | wx API | 实际事件依赖 | 不适用 | onMemoryWarning | 来自业务采集器及真实浏览器交互/生命周期；空数组、注册成功与默认 0 不能算有效采样。 | jd-T07-R009, pdd-T09-R023 |
| api.onNetworkStatusChange | wx API | 实际事件依赖 | 不适用 | onNetworkStatusChange | 真实浏览器 online/offline/change 事件；不是模板的静态网络值。 | jd-T07-R004, pdd-T09-R009, xiaoxiang-T10-R003 |
| api.onScreenRecordingStateChanged | wx API | 实际事件依赖 | 不适用 | onScreenRecordingStateChanged | 监听注册不等于真实截图/录屏事件发生；不伪造事件。 | pdd-T05-R006, pdd-T09-R012, meituan-T02-R008, xiaoxiang-T10-R004 |
| api.onUserCaptureScreen | wx API | 实际事件依赖 | 不适用 | onUserCaptureScreen | 监听注册不等于真实截图/录屏事件发生；不伪造事件。 | pdd-T05-R006, pdd-T09-R011, meituan-T02-R008, xiaoxiang-T10-R004, xiaoxiang-P110 |
| api.setClipboardData | wx API | 运行器 / 实际状态 | 不适用 | setClipboardData | 设备隔离存储、Cookie 和虚拟剪贴板；由业务运行产生，不是模板字段。 | jd-T07-R007, pdd-T09-R015, meituan-T02-R009 |
| api.setKeepScreenOn | wx API | 条件配置 | 不适用 | setKeepScreenOn | 使用浏览器 Wake Lock；不支持或无权限明确失败。 | pdd-T09-R022 |
| api.setStorageSync | wx API | 运行器 / 实际状态 | 不适用 | setStorageSync | 设备隔离存储、Cookie 和虚拟剪贴板；由业务运行产生，不是模板字段。 | jd-T07-R006, pdd-T09-R018, xiaoxiang-T10-R006 |
| api.startAccelerometer | wx API | 实际事件依赖 | 不适用 | startAccelerometer | 浏览器事件桥和单位转换；无实际样本明确失败，不能用静态模板替代。 | xiaoxiang-T10-R002 |
| jd.login-modules | 身份与会话 | 真实身份依赖 | 不适用 |  | 京东真实登录及灰度链，模板不生成身份。 | jd-T01-R004, jd-T03-R002, jd-T06-R002, jd-T06-R003, jd-T08-R003 |
| pdd.modules | 业务 SDK 与风控 | 原业务 SDK / 上下文 | 不适用 |  | 原 SDK 采集/请求/登录/事件模块；记录模块证据，不当作独立设备属性。 | pdd-T07-R004, pdd-T07-R005, pdd-T07-R007 |
| plugin-scope | 业务 SDK 与风控 | 原业务 SDK / 上下文 | 不适用 |  | 插件声明和未集成声明是审计范围信息，不据关键词出现宣称原生能力已实现。 | meituan-T07-R003, xiaoxiang-T12-R001 |

## 拼多多 46 项：逐槽来源与支持边界

| # | 字段 | 序列化条件 | 来源模式 | 模板有值 / 520 | 边界 | 原文 ID |
| ---: | --- | --- | --- | --- | --- | --- |
| 1 | sys | 固定序列化槽位 | 模板映射 | 520 | 聚合多个模板字段和运行时派生值，不按一个非空对象判定完整。 | pdd-T06-R001 |
| 2 | batteryInfo | 固定序列化槽位 | 模板映射 | 519 | 支持模板或嵌套 battery；无数据默认 100/true，不算实采。 | pdd-T06-R002 |
| 3 | networkType | 固定序列化槽位 | 模板映射 | 520 | 独立网络列优先；离线状态与实际代理绑定覆盖相应模板值。 | pdd-T06-R003 |
| 4 | jsCode | 固定序列化槽位 | 真实身份依赖 | 不适用 | 真实 code API/身份和业务会话来源；code API 已配置不等于账号、会话、用户资料或金融身份全部有效。 | pdd-T06-R004 |
| 5 | FKGJ | 固定序列化槽位 | 原业务 SDK / 上下文 | 不适用 | 原业务完整性/WMPF 检查结果；空对象和空列表不代表有效或检测通过。 | pdd-T06-R005 |
| 6 | cookie | 固定序列化槽位 | 运行器 / 实际状态 | 不适用 | 设备隔离存储、Cookie 和虚拟剪贴板；由业务运行产生，不是模板字段。 | pdd-T06-R006 |
| 7 | reportVersion | 固定序列化槽位 | 原业务 SDK / 上下文 | 不适用 | 原程序常量、时钟、页面栈及启动上下文；模板不覆盖，不伪造分享票据。 | pdd-T06-R007 |
| 8 | uid | 固定序列化槽位 | 真实身份依赖 | 不适用 | 真实 code API/身份和业务会话来源；code API 已配置不等于账号、会话、用户资料或金融身份全部有效。 | pdd-T06-R008 |
| 9 | reportTimestamp | 固定序列化槽位 | 原业务 SDK / 上下文 | 不适用 | 原程序常量、时钟、页面栈及启动上下文；模板不覆盖，不伪造分享票据。 | pdd-T06-R009 |
| 10 | scene | 固定序列化槽位 | 原业务 SDK / 上下文 | 不适用 | 原程序常量、时钟、页面栈及启动上下文；模板不覆盖，不伪造分享票据。 | pdd-T06-R010 |
| 11 | shareTicket | 固定序列化槽位 | 真实身份依赖 | 不适用 | 真实 code API/身份和业务会话来源；code API 已配置不等于账号、会话、用户资料或金融身份全部有效。 | pdd-T06-R011 |
| 12 | app | 固定序列化槽位 | 原业务 SDK / 上下文 | 不适用 | 原程序常量、时钟、页面栈及启动上下文；模板不覆盖，不伪造分享票据。 | pdd-T06-R012 |
| 13 | appVersion | 固定序列化槽位 | 原业务 SDK / 上下文 | 不适用 | 原程序常量、时钟、页面栈及启动上下文；模板不覆盖，不伪造分享票据。 | pdd-T06-R013 |
| 14 | loginFlag | 固定序列化槽位 | 真实身份依赖 | 不适用 | 真实 code API/身份和业务会话来源；code API 已配置不等于账号、会话、用户资料或金融身份全部有效。 | pdd-T06-R014 |
| 15 | apiLoginFlag | 固定序列化槽位 | 真实身份依赖 | 不适用 | 真实 code API/身份和业务会话来源；code API 已配置不等于账号、会话、用户资料或金融身份全部有效。 | pdd-T06-R015 |
| 16 | accelerometerData | 固定序列化槽位 | 实际事件依赖 | 不适用 | 浏览器事件桥和单位转换；无实际样本明确失败，不能用静态模板替代。 | pdd-T06-R016 |
| 17 | deviceMotionData | 固定序列化槽位 | 实际事件依赖 | 不适用 | 浏览器事件桥和单位转换；无实际样本明确失败，不能用静态模板替代。 | pdd-T06-R017 |
| 18 | gyroscopeData | 固定序列化槽位 | 实际事件依赖 | 不适用 | 浏览器事件桥和单位转换；无实际样本明确失败，不能用静态模板替代。 | pdd-T06-R018 |
| 19 | location | 固定序列化槽位 | 条件配置 | 0 | 可配置坐标；设备可启用代理出口城市估算，精度 50km；模板覆盖数不包含设备派生配置。 | pdd-T06-R019 |
| 20 | pages | 固定序列化槽位 | 原业务 SDK / 上下文 | 不适用 | 原程序常量、时钟、页面栈及启动上下文；模板不覆盖，不伪造分享票据。 | pdd-T06-R020 |
| 21 | hooks | 固定序列化槽位 | 原业务 SDK / 上下文 | 不适用 | 原业务完整性/WMPF 检查结果；空对象和空列表不代表有效或检测通过。 | pdd-T06-R021 |
| 22 | move | 固定序列化槽位 | 实际事件依赖 | 不适用 | 来自业务采集器及真实浏览器交互/生命周期；空数组、注册成功与默认 0 不能算有效采样。 | pdd-T06-R022 |
| 23 | deviceInfo | 固定序列化槽位 | 模板映射 | 520 | 聚合多个模板字段和运行时派生值，不按一个非空对象判定完整。 | pdd-T06-R023 |
| 24 | localip | 固定序列化槽位 | 条件配置 | 0 | 支持显式模板配置或设备持久化随机 LAN；不是代理出口 IP。 | pdd-T06-R024 |
| 25 | brightness | 固定序列化槽位 | 模板映射 | 0 | 模板初始值，设备独立保存修改；无数据默认 0.8。 | pdd-T06-R025 |
| 26 | modelMove | 固定序列化槽位 | 实际事件依赖 | 不适用 | 来自业务采集器及真实浏览器交互/生命周期；空数组、注册成功与默认 0 不能算有效采样。 | pdd-T06-R026 |
| 27 | enterOptions | 固定序列化槽位 | 原业务 SDK / 上下文 | 不适用 | 原程序常量、时钟、页面栈及启动上下文；模板不覆盖，不伪造分享票据。 | pdd-T06-R027 |
| 28 | serialNum | 固定序列化槽位 | 原业务 SDK / 上下文 | 不适用 | 原业务完整性/WMPF 检查结果；空对象和空列表不代表有效或检测通过。 | pdd-T06-R028 |
| 29 | keysWmpf | 固定序列化槽位 | 原业务 SDK / 上下文 | 不适用 | 原业务完整性/WMPF 检查结果；空对象和空列表不代表有效或检测通过。 | pdd-T06-R029 |
| 30 | sCapture | 固定序列化槽位 | 实际事件依赖 | 不适用 | 监听注册不等于真实截图/录屏事件发生；不伪造事件。 | pdd-T06-R030 |
| 31 | sRecord | 固定序列化槽位 | 固定模拟 | 不适用 | 统一 off；固定模拟策略，不由模板覆盖，不代表真实录屏检测。 | pdd-T06-R031 |
| 32 | qUrl | 固定序列化槽位 | 原业务 SDK / 上下文 | 不适用 | 原程序常量、时钟、页面栈及启动上下文；模板不覆盖，不伪造分享票据。 | pdd-T06-R032 |
| 33 | wxenv | 固定序列化槽位 | 原业务 SDK / 上下文 | 不适用 | 原程序常量、时钟、页面栈及启动上下文；模板不覆盖，不伪造分享票据。 | pdd-T06-R033 |
| 34 | inputEvents | 固定序列化槽位 | 实际事件依赖 | 不适用 | 来自业务采集器及真实浏览器交互/生命周期；空数组、注册成功与默认 0 不能算有效采样。 | pdd-T06-R034 |
| 35 | ogid | 固定序列化槽位 | 真实身份依赖 | 不适用 | 真实 code API/身份和业务会话来源；code API 已配置不等于账号、会话、用户资料或金融身份全部有效。 | pdd-T06-R035 |
| 36 | cpsSequence | 固定序列化槽位 | 实际事件依赖 | 不适用 | 浏览器事件桥和单位转换；无实际样本明确失败，不能用静态模板替代。 | pdd-T06-R036 |
| 37 | grsSequence | 固定序列化槽位 | 实际事件依赖 | 不适用 | 浏览器事件桥和单位转换；无实际样本明确失败，不能用静态模板替代。 | pdd-T06-R037 |
| 38 | hookFuncs | 固定序列化槽位 | 原业务 SDK / 上下文 | 不适用 | 原业务完整性/WMPF 检查结果；空对象和空列表不代表有效或检测通过。 | pdd-T06-R038 |
| 39 | rendererUserAgent | 固定序列化槽位 | 模板映射 | 520 | 用于 wx Renderer UA、逻辑层 UA 和业务 HTTP UA；不等于浏览器底层指纹伪装。 | pdd-T06-R039 |
| 40 | record | 有 record 时追加 | 实际事件依赖 | 不适用 | 监听注册不等于真实截图/录屏事件发生；不伪造事件。 | pdd-T06-R040 |
| 41 | appLifeCL | 生命周期列表非空时追加 | 实际事件依赖 | 不适用 | 来自业务采集器及真实浏览器交互/生命周期；空数组、注册成功与默认 0 不能算有效采样。 | pdd-T06-R041 |
| 42 | kbHeight | 非 undefined 时追加 | 实际事件依赖 | 不适用 | 来自业务采集器及真实浏览器交互/生命周期；空数组、注册成功与默认 0 不能算有效采样。 | pdd-T06-R042 |
| 43 | mmWar | 非 undefined 时追加 | 实际事件依赖 | 不适用 | 来自业务采集器及真实浏览器交互/生命周期；空数组、注册成功与默认 0 不能算有效采样。 | pdd-T06-R043 |
| 44 | sLink | 非 undefined 时追加 | 原业务 SDK / 上下文 | 不适用 | 原程序常量、时钟、页面栈及启动上下文；模板不覆盖，不伪造分享票据。 | pdd-T06-R044 |
| 45 | isOpenAccessibility | 非 undefined 时追加 | 条件配置 | 0 | 配置布尔状态可返回；没有配置明确失败。 | pdd-T06-R045 |
| 46 | wxSessionState | 非 undefined 时追加 | 真实身份依赖 | 不适用 | 真实 code API/身份和业务会话来源；code API 已配置不等于账号、会话、用户资料或金融身份全部有效。 | pdd-T06-R046 |

## 四个业务需要分别看的链路

- 京东：系统/窗口/UA/网络/Wi-Fi/定位/亮度、存储/剪贴板、用户资料/无障碍、画布、触控/内存/罗盘；h5st、params-sign、finger-report、eid/rfp、Jcap、UAP、JDReport 与开关都属于独立链路。插件盲区不转换成模板支持。
- 拼多多：46 槽外另有 3ak 与 _stm 校时、pfb 编码/两秒周期/即时上报、rfp 与 anti_content/anti-content 注入、risk_request、完整性/WMPF、输入 CRC32、监听与传感器、风险路由及 verify_auth_token/verifyAuthToken 往返。报告里零命中或未集成的第三方 SDK 同样保留原文，不能据此宣称实际在用。
- 美团：jsguard getFingerPrint、DFP 2.5.0/getFingerSensor/hasSystemProxy、微信官方 getRiskControlFingerprint、Yoda/captcha、Soter、行为与硬件，以及 weappsilentlogin/riskcheck/mtgsig/openIdToken/x-auth-token/40101。模板无法生成官方凭据或金融身份。
- 小象：正文中的 DFP w1.6/jsguard 1.2.2、dfp_finger/getFinger/getFingerExt/getSiua、batteryinfo/storageinfo/systeminfo/wifiList、代理/局域网/亮度/录屏/触摸/guardSample、wxFingerprintToken/wxMtgsigToken/wxPaySdkInfo；两处新增消费为 contract/deductSign 的 nb_fingerprint 与 purchase-process 的 fingerprint+longitude+latitude+signPlatform。原生代扣支付及身份/门店/卡上下文不由模板替代。

## Dashboard 设计与操作

入口：左侧新增“指纹覆盖”（/#coverage），不改变设备默认入口。顶部显示来源记录、46 槽完整性、模板选择范围及字段路径统计；下方保留四份来源链接、哈希与原文展开。

四个视图：

1. 指纹与 API 清单：来源类别、模式、模板有值数、实现边界、逐条引用详情。
2. 当前模板字段：全部路径、出现/非空数、实际映射或运行时覆盖规则；来源元数据和别名单独标记。
3. 拼多多 46 槽：固定/条件序列化、提供端、配置数和不能由模板解决的依赖。
4. 全部原文追溯：541 表格行与 338 正文片段，含不作为独立指纹属性的文件/版本/编译/范围说明。

支持选择模板、业务、来源类别及关键词/原文 ID 搜索，导出完整 JSON。统计来自当前数据库，不在浏览器执行目标业务，不暴露模板敏感字段值。API 为登录保护的 GET /api/platform/v1/fingerprint-coverage?templateId=...，并列入工具目录。

“业务验收”不推算通过率：本次交付是全量文档索引、静态来源映射与模板现状盘点。真实 SDK、编码报文、采集有效性和业务接口接受仍须对应业务证据；历史业务结果位于 [此前完整业务检查](../full-diff-business-2026-12-11/README.md)，其中 code API 未配置、录屏随机等历史条件不代表当前配置。

## 验证与部署

3 个测试文件共 30 项通过、0 跳过，覆盖清单完整性、0/false 及 Wi-Fi 配置判断、鉴权、真实浏览器筛选和原有平台 UI/隔离恢复。部署后 HTTP 200，导出 879 条原文记录，单模板筛选、46 槽、sRecord 固定 off、小象签约来源定位均实际检查，页面错误为空。

[回归摘要](regression.json) · [部署复验](deployed.json) · [覆盖页截图](dashboard.png) · [模板字段页](template-fields.png)。部署前备份：`/root/wxa/platform-data/backups/fingerprint-coverage-2026-12-11T13-31-42-432Z`。
