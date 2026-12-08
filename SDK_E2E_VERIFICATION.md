# 基础库补全与微信联调验证

2026-12-09，恢复分支 `fix/restore-deleted-v0.11`。运行器保持 **0.11.0**，默认微信基础库升级为 **3.18.2**。

本文记录基础库补齐阶段的结果。后续已导入并运行目标发布包，全仓回归增加到 1103 项通过；当前启动和页面实测见 [COMPILED_APP_RUNNING.md](COMPILED_APP_RUNNING.md)。

| 验证 | 结果 |
| --- | --- |
| 全仓库 Vitest | **1092 通过，0 跳过，0 失败；85 个文件全部通过** |
| 其中浏览器 E2E | 398 通过，包含原生小程序、uni-app、HMR、查看器、网络面板等 |
| 上轮 84 个跳过项 | 全部匹配到实际通过的用例，逐项记录见下方 JSON 的 `resolvedSkips` |
| 服务市场协议 E2E | 3.7.1 / 3.8.8 / 3.18.2，合计 9 项通过 |
| 插件页面 E2E | 主包和分包的跳转、参数、请求、图片共 8 项通过；3.7.0 另跑同样 8 项通过 |
| Playwright fixture | 35 项符合预期，0 意外失败、0 跳过、0 flaky；含 3 项刻意验证错误的预期失败 |
| 构建、lint、文档站 | 全部通过；13 个文档章节返回 200，无页面异常 |
| 外部安装 | 5 个 0.11.0 tarball 在新目录用 npm 安装，确认地区数据随包发布，离线基础库兜底及浏览器渲染、点击验证通过；仅 dry-run，没有发布 npm |
| 当轮 showcase 预览 | 基础库 3.18.2，检查器返回 200，无运行时错误；此后 3000 端口已切换为目标小程序 |

机器可读结果、全部用例标题、84 项对应关系、官方基础库下载地址和签名验证记录、源码 SHA-256：
[完整记录](reports/sdk-e2e/2026-12-09.json)。原始输出在 `logs/full-sdk-complete.*`、`logs/playwright-sdk-final.*`、`logs/release-sdk-complete.log`。

## 84 项的补全方式

- 78 项历史兼容用例：下载并校验官方 2.32.3、3.3.4、3.5.8；加入 3.7.1、3.8.8、3.18.2 的真实基础库矩阵，保留版本差异检查。
- 3 项地区用例：从官方开发者工具 2.02.2609250 提取省市区、街道数据，随 extractor 包提供 Linux / CI 兜底；来源和哈希保存在 `packages/extractor/resources/region/source.json`。
- 3 项服务市场用例：补齐新版基础库，并扩展到三个真实 SDK 版本验证成功、业务错误及登录失效响应。

本次同时修复新版 SCL 引擎的 `loadWAFile` WASM 读取、Worker 异常重复交付及控制消息误报、分包插件总表、页面和图片路由。CI 会下载官方签名的七个版本；下载失败直接失败，不以跳过伪装通过。

## 真实微信的状态

对目标 appid **wx336dcaf6a1ecf632** 执行了本机诊断：appid 格式正确、基础库和地区数据齐备，但 `authentication.state=missing`、`login.state=blocked`。当前环境没有开发者工具登录态，也没有 `WECHAT_DEV_TICKET`，因此没有发送空票据请求，更没有取得真实 code。

这个 blocked 只表示原有开发者工具登录探测不能完成，不是运行小程序的前提。用户后续指定使用独立的 `wxid + appid → code` API；当前先运行发布包，未开启 `--devtools-login`。

服务市场和插件的 E2E 使用真实 SDK、受控微信响应；手机号的接口测试也使用受控响应。这些验证不代表真实微信业务权限已通过。真实登录、手机号授权、服务市场开通、线上插件授权仍待有权限的开发者身份实测。

```bash
# 只输出状态，不输出票据或 code
node packages/cli/bin/wxa-runner.js doctor --appid wx336dcaf6a1ecf632 --baselib 3.18.2 --probe-login

# 源码项目及有效票据就绪后，启用真实接口
node packages/cli/bin/wxa-runner.js dev /path/to/source-project --baselib 3.18.2 --devtools-login
```

Linux 可通过本机环境变量 `WECHAT_DEV_TICKET` 使用已有有效票据，票据对应账号还须具有该 appid 的开发者权限。不要提交票据或发送到聊天里。

用户提供的两个归档已下载并检查可读：目标应用版本 965，129 个 wxapkg、527 条页面索引、126 个分包、13963 个包内条目；10 个插件均归属分包。完整归档的 SHA-256 与 URL 中的内容哈希一致。
[包检查记录](reports/sdk-e2e/wx336dcaf6a1ecf632-package.json) 保存了实际哈希和格式结论。下载文件保存在 `/root/wxa/downloads/wx336dcaf6a1ecf632/`，未提交应用代码或 Android 账号数据。

手机 `wxapkg + pagesidx` 是编译缓存，没有原始 WXML。后续新增发布包适配器后，目标应用已导入 `/root/wxa/apps/wx336dcaf6a1ecf632-full` 并在 3000 端口运行，7 个插件直接使用本地缓存。首页、机票、酒店、火车票、我的和订单已完成点击检查；真实登录仍留待独立 API 集成，详细范围和剩余限制见 [运行记录](COMPILED_APP_RUNNING.md)。

## 复现

```bash
pnpm install --frozen-lockfile
pnpm setup:baselibs
pnpm build
pnpm test:docs:prepare
WXA_CHROME=/path/to/chrome pnpm test
WXA_CHROME=/path/to/chrome pnpm test:playwright
pnpm dev:showcase
```

`pnpm setup:baselibs` 无需登录，下载后验证官方 RSA 签名，保存到 `~/.wxa-runner/WeappVendor`，并记录 SHA-256；不把 SDK 大文件提交到仓库。
