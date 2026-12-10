# 四份 diff 对应业务全项核查：2026-12-11

已备份后删除原有 **18 台设备**，重新创建并保留 **4 台**：京东 900、拼多多 1878、美团 1599、小象超市 704。使用最新保存的「通用参考 · iPhone 12 · iOS 18.6 · 微信 8.0.63」，每台独立快照、固定包版本、独立代理；runner 0.11.0 / 实际基础库 3.18.2。没有 wxid 或可用的真实 code API 身份。

**结论：逐项有记录，尚未全部通过。** 模板/API 映射一致不能替代真实业务、原生凭据、行为样本或后端验收。该模板是公开规格和 CSV 参考，**不是新采集的真实设备指纹**。定位是同代理 IP 的城市近似；LAN、录屏状态是显式设备模拟；不伪造 Wi-Fi、传感器、微信身份或风险放行票据。

## 完整索引与本轮范围

重新取得四份原始 HTML：均 HTTP 200，SHA-256 与前次原件相同，见 [原件链接与哈希](./sources.json)。提取 **541 行**，分配唯一行号；其中 **184 行**涉及本轮指纹、wx、完整性、行为、身份及消费链，其余版本/文件/编译噪声/接口清单等行保留静态参照，没有冒充功能 E2E 通过。

| 对应业务 | 新设备 ID | 原报告全部行 | 其中检测相关行 | 逐行结论 |
|---|---|---:|---:|---|
| 京东 900 | `3cad74e8-7588-4e38-94eb-68d9cad51171` | 229 | 26 | [京东](./jd.md) |
| 拼多多 1878 | `784ed26c-e1f6-4105-abb3-ef4c5fe54690` | 188 | 119 | [拼多多](./pdd.md) |
| 美团 1599 | `4f787f6a-0d88-4a78-98eb-6531c20cf1c5` | 41 | 18 | [美团](./meituan.md) |
| 小象超市 704 | `f0412d08-77a2-4bce-b6be-45dae6ad176b` | 83 | 21 | [小象](./xiaoxiang.md) |

机器可读完整表：[541 行原文、结论、证据关联](./report-items.json)。旧包比较中的 MD5/词频/新旧原始模块哈希不由重编译 define 文本的哈希替代；本轮没有重新执行全部旧版差分和 130 个京东分包的全部业务功能。

## 实际做了哪些验证

- 四台设备分别真实启动官方 SDK，先观察原业务，再单独做 API 探针；没有把主动探针计为原业务调用。
- 每台 43 个来源字段，共 **172 次映射检查，0 差异**；实际业务 native 返回抽样中的可比字段共 **1,453 次，0 差异**。这是字段实例/样本数，不是独立函数数；后者排除动态几何，动态几何另做原始报文验证。[字段及来源策略](./template-checks.json)
- SDK 系统、权限、设备、窗口、电量、网络、UA、亮度、剪贴板、存储及 Canvas 实测；业务请求和渲染资源的代理回显均为 HTTP 200，UA 与保存模板一致。额外对 519 个旧 CSV 模板做 21,535 次原生映射检查，**没有称为 519 台设备的业务 E2E**。
- 原报告 **72 个“应用×wx接口”条目**分别列出 SDK 探针、共享 native 调用和原始 public wx 调用栈，另加传感器、Soter、会话、辅助功能等隐含能力。[完整接口结果](./wx-api-checks.json)
- 原 public wx 函数身份不替换，用 CDP 函数调用断点取业务模块/调用栈。断点在初始启动后附加；拼多多预先缓存的引用与未触发分支不能由这个观察器完整捕获，**没有观察到 public 调用不等于未执行**。共享 native 入口也不能区分所有同步/异步变体。[调用栈与限制](./public-wx-callers.json)
- 首页、搜索、地址、个人、登录、商品、订单、金融会员、签约等原路由逐个导航、触控/滚动/输入、读取原模块 V8 函数覆盖。另对拼多多报告列出的 12 个原模块分别保留 V8 执行/函数覆盖证据，再走访京东 Jcap 宿主页和两个 UAP 页面、拼多多风险页、美团余额/充值/袋鼠页。[附加路径](./challenge-paths.json)
- 原模块执行次数不等于分支全覆盖。没有商品/订单/挑战 ID 的页面、登录重定向、JD 一次失效的优惠券测试路径均保留原结果，没有改为成功。当前脚本已将未来默认失效路径换成实际存在的 Jcap 宿主路径。

