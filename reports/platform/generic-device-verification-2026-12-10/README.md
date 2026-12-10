# 通用验证交付记录（2026-12-10）

这是验证工具及四个原设备的执行记录，**不是 22 项问题已经修复的结论**。使用原 CSV 模板，未注入虚构定位、Wi-Fi、IP、身份或事件。

- [通用执行说明](../../../docs/device-verification.md)：真机/开发者工具/runner 共用的 11 类 API 检查（映射原 13 失败 + 9 仅注册 = 22 项）。
- [原业务验收模板](../../../docs/verification/acceptance-template.json)：11 类 API、PDD 原 46 槽位（其中 7 条有条件）、9 个身份/原生/签约门槛。
- [执行清单](index.json)、[设备退出与配置检查](postcheck.json)。

## 运行结果

实际包：京东 900、拼多多 1878、美团 1599、小象 704，基础库 3.18.2。四台设备均跑完 11 类探针。每台结果为：PASS 0、FAIL 0、BLOCKED 3、UNSUPPORTED 4、NOT_TRIGGERED 4。

| 类别 | API | 当前处理 |
| --- | --- | --- |
| BLOCKED | getLocation、getUserProfile、getRiskControlFingerprint | 定位缺实际配置；资料未由真实点击调用；风控需原生契约和凭据，不伪造 |
| UNSUPPORTED | getConnectedWifi、getLocalIPAddress、getScreenRecordingState、startAccelerometer | 当前环境/模板无可用能力或原始数据，保留未通过 |
| NOT_TRIGGERED | 截屏、录屏变化、内存告警、加速度事件 | 监听注册成功，未取得所需真实回调；不算通过 |

每台报告中的 applicationChecks 是同一 API 契约向原 22 项的参考映射，不能据此说其他 app 的原消费路径也已执行。四台合计 44 个 API 探测不等于 44 个业务通过。

正式执行命令：

```sh
WXA_VERIFY_OBSERVE_MS=500 node scripts/check-device-verification.mjs reports/platform/app-fingerprint-chains-2026-12-10/plan.json logs/generic-device-verification-delivery-2026-12-10
```

本轮 500ms 是短观察，只用于执行接口及识别缺项；没有人工触发真机事件。正常真机流程默认观察 20 秒，可配置最长 60 秒。命令退出 2，未全部通过。

## 停止流程异常（独立保留）

最新完整轮次京东在“保存并停止预览”阶段超过 10 秒，index 将整轮标为 FAIL、probeCompleted=true，并保留接口报告。已观察到的存储 GET/POST 均为 200；超时时最后一个保存 Promise 仍未完成，不能据此认定所有待保存数据已落盘，也不能猜测服务端返回了失败状态。

美团此前两轮也在同阶段超时，最新一轮未超时；标记为间歇性问题，**未宣称修复**。其他应用本轮停止成功但接口依然不完整。脚本记录阶段、超时类别和存储 HTTP 状态，不导出原响应体/请求头或凭据。超时后仅释放本次租约，未接管其他预览。

四台最终均 stopped，指纹快照/模板引用/代理引用与运行前一致；临时本地维护会话为 0。正常业务执行可能更新自己的缓存；未声称应用存储完全未变。

## 工具验证

- 通用探针单测 17/17：原 13+9 映射、监听不冒充回调、录屏状态差异、Wi-Fi 平台范围、权限拒绝、初始化、超时、无效 IP、空资料对象、手势调用时序、原生风险显式契约、取消采样及退出清理、报告脱敏。
- 既有真机采集/导入回归 14/14。
- 实际 3.18.2 SDK 浏览器 E2E 1/1：示例页面可渲染，探针可执行，按钮完整观察 20 秒并生成报告，资料按钮实际点击不被判为业务登录。
- 离线 CLI 检查退出码 0/2、脱敏及业务与接口结论分离；目标文件 lint 和语法检查通过。
- 根目录 tsc 仍有原有 24 条诊断，与既有基线逐条相同：[对比](typecheck-comparison.json)，没有宣称全仓类型检查通过。

真实手机、有效账号、原生风险凭据、PDD 46 项有效值及小象签约消费仍需要对应真实来源和原业务证据；工具和模板已提供执行方式，不把这些缺口改判通过。
