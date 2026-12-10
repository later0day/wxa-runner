# 四报告 wx API 与指纹兼容实现、验收边界

后续真实代理、6 台设备及全量 519 模板核对见 [2026-12-10 实测补充](./LIVE_PROXY_FINGERPRINT_ACCEPTANCE.md)；本文为此前阶段记录。

日期：2026-12-10；版本 wxa-runner 0.11.0 / 基础库 3.18.2。此前审计基线为 `ebb6fa9`。

本轮完成了报告列举接口的实现补缺、可配置状态统一、明确失败策略及设备隔离回归。**不能宣称四个真实业务全部可用，也不能宣称 pfb 46 项已通过服务器验收**：真实账号、原生凭据/事件、原业务 SDK 风险结果与业务流程仍有独立依赖。下面逐项列出，未把失败回调算作原生能力实现。

## 实现与验证

- 权限接口：修复 3.18.2 按单属性查询的路径，旧接口使用布尔值，新接口使用授权枚举；同步/异步 platform 都来自选定设备。
- 设备状态：网络嵌套信号、弱网、充电状态与配置一致。设备实际代理绑定优先于模板代理标记；不得隐藏真实代理状态。独立 CSV 网络/内存列仍优先。
- UA：HTTP 请求和公开逻辑层/Renderer API 使用同一模板；不提供完整浏览器引擎或 GPU 伪装，也不掩饰运行器函数适配。
- 亮度与虚拟剪贴板：设备独立，修改顺序保存，停止、重开、换浏览器上下文恢复；不控制真实显示器亮度或管理员剪贴板。
- 定位/Wi-Fi/IP/辅助功能：支持明确的设备配置；缺数据明确失败，不默认返回北京、空 IP 或空 Wi-Fi。Wi-Fi 有独立初始化/停止状态。
- 四类传感器：对接浏览器事件、正确换算单位、限频、停止及窗口关闭清理；没有样本 750ms 返回失败。受控事件测试不算真实手机传感器验收。
- 键盘/窗口变化：真实焦点与 visualViewport 驱动键盘高度，虚拟窗口变化透传 SDK，包括页面 ID；桌面物理键盘高度为 0。
- 原生不可用项：录屏查询、官方风险指纹、Soter 认证、云端后台预取、NFC、蓝牙信标均明确失败。Soter 支持列表为空；不生成假的认证、用户、手机号或官方凭据。
- 生产发布包关闭假用户资料，包括现代 operateWXData 包装路径；现有源码 fixture 显式测试 mock 继续可用。统一 code API 未配置，真实登录不判通过。

## 报告中的全部 29 个显式 wx API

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

## CSV 模板与扩展字段

原始 2,252 行全部预检：519 个唯一模板、1,733 行重复、0 错误。全量模板的嵌套 signalStrength 映射差异由 157 降至 0；代理标记差异为 0，额外加入 true/false 对照并验证实际绑定优先。CSV 44 个 system_info 键全部保留；字段按公开 wx API 契约输出，原始捕获窗口/安全区不是当前外壳几何的强制真值。来源 SDKVersion 保留在模板，运行时始终是 3.18.2。

权限通知细项、字体缩放、appName、translateLanguage、microphoneEnabled、mode 已进入对应属性查询/聚合结果；不把 API 按契约省略的原始键算成数据丢失。devicePixelRatio 以实际公开 pixelRatio 映射，errMsg 由当前调用生成，不复用来源错误。

可在指纹编辑的 system_info JSON 中配置以下可选数据。它们表示虚拟设备配置，不能冒充从用户真机采集。当前 CSV 没有包含这些项时不擅自添加真实位置、Wi-Fi/IP 或无障碍状态。

```json
{
  "brightness": 0.5,
  "batteryLevel": 62,
  "isCharging": false,
  "network": {"signalStrength": 37, "weakNet": false},
  "location": {"latitude": 31.23, "longitude": 121.47, "type": "gcj02"},
  "wifi": {"SSID": "Lab", "BSSID": "02:00:00:00:00:01", "secure": true, "signalStrength": 37},
  "localIPAddress": {"localip": "192.0.2.31", "netmask": "255.255.255.0"},
  "isOpenAccessibility": false
}
```

