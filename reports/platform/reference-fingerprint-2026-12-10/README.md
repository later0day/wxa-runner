# 四应用参考指纹：全项复验记录

2026-12-10，wxa-runner 0.11.0，实际基础库 3.18.2。

**72 项均有执行结果：50 项满足当前运行器契约，13 项失败，9 项无真实事件证据。原来这 22 项仍未全部解决。** 公开规格无法生成实时采样或有效微信身份；本轮没有用随机值填充，也没有修改失败判定。

新模板已导入平台，名称 `通用参考 · iPhone 12 · iOS 18.6 · 微信 8.0.63（非真机采集）`。原 519 个模板与原设备配置保持不变；新建四台独立参考设备，验证结束均停止。模板来源、字段可信范围和可导入文件见[说明](../../../docs/reference-fingerprint.md)。

## 对应应用设备与字段

| 设备 | appid / 版本 | 模板字段 | 原业务返回采样 |
| --- | --- | --- | --- |
| [参考指纹全验-京东-900](http://localhost:58075/?device=4af37152-1dc6-4cc2-bb26-c2f367ba2c24) | wx91d27dbf599dff74 / 900 | 43，差异 0 | 416，差异 0 |
| [参考指纹全验-拼多多-1878](http://localhost:58075/?device=1bc024b5-af5b-4e80-9ab2-ce2fbd6d748a) | wx32540bd863b27570 / 1878 | 43，差异 0 | 319，差异 0 |
| [参考指纹全验-美团-1599](http://localhost:58075/?device=dc55d74a-476d-4714-8f91-599297b1625f) | wxde8ac0a21135c07d / 1599 | 43，差异 0 | 352，差异 0 |
| [参考指纹全验-小象-704](http://localhost:58075/?device=a619061c-a9ea-4f44-a317-c8639d98cb17) | wx92916b3adca84096 / 704 | 43，差异 0 | 355，差异 0 |

合计 **172 个源字段实例、1,442 个原业务返回值采样，差异均为 0**。业务在原生边界观察，公开 wx 函数与原业务序列化器保持原样；每组最多保存五次返回，不能据此证明所有业务分支。窗口几何按外壳计算，SDKVersion 返回实际 3.18.2，UA 在逻辑层、渲染层、API 三处一致。

四台 wx.request 与渲染层代理 HTTP 回显均为 200；设备快照哈希未改变。SDK 可调用约 1.2–1.9 秒，这不是完整业务界面就绪计时。全 519 个源模板额外进行了 21,535 次字段映射检查，其中 21,532 个字段、3 个协议元数据项，差异 0；该检查是映射重放，不是 519 台设备浏览器 E2E。

## 72 项逐项结果

下面的成功是对应调用/读写契约成功，不能证明动态值实时、微信身份有效或所有服务端风险策略接受。监听注册不等于收到真机事件。

### 京东 900

| API | 结果 |
| --- | --- |
| getSystemInfo | 成功回调 |
| getSystemInfoSync | 同步返回 |
| getSystemInfoAsync | 成功回调 |
| getDeviceInfo | 同步返回 |
| getWindowInfo | 同步返回 |
| getAppBaseInfo | 同步返回 |
| getRendererUserAgent | 成功回调 |
| getNetworkType | 成功回调 |
| onNetworkStatusChange | 浏览器离线/在线事件到达 |
| getConnectedWifi | 失败：getConnectedWifi:fail Wi-Fi not initialized; call startWifi first |
| setClipboardData | 成功回调 |
| getLocation | 失败：getLocation:fail location not configured; configure device coordinates or setup mock |
| getStorageSync | 读写一致 |
| setStorageSync | 读写一致 |
| getStorageInfoSync | 同步返回 |
| getUserProfile | 失败：getUserProfile:fail can only be invoked by user TAP gesture. |
| getScreenBrightness | 成功回调 |
| onMemoryWarning | 仅注册，无真实事件 |
| createOffscreenCanvas | 画布像素一致 |

### 拼多多 1878

| API | 结果 |
| --- | --- |
| getSystemInfo | 成功回调 |
| getSystemInfoSync | 同步返回 |
| getSystemInfoAsync | 成功回调 |
| getDeviceInfo | 同步返回 |
| getWindowInfo | 同步返回 |
| getRendererUserAgent | 成功回调 |
| getBatteryInfo | 成功回调 |
| getNetworkType | 成功回调 |
| onNetworkStatusChange | 浏览器离线/在线事件到达 |
| getLocalIPAddress | 失败：getLocalIPAddress:fail not supported in browser runtime: local IP not configured |
| onUserCaptureScreen | 仅注册，无真实事件 |
| onScreenRecordingStateChanged | 仅注册，无真实事件 |
| getScreenRecordingState | 失败：getScreenRecordingState:fail not supported in browser runtime |
| getClipboardData | 成功回调 |
| setClipboardData | 成功回调 |
| getLocation | 失败：getLocation:fail location not configured; configure device coordinates or setup mock |
| getStorageSync | 读写一致 |
| setStorageSync | 读写一致 |
| getStorageInfoSync | 同步返回 |
| getUserProfile | 失败：getUserProfile:fail can only be invoked by user TAP gesture. |
| getScreenBrightness | 成功回调 |
| setKeepScreenOn | Wake Lock 获取/释放成功 |
| onMemoryWarning | 仅注册，无真实事件 |
| createOffscreenCanvas | 画布像素一致 |

### 美团 1599

| API | 结果 |
| --- | --- |
| getSystemInfo | 成功回调 |
| getDeviceInfo | 同步返回 |
| getWindowInfo | 同步返回 |
| getAppBaseInfo | 同步返回 |
| getRendererUserAgent | 成功回调 |
| getBatteryInfo | 成功回调 |
| getNetworkType | 成功回调 |
| getConnectedWifi | 失败：getConnectedWifi:fail Wi-Fi not initialized; call startWifi first |
| getLocalIPAddress | 失败：getLocalIPAddress:fail not supported in browser runtime: local IP not configured |
| onUserCaptureScreen | 仅注册，无真实事件 |
| onScreenRecordingStateChanged | 仅注册，无真实事件 |
| setClipboardData | 成功回调 |
| getRiskControlFingerprint | 失败：getRiskControlFingerprint:fail not supported in browser runtime |

### 小象 704

| API | 结果 |
| --- | --- |
| getSystemInfo | 成功回调 |
| getSystemInfoSync | 同步返回 |
| getDeviceInfo | 同步返回 |
| getWindowInfo | 同步返回 |
| getAppBaseInfo | 同步返回 |
| getNetworkType | 成功回调 |
| onNetworkStatusChange | 浏览器离线/在线事件到达 |
| onUserCaptureScreen | 仅注册，无真实事件 |
| onScreenRecordingStateChanged | 仅注册，无真实事件 |
| getScreenRecordingState | 失败：getScreenRecordingState:fail not supported in browser runtime |
| getLocation | 失败：getLocation:fail location not configured; configure device coordinates or setup mock |
| getStorageSync | 读写一致 |
| setStorageSync | 读写一致 |
| getScreenBrightness | 成功回调 |
| onAccelerometerChange | 仅注册，无真实事件 |
| startAccelerometer | 失败：startAccelerometer:fail not supported in browser runtime: no sensor samples |

## 13 个失败与 9 个监听项的处理结论

| 类别 | 应用项数 | 本轮证据与处理 |
| --- | --- | --- |
| 定位 | 3 | CSV 无坐标；公开机型规格不决定当前位置。保留未配置，等待采集后经已有导入映射核对，不能用代理城市代替 GPS。 |
| Wi-Fi | 2 | startWifi 已先执行；缺少有效 Wi-Fi 快照，初始化未成功，随后 getConnectedWifi 明确失败。BSSID/SSID 不从 UA 或公共数据猜测。 |
| 局域网 IP | 2 | 浏览器没有可核实的设备 LAN IP/掩码；代理出口 IP 不是 LAN IP。保留未支持/缺来源。 |
| 当前录屏状态 | 2 | 浏览器运行器无微信原生录屏状态来源，保留未支持。 |
| 用户资料 | 2 | 直接 SDK 探针在无 TAP 手势下被拒绝；受控页面另测 TAP 路径也不能取得有效微信身份。未伪造资料或登录态。 |
| 原生风控 | 1 | 微信原生凭据缺失；美团 DFP 接口成功不等于微信 getRiskControlFingerprint 支持。 |
| 启动加速度 | 1 | 无实时传感器样本，明确失败；不按 iPhone 规格生成静止数值冒充采样。 |
| 截屏/录屏/内存/加速度事件 | 9 | 完成监听注册及清理；无真实原生事件。浏览器 offline/online 与 Wake Lock 另有实际验证，未将它们冒充这 9 项。 |

参考指纹的权限、电量、内存和网络等源快照只证明映射一致，采集时间未知，不证明当前真机状态。

## 原业务请求与拼多多 46 项

- 京东：原请求携带 h5st；client.action 观察到业务 code=0；仍有 hourOrder 接口 success=false/code=-102，原业务报定位缺失。不能将日志 eid 当作已验证设备 eid。
- 拼多多：本轮 pfb/wxapp 六个响应 HTTP 200、success=true/errorCode=200；仍有用户接口 HTTP 424/error_code=40001。原 To() 序列化器实际抓到 3 组、每组 46 项，28 项已定义、18 项结构非空。模板相关 123 次值核对差异 0；空对象、expired 会话及条件未成立字段均不算有效真实采样。
- 美团：DFP 上报 code=0，wxdfpid code=200、dfp 非空；原页面仍有 openId 缺失异常，未将 DFP 成功当作有效登录或官方风险凭据。
- 小象：指纹同步 code=0 且 fingerprint 非空，DFP 上报及取值有成功响应；位置业务仍有 HTTP 403。签约/会员卡 purchase-process 未触发，nb_fingerprint 的该消费点未验证；没有执行购买或签约。

HTTP 状态、业务结果码、字段是否非空分别记录。原请求/响应只导出字段名、结构、长度、布尔及少量业务码，不导出 code、token、Cookie、代理密码。

## 停止与持久化修复

复验中识别并修复三处独立问题：业务 HTTP 连接占满时存储保存被堵；Service Worker 注销等待活跃任务导致停止卡住；SQLite 写锁竞争且 Cookie 保存异常逃出回调导致服务退出。

- 存储经现有已鉴权 Worker 控制通道保存，收到 SQLite 写入确认才完成；失败继续保留脏状态，不伪造保存成功。
- 确认保存后停止控制通道；SW 注销异步清理，页面移除不等待它完成。浏览器回归在六个业务连接占满且注销 Promise 永不完成时仍确认保存并关闭预览。
- SQLite 等待短写锁至多 5 秒；Cookie 持久化失败使该请求失败，不导致未捕获异常退出。锁竞争和保存异常均有专项测试。
- 四台参考设备停止确认耗时分别为 18/5/28/3 ms。原四台专项设备额外各观察 20 秒复验，退出保存与停止均完成；接口结论仍为 INCOMPLETE，未把修好停止改成能力通过。

## 回归与证据文件

- 指纹、管理、代理、数据库专项单元测试 32/32；平台真实浏览器回归 11/11；本轮此前运行的能力/采集/通用验证回归 43/43。
- Core JS/DTS 构建及变更文件 lint 通过。根目录 TypeScript 仍有原来的 24 个诊断；按文件、错误码和完整首行对比一致，没有称全仓类型检查通过。
- 当前用户端口保持 [58075](http://localhost:58075/#devices)，服务端口 3000；MCP 与其他尚未解决的业务/OOM 记录未改判。

| 文件 | 内容 |
| --- | --- |
| [matrix.json](./matrix.json) | 72 行 API、原业务采样比较、46 槽来源及序列化器证据 |
| [coverage.json](./coverage.json) | 四设备每个字段与源 CSV 全量映射检查 |
| [pdd-serializer.json](./pdd-serializer.json) | 原 To() 三组 46 槽输入、123 次值核对 |
| [requests.json](./requests.json) | 原业务请求与应用响应的脱敏元数据 |
| [events.json](./events.json) | 浏览器 offline/online、Wake Lock 和停止确认耗时 |
| [original-devices-retest.json](./original-devices-retest.json) | 原四台专项设备最终复验，无执行失败，能力仍未齐全 |
| [summary.json](./summary.json) | 计数、回归及业务异常摘要 |
| [typecheck-comparison.json](./typecheck-comparison.json) | 24 个既存诊断的比较 |
| [reference-ui.png](./reference-ui.png) | 平台来源标识及详情的真实 UI 截图 |

复现入口：`check-live-device-fingerprints.mjs` → `summarize-live-fingerprint-audit.mjs`；`check-app-fingerprint-requests.mjs`、`check-pdd-fingerprint-serializer.mjs`、`check-reference-device-events.mjs` → `summarize-app-fingerprint-chains.mjs`。使用 WXA_LIVE_AUDIT_OUTPUT/WXA_CHAIN_OUTPUT 指向包含 plan.json 的工作目录；公开结果输出用 WXA_CHAIN_REPORT 指定新目录。原失败 22 项长观察复验使用 `check-device-verification.mjs`。