72 个原报告接口的本轮结果为 **57 个 SDK 返回/回环等成功条目、6 个失败、9 个仅监听注册**。这些成功条目不等于 57 个业务 E2E 通过；位置/LAN/录屏仍带上述来源限制。6 个失败是：京东 Wi-Fi、用户资料；拼多多用户资料；美团 Wi-Fi、微信原生风控；小象加速度启动。9 是应用与接口的组合条目数，不是 9 种独立事件。

## 实测发现并修复的运行器问题

拼多多原业务启动时将 `sys.windowHeight=753` 缓存进上报，页面就绪后的 API 却返回 760。原因是 `Host.start` 先启动逻辑层，后设置首屏导航/tabBar。现已在创建 appservice iframe 前应用目标页布局。

新增三个真实 SDK 用例覆盖「自定义导航+原生 tab」「自定义导航+自定义 tab」「原生导航+原生 tab」：**修复前 3/3 失败，修复后 3/3 通过**。修复后四设备重跑，再对拼多多 **5 份原始编码 POST** 解码，**240 次可比字段检查，0 差异**；业务缓存和就绪 API 均为 760。[修复前后报文证据](./geometry-regression.json)

## 拼多多 46 项：逐槽核对实际编码包

原始 `To()` 入参在业务导航中取到 12 份，另外对实际 `0a + base64url(zlib(KV))` POST 在内存解码。没有保存原始 token/payload，仅保存类型、字段名、长度、空值状态及映射比较。

最新 5 包每包 40 个槽位，46 项逐一记账：[46 项详细结果](./pdd-fields-verification.json)、[实际报文元数据](./pdd-wire.json)。本轮分类：**18 项有值但未证明语义有效、13 项空值、8 项编码默认值、6 项条件未发送、1 项 expired 会话**。

- `sys/deviceInfo/batteryInfo/networkType/localip/rendererUserAgent` 原始报文可比字段与 API/模板核对一致；LAN 是标记模拟值。
- `location={}`：即使 `wx.getLocation` 探针成功，原业务采集/上报没有填入位置，仍是消费链缺口。
- 传感器序列、`move/modelMove`、WMPF、hooks 等为空；`inputEvents` 结构存在也没有证明非零采样和 CRC32 有效。
- `uid/jsCode/loginFlag/apiLoginFlag` 等身份槽未有效建立；`wxSessionState=expired` 不算有效会话。
- 截屏、录屏变化、真实内存告警及条件字段不能由随机录屏状态或空数组替代。
- 原业务 `rfp/anti_content/anti-content` 非空，pfb 服务也实际返回过 `success=true/errorCode=200`；这只证明该上报接口给出成功响应，**不证明每个空字段或整个风险评估通过**。部分业务仍收到 `403/424 + error_code=40001`。

## 各业务当前未通过的部分

| 业务 | 具体结果 | 尚缺的闭环 |
|---|---|---|
| 京东 | 首页有商品内容；h5st、eid、x-api-eid-token 原请求字段已观察；部分 client.action 仍有传输失败 | 有效登录、真实 Jcap 挑战、UAP 任务、Wi-Fi 真值、用户资料提供端；未证明全部签名后台接受 |
| 拼多多 | 原 SDK、真实 pfb、rfp/anti-content 有运行证据；商品区本轮仍有骨架及业务 403/424 | 真实账号会话、location 写入原采集链、有效行为/传感器数据、真实风险挑战与恢复票据 |
| 美团 | jsguard/DFP 服务返回过 code 0/200 及非空 dfp；首页聚合接口 403，页面提示数据加载失败 | `openId` 缺失异常、有效金融 openIdToken、原生风险 fingerprint、Wi-Fi、Soter、传感器与真实 Yoda 挑战 |
| 小象 | DFP/同步指纹服务返回过 code 0/200 和非空 fingerprint；门店 LBS 接口 403，首页仍骨架 | 有效门店/身份、签约别名初始化、真实签约上下文；不能将 HTTP 回显或 DFP token 非空判成首页/签约成功 |

