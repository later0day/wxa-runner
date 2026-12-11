# 设备环境：代理定位、随机状态及原生数据格式

2026-12-11。设备详情新增“环境模拟”，必须先停止预览。数据保存在设备 environment 下，不修改共享模板；每台设备独立，模拟结果不算真机验证通过。

## 已实现的三项

管理接口 `POST /api/platform/v1/devices/<id>/environment`：

```json
{"proxyLocation":true,"randomLocalIP":true,"randomRecording":true}
```

- **定位匹配代理**：每次启动，经同一绑定代理请求 `https://ipwho.is/`，用该次观察到的出口 IP 的城市坐标作为位置。随后经同一代理请求独立 HTTP 回显校对出口；发现不一致、无代理、超时、无效响应或限额失败均阻止启动，没有直连或旧坐标回退。位置是 IP 估计，不是 GPS；原始坐标按 WGS84 假设使用，国内 GCJ02 使用近似转换，返回 accuracy=50000 是模拟用的粗粒度值，不是提供商精度承诺。设备环境记录出口 IP、城市、查询时间及假设。轮换出口的代理不能保证后续每次请求仍是同一 IP。
- **随机 LAN IP**：生成 `192.168.<1–254>.<2–254>`，掩码 `255.255.255.0`。只作 wx.getLocalIPAddress 的设备模拟，不改变宿主/代理网络。生成后保存，重开不变；取消该选项后再启用可重新生成。
- **录屏状态**：统一固定为模拟值 `off`。`wx.getScreenRecordingState` 不受旧模板或设备里 `on` 值影响；不生成随机状态或录屏变化事件。旧 API 参数 `randomRecording` 仅为兼容保留，不改变结果。

录屏状态对全部设备统一为 off；定位和 LAN IP 仍按各设备配置生效。已有真实定位权限为拒绝时，不借模拟配置绕过权限检查。查询只保证启动时所见 IP 与地理估计来源相同；不能证明提供商地理数据库精确，也不能承诺轮换代理后续出口不变。

IP 服务的[官方文档](https://ipwhois.io/documentation)允许省略地址来查询请求者 IP，支持 HTTPS；免费端点有配额且无 SLA。该功能仅在显式启用时增加两次启动查询。

## Wi-Fi 调研与可用格式

官方格式与限制依据[微信团队 API 定义](https://github.com/wechat-miniprogram/api-typings/blob/master/types/wx/lib.wx.api.d.ts)。代理 IP、UA、网络类型 wifi 均不能推导 SSID/BSSID。可从有权限的微信真机采集；普通浏览器不向本项目提供当前 Wi-Fi 详情。

现有指纹导入 API 接受下面的 **systemInfo 字段片段**（需要合并进完整模板，片段不能独立创建模板）：

```json
{
  "wifiEnabled": true,
  "wifi": {
    "SSID": "实际采集的网络名",
    "BSSID": "02:00:00:00:00:01",
    "secure": true,
    "signalStrength": 0.65,
    "frequency": 5180
  }
}
```

上例 BSSID 是示例，不是真实采集。iOS signalStrength 范围 0–1；Android 为 0–100。frequency 单位 MHz。独立的 network 应为 wifi；wifiEnabled=false、无 Wi-Fi 数据或网络并非 wifi 时保留失败，不用上述示例自动补齐。现有真机采集导入器会校验来源返回及平台范围。

调用顺序为 startWifi 成功后再 getConnectedWifi。新增 partialInfo 支持：Android 仅返回 SSID，iOS 返回 SSID/BSSID。没有完整来源仍不能凭 partialInfo 杜撰 SSID。

## 用户资料：需要的是实际返回，不只是 openId

公共调用输入：

```js
wx.getUserProfile({desc:'用于完善用户资料', lang:'zh_CN', success:result=>{}})
```

需要小程序真实 bindtap 上下文，以及有权限的真实资料提供端。SDK 成功结果的结构示例（占位，不可当实际凭据使用）：

```json
{
  "errMsg": "getUserProfile:ok",
  "userInfo": {
    "nickName": "实际返回的昵称",
    "avatarUrl": "https://实际授权的头像地址",
    "gender": 0,
    "language": "zh_CN",
    "country": "",
    "province": "",
    "city": ""
  },
  "rawData": "提供端原样返回的原始 JSON 字符串",
  "signature": "与原始数据及会话匹配的实际签名",
  "encryptedData": "实际返回的加密数据",
  "iv": "对应加密初始向量"
}
```

cloudID 等字段按实际客户端是否返回原样保留；不要补假值。官方已调整头像昵称及地区等返回规则，地区空值不等于接口格式错误。userInfo 不含 openId/unionId；登录 code 兑换与业务 openId 是另一条链，不能往 userInfo 填个 openId 来修复业务登录。仅做 UI 模拟时可以只构造展示字段，但不得计为真实身份、签名验证或登录通过。

**当前不提供此数据的模拟导入，也没有把新录屏/LAN 模拟功能接到身份接口。** 后续接服务应在服务器按 deviceId+appid+wxid 绑定，校验采集/过期时间，凭据服务端保管，禁止跨账号复用。

## 原生风控：原业务确实读取 fingerprint

核对当前美团 1599 编译包，Yoda 多处分支调用 getRiskControlFingerprint，成功回调读取 **result.fingerprint**。部分调用受 mtShare/mmp 分支约束。这不是已有 DFP 接口返回的 dfp；不要提交 `{token:...}` 就认为适配完成。

可确定的最小消费形状：

```js
// 消费端已确认字段名；fingerprint 的实际类型/编码必须由真实返回样例确认。
{errMsg:'getRiskControlFingerprint:ok', fingerprint: /* 真实提供端原样值 */ }
```

官方公开 API 类型文件没有找到这个接口的通用定义，不能臆造签名算法、长度、有效期或把任意字符串当有效凭据。需要原支持客户端/授权提供端的：调用参数、成功/失败响应样例、fingerprint 类型与编码、绑定 appid/账号、有效期/一次性语义，再到原 Yoda 消费路径验证。样例涉及敏感值应通过服务端传递，公开报告仅保存类型、长度、来源及验收结果。

上面是**已核实的业务消费字段，不是现有可调用风控服务或已实现的接入接口**。当前运行器仍明确失败。

## 加速度：启动结果和连续样本分开

公共启动参数：`{interval:'normal'}`；还支持 ui/game，官方约为 200/60/20ms。初始化成功回调仅是 `{errMsg:'startAccelerometer:ok'}`，不能替代采样。

`onAccelerometerChange` 的数据为有限数字：

```json
{"x":0.02,"y":-0.01,"z":0.99}
```

以上只是格式示例，不是真实硬件样本。当前浏览器适配读取 DeviceMotionEvent.accelerationIncludingGravity 的 x/y/z（m/s²），除以 9.80665 转成 wx 使用的 g，再经原生桥发给 SDK。没有样本时启动等待 750ms 后失败并清理监听；静态 systemInfo 加一个 accelerometer 字段不会开始采样。

若外部采集端要接入，需要连续数据流，建议每条携带 deviceId、sessionId、递增 sequence、采集 timestamp、明确 unit='g' 和 x/y/z；服务端校验设备归属、单位、有限值、顺序及过期，停止/接管后停止推送。这是**待提供端确定后的桥接设计，不是当前已经开放的 API**。本次不根据机型随机伪造加速度来宣称硬件通过。
