# 提交与当前测试的对应清单

日期：2026-12-09。历史范围为内容审计快照 f6e7679 及其祖先，共 200 个提交（原有 199 个，加恢复提交）。

这份表通过提交改动路径查找测试文件，再填入当前工作区的运行结果。它没有逐历史版本 checkout 运行，也没有证明每个提交的每项功能均有断言。合并提交与侧分支提交可能对应同一批测试。文件名相同也不表示测试内容与旧版本相同。

- 当前 Vitest 实际断言结果：882 通过、84 跳过、0 失败。按 assertionResults.status 统计，不使用 Vitest 1.x JSON 顶层把 skipped 计入 passed 的汇总值。
- 涉及 packages/*/src 的提交 92 个，其中 50 个没有直接新增/修改 E2E 文件。这不等于没有其他 E2E 覆盖，但仍不能声称已逐功能完整验证。
- “其他”包括发布元数据、文档、配置、示例、仅测试或工具等；不能一概视为没有功能变化。
- 当前结果来自 reports/current-test-results.json；原始日志与完整 JSON 保存在 /root/wxa/downloads/verified-vitest*。
- 后续 e3359d3 只保存内容审计工具和报告，没有运行时功能变更。本次又补充 restoredDevtools.test.ts 的 10 项浏览器 E2E，覆盖恢复提交中的流量面板和检查器，并修正流量按钮在 watch:false 模式下出现的问题。
- 此表中的 tests/playwright 文件另由 Playwright fixture 测试运行，结果见 VERIFICATION.md，不计入对应行的 Vitest 数字。

| 提交 | 路径分类 | 本提交直接改动的浏览器测试（排除删除动作） | 这些文件在当前版本的 Vitest 结果 | 本提交直接改动的其他测试 |
| --- | --- | --- | --- | --- |
| `b9b19e3` feat: run mini programs in the browser on the official base library | 源码 | [showcase.test.ts](../tests/e2e/showcase.test.ts) | passed=18 | [devserver.test.ts](../tests/integration/devserver.test.ts), [proxy.test.ts](../tests/integration/proxy.test.ts), [apis.test.ts](../tests/unit/apis.test.ts), [builder.test.ts](../tests/unit/builder.test.ts), [compiler.test.ts](../tests/unit/compiler.test.ts), [extractor.test.ts](../tests/unit/extractor.test.ts), [project.test.ts](../tests/unit/project.test.ts), [runtime.test.ts](../tests/unit/runtime.test.ts) |
| `607d303` fix: 广告 API 缺伴生 SDK 子包时不再阻断页面 | 源码 | [sdkStubs.test.ts](../tests/e2e/sdkStubs.test.ts) | passed=1 | [sdkStubs.test.ts](../tests/unit/sdkStubs.test.ts) |
| `a345afc` feat: 默认模拟 iPhone X，外壳还原刘海屏质感 | 源码 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | [apis.test.ts](../tests/unit/apis.test.ts) |
| `23c6f46` feat: Playwright 测试可跨跳转定位当前页，并提供 __wxa_test_api__ 类型声明 | 源码 | [sdkStubs.test.ts](../tests/e2e/sdkStubs.test.ts), [showcase.test.ts](../tests/e2e/showcase.test.ts) | passed=19 | — |
| `60f130d` test: setup 启动前环境准备的验收场景 | 其他 | [setup.test.ts](../tests/e2e/setup.test.ts) | passed=3 | [setup.test.ts](../tests/integration/setup.test.ts), [setup.test.ts](../tests/unit/setup.test.ts) |
| `a82ec85` feat: setup 在小程序启动前预置存储、覆盖原生 API | 源码 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | [setup.test.ts](../tests/integration/setup.test.ts), [setup.test.ts](../tests/unit/setup.test.ts) |
| `12ee1a1` test: 热更新保留页面状态的验收场景 | 其他 | [hmr.test.ts](../tests/e2e/hmr.test.ts) | passed=20 | [hmr.test.ts](../tests/unit/hmr.test.ts) |
| `b9eb842` feat: 页面与组件 WXML、页面 JS 热更新，保留页面状态 | 源码 | [hmr.test.ts](../tests/e2e/hmr.test.ts) | passed=20 | — |
| `192362e` test: uni-app 场景的热更新验收（重写未变文件、Component 页面、组件 JS） | 其他 | [hmr.test.ts](../tests/e2e/hmr.test.ts) | passed=20 | [hmr.test.ts](../tests/unit/hmr.test.ts) |
| `f204993` test: 构建进行中有新变化时另起构建；渲染层热更新模板不含样式 | 其他 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | [builder.test.ts](../tests/unit/builder.test.ts) |
| `ef06a41` feat: 热更新支持 uni-app 等 Component 构造的页面，按内容判断改动 | 源码 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `e57606f` fix: 页面样式里的 env(safe-area-inset-*) 按页面窗口取值 | 源码 | [showcase.test.ts](../tests/e2e/showcase.test.ts) | passed=18 | [builder.test.ts](../tests/unit/builder.test.ts) |
| `cdd3c3b` test: @import 的共享样式文件参与编译 | 其他 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | [builder.test.ts](../tests/unit/builder.test.ts) |
| `15f2035` fix: 项目里的 wxss 全部交给 wcsc，@import 的共享样式不再报找不到 | 源码 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `0ce302b` test: setup 拦截请求（network.routes）的验收场景 | 其他 | [setup.test.ts](../tests/e2e/setup.test.ts) | passed=3 | [setup.test.ts](../tests/unit/setup.test.ts) |
| `4c3e760` feat: setup 支持拦截 wx.request（network.routes） | 源码 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | [setup.test.ts](../tests/unit/setup.test.ts) |
| `541f71e` test: 拦截规则模拟网络延迟，延迟中可以 abort | 其他 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | [setup.test.ts](../tests/unit/setup.test.ts) |
| `bbe28b1` feat: 拦截规则支持 delay 模拟网络耗时 | 源码 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `ca1c896` feat: 模拟器可按窗口缩放手机，页面隐藏滚动条 | 源码 | [showcase.test.ts](../tests/e2e/showcase.test.ts) | passed=18 | — |
| `a7fc30c` docs: 说明伴生 SDK 子包占位的设计 | 其他 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `c012b85` docs: 真实 wx.login code 获取方案调研 | 其他 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `ad60421` test: 旧版 canvas 绘制、导出图片与拍照的验收场景 | 其他 | [media.test.ts](../tests/e2e/media.test.ts) | passed=9 | [devserver.test.ts](../tests/integration/devserver.test.ts) |
| `e6f4eb9` fix: 旧版 canvas 可以绘制：不指定目标的 publish 发给所有页面，内置组件样式在首屏渲染前注入 | 源码 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `9ea9de3` feat: canvas 导出与拍照的临时文件存到开发服务器，返回可直接显示的地址 | 源码 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `9a2e9c2` test: picker 选择器（普通、日期、时间、多列、地区）的验收场景 | 其他 | [picker.test.ts](../tests/e2e/picker.test.ts) | passed=5；skipped=2 | [devserver.test.ts](../tests/integration/devserver.test.ts), [extractor.test.ts](../tests/unit/extractor.test.ts), [picker.test.ts](../tests/unit/picker.test.ts) |
| `5473f37` feat: picker 选择器由宿主弹出，支持普通、多列、日期、时间和地区 | 源码 | [picker.test.ts](../tests/e2e/picker.test.ts) | passed=5；skipped=2 | — |
| `ab20371` test: web-view 显示网页、切换地址、随页面关闭的验收场景 | 其他 | [webView.test.ts](../tests/e2e/webView.test.ts) | passed=4 | — |
| `cc83e3a` feat: web-view 在所在页面里嵌入网页，加载完成触发 load | 源码 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `f511b74` docs: 原生组件的支持情况与实现方式 | 其他 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `ee55cc4` test: web-view 换地址的场景由页面自己改 src，不在逻辑层里执行脚本（兼容 2.32.3） | 其他 | [webView.test.ts](../tests/e2e/webView.test.ts) | passed=4 | — |
| `10246d8` test: web-view 网页内跳转后收到新地址的 load；旧版 canvas 导出图片 | 其他 | [media.test.ts](../tests/e2e/media.test.ts), [webView.test.ts](../tests/e2e/webView.test.ts) | passed=13 | — |
| `4dacf41` fix: web-view 网页内跳转报告真实地址，不再用旧地址触发 load；不再保留已关闭页面的网页引用 | 源码 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `34fb10c` test: 整页刷新后恢复整个页面栈，手动刷新只恢复当前页 | 其他 | [hmr.test.ts](../tests/e2e/hmr.test.ts) | passed=20 | — |
| `074c8f5` feat: wxa-runner 触发的整页刷新后恢复整个页面栈 | 源码 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `14e8662` test: 恢复途中再次刷新不丢页面；启动失败后手动刷新只恢复当前页（CR 意见） | 其他 | [hmr.test.ts](../tests/e2e/hmr.test.ts) | passed=20 | — |
| `5cbf3be` fix: 恢复页面栈途中再次刷新不丢页面，启动失败后手动刷新只恢复当前页（CR 意见） | 源码 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `18bf78d` Merge branch 'feat/restore-page-stack'：整页刷新后恢复页面栈 | 源码 | [hmr.test.ts](../tests/e2e/hmr.test.ts) | passed=20 | — |
| `c130f63` fix: e2e 限制为最多 2 个文件并发，避免多个 Chrome 同时运行时卡死导致 beforeAll 超时 | 其他 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `ffed828` feat: --real-login 用开发者工具的登录态获取真实的 wx.login code 和手机号 | 源码 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | [realLogin.test.ts](../tests/integration/realLogin.test.ts), [apis.test.ts](../tests/unit/apis.test.ts), [extractor.test.ts](../tests/unit/extractor.test.ts) |
| `84247d6` test: 没有开发者工具时使用内置基础库和 miniprogram-compiler 编译器的验收用例 | 其他 | [hmr.test.ts](../tests/e2e/hmr.test.ts), [sdkStubs.test.ts](../tests/e2e/sdkStubs.test.ts), [setup.test.ts](../tests/e2e/setup.test.ts), [showcase.test.ts](../tests/e2e/showcase.test.ts) | passed=42 | [devserver.test.ts](../tests/integration/devserver.test.ts), [setup.test.ts](../tests/integration/setup.test.ts), [builder.test.ts](../tests/unit/builder.test.ts), [compiler.test.ts](../tests/unit/compiler.test.ts), [extractor.test.ts](../tests/unit/extractor.test.ts) |
| `2560988` feat: 没有微信开发者工具时（Linux / CI）使用内置基础库和 miniprogram-compiler 的编译器 | 源码 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `87c2877` ci: GitHub Actions 在 Linux 上跑全部测试 | 其他 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `14f9827` Merge branch 'feat/real-auth-minimal'：--real-login 真实登录；没有开发者工具时（Linux / CI）也能运行 | 源码 | [hmr.test.ts](../tests/e2e/hmr.test.ts), [sdkStubs.test.ts](../tests/e2e/sdkStubs.test.ts), [setup.test.ts](../tests/e2e/setup.test.ts), [showcase.test.ts](../tests/e2e/showcase.test.ts) | passed=42 | [devserver.test.ts](../tests/integration/devserver.test.ts), [realLogin.test.ts](../tests/integration/realLogin.test.ts), [setup.test.ts](../tests/integration/setup.test.ts), [apis.test.ts](../tests/unit/apis.test.ts), [builder.test.ts](../tests/unit/builder.test.ts), [compiler.test.ts](../tests/unit/compiler.test.ts), [extractor.test.ts](../tests/unit/extractor.test.ts) |
| `19ca28b` docs: README 只留帮读者做决定和上手的内容，细节移到 docs/；新增英文 README 和 CONTRIBUTING | 源码 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | [realLogin.test.ts](../tests/integration/realLogin.test.ts) |
| `7c06426` test: showcase 中自己打开的页面先等测试 API 装好再读 ready | 其他 | [showcase.test.ts](../tests/e2e/showcase.test.ts) | passed=18 | — |
| `b265f09` Merge branch 'docs/readme-funnel'：README 按读者漏斗重写，细节移到 docs/，新增英文 README 和 CONTRIBUTING | 源码 | [showcase.test.ts](../tests/e2e/showcase.test.ts) | passed=18 | [realLogin.test.ts](../tests/integration/realLogin.test.ts) |
| `b34a60b` test: 未实现的原生 API 记入 errors() 的验收用例 | 其他 | [unimplementedApis.test.ts](../tests/e2e/unimplementedApis.test.ts) | passed=4；skipped=6 | [runtime.test.ts](../tests/unit/runtime.test.ts) |
| `baed5bc` feat: 未实现的原生 API 记入 errors()，测试不再「假通过」 | 源码 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `b62e570` test: 基础库内部调用的原生接口不记入 errors() 的验收用例 | 其他 | [unimplementedApis.test.ts](../tests/e2e/unimplementedApis.test.ts) | passed=4；skipped=6 | [runtime.test.ts](../tests/unit/runtime.test.ts) |
| `acb0207` fix: errors() 只记业务代码调用的未实现 wx API，不记基础库内部调用的原生接口 | 源码 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `2770d0c` Merge branch 'feat/unimplemented-api-errors'：业务代码调用未实现的 wx API 时记入 errors()，测试不再「假通过」 | 源码 | [unimplementedApis.test.ts](../tests/e2e/unimplementedApis.test.ts) | passed=4；skipped=6 | [runtime.test.ts](../tests/unit/runtime.test.ts) |
| `b8b0389` feat: wxss 改动热替换，不再整页刷新 | 源码 | [hmr.test.ts](../tests/e2e/hmr.test.ts) | passed=20 | [builder.test.ts](../tests/unit/builder.test.ts), [hmr.test.ts](../tests/unit/hmr.test.ts) |
| `7389b85` Merge branch 'feat/wxss-hot-replace'：wxss 改动热替换，不再整页刷新，data 和页面栈保留 | 源码 | [hmr.test.ts](../tests/e2e/hmr.test.ts) | passed=20 | [builder.test.ts](../tests/unit/builder.test.ts), [hmr.test.ts](../tests/unit/hmr.test.ts) |
| `a62d04e` test: 文件监听拆出 DevServer 前的单元测试 | 其他 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | [watcher.test.ts](../tests/unit/watcher.test.ts) |
| `21a58c9` refactor: 文件监听从 DevServer 拆到 server/watcher.ts | 源码 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `626016c` test: 选图、预览与保存图片的验收用例 | 其他 | [chooseImage.test.ts](../tests/e2e/chooseImage.test.ts) | passed=18 | [media.test.ts](../tests/unit/media.test.ts) |
| `f1150d0` test: mock 过的未实现 API 用例改用 chooseInvoiceTitle | 其他 | [unimplementedApis.test.ts](../tests/e2e/unimplementedApis.test.ts) | passed=4；skipped=6 | — |
| `765dea1` feat: 支持选图、预览与保存图片：chooseImage / chooseMedia / previewImage / getImageInfo / saveImageToPhotosAlbum | 源码 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `66fb5e9` test: downloadFile 下载的网络图片，临时路径要能直接作为 image 显示 | 其他 | [chooseImage.test.ts](../tests/e2e/chooseImage.test.ts) | passed=18 | [apis.test.ts](../tests/unit/apis.test.ts) |
| `1447747` fix: downloadFile 下载的文件存成开发服务器上的临时文件，临时路径能直接显示 | 源码 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `a5a7436` Merge branch 'feat/media-choose'：支持选图、预览与保存图片，downloadFile 的临时路径能直接显示 | 源码 | [chooseImage.test.ts](../tests/e2e/chooseImage.test.ts), [unimplementedApis.test.ts](../tests/e2e/unimplementedApis.test.ts) | passed=22；skipped=6 | [apis.test.ts](../tests/unit/apis.test.ts), [media.test.ts](../tests/unit/media.test.ts), [watcher.test.ts](../tests/unit/watcher.test.ts) |
| `b742725` docs: PROJECT_DESIGN 目录结构补上 watcher.ts、媒体 API 等新增模块 | 其他 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `bfced3a` test: 测试 API 读取页面 data、调用页面方法、记录和拦截请求、启动前声明 mock 的验收用例 | 其他 | [testApi.test.ts](../tests/e2e/testApi.test.ts) | passed=9 | [testApiDocs.test.ts](../tests/unit/testApiDocs.test.ts) |
| `38c63eb` feat: 测试 API 增加 pageData / callPageMethod / route / requests，支持启动前声明 mock | 源码 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | [testApiDocs.test.ts](../tests/unit/testApiDocs.test.ts) |
| `466b742` test: Playwright fixture 的验收用例 | 其他 | [mocks.spec.ts](../tests/playwright/mocks.spec.ts), [pages.spec.ts](../tests/playwright/pages.spec.ts), [requests.spec.ts](../tests/playwright/requests.spec.ts) | 未据此证明功能覆盖 | [playwrightRequest.test.ts](../tests/unit/playwrightRequest.test.ts) |
| `26d36d4` test: 页面里没处理的错误记入 errors() 时要保留原本的 message 和 stack | 其他 | [testApi.test.ts](../tests/e2e/testApi.test.ts) | passed=9 | — |
| `4659af7` fix: iframe 里抛出的错误记入 errors() 时保留原本的 message 和 stack | 源码 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `6cbe315` feat: 新增 @open-wxa/wxa-runner-playwright：Playwright fixture | 源码 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | [testApiDocs.test.ts](../tests/unit/testApiDocs.test.ts) |
| `a5b2888` docs: 在 Playwright 中测试改为以 fixture 为主，补上不用 fixture 时的 webServer 接法 | 其他 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `7595877` test: CR 意见的验收用例 | 其他 | [testApi.test.ts](../tests/e2e/testApi.test.ts), [mocks.spec.ts](../tests/playwright/mocks.spec.ts), [pages.spec.ts](../tests/playwright/pages.spec.ts), [requests.spec.ts](../tests/playwright/requests.spec.ts), [setup.spec.ts](../tests/playwright/setup.spec.ts) | passed=9 | [playwrightServer.test.ts](../tests/unit/playwrightServer.test.ts), [requestLog.test.ts](../tests/unit/requestLog.test.ts) |
| `48df8f4` fix: errors() 记录 DOMException 等错误时保留 message；请求记录只保留最近 1000 个 | 源码 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `292ed93` fix: fixture 按 CR 意见修正 mock / route 的重放、open() 和开发服务器参数 | 源码 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `24ad8f6` Merge branch 'feat/playwright-fixture'：提供 Playwright fixture 包，读取页面 data、断言请求 | 源码 | [testApi.test.ts](../tests/e2e/testApi.test.ts), [mocks.spec.ts](../tests/playwright/mocks.spec.ts), [pages.spec.ts](../tests/playwright/pages.spec.ts), [requests.spec.ts](../tests/playwright/requests.spec.ts), [setup.spec.ts](../tests/playwright/setup.spec.ts) | passed=9 | [playwrightRequest.test.ts](../tests/unit/playwrightRequest.test.ts), [playwrightServer.test.ts](../tests/unit/playwrightServer.test.ts), [requestLog.test.ts](../tests/unit/requestLog.test.ts), [testApiDocs.test.ts](../tests/unit/testApiDocs.test.ts) |
| `4f1eaba` feat: 命令行包改名为 wxa-runner，各包补上发布到 npm 需要的字段 | 其他 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `9064249` feat: 推送 v* tag 时由 GitHub Actions 发布到 npm，CI 里打包试装 | 其他 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `d7518a8` docs: 安装说明改为从 npm 安装，各包补上 README，CONTRIBUTING 补上发布流程 | 其他 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `4927bd1` Merge branch 'feat/npm-publish'：发布到 npm，npx wxa-runner 即可使用 | 其他 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `168bdfc` test: 新版基础库隔离上下文、基础库内部请求、业务域名、忽略列表的验收用例 | 其他 | [isolatedContext.test.ts](../tests/e2e/isolatedContext.test.ts), [realm.test.ts](../tests/e2e/realm.test.ts) | passed=6 | [devserver.test.ts](../tests/integration/devserver.test.ts), [apis.test.ts](../tests/unit/apis.test.ts), [extractor.test.ts](../tests/unit/extractor.test.ts) |
| `0729521` feat: 支持 3.7.1 起的基础库：模拟 WeixinJSContext，业务代码运行在隔离的子上下文里 | 源码 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `b229ae4` Merge branch 'feat/isolated-context-spike'：支持 3.7.1 起的基础库，业务代码运行在隔离的子上下文里 | 源码 | [isolatedContext.test.ts](../tests/e2e/isolatedContext.test.ts), [realm.test.ts](../tests/e2e/realm.test.ts) | passed=6 | [devserver.test.ts](../tests/integration/devserver.test.ts), [apis.test.ts](../tests/unit/apis.test.ts), [extractor.test.ts](../tests/unit/extractor.test.ts) |
| `2a98b08` chore: 0.2.0 | 其他 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `a92deab` test: 真实登录失败时页面在手机外面提示开发者的验收用例 | 其他 | [realLogin.test.ts](../tests/e2e/realLogin.test.ts) | passed=1 | [apis.test.ts](../tests/unit/apis.test.ts) |
| `9c12149` feat: 真实登录失败时在页面右上角提示原因，不再只能翻控制台 | 源码 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `0a39ee1` Merge branch 'feat/real-login-notice'：真实登录失败时在页面右上角提示原因 | 源码 | [realLogin.test.ts](../tests/e2e/realLogin.test.ts) | passed=1 | [apis.test.ts](../tests/unit/apis.test.ts) |
| `7cb2fd3` docs: README 不再把热更新列为选用理由，开发者工具打开热重载后同样能局部更新 | 其他 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `1678d53` chore: 0.2.1 | 其他 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `77f7287` test: 页面和组件里的旧版 canvas 画临时文件图片后能读回图片颜色的验收用例 | 其他 | [media.test.ts](../tests/e2e/media.test.ts) | passed=9 | — |
| `e5de0cf` fix: 旧版 canvas 能画出临时文件里的图片：转发绘制指令时把临时文件地址换成根路径，基础库不再当成网络图片跳过 | 源码 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `827ddf4` Merge branch 'fix/legacy-canvas-draw-temp-file'：旧版 canvas 能画出临时文件里的图片 | 源码 | [media.test.ts](../tests/e2e/media.test.ts) | passed=9 | — |
| `9824883` test: 临时文件能查到大小、能保存成文件并管理保存记录的验收用例 | 其他 | [savedFiles.test.ts](../tests/e2e/savedFiles.test.ts) | passed=6 | [devserver.test.ts](../tests/integration/devserver.test.ts) |
| `c4c00fc` fix: 临时文件能用 getFileInfo 查到大小，saveFile 等保存文件的接口按真机行为实现，Painter 的图片缓存不再报错 | 源码 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `eaf54dc` Merge branch 'fix/temp-file-apis'：临时文件能用 getFileInfo 查大小，saveFile 等保存文件的接口按真机行为实现 | 源码 | [savedFiles.test.ts](../tests/e2e/savedFiles.test.ts) | passed=6 | [devserver.test.ts](../tests/integration/devserver.test.ts) |
| `2485efa` ci: 合并到 main 后由 release-please 开发布 PR，合并发布 PR 即自动发布到 npm，并生成 CHANGELOG | 其他 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `63b8316` Merge branch 'ci/release-please'：合并到 main 后由 release-please 开发布 PR，合并发布 PR 即自动发布到 npm | 其他 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `9990eee` chore: release 0.2.2 (#24) | 其他 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `5fea57f` test: 使用 miniprogram-compiler 的编译器时任何时刻编译都不会崩溃的回归用例 | 其他 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | [compiler.test.ts](../tests/unit/compiler.test.ts) |
| `b99e2d9` fix: 没装开发者工具时（Linux、CI）偶发 wcc 编译崩溃：组件配置的分隔符固定为 4 位数字，不再取自当前毫秒数 | 源码 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `d006989` Merge branch 'fix/wcc-split'：没装开发者工具时（Linux、CI）偶发 wcc 编译崩溃 | 源码 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | [compiler.test.ts](../tests/unit/compiler.test.ts) |
| `de78d1a` chore: release 0.2.3 (#26) | 其他 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `8270ea0` test: 提交信息和分支名规范的验收用例 | 其他 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | [conventions.test.ts](../tests/unit/conventions.test.ts) |
| `da783d4` test: 中文描述以英文专有名词开头的提交信息也能通过 | 其他 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | [conventions.test.ts](../tests/unit/conventions.test.ts) |
| `ac09e9d` chore: 用 commitlint 和 husky 检查提交信息与分支名，PR 上的 CI 兜底 | 其他 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `d444323` Merge branch 'chore/commit-conventions'：用 commitlint 和 husky 检查提交信息与分支名，PR 上的 CI 兜底 | 其他 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | [conventions.test.ts](../tests/unit/conventions.test.ts) |
| `55e4c94` test: 新版开发者工具（Electron）里的编译器和行政区划数据也能找到的验收用例 | 其他 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | [devserver.test.ts](../tests/integration/devserver.test.ts), [compiler.test.ts](../tests/unit/compiler.test.ts), [extractor.test.ts](../tests/unit/extractor.test.ts) |
| `98e6827` fix: 支持新版开发者工具（Electron）：编译器从 app.asar.unpacked 找，地区选择器的行政区划数据从 app.asar 读 | 源码 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `2e16f50` Merge branch 'fix/devtools-electron'：支持新版开发者工具（Electron）的目录结构 | 源码 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | [devserver.test.ts](../tests/integration/devserver.test.ts), [compiler.test.ts](../tests/unit/compiler.test.ts), [extractor.test.ts](../tests/unit/extractor.test.ts) |
| `73af4c5` test: 真实登录在新版开发者工具（Electron）上向正在运行的开发者工具要 ticket 的验收用例 | 其他 | [realLogin.test.ts](../tests/e2e/realLogin.test.ts) | passed=1 | [developerTicket.test.ts](../tests/integration/developerTicket.test.ts), [realLogin.test.ts](../tests/integration/realLogin.test.ts) |
| `779f045` fix: 新版开发者工具（Electron）上真实登录向正在运行的开发者工具要 ticket，不再用磁盘上作废的旧 ticket | 源码 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `876b8ae` test: 自动化接口广播非对象消息、命令行用双引号或直接打印对象时的验收用例 | 其他 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | [developerTicket.test.ts](../tests/integration/developerTicket.test.ts) |
| `ae1b582` fix: 自动化接口收到非对象消息时不再让开发服务器崩溃，命令行错误原因用双引号或不是 JSON 时也能取出 | 源码 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `847bf57` Merge branch 'fix/real-login-devtools-ticket'：新版开发者工具（Electron）上真实登录向正在运行的开发者工具要 ticket | 源码 | [realLogin.test.ts](../tests/e2e/realLogin.test.ts) | passed=1 | [developerTicket.test.ts](../tests/integration/developerTicket.test.ts), [realLogin.test.ts](../tests/integration/realLogin.test.ts) |
| `26c07b9` chore: release 0.2.4 (#29) | 其他 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `eff5a6e` docs: 3.7.1 起的基础库已支持，需显式指定版本 | 其他 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `59720de` Merge branch 'docs/isolated-context-baselib'：3.7.1 起的基础库已支持，需显式指定版本 | 其他 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `4933bfd` test: InnerAudioContext 播放网络和代码包里的音频、视频播放中跳转、读取代码包文件的验收用例 | 其他 | [audioVideo.test.ts](../tests/e2e/audioVideo.test.ts) | passed=5 | [apis.test.ts](../tests/unit/apis.test.ts) |
| `504fd06` fix: InnerAudioContext 能播放网络和代码包里的音频，readFile 能读代码包里的文件 | 源码 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `78b7dd2` test: 旧版基础库的原生音频接口、渲染层按需加载基础库文件的验收用例 | 其他 | [lazyLibFiles.test.ts](../tests/e2e/lazyLibFiles.test.ts) | passed=1 | [audio.test.ts](../tests/unit/audio.test.ts) |
| `5f7a102` fix: 旧版基础库上 InnerAudioContext 能播放音频、video 组件能显示 | 源码 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | [audio.test.ts](../tests/unit/audio.test.ts) |
| `860193e` docs: README 和设计文档同步音视频支持 | 其他 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `ad177f4` test: 原生音频的 stop、pause 顺序和 startTime，readFile 读代码包的边界，音频播放中跳转的验收用例 | 其他 | [audioVideo.test.ts](../tests/e2e/audioVideo.test.ts) | passed=5 | [apis.test.ts](../tests/unit/apis.test.ts), [audio.test.ts](../tests/unit/audio.test.ts) |
| `aa1f34c` fix: 原生音频 stop 后不再收到多余的 pause 等事件，未播放时设置 startTime 立即生效，readFile 读对代码包文件 | 源码 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `ab66979` Merge branch 'fix/inner-audio-playback'：InnerAudioContext 能播放音频，旧版基础库的 video 能显示（#8） | 源码 | [audioVideo.test.ts](../tests/e2e/audioVideo.test.ts), [lazyLibFiles.test.ts](../tests/e2e/lazyLibFiles.test.ts) | passed=6 | [apis.test.ts](../tests/unit/apis.test.ts), [audio.test.ts](../tests/unit/audio.test.ts) |
| `4bd0a39` chore: release 0.2.5 (#33) | 其他 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `6e4461f` test: 二进制数据的收发：arraybuffer 响应、拦截规则返回二进制、WebSocket 二进制消息的验收用例 | 其他 | [binary.test.ts](../tests/e2e/binary.test.ts) | passed=4 | [apis.test.ts](../tests/unit/apis.test.ts), [setup.test.ts](../tests/unit/setup.test.ts) |
| `65b09d8` test: Playwright 里用 Node 的 Buffer 作为拦截的响应体的验收用例 | 其他 | [requests.spec.ts](../tests/playwright/requests.spec.ts) | 未据此证明功能覆盖 | — |
| `366521a` fix: wx.request 按 responseType: arraybuffer 拿到 ArrayBuffer，WebSocket 能收到二进制消息（#34） | 源码 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `35a829d` docs: 拦截规则返回二进制、请求按 responseType 拿到 ArrayBuffer、WebSocket 二进制消息 | 其他 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `f202651` test: Playwright 里拿到小程序发出的二进制请求体、打开页面后声明二进制响应的验收用例 | 其他 | [requests.spec.ts](../tests/playwright/requests.spec.ts) | 未据此证明功能覆盖 | — |
| `2d5ab5f` fix: Playwright 里 route 的函数和 requests() 能拿到小程序发出的二进制请求体 | 源码 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `bcee27c` test: map 组件的标记点、气泡、地图点击和拖动事件，moveToLocation 的验收用例 | 其他 | [map.test.ts](../tests/e2e/map.test.ts) | passed=6 | [map.test.ts](../tests/unit/map.test.ts) |
| `78b2fa7` feat: map 组件的 moveToLocation 能用，地图上的当前位置就是 wx.getLocation 的位置（#35） | 源码 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | [apis.test.ts](../tests/unit/apis.test.ts), [map.test.ts](../tests/unit/map.test.ts) |
| `1902782` test: 3.10.1 起带经纬度的 moveToLocation 调原生 moveToMapLocation 的验收用例 | 其他 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | [map.test.ts](../tests/unit/map.test.ts) |
| `15ba22b` feat: 3.10.1 起的基础库上，带经纬度的 moveToLocation 能移动地图 | 源码 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `779dfca` docs: map 组件已验证的 MapContext 方法和事件、宿主配合的原生接口、网页实现不支持的方法 | 其他 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `bb24880` test: 各个已验证的基础库上，业务调用要做隐私检查的接口都能收到回调的验收用例 | 其他 | [unimplementedApis.test.ts](../tests/e2e/unimplementedApis.test.ts) | passed=4；skipped=6 | [apis.test.ts](../tests/unit/apis.test.ts) |
| `75243b6` test: showcase 断言 text 组件看得见的文字，3.3.x 及更早版本上不再读到两遍 | 其他 | [showcase.test.ts](../tests/e2e/showcase.test.ts) | passed=18 | — |
| `ccf47de` fix: 2.32.3 上 chooseImage、authorize、getLocation 等要做隐私检查的接口能收到回调（#36） | 源码 | [unimplementedApis.test.ts](../tests/e2e/unimplementedApis.test.ts) | passed=4；skipped=6 | — |
| `4e3c744` docs: 已验证的基础库版本注明 CI 只覆盖内置的 3.7.0，旧版 text 组件的文字要读 innerText | 其他 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `e8daceb` Merge branch 'fix/binary-map-old-baselib'：网络的二进制数据、map 的 MapContext 和事件、旧版基础库 2.32.3 和 3.3.4 上的失败（#34 #35 #36） | 源码 | [binary.test.ts](../tests/e2e/binary.test.ts), [map.test.ts](../tests/e2e/map.test.ts), [showcase.test.ts](../tests/e2e/showcase.test.ts), [unimplementedApis.test.ts](../tests/e2e/unimplementedApis.test.ts), [requests.spec.ts](../tests/playwright/requests.spec.ts) | passed=32；skipped=6 | [apis.test.ts](../tests/unit/apis.test.ts), [map.test.ts](../tests/unit/map.test.ts), [setup.test.ts](../tests/unit/setup.test.ts) |
| `f53294d` chore: release 0.3.0 (#39) | 其他 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `30089d0` test: 按 MutationObserver 判断环境的库（如 core-js 2）在逻辑层照常运行、小程序能启动的验收用例 | 其他 | [serviceGlobals.test.ts](../tests/e2e/serviceGlobals.test.ts) | passed=1 | — |
| `e7d8029` fix: 逻辑层去掉真机上没有的 MutationObserver，用 core-js 2 等按它判断环境的库的小程序能启动 | 源码 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `9fa3c37` Merge branch 'fix/service-mutation-observer'：逻辑层去掉真机上没有的 MutationObserver，用 core-js 2 等按它判断环境的库的小程序能启动 | 源码 | [serviceGlobals.test.ts](../tests/e2e/serviceGlobals.test.ts) | passed=1 | — |
| `8ce3596` chore: release 0.3.1 (#41) | 其他 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `250012e` test: e2e 在 macOS 上关掉 Chrome 的 App Nap，多个 Chrome 同时运行时不再偶发卡住（#37） | 其他 | [hmr.test.ts](../tests/e2e/hmr.test.ts), [sdkStubs.test.ts](../tests/e2e/sdkStubs.test.ts), [setup.test.ts](../tests/e2e/setup.test.ts), [showcase.test.ts](../tests/e2e/showcase.test.ts) | passed=42 | — |
| `0a76225` Merge branch 'fix/e2e-startup-timeout'：e2e 在 macOS 上关掉 Chrome 的 App Nap，多个 Chrome 同时运行时不再偶发卡住（#37） | 其他 | [hmr.test.ts](../tests/e2e/hmr.test.ts), [sdkStubs.test.ts](../tests/e2e/sdkStubs.test.ts), [setup.test.ts](../tests/e2e/setup.test.ts), [showcase.test.ts](../tests/e2e/showcase.test.ts) | passed=42 | — |
| `bed0689` test: 渲染层收到的原生事件里的二进制数据是渲染层自己的 ArrayBuffer 的验收用例 | 其他 | [realm.test.ts](../tests/e2e/realm.test.ts) | passed=3 | — |
| `2179b91` refactor: 跨 iframe 复制数据的函数移到 realm.ts，发给渲染层的原生事件也保留 ArrayBuffer | 源码 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `89ff17b` test: readFileSync 同步返回、只读内存文件系统，不向开发服务器取代码包里的文件的验收用例 | 其他 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | [apis.test.ts](../tests/unit/apis.test.ts) |
| `961bfc2` refactor: 内存文件系统和文件接口从 misc.ts 拆到 fs.ts，readFile 和 readFileSync 分别定义 | 源码 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | [apis.test.ts](../tests/unit/apis.test.ts), [runtime.test.ts](../tests/unit/runtime.test.ts) |
| `259ef2b` Merge branch 'refactor/host-clone-and-fs'：跨 iframe 复制数据的函数移到 realm.ts，文件系统接口从 misc.ts 拆到 fs.ts | 源码 | [realm.test.ts](../tests/e2e/realm.test.ts) | passed=3 | [apis.test.ts](../tests/unit/apis.test.ts), [runtime.test.ts](../tests/unit/runtime.test.ts) |
| `1d1925c` test: 压缩成一行、export 不在行首的 ES Module 能正常加载的验收用例 | 其他 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | [builder.test.ts](../tests/unit/builder.test.ts) |
| `18b3037` fix: 压缩成一行、export 不在行首的 ES Module 也转换为 CommonJS，能正常加载 | 源码 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `54430ff` Merge branch 'fix/esm-export-mid-line'：压缩成一行、export 不在行首的 ES Module 也转换为 CommonJS，能正常加载 | 源码 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | [builder.test.ts](../tests/unit/builder.test.ts) |
| `aee310d` chore: release 0.3.2 (#45) | 其他 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `1235617` docs: 用 VitePress 搭建文档站点，重写使用文档 | 其他 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | [testApiDocs.test.ts](../tests/unit/testApiDocs.test.ts) |
| `d15d392` docs: README 精简为项目入口，详细用法见文档站点 | 其他 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `1ff8022` chore: npm 包的主页指向文档站点，wxa-runner 和 Playwright fixture 补充关键词 | 其他 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `3c346be` docs: 设计文档去掉实施路线图等历史内容，按当前代码更新 | 其他 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `f06c9ce` Merge branch 'docs/vitepress-site'：用 VitePress 搭建文档站点，重写使用文档 | 其他 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | [testApiDocs.test.ts](../tests/unit/testApiDocs.test.ts) |
| `90cdbb4` docs: 站点加上 Google Search Console 的验证标记 | 其他 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `3f005c8` Merge branch 'docs/google-site-verification'：站点加上 Google Search Console 的验证标记 | 其他 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `c55958a` feat: 支持分包异步化，补齐分包加载任务协议 (#48) | 源码 | [subpackages.test.ts](../tests/e2e/subpackages.test.ts), [unimplementedApis.test.ts](../tests/e2e/unimplementedApis.test.ts) | passed=7；skipped=15 | [subpackages.test.ts](../tests/unit/subpackages.test.ts) |
| `0a1ca0f` chore: release 0.4.0 (#49) | 其他 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `c0822ce` fix: 修复隐式组件入口遗漏导致自定义 tabBar 不显示 (#47) | 源码 | [customTabBar.test.ts](../tests/e2e/customTabBar.test.ts) | passed=3；skipped=9 | [customTabBar.test.ts](../tests/unit/customTabBar.test.ts) |
| `c39915b` chore: release 0.4.1 (#50) | 其他 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `4ea9be2` feat: 原生组件与 API 向开发者工具看齐（选视频、画布、picker、swiper 拖动） (#51) | 源码 | [chooseImage.test.ts](../tests/e2e/chooseImage.test.ts), [media.test.ts](../tests/e2e/media.test.ts), [picker.test.ts](../tests/e2e/picker.test.ts), [showcase.test.ts](../tests/e2e/showcase.test.ts) | passed=50；skipped=2 | [devserver.test.ts](../tests/integration/devserver.test.ts), [picker.test.ts](../tests/unit/picker.test.ts) |
| `931aa93` chore: release 0.5.0 (#52) | 其他 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `968a679` test: 选中视频的跳转用例偶发失败，等元数据加载完再播放 | 其他 | [chooseImage.test.ts](../tests/e2e/chooseImage.test.ts) | passed=18 | — |
| `6ad2eb2` docs: 文档站按搜索意图调整标题，新增 CI、uni-app、常见问题和 miniprogram-automator 对比页 (#53) | 其他 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `4bf81f8` test: 测试套件在 Windows 上可运行（模拟开发者工具、编译器文件名、路径分隔符、CRLF、Chrome 路径） (#57) | 其他 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | [developerTicket.test.ts](../tests/integration/developerTicket.test.ts), [compiler.test.ts](../tests/unit/compiler.test.ts), [conventions.test.ts](../tests/unit/conventions.test.ts), [project.test.ts](../tests/unit/project.test.ts), [testApiDocs.test.ts](../tests/unit/testApiDocs.test.ts) |
| `0cf0775` chore: lint 和格式化改用 oxc（oxlint 替换 ESLint，oxfmt 替换 Prettier） (#58) | 源码 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `69364c2` chore: pnpm-workspace.yaml 放行 esbuild 的安装脚本，pnpm 11 起安装不再失败 (#61) | 其他 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `f89bf3a` feat: 支持 Worker（wx.createWorker） (#59) | 源码 | [worker.test.ts](../tests/e2e/worker.test.ts) | passed=14；skipped=42 | [devserver.test.ts](../tests/integration/devserver.test.ts), [builder.test.ts](../tests/unit/builder.test.ts), [subpackages.test.ts](../tests/unit/subpackages.test.ts) |
| `94c4a7d` chore: release 0.6.0 (#63) | 其他 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `8caced3` feat: --real-login 时真实调用服务市场 wx.serviceMarket (#60) | 源码 | [serviceMarket.test.ts](../tests/e2e/serviceMarket.test.ts) | skipped=3 | [realLogin.test.ts](../tests/integration/realLogin.test.ts), [apis.test.ts](../tests/unit/apis.test.ts) |
| `c2acebc` feat: 支持插件页面（plugin://），--real-login 改名为 --devtools-login (#62) | 源码 | [devtoolsLogin.test.ts](../tests/e2e/devtoolsLogin.test.ts), [plugin.test.ts](../tests/e2e/plugin.test.ts), [serviceMarket.test.ts](../tests/e2e/serviceMarket.test.ts) | passed=5；skipped=3 | [developerTicket.test.ts](../tests/integration/developerTicket.test.ts), [devtoolsLogin.test.ts](../tests/integration/devtoolsLogin.test.ts), [plugins.test.ts](../tests/integration/plugins.test.ts), [apis.test.ts](../tests/unit/apis.test.ts) |
| `8f6018c` chore: release 0.7.0 (#64) | 其他 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `e189f98` feat: 报错转发到终端，默认端口被占用时自动换端口，--host 开放局域网访问 (#65) | 源码 | [forwardConsole.test.ts](../tests/e2e/forwardConsole.test.ts) | passed=10 | [cli.test.ts](../tests/integration/cli.test.ts), [devserver.test.ts](../tests/integration/devserver.test.ts), [consoleForwarder.test.ts](../tests/unit/consoleForwarder.test.ts) |
| `45edad9` fix: 在低于 18 的 Node.js 上运行命令行时直接退出，说明要求的版本和怎么切换 (#66) | 其他 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | [cliNodeVersion.test.ts](../tests/unit/cliNodeVersion.test.ts) |
| `2e0d794` fix: 流式转发 wx.request 分块并传播请求取消 (#69) | 源码 | [requestStreaming.test.ts](../tests/e2e/requestStreaming.test.ts) | passed=5 | — |
| `01d584f` feat: Network 面板里显示请求的原地址，被拦截的请求也能看到 (#72) | 源码 | [networkPanel.test.ts](../tests/e2e/networkPanel.test.ts) | passed=3 | [devserver.test.ts](../tests/integration/devserver.test.ts), [proxy.test.ts](../tests/integration/proxy.test.ts), [apis.test.ts](../tests/unit/apis.test.ts), [mockMirror.test.ts](../tests/unit/mockMirror.test.ts), [networkPanel.test.ts](../tests/unit/networkPanel.test.ts) |
| `c398e73` fix: 下载文件支持二进制读取和用户目录复制 (#71) | 源码 | [downloadedFiles.test.ts](../tests/e2e/downloadedFiles.test.ts) | passed=11 | [devserver.test.ts](../tests/integration/devserver.test.ts), [apis.test.ts](../tests/unit/apis.test.ts), [runtime.test.ts](../tests/unit/runtime.test.ts) |
| `e0918bd` chore: release 0.8.0 (#67) | 其他 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `e781937` fix: 组件引用在编译时解析成组件路径，按包名引用的 npm 组件和省略 /index 的目录组件能渲染 (#74) | 源码 | [componentRefs.test.ts](../tests/e2e/componentRefs.test.ts) | passed=1 | [project.test.ts](../tests/unit/project.test.ts) |
| `be01f8e` fix: 实现 wx.hideTabBar / showTabBar 和 tabBar 徽标、红点、样式、文字的修改 (#76) | 源码 | [showcase.test.ts](../tests/e2e/showcase.test.ts) | passed=18 | [apis.test.ts](../tests/unit/apis.test.ts) |
| `c4f1ee7` chore: release 0.8.1 (#77) | 其他 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `57af9dd` chore: 内置基础库改为从 npm 安装 (#80) | 其他 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `52a8a87` chore: release 0.8.2 (#81) | 其他 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `5045160` feat: 开发服务器扩展（extensions / --extension），开放 webviewScripts、middlewares、wxmlTransform 扩展点 (#78) | 源码 | [devTools.test.ts](../tests/e2e/devTools.test.ts) | passed=4；skipped=12 | [cli.test.ts](../tests/integration/cli.test.ts), [devServerExtensions.test.ts](../tests/integration/devServerExtensions.test.ts) |
| `1c001a2` fix: 别的进程监听所有地址时，监听 localhost 也换用空闲端口 (#82) | 源码 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | [devserver.test.ts](../tests/integration/devserver.test.ts) |
| `b33b8a6` chore: release 0.9.0 (#83) | 其他 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `80845da` refactor: 按复杂度、重复度、变异测试补测试并拆分高复杂度函数 (#86) | 源码 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | [proxy.test.ts](../tests/integration/proxy.test.ts), [hmr.test.ts](../tests/unit/hmr.test.ts), [runtime.test.ts](../tests/unit/runtime.test.ts), [setup.test.ts](../tests/unit/setup.test.ts), [tabBarView.test.ts](../tests/unit/tabBarView.test.ts), [weixinJSContext.test.ts](../tests/unit/weixinJSContext.test.ts) |
| `3a2992b` feat: 支持开发者工具的 less / sass 编译插件（useCompilerPlugins） (#87) | 源码 | [showcase.test.ts](../tests/e2e/showcase.test.ts) | passed=18 | [devserver.test.ts](../tests/integration/devserver.test.ts), [builder.test.ts](../tests/unit/builder.test.ts), [hmr.test.ts](../tests/unit/hmr.test.ts), [styleMirror.test.ts](../tests/unit/styleMirror.test.ts) |
| `cd3d649` chore: release 0.10.0 (#88) | 其他 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `f43c003` fix: 逻辑层在首页创建前报错时，提示 getCurrentPages() 是空数组 (#90) | 源码 | [forwardConsole.test.ts](../tests/e2e/forwardConsole.test.ts) | passed=10 | [consoleForwarder.test.ts](../tests/unit/consoleForwarder.test.ts) |
| `bc5f554` chore: release 0.10.1 (#91) | 其他 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `9a09d3c` feat: 新增 wxapack 查看器包，core 开放不依赖 Node 的 /web 入口 (#89) | 源码 | [viewer.test.ts](../tests/e2e/viewer.test.ts) | passed=4 | [devserver.test.ts](../tests/integration/devserver.test.ts), [viewerCli.test.ts](../tests/integration/viewerCli.test.ts), [viewerServer.test.ts](../tests/integration/viewerServer.test.ts), [fileStore.test.ts](../tests/unit/fileStore.test.ts), [mockMirror.test.ts](../tests/unit/mockMirror.test.ts), [proxyFetch.test.ts](../tests/unit/proxyFetch.test.ts), [runtime.test.ts](../tests/unit/runtime.test.ts), [boundary.test.ts](../tests/unit/viewer/boundary.test.ts), [pack.test.ts](../tests/unit/viewer/pack.test.ts), [packRoutes.test.ts](../tests/unit/viewer/packRoutes.test.ts), [page.test.ts](../tests/unit/viewer/page.test.ts), [proxy.test.ts](../tests/unit/viewer/proxy.test.ts) |
| `a386c47` chore: release 0.11.0 (#93) | 其他 | 无直接改动的 E2E 文件 | 未据此证明功能覆盖 | — |
| `f6e7679` fix: 恢复历史删除文件并保存 0.11 本地调试环境 | 源码 | [realLogin.test.ts](../tests/e2e/realLogin.test.ts) | passed=1 | [realLogin.test.ts](../tests/integration/realLogin.test.ts) |
