# 提交合并与历史删除审计

审计日期：2026-12-09（Asia/Shanghai）。范围：当前 fork 截至 2026-10-29 的历史。

## 结论与范围

- main / origin/main 都是 `a386c4742c7e1e346ba991bdc3406269fb6ac68a`（v0.11.0），含 199 个可达提交；非浅克隆。
- 远端只有 main，未发现其他分支、tag 或 PR refs；GitHub API 返回该 fork 的 PR 列表为空。
- 对全部 26 个双亲 merge 分别用 `git merge-tree --write-tree <parent1> <parent2>` 重算：全部无冲突，计算出的文件树与实际 merge 提交完全一致。未发现人工解决合并时漏掉父分支内容的证据。
- `git ls-files --deleted` 为空；当前工作区没有删除已跟踪文件。
- 上述证据不能证明所有历史功能一直保留：普通提交仍可能主动改写或删除代码；未提交的旧工作区、从未推送的分支不在 clone 中。

## 独立 fork 对照

额外获取 `HongXunPan/wxa-runner` 的 main 到 `refs/audit/hongxunpan-main`，没有合并它或改变当前 main。
其与本地的 merge-base 正好是 a386c47；截至北京时间 10 月 29 日，它也包含相同的 4 个当天上游提交。
该 fork 此前多出的 4 个提交仅涉及它自己的 CI 同步/发布隔离；没有缺少的 packages/examples 产品代码。
它保留的 10 月 30 日至 11 月 6 日上游更新不属于本次指定日期范围，未合并。

## 历史中已不存在的路径（恢复前）

累计 22 个旧路径。已将它们在删除前最后一次修改的内容恢复到仓库外的 `/root/wxa/recovered-history/20261209/`，不会覆盖当前运行代码。

| 类别 | 数量 | 历史操作与证据 |
| --- | ---: | --- |
| 旧研究文档 | 3 | 19ca28b（10 月 15 日）提交正文明确写了删除旧文档，改为用户指南和开发指南 |
| examples/tabbar 示例 | 15 | 4ea9be2（10 月 20 日）正文明确写了删除未使用示例；现有 custom-tabbar 和 showcase 示例保留 |
| realLogin 模块及测试 | 3 | c2acebc（10 月 22 日）：模块拆到 devtoolsLogin.ts / wechatDev.ts，两个测试改名为 devtoolsLogin.test.ts；旧 CLI 参数保留别名 |
| showcase/app.wxss | 1 | 3a2992b（10 月 28 日）：改为 app.less，开启 less 插件，并新增对应测试 |

这些操作有明确的历史说明，不能仅凭路径消失认定为误删。

### 逐文件恢复索引