后端 403 的具体拒绝策略未得到业务方证明，不能单凭此归因于某一模板字段，也不能承诺随机补值会解除拒绝。[请求字段与应用响应元数据](./request-responses.json)

小象新增两条消费链均专门执行：

1. **contract/deductSign**：原 onLoad 执行，但 `nb_fingerprint` 仍 undefined。只读诊断确认 `$jsGuardPromise` 与 DFP 实例已经建立，`getApp().finger` 却 undefined；原 `7042.js` getter 报 `Cannot read properties of undefined (reading 'then')`。源码中该别名由 `initFinancePay` 建立，并关联 `LOGIN_SUCCESS`；本轮没有伪造该事件或人工填别名。[原函数诊断](./finance-context.json)
2. **商详/评论两份 getMemberSign**：原函数执行到 `/mallmember/member/autopay/purchase-process` 参数构造；`fingerprint` 非空、经纬度及 `signPlatform=iphone` 有值，但 `poiId` 缺失，cardId 为明确审计标记。请求用审计规则 **HTTP 599 阻断**，未实际扣款/签约，没有假成功。[小象原消费者证据](./xiaoxiang-evidence.json)

真实事件/身份缺口所需数据格式与来源见仓库 [设备环境说明](../../../docs/device-environment.md)。Wi-Fi 需要真实 SSID/BSSID；传感器需要带时间与采样来源的数据；账号/code、微信原生风险 fingerprint、Soter 和挑战票据要由相应真实服务返回，不能从参考模板派生。

## UI、服务与复现

[最终设备列表](./devices-ui.png) / [API+UI成员核对](./devices.json)：原18个ID均不存在，只有4台新设备，最后全部停止预览；配置保留，点击详情可打开。首屏截图：[京东](./jd-business.png)、[拼多多](./pdd-business.png)、[美团](./meituan-business.png)、[小象](./xiaoxiang-business.png)。截图保留骨架、错误提示和缺图的实际表现。

SDK 可用时间约 3.8～5.2 秒，包含启动环境查询；**不是业务界面就绪耗时，也不表示业务已加载完成**。3000 服务已部署本次修复，最终 HTTP 200、systemd active/running、NRestarts=0；没有将此前业务兼容/OOM记录改为通过。

旧设备的 SQLite、密钥与设备文件备份位于本机忽略目录 `logs/full-diff-business-2026-12-11/private-device-backup/`，不进入 Git。原始 HTML、私有运行日志也保留在本机。公开报告只保留可核查的脱敏结果。

验证结果：core 构建成功；仓库 lint 成功；**39 项 SDK/E2E 回归 + 4 项解码单测通过**；541 行、184 项检测行、72 接口条目、46 个序列化字段的完整性断言通过。E2E 涵盖启动几何、设备能力/采集导入、custom tab、编译分包按需加载。没有把这些回归测试代算成业务全部通过。

已存在 plan 时无需再次删除设备。复验脚本按序运行，避免同一设备预览租约相互占用：

```sh
export WXA_LIVE_AUDIT_OUTPUT=logs/full-diff-business-2026-12-11
export WXA_CHAIN_OUTPUT="$WXA_LIVE_AUDIT_OUTPUT"
python3 scripts/extract-diff-report-tables.py
node scripts/check-live-device-fingerprints.mjs
node scripts/summarize-live-fingerprint-audit.mjs
node scripts/check-app-fingerprint-requests.mjs
node scripts/check-pdd-fingerprint-serializer.mjs
node scripts/check-reference-device-events.mjs
node scripts/check-diff-business-paths.mjs
node scripts/check-original-wx-callers.mjs
node scripts/check-pdd-wire-report.mjs
node scripts/check-xiaoxiang-finance-context.mjs
node scripts/check-diff-device-list.mjs
WXA_CHAIN_REPORT="$WXA_CHAIN_OUTPUT/baseline" node scripts/summarize-app-fingerprint-chains.mjs
python3 scripts/summarize-full-diff-business.py
node scripts/check-full-diff-report.mjs
```

附加 challenge-paths 使用本轮保留的参数化运行记录；汇总器要求保留 `before-startup-geometry-fix/` 作为回归对照。删除脚本只有显式 `--delete-all-existing-devices` 才执行，并在存在 reset.json 时拒绝再次重置。
