# 拼多多白屏：业务风控 H5 被设备网络策略阻止

**后续已增加独立源 H5 承载能力，当前行为与复验结果见 [H5 渲染复验](../h5-rendering-2026-12-11/README.md)。以下保留此前阻止阶段的诊断记录。**

2026-12-11，appid `wx32540bd863b27570` v1878。已部署提示与布局修复，服务 HTTP 200。

复制当前设备的配置、存储、Cookie 和文件到临时平台复现，保持相同 appid、包、指纹、代理及 code API，不接管正在使用的预览。实际首页已有分类、搜索等内容，但业务随后自动跳到 `package_d/risk_control/risk_control`，该页只包含 web-view，src 指向 `https://mobile.yangkeduo.com/psnl_verification.html`。原包代码在收到 token 后生成这个 H5 地址，等待 risk_verification 消息再刷新业务；没有把白屏归因于分包缺失或 JavaScript 崩溃。

运行器的设备模式明确禁止无法通过设备代理接管的外部网页导航。updateHTMLWebView 原本只返回失败，留下空 iframe，没有向用户解释，因此出现白屏。

## 修复

- 被阻止的 web-view 显示本地说明页面，说明原因与目标域名；不显示完整地址、查询参数或验证 token，不附外部链接。
- 说明页面的 load 不冒充业务 H5 的加载成功；继续返回原生 API 失败，不直连、不绕过风控、不伪造验证消息。
- 管理页工具栏支持换行，按钮禁止文字折成竖排。

## 验证及限制

- 16 项 E2E 断言通过：12 项平台管理与网络用例、4 项原有 web-view 用例。新增验证阻止后的可见提示、不请求外站、不泄露 token、不触发 bindload，以及 900 px 视口的按钮布局。
- 使用复制的原设备状态重新打开原风控页；为保证路由可重现，必要时重放此前实际产生的路由参数。原包 web-view 现在显示阻止原因，无运行器错误。详见 [before.json](./before.json)、[after.json](./after.json)。元数据没有记录 token。
- 部署后真实浏览器检查管理页：900 px 下 12 个操作按钮均保持横向标签。见 [deployed-ui.json](./deployed-ui.json)、[regression.json](./regression.json)。
- **风控验证与商品业务没有修复为通过。** 该验证仍需原生微信环境，或后续实现满足代理和隔离要求的 H5 承载能力；本次只消除无解释的白屏，没有开放外站直连。

部署前备份数据库与密钥并停止预览，已保存数据、配置、包和代理保留。