| 原路径 | 恢复内容所在提交 | 移除操作 |
| --- | --- | --- |
| `docs/CAPABILITY_GAP_ANALYSIS.md` | `2560988` | 19ca28b 2026-10-15 11:26:41 +0800 docs: README 只留帮读者做决定和上手的内容，细节移到 docs/；新增英文 README 和 CONTRIBUTING |
| `docs/REAL_LOGIN_SOLUTION.md` | `c012b85` | 19ca28b 2026-10-15 11:26:41 +0800 docs: README 只留帮读者做决定和上手的内容，细节移到 docs/；新增英文 README 和 CONTRIBUTING |
| `docs/WECHAT_AUTH_REVERSE_ENGINEERING_REPORT.md` | `c012b85` | 19ca28b 2026-10-15 11:26:41 +0800 docs: README 只留帮读者做决定和上手的内容，细节移到 docs/；新增英文 README 和 CONTRIBUTING |
| `examples/showcase/app.wxss` | `4ea9be2` | 3a2992b 2026-10-28 14:11:36 +0800 feat: 支持开发者工具的 less / sass 编译插件（useCompilerPlugins） (#87) |
| `examples/tabbar/app.js` | `b9b19e3` | 4ea9be2 2026-10-20 17:58:57 +0800 feat: 原生组件与 API 向开发者工具看齐（选视频、画布、picker、swiper 拖动） (#51) |
| `examples/tabbar/app.json` | `b9b19e3` | 4ea9be2 2026-10-20 17:58:57 +0800 feat: 原生组件与 API 向开发者工具看齐（选视频、画布、picker、swiper 拖动） (#51) |
| `examples/tabbar/app.wxss` | `b9b19e3` | 4ea9be2 2026-10-20 17:58:57 +0800 feat: 原生组件与 API 向开发者工具看齐（选视频、画布、picker、swiper 拖动） (#51) |
| `examples/tabbar/manifest.json` | `b9b19e3` | 4ea9be2 2026-10-20 17:58:57 +0800 feat: 原生组件与 API 向开发者工具看齐（选视频、画布、picker、swiper 拖动） (#51) |
| `examples/tabbar/pages/index/index.js` | `b9b19e3` | 4ea9be2 2026-10-20 17:58:57 +0800 feat: 原生组件与 API 向开发者工具看齐（选视频、画布、picker、swiper 拖动） (#51) |
| `examples/tabbar/pages/index/index.json` | `b9b19e3` | 4ea9be2 2026-10-20 17:58:57 +0800 feat: 原生组件与 API 向开发者工具看齐（选视频、画布、picker、swiper 拖动） (#51) |
| `examples/tabbar/pages/index/index.wxml` | `b9b19e3` | 4ea9be2 2026-10-20 17:58:57 +0800 feat: 原生组件与 API 向开发者工具看齐（选视频、画布、picker、swiper 拖动） (#51) |
| `examples/tabbar/pages/index/index.wxss` | `b9b19e3` | 4ea9be2 2026-10-20 17:58:57 +0800 feat: 原生组件与 API 向开发者工具看齐（选视频、画布、picker、swiper 拖动） (#51) |
| `examples/tabbar/pages/test/test.js` | `b9b19e3` | 4ea9be2 2026-10-20 17:58:57 +0800 feat: 原生组件与 API 向开发者工具看齐（选视频、画布、picker、swiper 拖动） (#51) |
| `examples/tabbar/pages/test/test.json` | `b9b19e3` | 4ea9be2 2026-10-20 17:58:57 +0800 feat: 原生组件与 API 向开发者工具看齐（选视频、画布、picker、swiper 拖动） (#51) |
| `examples/tabbar/pages/test/test.wxml` | `b9b19e3` | 4ea9be2 2026-10-20 17:58:57 +0800 feat: 原生组件与 API 向开发者工具看齐（选视频、画布、picker、swiper 拖动） (#51) |
| `examples/tabbar/pages/test/test.wxss` | `b9b19e3` | 4ea9be2 2026-10-20 17:58:57 +0800 feat: 原生组件与 API 向开发者工具看齐（选视频、画布、picker、swiper 拖动） (#51) |
| `examples/tabbar/project.config.json` | `b9b19e3` | 4ea9be2 2026-10-20 17:58:57 +0800 feat: 原生组件与 API 向开发者工具看齐（选视频、画布、picker、swiper 拖动） (#51) |
| `examples/tabbar/project.private.config.json` | `b9b19e3` | 4ea9be2 2026-10-20 17:58:57 +0800 feat: 原生组件与 API 向开发者工具看齐（选视频、画布、picker、swiper 拖动） (#51) |
| `examples/tabbar/sitemap.json` | `b9b19e3` | 4ea9be2 2026-10-20 17:58:57 +0800 feat: 原生组件与 API 向开发者工具看齐（选视频、画布、picker、swiper 拖动） (#51) |
| `packages/core/src/server/realLogin.ts` | `8caced3` | c2acebc 2026-10-22 18:33:06 +0800 feat: 支持插件页面（plugin://），--real-login 改名为 --devtools-login (#62) |
| `tests/e2e/realLogin.test.ts` | `73af4c5` | c2acebc 2026-10-22 18:33:06 +0800 feat: 支持插件页面（plugin://），--real-login 改名为 --devtools-login (#62) |
| `tests/integration/realLogin.test.ts` | `8caced3` | c2acebc 2026-10-22 18:33:06 +0800 feat: 支持插件页面（plugin://），--real-login 改名为 --devtools-login (#62) |

## 全部 diff 重放验证

将 HEAD 的 199 个可达提交按拓扑顺序逐个导出完整二进制 diff（包括新增、删除、改名后的文件变化）。
每个提交都在单独的临时 Git index 中从其第一父提交应用完整 patch，再计算文件树 hash。
结果：199/199 与各提交原有 tree hash 完全一致，0 个应用失败，0 个 tree 不匹配。
没有向当前工作区再次应用旧 patch，当前代码和本次流量面板改动得到保留。
这项验证确认 patch 的重放完整性；某次普通提交是否错误地改变了业务意图，仍需结合功能和测试判断。

完整 patch 及每条提交的重放结果、SHA-256：`/root/wxa/downloads/commit-diffs-20261029/manifest.json`。

## 流量面板和检查器

- 既有 199 个提交中没有 TrafficPanel.ts，也没有“网络流量”UI 的提交记录。
- 01d584f（#72）的 Network 面板特指浏览器 DevTools：代理路径与 Mock Service Worker 显示，不是应用内的流量列表。
- 元素检查器来自独立的 @open-wxa/wxa-inspector 包，不在此仓库的源码历史中。本次从镜像下载的安装包在 `/root/wxa/downloads/wxa-inspector-0.1.0.tgz`。
- 本次补的流量面板及检查器依赖不属于原有 199 个历史提交，现已保存在本地恢复提交 f6e7679。
- 检查器安装包现已纳入 vendor/wxa-inspector-0.1.0.tgz，package.json 使用相对路径，可在新机器重现安装。

## 可复核产物

- 完整 199 提交清单：`/root/wxa/downloads/commit-history.txt`
- 26 次 merge 重算明细：`/root/wxa/downloads/merge-audit.json`
- 恢复文件来源：`/root/wxa/recovered-history/20261209/manifest.json`
- 恢复归档：`/root/wxa/backups/deleted-history-files-20261209.tar.gz`
- 原有 Git 历史备份：`/root/wxa/backups/wxa-runner-20261209.bundle`

## 恢复前验证

- 完整 Vitest：75 个文件通过、1 个文件跳过；860 项测试通过、84 项跳过，0 失败。
- 跳过项目主要是缺少其他基础库版本（78 项）、地区数据（3 项）和服务市场所需新版基础库（3 项）；当前仅安装内置 3.7.0。
- Playwright fixture 测试：34 项通过（其中预期失败的错误检测用例由 test.fail() 标记），0 意外失败。
- git diff --check 通过。
- 测试日志：`/root/wxa/downloads/commit-audit-vitest.log`、`/root/wxa/downloads/commit-audit-playwright.log`。

测试不能覆盖所有真机能力或未曾写测试的功能。

## 按用户要求恢复到本地分支（后续操作）

用户明确要求将全部历史删除文件还原到本地后，创建 `fix/restore-deleted-v0.11` 分支。
22 个路径已实际还原到工作区原位置（不再只是备份），原始 blob 与恢复清单逐一相同。
保留 0.11.0 新实现；测试 runner 增加 realLogin 参数的兼容转发，使还原的旧 E2E 用例可运行。
检查器 tarball 已保存到 vendor/，依赖改为相对路径；package.json 新增 dev:showcase 启动脚本。
恢复后构建、lint 通过，恢复的登录测试和当前登录/示例浏览器回归共 31 项通过。

## 逐 commit 与当前文件内容核对（恢复后的完整快照）

审计对象固定为恢复提交 `f6e767929e3f297d37c83925ee2849572d0746e9` 及其全部祖先，共 200 个提交。

- 200/200 提交原始对象重新计算 hash 一致，200/200 完整 patch 从父版本重放后 tree 一致。
- 108 轮主线交付、92 个侧分支提交均有独立记录；26/26 merge 重算一致。
- 458 个历史文件路径目前全部存在，缺失为 0；22 个还原文件逐一与来源 blob 完全相同。
- 每条提交都记录新增/删除行数、父提交、变更文件的前后 blob、最终 blob 和该路径最后修改的提交。
- 166 个提交包含删除行。现存文件内被后续改写或删除的旧行仍保存在 Git 和完整 diff 中，未全部插回当前运行代码。
- 恢复后的完整 Vitest：77 个测试文件通过、1 个文件跳过；872 项通过、84 项跳过，0 失败。
- 跳过原因与前述相同：其他基础库版本、地区数据及服务市场环境条件不足。

逐提交可读清单：`reports/commit-content/audit.md`；机器可读证据：`reports/commit-content/audit.json`。
复核命令：`node scripts/audit-commit-content.mjs f6e7679`。

这份结果说明提交与文件历史完整、恢复清单齐全；不表示每条历史实现都应同时在 0.11.0 中生效。

## 后续运行与测试复核

2026-12-09 为恢复分支新增 10 项开发面板浏览器 E2E，修正 watch:false 时仍显示流量按钮的问题。
当前完整 Vitest 为 882 通过、84 跳过，Playwright fixture 为 34 通过，均无意外失败。
这次运行的是当前恢复版本，没有逐历史版本 checkout 跑 E2E。
详见 VERIFICATION.md、reports/commit-test-matrix.md 与 reports/current-test-results.json；上述历史内容审计的固定快照保持不变。
