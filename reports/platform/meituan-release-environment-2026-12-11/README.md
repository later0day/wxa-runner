# 美团安全基线网络 SDK 弹窗排查

2026-12-11，美团 `wxde8ac0a21135c07d`，导入包 1599、业务版本 10.48.1，基础库 3.18.2。

修复并部署了导入发布包错误使用 `develop` 环境标识的问题。**聚合接口仍返回真实 HTTP 403，推荐区仍在加载，不能算业务修复完成。**

## 原因和修改

手机发布包未提供 `envVersion`，运行器继承了源码开发项目的 `develop` 默认值。美团原包 `utils/request.js` 根据 `getAccountInfoSync().miniProgram.envVersion` 选择安全 SDK 环境，且只在 `develop` 时通过 `errorReport` 弹出“安全基线网络SDK报错”。修改前已在原包上重现用户截图中的弹窗。

- 导入小程序和小游戏：缺少有效环境元数据时使用 `release`；显式声明的 `develop`、`trial`、`release` 仍保留。
- 原生 `getAccountInfoSync` 与官方 SDK 使用相同环境、展示版本。源码开发项目继续使用 `develop`。
- 展示版本读取已有 `appContactInfo.user_version`，没有时保持未知空串，未把包构建号 1599 当作展示版本 10.48.1。
- 没有改写美团业务包、禁用全局弹窗、修改请求签名、伪造登录身份或把 403 改成 200。SDK 原有错误日志和真实响应保留。

## 原包验证

隔离实例复用原包、现有设备指纹和同一绑定代理，使用独立的全新存储。部署后另外在平台已有的美团设备中验证，沿用其原有保存数据。请求均由原业务代码自然触发。

| 检查 | 修复前原包 | 修复后隔离原包 | 部署后的原设备 |
| --- | --- | --- | --- |
| SDK / 原生账号环境 | develop / develop | release / release | release / release |
| 安全基线 SDK 弹窗 | 出现 | 未出现 | 未出现 |
| aggregate | 403、HTML Forbidden | 403、HTML Forbidden | 403、HTML Forbidden |
| 同代理、同域名 popWindow | 本次未捕获 | 200 | 200 |
| 浏览器崩溃 | 0 | 0 | 0 |
| 推荐内容 | 未验证成功 | 仍在加载 | 仍在加载 |

部署后的请求包含 `mtgsig`、`uuid`、`csecuuid`，但 `openId`、`openIdCipher`、`token` 的值为空。上游返回 `openresty` 的 150 字节 HTML Forbidden，平台代理错误标记为 false。**HTML 未说明拒绝原因，不能据此断定仅缺身份导致 403，也不能把代理同域名的 200 推广为该接口成功。** 原包内仍观察到读取未定义 `openId` 的错误；真实身份和聚合接口拒绝仍需后续联调。

证据保存请求字段名、身份字段是否非空、状态码、响应类型和大小，不保存代理密码、code、token 或签名原值。

- [修复前证据](before.json) / [原包弹窗截图](before.png)
- [修复后隔离证据](after-isolated.json)
- [部署后的原设备证据](after-deployed.json) / [部署后的截图](after-deployed.png)

## 回归与部署

本次相关回归 46 项通过：账号元数据 1 项、发布包 19 项、小游戏 11 项、设备平台浏览器验收 11 项、诊断源地址隐私 4 项。另完成 core 构建及类型声明生成、修改文件 oxlint、`git diff --check`。历史报告结构检查仍为 541 条报告项、184 条运行条件、46 条拼多多序列化输入、72 条 API 项，未将既有未通过业务项改判成功。

[设备平台与隐私回归结果](regression-tests.json)。这些测试验证运行器行为；保留真实 403 的错误处理测试通过，不表示美团接口业务通过。

部署前 SQLite 和密钥备份在服务器私有目录 `/root/wxa/platform-data/backups/meituan-release-env-2026-12-11/`，未提交到仓库。停止当前 1 个预览后重启原 `wxa-miniapp-preview.service`。部署后管理首页 HTTP 200，服务 active/running；现有 5 台设备的 appid、包绑定、代理绑定、指纹快照、wxid 和传输策略与备份一致。美团实测后正常保存并停止预览。[部署核验](deployment.json)

复验命令（需本机现有平台数据库及密钥，禁止接管已打开的美团设备）：

```sh
# 独立存储、原包和原代理
node scripts/check-meituan-release-preview.mjs
# 已部署平台的原设备，要求先停止该设备预览
WXA_MT_DEPLOYED=1 node scripts/check-meituan-release-preview.mjs
```

脚本退出成功表示环境标识、错误弹窗和崩溃检查通过，同时要求真实聚合请求已出现。上游是否成功单独输出为 `aggregatePassed`；本次为 **false**。本次结果不覆盖登录、推荐、下单等完整业务流程。
