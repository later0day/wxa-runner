# 真实设备代理与指纹验收（2026-12-10）

后续四个对应应用各建一台设备的原 SDK 采集链实测，见 [四应用专项报告](./APP_FINGERPRINT_CHAINS.md)；本文为此前 6 台设备的记录。

基线提交 `7d1086e`；wxa-runner 0.11.0，实际基础库 3.18.2。四份 HTML 报告与原业务 SDK 的来源、哈希及 API 清单见 [来源记录](./wx-api-audit-2026-12-10/sources.json)、[显式 API 清单](./wx-api-audit-2026-12-10/report-api-inventory.json)、[PDD 序列化字段](./wx-api-audit-2026-12-10/pdd-fields.json)。这次使用真实生产平台设备，不修改原应用源码、原用户设备或指纹快照。

## 结论与范围

- 用户提供的 10 条 SOCKS5 已全部录入，密码加密保存于服务端，不下发浏览器、不写入 Git。首次检查 10/10 成功；期间出现整批 ECONNREFUSED 后恢复，以及 SOCKS5 TTLExpired/超时。用户确认属于长效代理偶发故障，未判定账号到期，未自动直连或切换代理。
- 已创建 6 台独立设备，随机选择 6 个不同模板、6 条不同代理；京东 2、拼多多 2、美团 1、小象 1。全部是原 CSV 的 iOS 模板（519 个唯一模板没有 Android 数据），创建后默认停止，验收后均停止。
- 6 台设备真实 SDK 的 245 个来源字段实例核对，映射差异 **0**；全量 519 模板的 **44 种 system_info 键、21,535 次来源处理，21,532 次映射匹配、3 次 errMsg 协议元数据，差异 0**。全量部分是源映射回放，不能称为 519 次浏览器 E2E。
- 逻辑层 navigator、渲染层 navigator、getRendererUserAgent 均为对应模板 UA（6/6）；wx.request 经绑定代理回显 HTTP 200（6/6），UA 与 appid/固定版本 Referer 均相符。最新整轮渲染层回显 5/6，另一台超时；更早一轮 6/6。成功与失败保留各自时间，不能把某轮成功当作永不失败。
- 相关回归 **179/179，12 个文件，0 跳过**；core JavaScript/DTS 构建成功，变更代码与新增脚本 lint 无警告。根目录 tsc 仍有 24 个既有诊断，见 [类型检查](./live-fingerprint-audit-2026-12-10/typecheck.txt)，不声明全仓类型检查通过。
- **不能宣布四个业务完整可用，或 pfb 46 项均获服务器认可。** 模板映射、原生能力、身份、业务采集器报文及服务端校验是不同结果。下面保留全部不可用与未实测项。

## 设备

