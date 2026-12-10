# 真机信息采集

这是独立小程序示例，也可以把 `collect.js` 放入自己的小程序，从按钮事件调用。请换成自己有权限的 appid，并按微信要求配置定位接口权限，再通过真机预览运行。开发者工具结果会标记为 devtools；**不能在 wxa-runner 中运行后把模拟结果称为真机信息**。

1. 默认只采集系统、设备、窗口、微信版本、权限、网络类型、电量、亮度和 Renderer UA。
2. 需要时打开“Wi-Fi / 本地 IP”和“定位”。先初始化 Wi-Fi，再读取连接信息；定位分别调用 wgs84 和 gcj02，保留两套原始测量值。没有接口权限或用户拒绝时保留失败，不猜测值。
3. 点击“开始采集”，然后“复制采集 JSON”。不会自动上传。JSON 包含选中的定位/网络标识，请仅导入自己的管理平台。
4. 平台“指纹 → 导入真机采集”粘贴或选择 JSON，预检后保存为独立模板。停止目标设备，通过“编辑 → 指纹模板”明确选择新模板，再启动预览。

不能把一台手机的采集结果追加到另一个机型：导入会使用整套采集身份创建模板，避免 iPhone 型号、UA、屏幕和权限混用。现有 CSV 模板及设备不会自动改变。

每个结果记录 success/failed。采集器没有网络调用，不读剪贴板，不调用登录、用户信息、风险认证、Soter 或传感器启动接口，也不采集原生序列号/密钥。导入只映射列明的设备测量字段；未知身份字段及原错误负载不入库。来源是客户端声明，不是硬件远程认证。

快照的定位/Wi-Fi/IP/亮度/电量都是采集时的值，不能代表之后仍然实时一致；超过 24 小时会额外提示。动态传感器、截屏/录屏/内存告警需要运行时真实事件；微信身份和会话、风控凭据仍须对应原生服务。这个示例不会把历史事件重放成实时事件，也不会把 expired 改成有效会话。

## API 采集接入

外部采集服务可直接返回同一 JSON 格式：

```js
const { collectDevice } = require('./collect');
const capture = await collectDevice(wx, { networkDetails: true, location: true });
// 将 capture 交给自己的导出/上传流程；本函数不上传。
```

管理接口（管理员登录保护）：

- `POST /api/platform/v1/fingerprints/capture/preview`，请求 `{capture, name?}`，校验并预览，不写入。
- `POST /api/platform/v1/fingerprints/capture/import`，同样请求，创建独立模板并保存采集时间、环境和缺项。
- `PUT /api/platform/v1/devices/<id>`，请求 `{fingerprintId}`，仅停止的设备可绑定。

格式固定 `kind: "wxa-device-capture"`、`schemaVersion: 1`、ISO `capturedAt`、`environment: "wechat-device" | "devtools"`、`results`。`results` 以 API 名为键，值为 `{status:"success",value:原返回对象}` 或 `{status:"failed",error:错误文字}`；定位用 `getLocation:wgs84`、`getLocation:gcj02` 区分。完整实例如 `collect.js`，不要用文档示例坐标、IP 或 SSID 填生产设备。

## 通用验证

新增 `verify.js` 与同页“通用验证”入口，复查原 13 个失败项、9 个仅注册监听项（去重后 11 类 API）。支持明确环境声明、真实事件观察、退出清理和不含原始身份/测量值的报告；采集 JSON 与验证报告用途不同。

执行步骤、11 类通过标准、原应用 46 槽位/身份/签约验收、离线报告命令见 [通用验证说明](../../docs/device-verification.md)。探针没有真实来源时保留 BLOCKED/UNSUPPORTED/NOT_TRIGGERED；不生成微信身份或有效风控凭据。