以上字段叠加在原有有效模板对象中，非替代必填的屏幕、系统等数据；导入会校验亮度范围、坐标/坐标系、Wi-Fi 标识、IP、无障碍类型。修改模板不会改变已建设备快照，设备停预览后修改指纹才生效。

## 拼多多 pfb 46 字段，无遗漏逐项说明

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

## 四个原包的实际访客启动

独立无账号上下文、每个应用等待运行器就绪再观察 4 秒。不是生产设备状态，也不是支付/风控验收。证据见 [guest-app-startup.json](./wx-api-audit-2026-12-10/after/guest-app-startup.json)。

| 应用 | 包版本 | 就绪耗时 | 实际阻塞 |
| --- | --- | --- | --- |
| 京东 | 900 | 3366 ms | 截图为网络错误页；仍有 limiter 取值异常。无配置定位明确 fail，不能假定它就是 limiter 根因。 |
| 拼多多 | 1878 | 1993 ms | 进入原业务 risk_control 页面；观测到 pfb 请求，不能据请求已发出判服务器接受。未绕过校验。 |
| 美团 | 1599 | 2982 ms | 仍有 openId 缺失异常，真实身份/业务返回尚未就绪。 |
| 小象超市 | 704 | 2172 ms | 观察期内未捕获运行错误，但未验证登录、会员卡、代扣签约/支付及服务端指纹校验。 |

京东 Jcap 插件、签名链，美团 jsguard/DFP/Soter、官方风险指纹，小象新增签约的 nb_fingerprint/fingerprint/经纬度/signPlatform，都保留为真实业务验收项；SDK 文件不变不意味着新增消费位置验证通过。

## 部署核对

已在线备份数据库并通过 integrity_check，再重启现有 systemd 用户服务（端口 3000）。真实浏览器重新访问生产管理入口 HTTP 200，管理员登录页渲染正常，pageErrors 为 0；有身份的六板块操作在独立 E2E 中验证，未冒充已在用户的浏览器会话执行。生产数据核对仍为 39 个包、519 个模板、4 台设备；未改写用户指纹快照、账号或代理配置。详见 [deployment.json](./wx-api-audit-2026-12-10/after/deployment.json)。

## 可重复验证

```bash
pnpm --filter @open-wxa/wxa-runner-core build
WXA_CHROME=/path/to/chrome pnpm exec vitest run tests/unit/deviceCapabilities.test.ts tests/platform/fingerprints.test.ts tests/unit/apis.test.ts tests/e2e/deviceCapabilities.test.ts tests/e2e/platform.test.ts tests/e2e/unimplementedApis.test.ts tests/e2e/http-only.test.ts tests/e2e/compiledStyles.test.ts tests/e2e/plugin.test.ts --pool=forks --maxWorkers=1 --minWorkers=1
WXA_CHROME=/path/to/chrome WXA_AUDIT_OUTPUT=logs/audit-wx-reports/after node scripts/audit-wx-report-coverage.mjs
WXA_CHROME=/path/to/chrome node scripts/check-report-apps.mjs
```

- 回归最终结果见 [validation.json](./wx-api-audit-2026-12-10/after/validation.json)。测试集包括受控 HTTP/HTTPS/SOCKS5、真实 SDK 调用、设备状态/存储/文件/Cookie/Worker 隔离，保存恢复、崩溃与服务重启，以及新能力的成功与明确失败路径。失败路径通过不代表原生能力可用。
- [probe.json](./wx-api-audit-2026-12-10/after/probe.json)：32 个实际 SDK 调用、12 个事件注册观察，CSV 全量映射检查、Canvas 红色像素、Storage roundtrip。单纯事件注册不算该事件的真实采集通过；传感器/网络/键盘/窗口事件由独立测试验证。
- 核心 JS/DTS 构建与新增文件 lint 已通过。仓库全量 `tsc --noEmit` 仍有 24 项其他文件错误（DOM.Iterable、AST/旧测试类型等），不能将此检查标为通过；本轮新增文件无类型错误；扩展的旧平台测试仍包含原有 findLast/FontFaceSet 类型问题。
- 当前报告范围外的 wx API 仍沿用原运行器兼容策略；没有声称全部微信 API 或全部业务路径均已实现。
- 原始四报告来源、下载哈希、初始缺口见 [审计基线](./WX_API_FINGERPRINT_AUDIT.md)。本次实际变更及边界以上文和 after 证据为准。