打开 [设备管理](http://localhost:58075/#devices)，搜索“指纹验收”。每台设备固定版本；账号 wxid 留空，未注入假身份。以下为审计创建的设备，原有 4 台设备未重配。

| 应用/版本 | 设备与模板 | 设备 ID | 绑定代理入口（无凭据） | SDK 可调用耗时 |
| --- | --- | --- | --- | --- |
| 京东 / 900 | iPhone 11 Pro Max<iPhone12,5> | [54775505-04f6-4e32-8f7e-904eb189120c](http://localhost:58075/?device=54775505-04f6-4e32-8f7e-904eb189120c) | socks5://116.62.142.87:33001 | 1307 ms |
| 京东 / 900 | iPhone 14 Pro Max<iPhone15,3> | [856b6aeb-2bbb-48bc-9e0f-ee369995271a](http://localhost:58075/?device=856b6aeb-2bbb-48bc-9e0f-ee369995271a) | socks5://116.62.142.87:29768 | 1355 ms |
| 拼多多 / 1878 | iPhone 12<iPhone13,2> | [a806a53c-5e25-46fa-adb7-c6d5a863305e](http://localhost:58075/?device=a806a53c-5e25-46fa-adb7-c6d5a863305e) | socks5://116.62.142.87:32905 | 1252 ms |
| 拼多多 / 1878 | iPhone 14 Pro<iPhone15,2> | [4f685861-11bb-45b8-af0b-407a3f49e28e](http://localhost:58075/?device=4f685861-11bb-45b8-af0b-407a3f49e28e) | socks5://116.62.142.87:24440 | 1231 ms |
| 美团 / 1599 | iPhone 15<iPhone15,4> | [f8d2dc50-c0f9-4437-a31f-55744d08b81f](http://localhost:58075/?device=f8d2dc50-c0f9-4437-a31f-55744d08b81f) | socks5://116.62.142.87:27805 | 1862 ms |
| 小象 / 704 | iPhone 13<iPhone14,5> | [f54a62bf-7a57-4471-8750-c567d8630df8](http://localhost:58075/?device=f54a62bf-7a57-4471-8750-c567d8630df8) | socks5://39.99.241.78:23497 | 1307 ms |

耗时是 start 请求至 SDK 可调用（热服务、本机、未限速），不是业务首页完成或冷/热/限速性能验收。运行器 ready 6/6，业务错误仍独立保留。原 CSV 的 network 列有空值/字符串 null，6 个选中模板中 4 个保留 unknown；不能从 UA 的 NetType 字符串猜测真实网络、擅自修成 WIFI/4G。

## 修复内容

1. 代理检查 IP 解析同时支持 JSON `ip`、`origin`、JSON 字符串、纯 IPv4/IPv6；拒绝 HTML、伪 IP 和多地址链。原检查目标 ipify 在该批出口被拒绝，而同代理可访问京东/httpbin；检查目标改为可回显出口的 `https://httpbin.org/ip`。这是检查目标配置与响应解析修复，不是业务流量故障时换路。
2. 官方开发工具基础库会改写 platform/enableDebug，并在旧 getSystemInfo 聚合时丢弃部分字段。适配层保留 SDK 调用，合并同一套已验证、按契约规范化的原生来源；device/app/systemSetting 与旧聚合一致。enableDebug 按设备状态读取，setEnableDebug 更新该状态。
3. 真实业务发现 `fs_rename` 原来返回默认成功。新增 rename/renameSync（含 fs_ 别名）与后端原子移动，覆盖文件替换、目录子树、非法路径/父目录/类型冲突、隔离与 SDK 同异步读取回归。修复后已重新部署；旧业务采样中的 fs_rename 错误仍保留为修复前证据。

## 全量字段与真实 SDK 核对

[coverage.json](./live-fingerprint-audit-2026-12-10/coverage.json) 包含 44 键的逐键次数、6 台设备逐字段 source/expected/actual/policy、API outcome、业务实际原生调用计数。业务调用计数与探针调用分开，不等于所有公共 wx 函数的完整调用图，也不等于业务未触达分支被执行。

- SDKVersion 始终为真实 3.18.2，CSV 旧值保留为来源；窗口、安全区、状态栏由设备外壳规则重算，非强制复制旧截屏几何。
- memory_size、network 独立列优先；授权旧布尔值/新枚举按契约转换；实际绑定代理使 hasSystemProxy=true。
- 两个数据面：模板 UA 用于业务请求及逻辑/渲染公开 API，平台控制面不冒用设备代理；无任何浏览器引擎/GPU 原生伪装承诺。
- 6/6 设备亮度修改读取恢复、虚拟剪贴板读写恢复、隔离测试 storage 键读写/删除、红色画布像素均通过；原指纹快照前后哈希不变。
- 6/6 实际浏览器 offline/online 事件与监听注销已观察，6/6 Screen Wake Lock 获取/释放成功；不把模板值当作真实传感器样本。
- CSV 全量预检：2,252 行、519 唯一、1,733 重复、0 解析错误；本次补做的源映射检查不是重复宣称全部业务 UI 已通过。

## 全部显式 wx API 的实现边界

以下 29 项覆盖四报告显式名称，传感器/Soter 家族另扩展验证。表中受控事件、配置值支持及历史隔离/恢复回归均指代码能力；真实这 6 个 CSV 模板的缺字段和原生能力结果见下表后的说明。

表中“验证”限定为对应能力，不代表整个业务已通过。报告里的传感器/Soter 家族还包含未逐字点名的方法，已扩展至陀螺仪、罗盘、设备运动、启动/停止与 Soter 查询/认证。

| API | 状态 | 证据/边界 |
| --- | --- | --- |
| createOffscreenCanvas | 浏览器画布 + 像素验证 | 2D 红色像素 [255,0,0,255]；不据此保证微信真机 GPU/WebGL 指纹一致。 |
| getAppBaseInfo | 配置映射 + SDK 验证 | 实际基础库、平台、权限类型和虚拟设备几何；窗口/安全区按外壳规则重算。 |
| getBatteryInfo | 配置/状态 + SDK 验证 | 统一设备状态；网络上下线、代理实际绑定、亮度保存恢复及 UA 已验证。 |
| getClipboardData | 设备虚拟剪贴板 + SDK 验证 | 设备隔离、服务端保存/重开恢复；不会读取或改写管理员 OS 剪贴板。 |
| getConnectedWifi | 条件支持 + SDK 验证 | 配置 SSID/BSSID，startWifi→getConnectedWifi→stopWifi；未初始化返回 12000，缺来源明确失败。 |
| getDeviceInfo | 配置映射 + SDK 验证 | 实际基础库、平台、权限类型和虚拟设备几何；窗口/安全区按外壳规则重算。 |
| getLocalIPAddress | 条件支持 + SDK 验证 | 使用明确配置的设备数据；缺失/坐标系不匹配明确失败。 |
| getLocation | 条件支持 + SDK 验证 | 使用明确配置的设备数据；缺失/坐标系不匹配明确失败。 |
| getNetworkType | 配置/状态 + SDK 验证 | 统一设备状态；网络上下线、代理实际绑定、亮度保存恢复及 UA 已验证。 |
| getRendererUserAgent | 配置/状态 + SDK 验证 | 统一设备状态；网络上下线、代理实际绑定、亮度保存恢复及 UA 已验证。 |
| getRiskControlFingerprint | 原生能力不可用，失败已验证 | 不返回空 success，不生成官方凭据或虚假状态。 |
| getScreenBrightness | 配置/状态 + SDK 验证 | 统一设备状态；网络上下线、代理实际绑定、亮度保存恢复及 UA 已验证。 |
| getScreenRecordingState | 原生能力不可用，失败已验证 | 不返回空 success，不生成官方凭据或虚假状态。 |
| getStorageInfoSync | 既有支持 + 本轮回归 | 独立设备命名空间；持久化、跨上下文、服务重启/崩溃恢复测试。 |
| getStorageSync | 既有支持 + 本轮回归 | 独立设备命名空间；持久化、跨上下文、服务重启/崩溃恢复测试。 |
| getSystemInfo | 配置映射 + SDK 验证 | 实际基础库、平台、权限类型和虚拟设备几何；窗口/安全区按外壳规则重算。 |
| getSystemInfoAsync | 配置映射 + SDK 验证 | 实际基础库、平台、权限类型和虚拟设备几何；窗口/安全区按外壳规则重算。 |
| getSystemInfoSync | 配置映射 + SDK 验证 | 实际基础库、平台、权限类型和虚拟设备几何；窗口/安全区按外壳规则重算。 |
| getUserProfile | 依赖外部身份，明确失败 | 发布包不再返回假用户；source fixture/mock 模式仍允许测试 mock。 |
| getWindowInfo | 配置映射 + SDK 验证 | 实际基础库、平台、权限类型和虚拟设备几何；窗口/安全区按外壳规则重算。 |
| onAccelerometerChange | 条件支持 + 受控 SDK 事件验证 | 有浏览器传感器来源才成功；无数据 750ms fail，停止后无事件，非物理手机验收。 |
| onMemoryWarning | 缺原生事件源 | 允许 SDK 监听注册，但不声称能获知 OS 截图、录屏或微信原生内存告警。 |
| onNetworkStatusChange | 事件已验证 | 实际浏览器 offline/online 和 off() 注销。 |
| onScreenRecordingStateChanged | 缺原生事件源 | 允许 SDK 监听注册，但不声称能获知 OS 截图、录屏或微信原生内存告警。 |
| onUserCaptureScreen | 缺原生事件源 | 允许 SDK 监听注册，但不声称能获知 OS 截图、录屏或微信原生内存告警。 |
| setClipboardData | 设备虚拟剪贴板 + SDK 验证 | 设备隔离、服务端保存/重开恢复；不会读取或改写管理员 OS 剪贴板。 |
| setKeepScreenOn | 条件支持 + 成功/失败路径验证 | 使用浏览器 Screen Wake Lock；缺能力明确 fail，停止/隐藏释放。 |
| setStorageSync | 既有支持 + 本轮回归 | 独立设备命名空间；持久化、跨上下文、服务重启/崩溃恢复测试。 |
| startAccelerometer | 条件支持 + 受控 SDK 事件验证 | 有浏览器传感器来源才成功；无数据 750ms fail，停止后无事件，非物理手机验收。 |


本轮每台真实设备实际探测 39 个读取/启动/停止接口，外加亮度/剪贴板/storage/Canvas、请求、Wake Lock 和事件操作；API 成功只算该 API 的观察结果。以下失败保留为失败：

| 本轮真实返回 | 原因与处理 |
| --- | --- |
| startWifi / getConnectedWifi | 原 CSV 无 SSID/BSSID；startWifi 明确失败，随后未初始化查询失败。明确配置后支持已由独立 E2E 验证。 |
| getLocation / getLocalIPAddress / checkIsOpenAccessibility | 原 CSV 不含坐标、局域网 IP、辅助功能状态；明确失败。不能以代理出口冒充局域网 IP，不能猜坐标/默认隐藏辅助功能。 |
| startAccelerometer / startGyroscope / startCompass / startDeviceMotionListening | 当前桌面无物理样本，750ms 后失败；受控事件与单位/节流/停止验证不算真机采样。 |
| getScreenRecordingState / getRiskControlFingerprint / Soter 认证 | 浏览器没有微信原生状态、官方风险凭据或认证能力，明确失败。Soter 支持查询返回空列表只是能力查询通过。 |
| onUserCaptureScreen / onScreenRecordingStateChanged / onMemoryWarning | 可以注册/注销监听，但没有 OS 原生来源，不能算事件采集通过。 |
| getUserProfile / checkSession | 无真实身份；getUserProfile 本次无手势即被 SDK 拦截，checkSession 未建立会话明确失败。发布包无假用户默认成功。 |

## 拼多多 pfb 46 字段逐项结论

以下保持原 SDK 字段顺序及来源结论，本轮对其中模板可映射部分补了 6 台真实设备验证；没有把所有槽位改成静态模板。详细机器清单的 46 个字段与原包序列化器完全一致。

前 39 个是固定序列化槽位，40–46 是条件槽位；不是 46 个静态设备属性。顺序与本地 1878 的原 SDK 序列化器一致。以下只陈述来源和实测范围，不解读为风控通过、不伪造检测结果。

| # | 字段 | 状态 | 证据/边界 |
| --- | --- | --- | --- |
| 1 | sys | 已映射并验证 SDK 返回 | 系统/设备/应用/窗口及权限 API；实际 SDKVersion=3.18.2，几何由虚拟设备与外壳重算。 |
| 2 | batteryInfo | 已映射并验证 SDK 返回 | 模板 batteryLevel/isCharging 或 battery.level/isCharging；默认 100/true 是模拟设备默认值。 |
| 3 | networkType | 已映射并验证 SDK 返回 | 独立网络列优先；保留嵌套 signalStrength/weakNet，平台实际代理绑定覆盖模板 hasSystemProxy。 |
| 4 | jsCode | 业务 SDK 上下文，报文未验收 | 由原 SDK/业务传入或计算，不能凭字段名替换为静态指纹。 |
| 5 | FKGJ | 业务 SDK 上下文，报文未验收 | 保留原 SDK 实现；未猜测其含义、未伪造结果。 |
| 6 | cookie | 隔离/保存恢复已验证，报文未验收 | 同 appid 两设备 Cookie、SDK global/local storage 隔离；不等于原 pfb cookie 内容已被服务器接受。 |
| 7 | reportVersion | 源码确认 | 原 SDK 常量 1.3.1，不由设备模板覆盖。 |
| 8 | uid | 依赖真实账号 | 没有向业务注入假用户身份；统一 code API 尚未配置。 |
| 9 | reportTimestamp | 原 SDK 时钟 | 不是模板字段；本轮未验证服务端时间校验。 |
| 10 | scene | 启动接口已验证，外部场景未验收 | 当前 runner appLaunch 场景为 1001，不伪造来自微信的外部启动身份。 |
| 11 | shareTicket | 依赖微信原生上下文 | 没有真实分享票据，不生成假 ticket。 |
| 12 | app | 业务 SDK 上下文，报文未验收 | 原调用方 app 参数；本地包 appid 已确认，但不能据此认定报文值正确。 |
| 13 | appVersion | 业务 SDK 上下文，报文未验收 | 已确认原包版本 1878；不把包版本核对当作该报文字段通过。 |
| 14 | loginFlag | 依赖真实登录 | 保留业务 SDK 的实际状态；不把未登录改成已登录。 |
| 15 | apiLoginFlag | 依赖真实登录 | 统一 code API 可接入；线上身份流转未验收。 |
| 16 | accelerometerData | 事件桥已验证，实机采样未验收 | DeviceMotion accelerationIncludingGravity 转 g；无样本 750ms 明确失败，受控事件不是实机数据。 |
| 17 | deviceMotionData | 事件桥已验证，实机采样未验收 | DeviceOrientation alpha/beta/gamma；启动/停止及隔离已验证。 |
| 18 | gyroscopeData | 事件桥已验证，实机采样未验收 | rotationRate 角度/秒转弧度/秒；节流、停止和清理已验证。 |
| 19 | location | 配置坐标与失败路径已验证 | 明确配置 latitude/longitude/type；禁止无配置返回北京，也禁止错标 wgs84/gcj02。 |
| 20 | pages | 运行器页面栈，报文未验收 | 保留 getCurrentPages 和导航；未验证 pfb 编码后内容。 |
| 21 | hooks | 保留实际环境检测 | 不伪装检测通过，不把真实 hooks 结果替换为模板。 |
| 22 | move | 输入桥存在，采集器报文未验收 | 实际用户交互数据；未用生成轨迹冒充真实输入。 |
| 23 | deviceInfo | 已映射并验证 SDK 返回 | model/platform/system/brand/memorySize/性能字段；未知性能等级明确为 -1/0。 |
| 24 | localip | 配置值与缺省失败已验证 | localIPAddress 或 localip；不把服务端代理出口地址冒充设备局域网 IP。 |
| 25 | brightness | SDK 与设备保存恢复已验证 | 设备独立亮度 get/set，0 合法；停止重开、跨浏览器上下文恢复。不是物理显示器亮度控制。 |
| 26 | modelMove | 业务 SDK 行为，报文未验收 | 保留原采集器；不是静态指纹字段。 |
| 27 | enterOptions | 启动接口已验证，真实外部上下文未验收 | path/query/scene 来自真实 runner 启动参数。 |
| 28 | serialNum | 原生能力不可用 | WMPF 序列号在普通浏览器中不存在；不生成替代序列号。 |
| 29 | keysWmpf | 原生能力不可用 | 普通浏览器没有 WMPF 原生密钥来源。 |
| 30 | sCapture | 原生事件不可用 | 浏览器无法获知操作系统截图；监听注册不算截图事件采集通过。 |
| 31 | sRecord | 原生能力不可用，明确失败已验证 | getScreenRecordingState 明确 fail；没有操作系统录屏状态事件源。 |
| 32 | qUrl | 业务调用参数，报文未验收 | 保留业务传入值；没有按字段名猜测含义。 |
| 33 | wxenv | 设备文件系统已验证 | wx.env.USER_DATA_PATH 为 runner 设备沙箱路径；文件隔离/恢复已验证，非 WMPF 手机原路径。 |
| 34 | inputEvents | 输入桥存在，采集器报文未验收 | 原 SDK 行为采集；没有以模拟输入替代线上行为验收。 |
| 35 | ogid | 依赖真实群上下文 | 没有真实 openGid 票据。 |
| 36 | cpsSequence | 事件桥已验证，实机采样未验收 | 绝对朝向或 webkitCompassHeading；不把相对朝向冒充磁北罗盘。 |
| 37 | grsSequence | 事件桥已验证，实机采样未验收 | 复用真实陀螺仪事件源；不伪造序列。 |
| 38 | hookFuncs | 保留实际环境检测 | 函数包装如实存在；不隐藏适配器或伪造原生函数。 |
| 39 | rendererUserAgent | 已映射并验证 SDK 返回 | 模板 UA 同步到逻辑层、渲染层 navigator 与 getRendererUserAgent；业务 HTTP UA 保持同源配置。 |
| 40 | record | 业务 SDK 条件字段，报文未验收 | 仅由原 SDK 业务分支提供，不编造静态值。 |
| 41 | appLifeCL | 运行器生命周期，采集器报文未验收 | 保留实际前后台/页面生命周期；未核对原 SDK 编码报文。 |
| 42 | kbHeight | 事件桥已验证，采集器报文未验收 | visualViewport+焦点测量；桌面物理键盘为 0，受控单测验证软键盘高度 250。 |
| 43 | mmWar | 原生事件不可用 | 不把模板 memory_size 或 JS heap 估算当作微信 onMemoryWarning。 |
| 44 | sLink | 业务调用参数，报文未验收 | 条件序列化字段；保留原 SDK 调用值。 |
| 45 | isOpenAccessibility | 配置值与缺省失败已验证 | checkIsOpenAccessibility 返回 open；无配置明确 fail，不默认隐藏辅助功能状态。 |
| 46 | wxSessionState | 真实会话未验收 | 来自 checkSession/refreshSession；发布包未建立会话时 fail，不返回假 valid。 |


## 网络分轮证据与仍未通过项

- [最新整轮网络](./live-fingerprint-audit-2026-12-10/network-recheck.json)：6/6 wx.request 最终 HTTP 200，其中首台京东经过 3 次尝试、其中一台拼多多经过 2 次尝试，其余首次成功。都是同一设备绑定代理的只读探针有限重试，不是给业务代码添加自动重试。渲染层 5/6 HTTP 200，首台京东超时。
- [京东渲染层定点复查](./live-fingerprint-audit-2026-12-10/renderer-targeted.json)：修复部署后重开首台京东，同一代理首次 HTTP 200，UA/Referer 相符且 Service Worker 已接管，未再捕获 fs_rename 默认成功错误。这个定点结果不覆盖前一整轮的超时记录。
- [更早渲染层结果](./live-fingerprint-audit-2026-12-10/renderer-first-pass.json)：6/6 HTTP 200，且通过同设备 Service Worker 接管。与后续 ECONNREFUSED 采样属于不同轮次，不拼接成“整轮全绿”。
- [后续一次手动巡检](./live-fingerprint-audit-2026-12-10/proxy-health.json)：8 成功、2 次 TTLExpired；此前 [TCP 入口复查](./live-fingerprint-audit-2026-12-10/port-recheck.json) 10/10 可连接。TCP 连通、SOCKS 握手、目标 HTTPS 响应分别判断；TTLExpired 是 SOCKS 回复原因，不代表长效代理账户到期。定时巡检继续运行，状态可能变化。
- 代理失败明确返回失败，不自动直连、不自动换代理。原始端口密码只在本地私有输入和服务端加密库，报告及提交不含用户名密码。
- 业务采样仍观察到京东 limiter 异常/定位缺配置/网络错误，拼多多原 SDK [object Object] 错误及历史 risk_control 页面，美团 openId 缺失及请求失败，小象 undefined 错误。不能据 HTTP echo 200 宣称这些业务问题已修好；探针不是对应业务服务器接受证据。
- code API 未配置真实身份；真实账号、手机号、分享/群票据、Jcap 插件验证码、官方风控、会员/签约/支付未验收。小象新增 nb_fingerprint/fingerprint/latlng/signPlatform 消费点不因 SDK 文件未变而自动通过。
- 浏览器崩溃/OOM、未解决业务兼容项仍保留；本次并非 39 应用全流程、冷缓存/限速或低内存压力验收。

## 生产环境与重跑

现有 3000 公共服务已在修复后重启，管理页面实际浏览器 UI 核对：10 台设备（原 4 + 新 6）、10 条代理，新设备全部停止，页面未暴露凭据。检查使用服务器本地文件权限授权的临时维护会话（HttpOnly/SameSite），不重置管理员密码、不复用用户 Cookie，结束立即删除会话；此工具只能连接本机。详见 [UI 检查](./live-fingerprint-audit-2026-12-10/ui-check.json)。

审计脚本只写私有 logs 目录；准备脚本重复运行复用原已建设备，不随机重绑。输入文件需 mode 600，不要把含凭据 URL 放到命令行或 Git。重跑会启动并执行这些设备的真实访客业务代码，结束停止，不接管正在运行的预览。

```bash
# 在仓库根目录，Node 22；私有文件每行一条代理 URL
WXA_PROXY_FILE=/private/proxies.input node scripts/prepare-live-fingerprint-audit.mjs
node scripts/check-live-device-fingerprints.mjs
node scripts/summarize-live-fingerprint-audit.mjs
node scripts/check-live-device-network.mjs
```

完整 179 项回归覆盖设备能力、文件系统、模板导入、认证代理、隔离恢复、HTTP-only、样式与插件等；证据哈希和构建/类型检查状态见 [validation.json](./live-fingerprint-audit-2026-12-10/validation.json)。旧报告的 4 台设备/无代理部署数字是历史记录，本报告为新建 6 台之后的结果。
