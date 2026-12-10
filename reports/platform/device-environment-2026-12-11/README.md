# 设备环境验证（2026-12-11）

实现与数据格式见 [设备环境文档](../../../docs/device-environment.md)。仅四台专用验证设备显式启用；原指纹快照和共享模板不改写。LAN/录屏为持久化模拟值，定位为代理 IP 城市估计，不是新增真机采集证据。

## 实际设备结果

| 原包 | 启动时两次独立出口检查 | 实际 SDK 定位 / 业务 wx.request 出口 | LAN / 录屏重复读取 |
| --- | --- | --- | --- |
| 京东 900 | 一致 | 一致，HTTP 200 | 一致 |
| 拼多多 1878 | 一致 | 一致，HTTP 200 | 一致 |
| 美团 1599 | 一致 | 一致，HTTP 200 | 一致 |
| 小象超市 704 | 出口不一致，阻止启动 | 未通过，不执行业务 | 第一轮已读取一致；加保护后的本轮未执行 |

[最终原始结果](./devices.json)、[第一轮结果](./initial-devices.json)。第一轮小象定位服务看到 39.144.24.135，随后业务请求出口为 39.144.181.159；加上启动双重检查后再次发现不一致并阻止启动。没有自动换代理、直连或沿用上次位置。脚本以退出码 2 保留此未通过结果，未将安全拦截算作业务通过。

启动双重观察只检测当时的出口，不保证后续轮换代理始终不变；持续一致需要供应商固定出口/粘性会话。查询假设 WGS84，国内近似 GCJ02；accuracy=50000 是模拟精度字段，不是供应商精度承诺。

## 回归与部署

- 单元及管理接口测试 19/19：环境生成持久化、不修改模板、无代理拒绝、无效位置拒绝、出口变化拒绝、录屏状态、iOS/Android partialInfo、预览期间禁止修改。
- SDK / 浏览器及采集回归 36/36：platform 11、deviceCapabilities 11、deviceCapture 14；这些不全是端到端测试。
- 四个真实编译业务包经实际基础库读取环境字段；三项成功、一项因出口变化阻止。不同于四个业务全功能验收。
- 实际 UI 打开设备详情“环境模拟”，确认保存选项已回显：[截图](./ui.png)。
- core JS/DTS 构建、文档站构建、修改文件 lint、git diff --check 通过。文档站初次构建发现此前 5 个报告相对链接不属于站点路由，已改为仓库链接并重新构建通过。
- 根级 tsc 仍有 24 项已有诊断；按文件、错误码及首行消息比对无新增，见 [比对](./typecheck-comparison.json)。不称为根级类型检查通过。
- 已部署 user systemd 服务 wxa-miniapp-preview.service，后端 3000 HTTP 200、NRestarts=0；验证后释放全部测试预览。桌面转发端口属于宿主环境，本机 curl 不能验证宿主的 58075 转发链路。
- 变更前数据库在线备份保留在本地日志目录，不上传凭据/数据库。

复现命令：

```sh
pnpm exec vitest run tests/platform/deviceEnvironment.test.ts tests/platform/server.test.ts
pnpm exec vitest run tests/e2e/platform.test.ts tests/e2e/deviceCapabilities.test.ts tests/platform/deviceCapture.test.ts
node scripts/check-device-environment.mjs
```

最后一条命令会仅对四台计划内验证设备开启环境选项并执行真实代理检查，任何未验证项返回非零。不能针对正在预览的设备强制接管。

## 原生能力边界

- Wi-Fi：核实 SSID/BSSID/secure/signalStrength/frequency，补齐 partialInfo 平台差异；未自动捏造热点。
- 用户资料：整理实际 userInfo、rawData/signature/encryptedData/iv 等返回结构，未获得真实提供端。
- 美团原生风控：编译代码实际消费 result.fingerprint，部分受 mtShare/mmp 分支约束；没有真实响应，类型/编码/有效期未证实，不以 token 字符串替代。
- 加速度：启动成功和连续 x/y/z（g）样本是两种证据；整理采样流契约，未冒充真实传感器事件。
- 原“3 项失败、9 项缺真实事件”不能因模拟开关统一改判通过；上述原生身份、签约消费及真实事件仍需原路径与真实数据验证。
