# 公开规格与源 CSV 参考指纹

2026-12-10，提供一份可复现、可直接导入的 iPhone 12 参考模板。它保留用户 CSV 中同一行的 43 个系统字段，使用公开资料核对硬件和版本组合，不宣称是真机实时采集或硬件认证。

## 来源和可信范围

| 数据 | 本模板值 | 证据及限制 |
| --- | --- | --- |
| 机型、物理分辨率 | iPhone 12，1170×2532 | [Apple 技术规格](https://support.apple.com/zh-cn/111876) |
| 系统组合 | iOS 18.6 | [Apple 发布说明](https://support.apple.com/en-eg/124147)的支持范围包括 iPhone 12；不证明当前有这样一台在线设备 |
| 逻辑屏幕、缩放 | 390×844，@3 | 用户 CSV 同一行，乘积与物理规格一致；Apple 的[界面尺寸参考](https://developer.apple.com/design/human-interface-guidelines/widgets)也包含该逻辑尺寸 |
| 微信、UA、权限、电量、内存 | 微信 8.0.63，3687 MB 等 | 全部取源 CSV 原行，不拼接其他设备；3687 MB 是来源报告值，不能说是 Apple 官方物理内存规格；动态值的采集时间未知 |
| SDKVersion | 源行 3.10.3，运行时 3.18.2 | 源值作为历史记录保留；公开 wx API 返回当前实际基础库版本 |
| API 契约 | 依 wx API 类型及实际 SDK 执行 | [微信团队 API 定义](https://github.com/wechat-miniprogram/api-typings/blob/master/types/wx/lib.wx.api.d.ts)不是有效微信身份或原生凭据的来源 |

生成器要求机型、系统、UA 系统版本、微信版本、网络及屏幕字段在源记录内一致。不从 UA 猜测缺失定位，不将代理出口 IP 当设备局域网 IP。`getNetworkType` 来源的信号值也不能直接充当 `WifiInfo.signalStrength`。

以下数据不由公开硬件规格决定，模板保留缺项：当前 GPS 与坐标系、SSID/BSSID、局域网 IP/掩码、实时传感器、截图/录屏/内存告警、有效微信身份/会话、原生风险凭据。电量、权限、亮度和网络的旧快照同样不能视为当前真机实测。

## 导入与复现

可导入文件：

- [fingerprint.csv](../config/fingerprints/iphone12-reference/fingerprint.csv)：指纹页面的 CSV 导入。兼容原四列，增加可选的 `reference` 来源列。
- [fingerprint.json](../config/fingerprints/iphone12-reference/fingerprint.json)：管理 API 的指纹创建请求体。
- [generation.json](../config/fingerprints/iphone12-reference/generation.json)：源行哈希、模板哈希、生成统计及当前部署的模板 ID。

JSON 是普通参考模板，请用 `POST /api/platform/v1/fingerprints`，不要送进“真机采集”导入接口。CSV 导入会保留 `reference` 元数据，页面明确显示“非真机采集”；复制后仍保留来源，修改指纹内容后标记已修改。

在仓库根目录重新生成：

```sh
node scripts/generate-reference-fingerprint.mjs /path/to/模版.csv /path/to/output
# 本地平台已运行时，生成并导入；不修改已有模板或设备
node scripts/generate-reference-fingerprint.mjs /path/to/模版.csv config/fingerprints/iphone12-reference --install
# 基于四个已有专项设备的包和代理，新建停止状态的独立参考设备
node scripts/prepare-reference-devices.mjs logs/reference-fingerprint-2026-12-10
```

哈希不包含生成时间；参考类型参与哈希，避免与无来源标记的旧模板静默合并。来源元数据是客户端声明和可追溯信息，不能阻止持有管理员权限的人提交不真实的数据，也不提供硬件证明。

## 实际验证

本轮用京东 900、拼多多 1878、美团 1599、小象 704 四个原业务包和独立设备执行，见[完整结果与未通过项](https://github.com/later0day/wxa-runner/blob/fix/restore-deleted-v0.11/reports/platform/reference-fingerprint-2026-12-10/README.md)。模板映射一致、上报 HTTP 200、原业务服务返回成功、有效身份和每个信号真实可用分别记录；不能互相替代。

通用真机采集和验证入口继续使用[设备验证文档](./device-verification.md)。取得真实数据后，经预检、停止设备、明确绑定、API/UA 验证和原业务消费验证再更新结论，不批量覆盖既有 519 个模板。
