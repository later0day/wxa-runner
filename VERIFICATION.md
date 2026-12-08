# 当前恢复分支的运行与验证

最后验证：2026-12-09，Linux x86_64、Node 22.23.2、Chromium、微信基础库 3.18.2。**1092 通过、0 跳过、0 失败**，原 84 项已全部补齐并执行，详见 [SDK_E2E_VERIFICATION.md](SDK_E2E_VERIFICATION.md)。

首次文档扩展回归的历史记录见 [DOCS_E2E_VERIFICATION.md](DOCS_E2E_VERIFICATION.md)。下方 882/34 是更早的恢复阶段记录，保留作历史证据。

## 部署状态

当前只部署了本机开发预览，没有发布外网，也没有配置开机自动启动。
服务监听 0.0.0.0:3000，检查器地址为 http://localhost:3000/__wxa-inspector__/ 。
应用内浏览器使用现有转发地址时，刷新当前标签页即可。

从本分支重新启动：

```bash
pnpm install --frozen-lockfile
pnpm build
pnpm dev:showcase
```

运行日志在 logs/showcase.log。检查器安装包位于 vendor/wxa-inspector-0.1.0.tgz。
恢复分支为 fix/restore-deleted-v0.11，已有 origin 上的同名备份；最新文档回归记录见 DOCS_E2E_VERIFICATION.md。

## 验证结果

| 检查 | 结果 |
| --- | --- |
| pnpm build | 全部工作区构建通过 |
| pnpm lint | 通过，无警告 |
| Vitest 全量 | 882 通过、84 跳过、0 失败；78 个文件通过、1 个文件跳过 |
| 其中真实浏览器 E2E | 194 通过、83 跳过；已包含在上述 882/84 中 |
| Playwright fixture | 34 通过、0 意外失败；包含 3 个预期失败的错误检测用例 |
| 本次新增浏览器用例 | 10/10 通过；已包含在上述 E2E 中 |
| 实际预览进程 | 检查器和 app-info 返回 200；18 页、基础库 3.7.0；浏览器中 Mock 请求显示 200，页面和运行时错误均为空 |
| Git | git diff --check、git fsck --full --strict 通过 |

Vitest JSON 顶层汇总在本版本中把跳过用例计入通过数；这里逐项读取 assertionResults.status，与终端的 882/84 一致。

## 基版及后续改动

基版是 v0.11.0（a386c47）。没有为每个历史版本分别 checkout 并运行 E2E。

| 提交/功能 | 当前版本的验证与边界 |
| --- | --- |
| f6e7679：恢复 22 个历史删除路径 | 来源 blob 已逐个核对；旧 realLogin 的集成和浏览器回归通过。旧模块作为历史文件保留，运行时继续使用 0.11 的新版登录实现 |
| f6e7679：流量面板 | 新增真实 wx.request 驱动的浏览器测试，验证 Mock、真实代理 POST、请求与响应头/体、等待与完成、网络失败、取消、过滤、清空、迟到响应、二进制、超长 ASCII 响应、500 条上限和刷新清空 |
| f6e7679：检查器安装与启动 | 验证实际扩展页面、高亮框、WXML 文件行列、调用编辑器适配器、Escape 退出、退出后的业务点击、内嵌流量面板；实际启动命令也做了浏览器检查 |
| e3359d3：审计工具和报告 | 没有运行时功能变更；已有逐提交对象、patch 重放、merge tree 核对记录。它不构成逐版本 E2E |
| 本次修正 | 发现 watch:false 模式仍出现流量按钮，增加明确的启用标记；开启监听时显示，关闭时隐藏，浏览器用例均通过 |
| 基版较新的查看器、less、启动阶段报错提示 | viewer.test.ts、showcase.test.ts、forwardConsole.test.ts 当前浏览器用例通过；编译和扩展的其他边界另有单元/集成测试 |

完整新增用例：[restoredDevtools.test.ts](tests/e2e/restoredDevtools.test.ts)。
逐提交测试路径清单：[commit-test-matrix.md](reports/commit-test-matrix.md)。
该清单覆盖内容审计快照中的全部 200 个提交：92 个提交改动 packages/*/src，其中 50 个没有直接新增/修改 E2E 文件。不能仅凭“有测试文件”或“全量测试通过”推定每个提交的所有功能都覆盖了。

## 尚未验证的部分

- 84 项跳过：其他基础库版本 78 项、开发者工具地区数据 3 项、需要更新基础库的服务市场 3 项。没有把跳过项算作验证通过。
- 登录、插件和服务市场测试使用受控接口或 Mock；没有用真实微信账号完成线上登录、插件下载及服务市场交易。实际预览也会提示示例插件需要开发者工具登录态。
- 检查器的编辑器适配器经过真实 UI 点击验证，但服务器没有桌面编辑器，未启动真实 VS Code 等外部编辑器。
- 恢复的旧 tabbar 示例此前验证过启动，尚未给其每个按钮补齐独立浏览器断言。旧 app.wxss 的文件内容已恢复，开启 less 时仍按当前编译规则采用 app.less。
- 流量 UI 仅覆盖 wx.request；uploadFile、downloadFile 和 WebSocket 不在该列表范围内。
- 没有运行每个历史提交，也没有验证所有真机或微信线上能力。

## 复跑与证据

```bash
export WXA_CHROME=/root/.cache/ms-playwright/chromium-1248/chrome-linux64/chrome
pnpm test
pnpm test:playwright
# 只检查本次补的开发面板：
pnpm exec vitest run tests/e2e/restoredDevtools.test.ts
```

当前逐文件统计：[current-test-results.json](reports/current-test-results.json)。
完整原始输出在 /root/wxa/downloads/verified-vitest.log、verified-vitest-results.json、verified-playwright.log、verified-playwright-results.json。
实际预览截图在 /root/wxa/downloads/verified-live-preview.png。
历史内容审计继续以 [COMMIT_AUDIT.md](COMMIT_AUDIT.md) 和固定快照为准；本次没有覆盖旧审计结果。
