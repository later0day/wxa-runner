# 通用真机信息与 wx 能力验证

新增：公开资料核对、可导入的[通用参考指纹](./reference-fingerprint.md)及[四应用全量复验](https://github.com/later0day/wxa-runner/blob/fix/restore-deleted-v0.11/reports/platform/reference-fingerprint-2026-12-10/README.md)。参考模板不会把实时采样和微信凭据的缺项改判通过。

适用于微信真机、开发者工具、wxa-runner；调研与实现日期：2026-12-10。目标是复查四份 diff 中原来的 **13 个失败项、9 个仅注册监听项**。按 API 去重后为 **11 类检查、22 个应用检查项**，不是全部 wx API 的兼容认证。

交付包括可运行的小程序探针、原设备运行脚本、离线报告生成器和业务验收模板。定位、Wi-Fi、局域网 IP、传感器、微信身份不能从现有 CSV 推导；工具会把缺失来源保留下来。真机信息导入见 [REAL_DEVICE_CAPTURE.md](https://github.com/later0day/wxa-runner/blob/fix/restore-deleted-v0.11/reports/platform/REAL_DEVICE_CAPTURE.md)，四个原应用链路见 [APP_FINGERPRINT_CHAINS.md](https://github.com/later0day/wxa-runner/blob/fix/restore-deleted-v0.11/reports/platform/APP_FINGERPRINT_CHAINS.md)。

## 1. 结果分层

| 状态 | 判定 | 后续处理 |
| --- | --- | --- |
| PASS | 本次执行的返回契约/所需事件满足要求 | 仍需核对模板映射及原业务消费 |
| FAIL | 超时、异常或实际返回不符合契约 | 排查实现、调用时序、日志 |
| BLOCKED | 数据、权限、原生凭据、手势或业务条件缺失 | 补明确来源后重测 |
| UNSUPPORTED | 环境没有提供对应 API/监听能力 | 真机对照；实现适配或保留限制 |
| NOT_TRIGGERED | 注册成功，但所需真实事件未完整出现 | 补触发过程和回调证据 |

每个结果须声明运行环境；客户端声明不是硬件认证。受控测试夹具只能证明映射/判定代码，不能证明真实手机、有效账号或平台风控接纳。工具不自动获取登录 code，不生成身份或风险凭据，不发起购买/签约。

探针的 `apiContractsComplete` 仅指 11 类接口契约均通过；`businessVerified` 始终为 false。离线工具重新计算计数，拒绝缺项、重复项及未知状态，不接受输入中的“全部通过”声明。

## 2. 通用检查矩阵

| API / 原应用 | 自动检查 | 必须补充的真实验证 |
| --- | --- | --- |
| getLocation / 京东、拼多多、小象 | wgs84、gcj02 均取得有限、合法经纬度；0 不当作空值 | 自有 appid 定位能力、隐私及系统授权；与同机同时间原始测量分别比对，禁止两坐标系混用 |
| getConnectedWifi / 京东、美团 | startWifi 成功后调用；SSID/BSSID/secure/信号结构有效 | 当前连接的 AP、系统设置一致；iOS 信号范围 0–1、Android 0–100；不能抄写公共 SSID |
| getLocalIPAddress / 拼多多、美团 | 合法 IP 和 IPv4 连续掩码 | 与同机当前网络对照；代理出口 IP 不能替代局域网 IP；切网后重新采集 |
| getScreenRecordingState / 拼多多、小象 | state 为 on/off | 录屏前、录屏中、停止后各查询一次，与系统一致 |
| getUserProfile / 京东、拼多多 | 必须直接由真实点击调用；返回含非空昵称/头像字段的 userInfo 结构 | 资料回调不证明身份，默认头像/昵称也不能算有效账号；另验业务会话 |
| getRiskControlFingerprint / 美团 | 默认 BLOCKED；显式传参数及已核实的校验器才执行 | 核实实际原生/扩展实现、参数和返回契约，再验原业务服务端消费；不编造通用 token 格式 |
| startAccelerometer / 小象 | 显式启用后启动成功；退出停止 | 启动成功与取得实时采样分开判定 |
| onUserCaptureScreen / 拼多多、美团、小象 | 实际回调至少一次 | 观察期间人工截屏；拍页面截图或调用模拟事件不算真机截屏 |
| onScreenRecordingStateChanged / 拼多多、美团、小象 | 实际观察到 start 和 stop 两个状态 | 手动开/关系统录屏；事件状态和查询 API 的 on/off 不同 |
| onMemoryWarning / 京东、拼多多 | 实际回调至少一次 | 仅注册保留 NOT_TRIGGERED；不故意制造 OOM，没告警不等于实现出错 |
| onAccelerometerChange / 小象 | 实际回调包含有限 x/y/z | 轻晃同机并与静止过程对照，不能重放历史三元组代替实时采样 |

自动校验是必要条件：例如合法坐标不证明地点正确，非空 userInfo 不证明身份有效，风控响应符合结构不证明服务端接受。报告只导出状态、计数及结构证据，不含经纬度、SSID、BSSID、IP、头像、昵称或凭据原值。

## 3. 微信真机执行

1. 将 `examples/device-capture` 作为独立小程序导入有权限的开发者工具，配置自己的 appid、隐私说明和所需定位权限，通过真机预览运行。开发者工具不能替代真机结果。
2. 页面声明环境 `wechat-device`；按需开启定位、Wi-Fi/IP、实时加速度。先完成系统授权。定位和网络采集可能等待系统弹窗，观察计时从基础采集完成后开始。
3. 点击“开始通用验证”。默认观察 20 秒，期间手动截屏、开关录屏、轻晃手机；未触发的事件保持 NOT_TRIGGERED。完成后自动移除本探针注册的监听，并停止由探针启动的加速度采样。
4. 单独点击“点击验证资料接口”。该按钮直接调用 getUserProfile，不先 await。不要通过脚本调用按钮处理函数冒充手势。
5. 复制“通用验证报告”，离线生成 11 类/22 项结果。报告无需上传到第三方。
6. 要补运行器模板时，另外点击“开始采集 → 复制采集 JSON”，通过平台“指纹 → 导入真机采集”预检、保存新模板。**验证报告不是模板采集 JSON**。停止设备后明确绑定该模板；不将一台手机的数据拼到其他机型。
7. 同一份采集数据在 runner 中逐字段比对 wx API 和请求 UA。记录采集时间、模板 ID、设备 ID、appid、包版本、SDK 实际版本；SDKVersion 仍为真实 3.18.2。当前导入器不把传感器或录屏事件当静态数据重放。

定位接口有调用频率限制。若客户端报告频繁调用，保留 BLOCKED，按实际客户端要求间隔后重测；不要循环请求或伪造另一坐标系。两坐标系的完整通过仍须分别有真实返回证据。

这是独立探针。不要未经集成就放到已有业务持续采样流程：stopAccelerometer 会影响同一个小程序中的全局采样。嵌入业务时由统一采样所有者管理启动/停止。

程序接入：

```js
const { createVerification } = require('./verify');
const verifier = createVerification(wx, {
  environment: 'wechat-device', // 明确声明，不从 UA 推断
  location: true, networkDetails: true, accelerometer: true,
  observeMs: 20000, timeoutMs: 10000
});
const report = await verifier.run(); // 结束时清理自己的监听
// 在真实 bindtap 的第一步调用，不要先 await：
// const pending = verifier.profileFromTap();
// 风控仅在已核实真实契约后显式调用：
// await verifier.nativeRisk(actualArgs, verifiedResponseValidator);
```

页面退出应调用 `verifier.close()`。默认没有权限/敏感采集开关时保留 BLOCKED；不静默填数据。

## 4. 原设备复验及离线出报告

在仓库根目录执行；需要现有平台、管理员数据文件及本地浏览器。脚本用本地维护会话，不修改管理员密码，不输出凭据；仅接受 loopback 平台地址。已有预览的设备跳过并标记 BLOCKED，绝不接管。只释放自己取得的预览租约。

```sh
# plan.json 格式：{"devices":[{"id":"设备 UUID"}]}
node scripts/check-device-verification.mjs plan.json logs/device-verification

# 从真机导出的验证报告生成可公开分享的脱敏概要
node scripts/verify-device-capabilities.mjs phone-report.json logs/phone-verification
```

`WXA_PLATFORM_DATA_DIR`、`WXA_PLATFORM_URL`、`WXA_CHROME` 可配置环境；观察时间 `WXA_VERIFY_OBSERVE_MS` 默认 20000、范围 0–60000。缩短观察仅用于快速检查调用失败，不能据此宣布事件能力通过。退出码 0=11 类接口契约齐全，2=有未通过项，1=输入/执行错误。脚本生成每台设备的 `report.json`、`summary.json`、`report.md` 和总 `index.json`；在线执行异常不会导出可能含凭据的原始报错。

四设备计划可复用 `reports/platform/app-fingerprint-chains-2026-12-10/plan.json`。运行时保持原模板、账号、代理配置；此脚本是接口探测，**不等于原业务已经调用并消费了这些数据**。

## 5. 身份与原业务验收

通用验收清单为 [verification/acceptance-template.json](verification/acceptance-template.json)。复制后保存实际证据路径或脱敏哈希，不写 code、Cookie、session_key、代理密码和风控 token。

### 身份与原生凭据

- code API：记录对应 wxid+appid（仅 appid 模式由 code 服务分配账号）、取码时间、单次使用/过期失败处理，核对 code 在真实目标业务中兑换成功。2026-12-11 已接入实际服务并在京东、拼多多、美团、小象、寻道大千的官方 SDK 验证取码；业务后台会话兑换、身份及其他原生授权不随取码成功自动判通过。
- 微信会话：checkSession 只是微信会话检查，不能证明业务登录；expired 必须保留为过期。
- 业务身份：目标应用的当前用户接口返回期望账号，重开恢复后仍一致；另一台相同 appid 设备不能读到该身份。仅 getUserProfile 成功不能代替这些证据。
- 原生风控/安全能力：来自真实受支持客户端或已授权服务，并由原消费路径/服务端验证。没有经核实的契约就保留 BLOCKED，不能用随机字符串模拟。

### 拼多多原序列化器 46 槽位

模板列出已核对的原 `To` 函数全部 46 项及条件字段标志。每项同时记录：来源 API/业务变量、实际触发位置、采集时间、值类别、有效性、序列化槽号、原请求消费证据和服务端结果。

区分 undefined、null、空字符串、空对象、有效数值/布尔值、有效结构、默认占位及 expired。0/false 不自动算无效；空对象和 expired 不自动算有效。条件字段只在条件成立时要求有值；不成立必须附条件证据，不能为了非空强填。原来的“28 项已定义、18 项结构上非空”不等于 46 项全部有效。

采样只能在原应用原序列化器/请求路径检查，不能用另一个对象重新拼出 46 项冒充原路径。通用 11 类接口报告不能把这部分改判通过。

### 小象签约消费路径

先在有权限的测试账号/测试环境定位入口和分支条件，记录从页面动作到原参数构造、原签名消费、后端响应的链路。只观察 read-only 入口不足以证明签约或扣款；真实签约/购买要明确操作授权，不自动执行。尚未满足条件时标为 NOT_TRIGGERED，并保留前置条件及证据。模板中分别记录“入口到达”“原序列化/签名消费”“服务端接受”，禁止合并成一个通过。

## 6. 必跑反例及回归

- 拒绝定位授权、关闭 Wi-Fi、断网、缺少采集字段：明确失败/阻塞，不自动补默认坐标或走其他代理。
- 错误坐标系、非法 IP/掩码、iOS 错用 0–100 信号、录屏查询/事件状态混用：判 FAIL。
- 只注册事件、只 startAccelerometer 成功、只录到开始未录到停止：不能让相应事件通过。
- 中途关闭页面：本探针监听移除，其他监听保留；没有采样任务泄漏。
- 原模板/设备只读复验前后哈希一致；退出释放租约，不影响后来接管者。
- 对已支持字段做同机采集 → 模板预检 → 停止后绑定 → API/UA 实际返回 → 原业务消费的全链路核对；任何一层缺证据单列。

```sh
pnpm exec vitest run tests/platform/deviceVerification.test.ts --pool=forks --maxWorkers=1 --minWorkers=1
WXA_CHROME=/path/to/chrome pnpm exec vitest run tests/e2e/deviceVerification.test.ts --pool=forks --maxWorkers=1 --minWorkers=1
```

## 7. 调研来源与边界

主要依据微信团队公开的 [api-typings 原始 API 定义](https://raw.githubusercontent.com/wechat-miniprogram/api-typings/master/types/wx/lib.wx.api.d.ts)，核对 Wi-Fi 初始化、平台信号范围、录屏两类状态及监听取消方式。仓库当前 master 会更新，复验时需同时记录实际客户端和 SDK 版本。

微信团队定义中 getUserProfile 的说明指向[头像昵称规则调整公告](https://developers.weixin.qq.com/community/develop/doc/00022c683e8a80b29bed2142b56c01)。本次公告页面抓取不可用；没有据此编造新的身份返回契约。判定规则采用“资料返回与有效业务身份分开验证”。未在公开定义中找到可据以通用实现 getRiskControlFingerprint 的稳定返回契约，因此仅提供显式适配入口，保持阻塞。

本次四设备实际结果、退出超时及工具验证证据见 [交付记录](https://github.com/later0day/wxa-runner/blob/fix/restore-deleted-v0.11/reports/platform/generic-device-verification-2026-12-10/README.md)。
