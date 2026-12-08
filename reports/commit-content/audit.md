# 逐 commit 内容核对

审计快照：`f6e767929e3f297d37c83925ee2849572d0746e9`，基于 0.11.0。

共 200 个提交、108 轮主线交付、26 个 merge。提交对象 200/200 有效，patch 200/200 完整重放，merge 26/26 一致。

历史涉及 458 个文件路径，当前缺少 0 个；恢复清单 22/22 与原始 Git blob 一致。

0.11.0 基线共 431 个文件，当前缺少 0 个；基线文件内容有变化的路径仅为：`package.json`、`packages/core/src/runtime/host/api/network.ts`、`packages/core/src/runtime/host/index.ts`、`pnpm-lock.yaml`、`tests/e2e/runner.ts`。其余基线文件内容完全一致。

**范围说明：** 此处检查内容和版本去向，不把代码字面变化当作功能丢失。存在于历史中的旧版本可以从 Git 取回；当前代码保留后续修复，不能同时执行所有互相替代的历史实现。

之前恢复的是 22 个已消失的完整文件路径；现存文件内部历次删除的旧行没有全部插回 0.11.0。每个提交的删除行数和完整 diff 均有记录。恢复的 realLogin.ts 仍是旧模块，0.11.0 的服务使用 devtoolsLogin.ts；app.wxss 在 less 插件开启时由 app.less 覆盖。

| 轮次 | Commit | 日期 | 内容 | 文件 | 新增/删除行 | 对象/patch/merge |
| --- | --- | --- | --- | ---: | ---: | --- |
| 主线 1 | [b9b19e3](#commit-b9b19e3) | 2026-10-14 | feat: run mini programs in the browser on the official base library | 106 | +10371/-0 | 通过 |
| 主线 2 | [607d303](#commit-607d303) | 2026-10-14 | fix: 广告 API 缺伴生 SDK 子包时不再阻断页面 | 4 | +342/-0 | 通过 |
| 主线 3 | [a345afc](#commit-a345afc) | 2026-10-14 | feat: 默认模拟 iPhone X，外壳还原刘海屏质感 | 8 | +129/-52 | 通过 |
| 主线 4 | [23c6f46](#commit-23c6f46) | 2026-10-14 | feat: Playwright 测试可跨跳转定位当前页，并提供 __wxa_test_api__ 类型声明 | 10 | +93/-42 | 通过 |
| 主线 5 | [60f130d](#commit-60f130d) | 2026-10-14 | test: setup 启动前环境准备的验收场景 | 3 | +401/-0 | 通过 |
| 主线 6 | [a82ec85](#commit-a82ec85) | 2026-10-14 | feat: setup 在小程序启动前预置存储、覆盖原生 API | 17 | +479/-23 | 通过 |
| 主线 7 | [12ee1a1](#commit-12ee1a1) | 2026-10-14 | test: 热更新保留页面状态的验收场景 | 2 | +277/-0 | 通过 |
| 主线 8 | [b9eb842](#commit-b9eb842) | 2026-10-14 | feat: 页面与组件 WXML、页面 JS 热更新，保留页面状态 | 9 | +259/-26 | 通过 |
| 主线 9 | [192362e](#commit-192362e) | 2026-10-14 | test: uni-app 场景的热更新验收（重写未变文件、Component 页面、组件 JS） | 2 | +80/-15 | 通过 |
| 主线 10 | [f204993](#commit-f204993) | 2026-10-14 | test: 构建进行中有新变化时另起构建；渲染层热更新模板不含样式 | 1 | +24/-0 | 通过 |
| 主线 11 | [ef06a41](#commit-ef06a41) | 2026-10-14 | feat: 热更新支持 uni-app 等 Component 构造的页面，按内容判断改动 | 6 | +151/-66 | 通过 |
| 主线 12 | [e57606f](#commit-e57606f) | 2026-10-14 | fix: 页面样式里的 env(safe-area-inset-*) 按页面窗口取值 | 10 | +102/-7 | 通过 |
| 主线 13 | [cdd3c3b](#commit-cdd3c3b) | 2026-10-14 | test: @import 的共享样式文件参与编译 | 1 | +14/-0 | 通过 |
| 主线 14 | [15f2035](#commit-15f2035) | 2026-10-14 | fix: 项目里的 wxss 全部交给 wcsc，@import 的共享样式不再报找不到 | 1 | +4/-5 | 通过 |
| 主线 15 | [0ce302b](#commit-0ce302b) | 2026-10-14 | test: setup 拦截请求（network.routes）的验收场景 | 2 | +138/-8 | 通过 |
| 主线 16 | [4c3e760](#commit-4c3e760) | 2026-10-14 | feat: setup 支持拦截 wx.request（network.routes） | 8 | +162/-22 | 通过 |
| 主线 17 | [541f71e](#commit-541f71e) | 2026-10-14 | test: 拦截规则模拟网络延迟，延迟中可以 abort | 1 | +26/-1 | 通过 |
| 主线 18 | [bbe28b1](#commit-bbe28b1) | 2026-10-14 | feat: 拦截规则支持 delay 模拟网络耗时 | 4 | +36/-4 | 通过 |
| 主线 19 | [ca1c896](#commit-ca1c896) | 2026-10-14 | feat: 模拟器可按窗口缩放手机，页面隐藏滚动条 | 4 | +155/-20 | 通过 |
| 主线 20 | [a7fc30c](#commit-a7fc30c) | 2026-10-14 | docs: 说明伴生 SDK 子包占位的设计 | 1 | +30/-0 | 通过 |
| 主线 21 | [c012b85](#commit-c012b85) | 2026-10-14 | docs: 真实 wx.login code 获取方案调研 | 2 | +406/-0 | 通过 |
| 主线 22 | [ad60421](#commit-ad60421) | 2026-10-14 | test: 旧版 canvas 绘制、导出图片与拍照的验收场景 | 3 | +208/-0 | 通过 |
| 主线 23 | [e6f4eb9](#commit-e6f4eb9) | 2026-10-14 | fix: 旧版 canvas 可以绘制：不指定目标的 publish 发给所有页面，内置组件样式在首屏渲染前注入 | 2 | +28/-2 | 通过 |
| 主线 24 | [9ea9de3](#commit-9ea9de3) | 2026-10-14 | feat: canvas 导出与拍照的临时文件存到开发服务器，返回可直接显示的地址 | 2 | +35/-1 | 通过 |
| 主线 25 | [9a2e9c2](#commit-9a2e9c2) | 2026-10-14 | test: picker 选择器（普通、日期、时间、多列、地区）的验收场景 | 4 | +457/-2 | 通过 |
| 主线 26 | [5473f37](#commit-5473f37) | 2026-10-14 | feat: picker 选择器由宿主弹出，支持普通、多列、日期、时间和地区 | 9 | +517/-15 | 通过 |
| 主线 27 | [ab20371](#commit-ab20371) | 2026-10-14 | test: web-view 显示网页、切换地址、随页面关闭的验收场景 | 1 | +81/-0 | 通过 |
| 主线 28 | [cc83e3a](#commit-cc83e3a) | 2026-10-14 | feat: web-view 在所在页面里嵌入网页，加载完成触发 load | 5 | +92/-2 | 通过 |
| 主线 29 | [f511b74](#commit-f511b74) | 2026-10-14 | docs: 原生组件的支持情况与实现方式 | 1 | +43/-8 | 通过 |
| 主线 30 | [ee55cc4](#commit-ee55cc4) | 2026-10-14 | test: web-view 换地址的场景由页面自己改 src，不在逻辑层里执行脚本（兼容 2.32.3） | 1 | +15/-10 | 通过 |
| 主线 31 | [10246d8](#commit-10246d8) | 2026-10-14 | test: web-view 网页内跳转后收到新地址的 load；旧版 canvas 导出图片 | 2 | +22/-4 | 通过 |
| 主线 32 | [4dacf41](#commit-4dacf41) | 2026-10-14 | fix: web-view 网页内跳转报告真实地址，不再用旧地址触发 load；不再保留已关闭页面的网页引用 | 3 | +39/-18 | 通过 |
| 侧分支 33 | [34fb10c](#commit-34fb10c) | 2026-10-14 | test: 整页刷新后恢复整个页面栈，手动刷新只恢复当前页 | 1 | +27/-4 | 通过 |
| 侧分支 34 | [074c8f5](#commit-074c8f5) | 2026-10-14 | feat: wxa-runner 触发的整页刷新后恢复整个页面栈 | 4 | +72/-8 | 通过 |
| 侧分支 35 | [14e8662](#commit-14e8662) | 2026-10-14 | test: 恢复途中再次刷新不丢页面；启动失败后手动刷新只恢复当前页（CR 意见） | 1 | +65/-1 | 通过 |
| 侧分支 36 | [5cbf3be](#commit-5cbf3be) | 2026-10-14 | fix: 恢复页面栈途中再次刷新不丢页面，启动失败后手动刷新只恢复当前页（CR 意见） | 2 | +71/-47 | 通过 |
| 主线 37 | [18bf78d](#commit-18bf78d) | 2026-10-14 | Merge branch 'feat/restore-page-stack'：整页刷新后恢复页面栈 | 5 | +192/-17 | 通过 |
| 主线 38 | [c130f63](#commit-c130f63) | 2026-10-14 | fix: e2e 限制为最多 2 个文件并发，避免多个 Chrome 同时运行时卡死导致 beforeAll 超时 | 1 | +4/-0 | 通过 |
| 侧分支 39 | [ffed828](#commit-ffed828) | 2026-10-15 | feat: --real-login 用开发者工具的登录态获取真实的 wx.login code 和手机号 | 10 | +444/-19 | 通过 |
| 侧分支 40 | [84247d6](#commit-84247d6) | 2026-10-15 | test: 没有开发者工具时使用内置基础库和 miniprogram-compiler 编译器的验收用例 | 11 | +132/-26 | 通过 |
| 侧分支 41 | [2560988](#commit-2560988) | 2026-10-15 | feat: 没有微信开发者工具时（Linux / CI）使用内置基础库和 miniprogram-compiler 的编译器 | 8 | +314/-33 | 通过 |
| 侧分支 42 | [87c2877](#commit-87c2877) | 2026-10-15 | ci: GitHub Actions 在 Linux 上跑全部测试 | 1 | +39/-0 | 通过 |
| 主线 43 | [14f9827](#commit-14f9827) | 2026-10-15 | Merge branch 'feat/real-auth-minimal'：--real-login 真实登录；没有开发者工具时（Linux / CI）也能运行 | 28 | +929/-78 | 通过 |
| 侧分支 44 | [19ca28b](#commit-19ca28b) | 2026-10-15 | docs: README 只留帮读者做决定和上手的内容，细节移到 docs/；新增英文 README 和 CONTRIBUTING | 13 | +435/-761 | 通过 |
| 侧分支 45 | [7c06426](#commit-7c06426) | 2026-10-15 | test: showcase 中自己打开的页面先等测试 API 装好再读 ready | 1 | +2/-0 | 通过 |
| 主线 46 | [b265f09](#commit-b265f09) | 2026-10-15 | Merge branch 'docs/readme-funnel'：README 按读者漏斗重写，细节移到 docs/，新增英文 README 和 CONTRIBUTING | 14 | +437/-761 | 通过 |
| 侧分支 47 | [b34a60b](#commit-b34a60b) | 2026-10-15 | test: 未实现的原生 API 记入 errors() 的验收用例 | 2 | +78/-1 | 通过 |
| 侧分支 48 | [baed5bc](#commit-baed5bc) | 2026-10-15 | feat: 未实现的原生 API 记入 errors()，测试不再「假通过」 | 5 | +14/-7 | 通过 |
| 侧分支 49 | [b62e570](#commit-b62e570) | 2026-10-15 | test: 基础库内部调用的原生接口不记入 errors() 的验收用例 | 3 | +54/-19 | 通过 |
| 侧分支 50 | [acb0207](#commit-acb0207) | 2026-10-15 | fix: errors() 只记业务代码调用的未实现 wx API，不记基础库内部调用的原生接口 | 4 | +30/-11 | 通过 |
| 主线 51 | [2770d0c](#commit-2770d0c) | 2026-10-15 | Merge branch 'feat/unimplemented-api-errors'：业务代码调用未实现的 wx API 时记入 errors()，测试不再「假通过」 | 9 | +151/-13 | 通过 |
| 侧分支 52 | [b8b0389](#commit-b8b0389) | 2026-10-15 | feat: wxss 改动热替换，不再整页刷新 | 11 | +221/-47 | 通过 |
| 主线 53 | [7389b85](#commit-7389b85) | 2026-10-15 | Merge branch 'feat/wxss-hot-replace'：wxss 改动热替换，不再整页刷新，data 和页面栈保留 | 11 | +221/-47 | 通过 |
| 侧分支 54 | [a62d04e](#commit-a62d04e) | 2026-10-15 | test: 文件监听拆出 DevServer 前的单元测试 | 1 | +150/-0 | 通过 |
| 侧分支 55 | [21a58c9](#commit-21a58c9) | 2026-10-15 | refactor: 文件监听从 DevServer 拆到 server/watcher.ts | 2 | +92/-55 | 通过 |
| 侧分支 56 | [626016c](#commit-626016c) | 2026-10-15 | test: 选图、预览与保存图片的验收用例 | 3 | +359/-2 | 通过 |
| 侧分支 57 | [f1150d0](#commit-f1150d0) | 2026-10-15 | test: mock 过的未实现 API 用例改用 chooseInvoiceTitle | 1 | +8/-8 | 通过 |
| 侧分支 58 | [765dea1](#commit-765dea1) | 2026-10-15 | feat: 支持选图、预览与保存图片：chooseImage / chooseMedia / previewImage / getImageInfo / saveImageToPhotosAlbum | 12 | +272/-11 | 通过 |
| 侧分支 59 | [66fb5e9](#commit-66fb5e9) | 2026-10-15 | test: downloadFile 下载的网络图片，临时路径要能直接作为 image 显示 | 2 | +64/-12 | 通过 |
| 侧分支 60 | [1447747](#commit-1447747) | 2026-10-15 | fix: downloadFile 下载的文件存成开发服务器上的临时文件，临时路径能直接显示 | 4 | +16/-12 | 通过 |
| 主线 61 | [a5a7436](#commit-a5a7436) | 2026-10-15 | Merge branch 'feat/media-choose'：支持选图、预览与保存图片，downloadFile 的临时路径能直接显示 | 21 | +942/-81 | 通过 |
| 主线 62 | [b742725](#commit-b742725) | 2026-10-15 | docs: PROJECT_DESIGN 目录结构补上 watcher.ts、媒体 API 等新增模块 | 1 | +9/-5 | 通过 |
| 侧分支 63 | [bfced3a](#commit-bfced3a) | 2026-10-15 | test: 测试 API 读取页面 data、调用页面方法、记录和拦截请求、启动前声明 mock 的验收用例 | 2 | +282/-0 | 通过 |
| 侧分支 64 | [38c63eb](#commit-38c63eb) | 2026-10-15 | feat: 测试 API 增加 pageData / callPageMethod / route / requests，支持启动前声明 mock | 11 | +250/-45 | 通过 |
| 侧分支 65 | [466b742](#commit-466b742) | 2026-10-15 | test: Playwright fixture 的验收用例 | 14 | +379/-0 | 通过 |
| 侧分支 66 | [26d36d4](#commit-26d36d4) | 2026-10-15 | test: 页面里没处理的错误记入 errors() 时要保留原本的 message 和 stack | 2 | +16/-1 | 通过 |
| 侧分支 67 | [4659af7](#commit-4659af7) | 2026-10-15 | fix: iframe 里抛出的错误记入 errors() 时保留原本的 message 和 stack | 1 | +2/-1 | 通过 |
| 侧分支 68 | [6cbe315](#commit-6cbe315) | 2026-10-15 | feat: 新增 @open-wxa/wxa-runner-playwright：Playwright fixture | 11 | +521/-5 | 通过 |
| 侧分支 69 | [a5b2888](#commit-a5b2888) | 2026-10-15 | docs: 在 Playwright 中测试改为以 fixture 为主，补上不用 fixture 时的 webServer 接法 | 6 | +229/-49 | 通过 |
| 侧分支 70 | [7595877](#commit-7595877) | 2026-10-15 | test: CR 意见的验收用例 | 8 | +180/-2 | 通过 |
| 侧分支 71 | [48df8f4](#commit-48df8f4) | 2026-10-15 | fix: errors() 记录 DOMException 等错误时保留 message；请求记录只保留最近 1000 个 | 4 | +32/-13 | 通过 |
| 侧分支 72 | [292ed93](#commit-292ed93) | 2026-10-15 | fix: fixture 按 CR 意见修正 mock / route 的重放、open() 和开发服务器参数 | 5 | +140/-104 | 通过 |
| 主线 73 | [24ad8f6](#commit-24ad8f6) | 2026-10-15 | Merge branch 'feat/playwright-fixture'：提供 Playwright fixture 包，读取页面 data、断言请求 | 46 | +1907/-96 | 通过 |
| 侧分支 74 | [4f1eaba](#commit-4f1eaba) | 2026-10-17 | feat: 命令行包改名为 wxa-runner，各包补上发布到 npm 需要的字段 | 8 | +106/-8 | 通过 |
| 侧分支 75 | [9064249](#commit-9064249) | 2026-10-17 | feat: 推送 v* tag 时由 GitHub Actions 发布到 npm，CI 里打包试装 | 3 | +207/-0 | 通过 |
| 侧分支 76 | [d7518a8](#commit-d7518a8) | 2026-10-17 | docs: 安装说明改为从 npm 安装，各包补上 README，CONTRIBUTING 补上发布流程 | 10 | +117/-30 | 通过 |
| 主线 77 | [4927bd1](#commit-4927bd1) | 2026-10-17 | Merge branch 'feat/npm-publish'：发布到 npm，npx wxa-runner 即可使用 | 21 | +430/-38 | 通过 |
| 侧分支 78 | [168bdfc](#commit-168bdfc) | 2026-10-17 | test: 新版基础库隔离上下文、基础库内部请求、业务域名、忽略列表的验收用例 | 7 | +330/-2 | 通过 |
| 侧分支 79 | [0729521](#commit-0729521) | 2026-10-17 | feat: 支持 3.7.1 起的基础库：模拟 WeixinJSContext，业务代码运行在隔离的子上下文里 | 14 | +540/-44 | 通过 |
| 主线 80 | [b229ae4](#commit-b229ae4) | 2026-10-17 | Merge branch 'feat/isolated-context-spike'：支持 3.7.1 起的基础库，业务代码运行在隔离的子上下文里 | 21 | +870/-46 | 通过 |
| 主线 81 | [2a98b08](#commit-2a98b08) | 2026-10-17 | chore: 0.2.0 | 6 | +6/-6 | 通过 |
| 侧分支 82 | [a92deab](#commit-a92deab) | 2026-10-17 | test: 真实登录失败时页面在手机外面提示开发者的验收用例 | 3 | +71/-2 | 通过 |
| 侧分支 83 | [9c12149](#commit-9c12149) | 2026-10-17 | feat: 真实登录失败时在页面右上角提示原因，不再只能翻控制台 | 4 | +61/-4 | 通过 |
| 主线 84 | [0a39ee1](#commit-0a39ee1) | 2026-10-17 | Merge branch 'feat/real-login-notice'：真实登录失败时在页面右上角提示原因 | 7 | +132/-6 | 通过 |
| 主线 85 | [7cb2fd3](#commit-7cb2fd3) | 2026-10-17 | docs: README 不再把热更新列为选用理由，开发者工具打开热重载后同样能局部更新 | 2 | +0/-2 | 通过 |
| 主线 86 | [1678d53](#commit-1678d53) | 2026-10-17 | chore: 0.2.1 | 6 | +6/-6 | 通过 |
| 侧分支 87 | [77f7287](#commit-77f7287) | 2026-10-17 | test: 页面和组件里的旧版 canvas 画临时文件图片后能读回图片颜色的验收用例 | 1 | +70/-2 | 通过 |
| 侧分支 88 | [e5de0cf](#commit-e5de0cf) | 2026-10-17 | fix: 旧版 canvas 能画出临时文件里的图片：转发绘制指令时把临时文件地址换成根路径，基础库不再当成网络图片跳过 | 3 | +40/-3 | 通过 |
| 主线 89 | [827ddf4](#commit-827ddf4) | 2026-10-17 | Merge branch 'fix/legacy-canvas-draw-temp-file'：旧版 canvas 能画出临时文件里的图片 | 4 | +110/-5 | 通过 |
| 侧分支 90 | [9824883](#commit-9824883) | 2026-10-17 | test: 临时文件能查到大小、能保存成文件并管理保存记录的验收用例 | 2 | +126/-0 | 通过 |
| 侧分支 91 | [c4c00fc](#commit-c4c00fc) | 2026-10-17 | fix: 临时文件能用 getFileInfo 查到大小，saveFile 等保存文件的接口按真机行为实现，Painter 的图片缓存不再报错 | 6 | +98/-3 | 通过 |
| 主线 92 | [eaf54dc](#commit-eaf54dc) | 2026-10-17 | Merge branch 'fix/temp-file-apis'：临时文件能用 getFileInfo 查大小，saveFile 等保存文件的接口按真机行为实现 | 8 | +221/-2 | 通过 |
| 侧分支 93 | [2485efa](#commit-2485efa) | 2026-10-17 | ci: 合并到 main 后由 release-please 开发布 PR，合并发布 PR 即自动发布到 npm，并生成 CHANGELOG | 6 | +101/-21 | 通过 |
| 主线 94 | [63b8316](#commit-63b8316) | 2026-10-17 | Merge branch 'ci/release-please'：合并到 main 后由 release-please 开发布 PR，合并发布 PR 即自动发布到 npm | 6 | +101/-21 | 通过 |
| 主线 95 | [9990eee](#commit-9990eee) | 2026-10-17 | chore: release 0.2.2 (#24) | 8 | +15/-7 | 通过 |
| 侧分支 96 | [5fea57f](#commit-5fea57f) | 2026-10-17 | test: 使用 miniprogram-compiler 的编译器时任何时刻编译都不会崩溃的回归用例 | 1 | +21/-0 | 通过 |
| 侧分支 97 | [b99e2d9](#commit-b99e2d9) | 2026-10-17 | fix: 没装开发者工具时（Linux、CI）偶发 wcc 编译崩溃：组件配置的分隔符固定为 4 位数字，不再取自当前毫秒数 | 1 | +4/-2 | 通过 |
| 主线 98 | [d006989](#commit-d006989) | 2026-10-18 | Merge branch 'fix/wcc-split'：没装开发者工具时（Linux、CI）偶发 wcc 编译崩溃 | 2 | +25/-2 | 通过 |
| 主线 99 | [de78d1a](#commit-de78d1a) | 2026-10-18 | chore: release 0.2.3 (#26) | 8 | +14/-7 | 通过 |
| 侧分支 100 | [8270ea0](#commit-8270ea0) | 2026-10-18 | test: 提交信息和分支名规范的验收用例 | 1 | +59/-0 | 通过 |
| 侧分支 101 | [da783d4](#commit-da783d4) | 2026-10-18 | test: 中文描述以英文专有名词开头的提交信息也能通过 | 1 | +3/-0 | 通过 |
| 侧分支 102 | [ac09e9d](#commit-ac09e9d) | 2026-10-18 | chore: 用 commitlint 和 husky 检查提交信息与分支名，PR 上的 CI 兜底 | 8 | +650/-10 | 通过 |
| 主线 103 | [d444323](#commit-d444323) | 2026-10-18 | Merge branch 'chore/commit-conventions'：用 commitlint 和 husky 检查提交信息与分支名，PR 上的 CI 兜底 | 9 | +712/-10 | 通过 |
| 侧分支 104 | [55e4c94](#commit-55e4c94) | 2026-10-18 | test: 新版开发者工具（Electron）里的编译器和行政区划数据也能找到的验收用例 | 4 | +64/-9 | 通过 |
| 侧分支 105 | [98e6827](#commit-98e6827) | 2026-10-18 | fix: 支持新版开发者工具（Electron）：编译器从 app.asar.unpacked 找，地区选择器的行政区划数据从 app.asar 读 | 5 | +91/-29 | 通过 |
| 主线 106 | [2e16f50](#commit-2e16f50) | 2026-10-18 | Merge branch 'fix/devtools-electron'：支持新版开发者工具（Electron）的目录结构 | 9 | +155/-38 | 通过 |
| 侧分支 107 | [73af4c5](#commit-73af4c5) | 2026-10-18 | test: 真实登录在新版开发者工具（Electron）上向正在运行的开发者工具要 ticket 的验收用例 | 5 | +401/-2 | 通过 |
| 侧分支 108 | [779f045](#commit-779f045) | 2026-10-18 | fix: 新版开发者工具（Electron）上真实登录向正在运行的开发者工具要 ticket，不再用磁盘上作废的旧 ticket | 7 | +224/-11 | 通过 |
| 侧分支 109 | [876b8ae](#commit-876b8ae) | 2026-10-18 | test: 自动化接口广播非对象消息、命令行用双引号或直接打印对象时的验收用例 | 1 | +33/-3 | 通过 |
| 侧分支 110 | [ae1b582](#commit-ae1b582) | 2026-10-18 | fix: 自动化接口收到非对象消息时不再让开发服务器崩溃，命令行错误原因用双引号或不是 JSON 时也能取出 | 2 | +15/-7 | 通过 |
| 主线 111 | [847bf57](#commit-847bf57) | 2026-10-18 | Merge branch 'fix/real-login-devtools-ticket'：新版开发者工具（Electron）上真实登录向正在运行的开发者工具要 ticket | 12 | +663/-13 | 通过 |
| 主线 112 | [26c07b9](#commit-26c07b9) | 2026-10-18 | chore: release 0.2.4 (#29) | 8 | +16/-7 | 通过 |
| 侧分支 113 | [eff5a6e](#commit-eff5a6e) | 2026-10-18 | docs: 3.7.1 起的基础库已支持，需显式指定版本 | 5 | +10/-10 | 通过 |
| 主线 114 | [59720de](#commit-59720de) | 2026-10-18 | Merge branch 'docs/isolated-context-baselib'：3.7.1 起的基础库已支持，需显式指定版本 | 5 | +10/-10 | 通过 |
| 侧分支 115 | [4933bfd](#commit-4933bfd) | 2026-10-18 | test: InnerAudioContext 播放网络和代码包里的音频、视频播放中跳转、读取代码包文件的验收用例 | 3 | +279/-1 | 通过 |
| 侧分支 116 | [504fd06](#commit-504fd06) | 2026-10-18 | fix: InnerAudioContext 能播放网络和代码包里的音频，readFile 能读代码包里的文件 | 3 | +91/-17 | 通过 |
| 侧分支 117 | [78b7dd2](#commit-78b7dd2) | 2026-10-18 | test: 旧版基础库的原生音频接口、渲染层按需加载基础库文件的验收用例 | 3 | +285/-11 | 通过 |
| 侧分支 118 | [5f7a102](#commit-5f7a102) | 2026-10-18 | fix: 旧版基础库上 InnerAudioContext 能播放音频、video 组件能显示 | 8 | +233/-21 | 通过 |
| 侧分支 119 | [860193e](#commit-860193e) | 2026-10-18 | docs: README 和设计文档同步音视频支持 | 3 | +24/-11 | 通过 |
| 侧分支 120 | [ad177f4](#commit-ad177f4) | 2026-10-18 | test: 原生音频的 stop、pause 顺序和 startTime，readFile 读代码包的边界，音频播放中跳转的验收用例 | 3 | +84/-7 | 通过 |
| 侧分支 121 | [aa1f34c](#commit-aa1f34c) | 2026-10-18 | fix: 原生音频 stop 后不再收到多余的 pause 等事件，未播放时设置 startTime 立即生效，readFile 读对代码包文件 | 3 | +35/-19 | 通过 |
| 主线 122 | [ab66979](#commit-ab66979) | 2026-10-18 | Merge branch 'fix/inner-audio-playback'：InnerAudioContext 能播放音频，旧版基础库的 video 能显示（#8） | 17 | +1000/-56 | 通过 |
| 主线 123 | [4bd0a39](#commit-4bd0a39) | 2026-10-18 | chore: release 0.2.5 (#33) | 8 | +16/-7 | 通过 |
| 侧分支 124 | [6e4461f](#commit-6e4461f) | 2026-10-19 | test: 二进制数据的收发：arraybuffer 响应、拦截规则返回二进制、WebSocket 二进制消息的验收用例 | 3 | +207/-1 | 通过 |
| 侧分支 125 | [65b09d8](#commit-65b09d8) | 2026-10-19 | test: Playwright 里用 Node 的 Buffer 作为拦截的响应体的验收用例 | 2 | +20/-0 | 通过 |
| 侧分支 126 | [366521a](#commit-366521a) | 2026-10-19 | fix: wx.request 按 responseType: arraybuffer 拿到 ArrayBuffer，WebSocket 能收到二进制消息（#34） | 5 | +51/-21 | 通过 |
| 侧分支 127 | [35a829d](#commit-35a829d) | 2026-10-19 | docs: 拦截规则返回二进制、请求按 responseType 拿到 ArrayBuffer、WebSocket 二进制消息 | 2 | +7/-3 | 通过 |
| 侧分支 128 | [f202651](#commit-f202651) | 2026-10-19 | test: Playwright 里拿到小程序发出的二进制请求体、打开页面后声明二进制响应的验收用例 | 2 | +30/-1 | 通过 |
| 侧分支 129 | [2d5ab5f](#commit-2d5ab5f) | 2026-10-19 | fix: Playwright 里 route 的函数和 requests() 能拿到小程序发出的二进制请求体 | 2 | +21/-9 | 通过 |
| 侧分支 130 | [bcee27c](#commit-bcee27c) | 2026-10-19 | test: map 组件的标记点、气泡、地图点击和拖动事件，moveToLocation 的验收用例 | 3 | +604/-0 | 通过 |
| 侧分支 131 | [78b2fa7](#commit-78b2fa7) | 2026-10-19 | feat: map 组件的 moveToLocation 能用，地图上的当前位置就是 wx.getLocation 的位置（#35） | 6 | +37/-13 | 通过 |
| 侧分支 132 | [1902782](#commit-1902782) | 2026-10-19 | test: 3.10.1 起带经纬度的 moveToLocation 调原生 moveToMapLocation 的验收用例 | 1 | +45/-2 | 通过 |
| 侧分支 133 | [15ba22b](#commit-15ba22b) | 2026-10-19 | feat: 3.10.1 起的基础库上，带经纬度的 moveToLocation 能移动地图 | 2 | +63/-17 | 通过 |
| 侧分支 134 | [779dfca](#commit-779dfca) | 2026-10-19 | docs: map 组件已验证的 MapContext 方法和事件、宿主配合的原生接口、网页实现不支持的方法 | 3 | +14/-0 | 通过 |
| 侧分支 135 | [bb24880](#commit-bb24880) | 2026-10-19 | test: 各个已验证的基础库上，业务调用要做隐私检查的接口都能收到回调的验收用例 | 2 | +47/-0 | 通过 |
| 侧分支 136 | [75243b6](#commit-75243b6) | 2026-10-19 | test: showcase 断言 text 组件看得见的文字，3.3.x 及更早版本上不再读到两遍 | 1 | +3/-2 | 通过 |
| 侧分支 137 | [ccf47de](#commit-ccf47de) | 2026-10-19 | fix: 2.32.3 上 chooseImage、authorize、getLocation 等要做隐私检查的接口能收到回调（#36） | 2 | +48/-40 | 通过 |
| 侧分支 138 | [4e3c744](#commit-4e3c744) | 2026-10-19 | docs: 已验证的基础库版本注明 CI 只覆盖内置的 3.7.0，旧版 text 组件的文字要读 innerText | 3 | +5/-1 | 通过 |
| 主线 139 | [e8daceb](#commit-e8daceb) | 2026-10-19 | Merge branch 'fix/binary-map-old-baselib'：网络的二进制数据、map 的 MapContext 和事件、旧版基础库 2.32.3 和 3.3.4 上的失败（#34 #35 #36） | 24 | +1161/-69 | 通过 |
| 主线 140 | [f53294d](#commit-f53294d) | 2026-10-19 | chore: release 0.3.0 (#39) | 8 | +22/-7 | 通过 |
| 侧分支 141 | [30089d0](#commit-30089d0) | 2026-10-19 | test: 按 MutationObserver 判断环境的库（如 core-js 2）在逻辑层照常运行、小程序能启动的验收用例 | 1 | +40/-0 | 通过 |
| 侧分支 142 | [e7d8029](#commit-e7d8029) | 2026-10-19 | fix: 逻辑层去掉真机上没有的 MutationObserver，用 core-js 2 等按它判断环境的库的小程序能启动 | 1 | +4/-0 | 通过 |
| 主线 143 | [9fa3c37](#commit-9fa3c37) | 2026-10-19 | Merge branch 'fix/service-mutation-observer'：逻辑层去掉真机上没有的 MutationObserver，用 core-js 2 等按它判断环境的库的小程序能启动 | 2 | +44/-0 | 通过 |
| 主线 144 | [8ce3596](#commit-8ce3596) | 2026-10-19 | chore: release 0.3.1 (#41) | 8 | +14/-7 | 通过 |
| 侧分支 145 | [250012e](#commit-250012e) | 2026-10-19 | test: e2e 在 macOS 上关掉 Chrome 的 App Nap，多个 Chrome 同时运行时不再偶发卡住（#37） | 7 | +38/-27 | 通过 |
| 主线 146 | [0a76225](#commit-0a76225) | 2026-10-19 | Merge branch 'fix/e2e-startup-timeout'：e2e 在 macOS 上关掉 Chrome 的 App Nap，多个 Chrome 同时运行时不再偶发卡住（#37） | 7 | +38/-27 | 通过 |
| 侧分支 147 | [bed0689](#commit-bed0689) | 2026-10-19 | test: 渲染层收到的原生事件里的二进制数据是渲染层自己的 ArrayBuffer 的验收用例 | 1 | +19/-0 | 通过 |
| 侧分支 148 | [2179b91](#commit-2179b91) | 2026-10-19 | refactor: 跨 iframe 复制数据的函数移到 realm.ts，发给渲染层的原生事件也保留 ArrayBuffer | 4 | +42/-34 | 通过 |
| 侧分支 149 | [89ff17b](#commit-89ff17b) | 2026-10-19 | test: readFileSync 同步返回、只读内存文件系统，不向开发服务器取代码包里的文件的验收用例 | 1 | +6/-0 | 通过 |
| 侧分支 150 | [961bfc2](#commit-961bfc2) | 2026-10-19 | refactor: 内存文件系统和文件接口从 misc.ts 拆到 fs.ts，readFile 和 readFileSync 分别定义 | 6 | +179/-159 | 通过 |
| 主线 151 | [259ef2b](#commit-259ef2b) | 2026-10-19 | Merge branch 'refactor/host-clone-and-fs'：跨 iframe 复制数据的函数移到 realm.ts，文件系统接口从 misc.ts 拆到 fs.ts | 10 | +246/-193 | 通过 |
| 侧分支 152 | [1d1925c](#commit-1d1925c) | 2026-10-19 | test: 压缩成一行、export 不在行首的 ES Module 能正常加载的验收用例 | 1 | +24/-1 | 通过 |
| 侧分支 153 | [18b3037](#commit-18b3037) | 2026-10-19 | fix: 压缩成一行、export 不在行首的 ES Module 也转换为 CommonJS，能正常加载 | 1 | +5/-2 | 通过 |
| 主线 154 | [54430ff](#commit-54430ff) | 2026-10-19 | Merge branch 'fix/esm-export-mid-line'：压缩成一行、export 不在行首的 ES Module 也转换为 CommonJS，能正常加载 | 2 | +29/-3 | 通过 |
| 主线 155 | [aee310d](#commit-aee310d) | 2026-10-19 | chore: release 0.3.2 (#45) | 8 | +14/-7 | 通过 |
| 侧分支 156 | [1235617](#commit-1235617) | 2026-10-19 | docs: 用 VitePress 搭建文档站点，重写使用文档 | 24 | +2723/-242 | 通过 |
| 侧分支 157 | [d15d392](#commit-d15d392) | 2026-10-19 | docs: README 精简为项目入口，详细用法见文档站点 | 6 | +19/-113 | 通过 |
| 侧分支 158 | [1ff8022](#commit-1ff8022) | 2026-10-19 | chore: npm 包的主页指向文档站点，wxa-runner 和 Playwright fixture 补充关键词 | 6 | +23/-7 | 通过 |
| 侧分支 159 | [3c346be](#commit-3c346be) | 2026-10-19 | docs: 设计文档去掉实施路线图等历史内容，按当前代码更新 | 1 | +214/-217 | 通过 |
| 主线 160 | [f06c9ce](#commit-f06c9ce) | 2026-10-19 | Merge branch 'docs/vitepress-site'：用 VitePress 搭建文档站点，重写使用文档 | 36 | +2979/-579 | 通过 |
| 侧分支 161 | [90cdbb4](#commit-90cdbb4) | 2026-10-19 | docs: 站点加上 Google Search Console 的验证标记 | 1 | +2/-0 | 通过 |
| 主线 162 | [3f005c8](#commit-3f005c8) | 2026-10-19 | Merge branch 'docs/google-site-verification'：站点加上 Google Search Console 的验证标记 | 1 | +2/-0 | 通过 |
| 主线 163 | [c55958a](#commit-c55958a) | 2026-10-20 | feat: 支持分包异步化，补齐分包加载任务协议 (#48) | 36 | +335/-16 | 通过 |
| 主线 164 | [0a1ca0f](#commit-0a1ca0f) | 2026-10-20 | chore: release 0.4.0 (#49) | 8 | +14/-7 | 通过 |
| 主线 165 | [c0822ce](#commit-c0822ce) | 2026-10-20 | fix: 修复隐式组件入口遗漏导致自定义 tabBar 不显示 (#47) | 29 | +354/-13 | 通过 |
| 主线 166 | [c39915b](#commit-c39915b) | 2026-10-20 | chore: release 0.4.1 (#50) | 8 | +14/-7 | 通过 |
| 主线 167 | [4ea9be2](#commit-4ea9be2) | 2026-10-20 | feat: 原生组件与 API 向开发者工具看齐（选视频、画布、picker、swiper 拖动） (#51) | 99 | +2449/-683 | 通过 |
| 主线 168 | [931aa93](#commit-931aa93) | 2026-10-20 | chore: release 0.5.0 (#52) | 8 | +14/-7 | 通过 |
| 主线 169 | [968a679](#commit-968a679) | 2026-10-20 | test: 选中视频的跳转用例偶发失败，等元数据加载完再播放 | 1 | +6/-3 | 通过 |
| 主线 170 | [6ad2eb2](#commit-6ad2eb2) | 2026-10-21 | docs: 文档站按搜索意图调整标题，新增 CI、uni-app、常见问题和 miniprogram-automator 对比页 (#53) | 8 | +458/-9 | 通过 |
| 主线 171 | [4bf81f8](#commit-4bf81f8) | 2026-10-22 | test: 测试套件在 Windows 上可运行（模拟开发者工具、编译器文件名、路径分隔符、CRLF、Chrome 路径） (#57) | 8 | +58/-23 | 通过 |
| 主线 172 | [0cf0775](#commit-0cf0775) | 2026-10-22 | chore: lint 和格式化改用 oxc（oxlint 替换 ESLint，oxfmt 替换 Prettier） (#58) | 11 | +486/-756 | 通过 |
| 主线 173 | [69364c2](#commit-69364c2) | 2026-10-22 | chore: pnpm-workspace.yaml 放行 esbuild 的安装脚本，pnpm 11 起安装不再失败 (#61) | 1 | +8/-0 | 通过 |
| 主线 174 | [f89bf3a](#commit-f89bf3a) | 2026-10-22 | feat: 支持 Worker（wx.createWorker） (#59) | 32 | +777/-31 | 通过 |
| 主线 175 | [94c4a7d](#commit-94c4a7d) | 2026-10-22 | chore: release 0.6.0 (#63) | 8 | +14/-7 | 通过 |
| 主线 176 | [8caced3](#commit-8caced3) | 2026-10-22 | feat: --real-login 时真实调用服务市场 wx.serviceMarket (#60) | 14 | +261/-21 | 通过 |
| 主线 177 | [c2acebc](#commit-c2acebc) | 2026-10-22 | feat: 支持插件页面（plugin://），--real-login 改名为 --devtools-login (#62) | 45 | +1465/-543 | 通过 |
| 主线 178 | [8f6018c](#commit-8f6018c) | 2026-10-22 | chore: release 0.7.0 (#64) | 8 | +15/-7 | 通过 |
| 主线 179 | [e189f98](#commit-e189f98) | 2026-10-23 | feat: 报错转发到终端，默认端口被占用时自动换端口，--host 开放局域网访问 (#65) | 19 | +1172/-40 | 通过 |
| 主线 180 | [45edad9](#commit-45edad9) | 2026-10-23 | fix: 在低于 18 的 Node.js 上运行命令行时直接退出，说明要求的版本和怎么切换 (#66) | 2 | +46/-0 | 通过 |
| 主线 181 | [2e0d794](#commit-2e0d794) | 2026-10-23 | fix: 流式转发 wx.request 分块并传播请求取消 (#69) | 3 | +201/-24 | 通过 |
| 主线 182 | [01d584f](#commit-01d584f) | 2026-10-23 | feat: Network 面板里显示请求的原地址，被拦截的请求也能看到 (#72) | 18 | +659/-45 | 通过 |
| 主线 183 | [c398e73](#commit-c398e73) | 2026-10-23 | fix: 下载文件支持二进制读取和用户目录复制 (#71) | 17 | +714/-181 | 通过 |
| 主线 184 | [e0918bd](#commit-e0918bd) | 2026-10-23 | chore: release 0.8.0 (#67) | 8 | +22/-7 | 通过 |
| 主线 185 | [e781937](#commit-e781937) | 2026-10-24 | fix: 组件引用在编译时解析成组件路径，按包名引用的 npm 组件和省略 /index 的目录组件能渲染 (#74) | 3 | +142/-13 | 通过 |
| 主线 186 | [be01f8e](#commit-be01f8e) | 2026-10-24 | fix: 实现 wx.hideTabBar / showTabBar 和 tabBar 徽标、红点、样式、文字的修改 (#76) | 6 | +215/-20 | 通过 |
| 主线 187 | [c4f1ee7](#commit-c4f1ee7) | 2026-10-24 | chore: release 0.8.1 (#77) | 8 | +15/-7 | 通过 |
| 主线 188 | [57af9dd](#commit-57af9dd) | 2026-10-26 | chore: 内置基础库改为从 npm 安装 (#80) | 9 | +11/-20 | 通过 |
| 主线 189 | [52a8a87](#commit-52a8a87) | 2026-10-26 | chore: release 0.8.2 (#81) | 8 | +14/-7 | 通过 |
| 主线 190 | [5045160](#commit-5045160) | 2026-10-27 | feat: 开发服务器扩展（extensions / --extension），开放 webviewScripts、middlewares、wxmlTransform 扩展点 (#78) | 13 | +834/-25 | 通过 |
| 主线 191 | [1c001a2](#commit-1c001a2) | 2026-10-27 | fix: 别的进程监听所有地址时，监听 localhost 也换用空闲端口 (#82) | 2 | +12/-7 | 通过 |
| 主线 192 | [b33b8a6](#commit-b33b8a6) | 2026-10-27 | chore: release 0.9.0 (#83) | 8 | +19/-7 | 通过 |
| 主线 193 | [80845da](#commit-80845da) | 2026-10-28 | refactor: 按复杂度、重复度、变异测试补测试并拆分高复杂度函数 (#86) | 14 | +844/-233 | 通过 |
| 主线 194 | [3a2992b](#commit-3a2992b) | 2026-10-28 | feat: 支持开发者工具的 less / sass 编译插件（useCompilerPlugins） (#87) | 24 | +1027/-42 | 通过 |
| 主线 195 | [cd3d649](#commit-cd3d649) | 2026-10-28 | chore: release 0.10.0 (#88) | 8 | +14/-7 | 通过 |
| 主线 196 | [f43c003](#commit-f43c003) | 2026-10-29 | fix: 逻辑层在首页创建前报错时，提示 getCurrentPages() 是空数组 (#90) | 5 | +66/-5 | 通过 |
| 主线 197 | [bc5f554](#commit-bc5f554) | 2026-10-29 | chore: release 0.10.1 (#91) | 8 | +14/-7 | 通过 |
| 主线 198 | [9a09d3c](#commit-9a09d3c) | 2026-10-29 | feat: 新增 wxapack 查看器包，core 开放不依赖 Node 的 /web 入口 (#89) | 79 | +5025/-593 | 通过 |
| 主线 199 | [a386c47](#commit-a386c47) | 2026-10-29 | chore: release 0.11.0 (#93) | 8 | +14/-7 | 通过 |
| 主线 200 | [f6e7679](#commit-f6e7679) | 2026-12-09 | fix: 恢复历史删除文件并保存 0.11 本地调试环境 | 32 | +1920/-1 | 通过 |

<a id="commit-b9b19e3"></a>

## 1. feat: run mini programs in the browser on the official base library

Commit：`b9b19e3e3e18475a2b8c4bb88e392abef4a08930`；父提交：根提交。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| A | `.gitignore` | 最终版本不同，见后续修改；最终修改 `1235617` |
| A | `LICENSE` | 与本次提交逐字节一致；最终修改 `b9b19e3` |
| A | `PROJECT_DESIGN.md` | 最终版本不同，见后续修改；最终修改 `5045160` |
| A | `README.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `examples/hello-world/README.md` | 最终版本不同，见后续修改；最终修改 `19ca28b` |
| A | `examples/hello-world/app.js` | 与本次提交逐字节一致；最终修改 `b9b19e3` |
| A | `examples/hello-world/app.json` | 与本次提交逐字节一致；最终修改 `b9b19e3` |
| A | `examples/hello-world/app.wxss` | 与本次提交逐字节一致；最终修改 `b9b19e3` |
| A | `examples/hello-world/pages/index/index.js` | 与本次提交逐字节一致；最终修改 `b9b19e3` |
| A | `examples/hello-world/pages/index/index.json` | 与本次提交逐字节一致；最终修改 `b9b19e3` |
| A | `examples/hello-world/pages/index/index.wxml` | 与本次提交逐字节一致；最终修改 `b9b19e3` |
| A | `examples/hello-world/pages/index/index.wxss` | 与本次提交逐字节一致；最终修改 `b9b19e3` |
| A | `examples/hello-world/project.config.json` | 与本次提交逐字节一致；最终修改 `b9b19e3` |
| A | `examples/hello-world/project.private.config.json` | 与本次提交逐字节一致；最终修改 `b9b19e3` |
| A | `examples/hello-world/sitemap.json` | 与本次提交逐字节一致；最终修改 `b9b19e3` |
| A | `examples/showcase/app.js` | 与本次提交逐字节一致；最终修改 `b9b19e3` |
| A | `examples/showcase/app.json` | 最终版本不同，见后续修改；最终修改 `c2acebc` |
| A | `examples/showcase/app.wxss` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| A | `examples/showcase/components/counter/counter.js` | 与本次提交逐字节一致；最终修改 `b9b19e3` |
| A | `examples/showcase/components/counter/counter.json` | 与本次提交逐字节一致；最终修改 `b9b19e3` |
| A | `examples/showcase/components/counter/counter.wxml` | 与本次提交逐字节一致；最终修改 `b9b19e3` |
| A | `examples/showcase/components/counter/counter.wxss` | 与本次提交逐字节一致；最终修改 `b9b19e3` |
| A | `examples/showcase/pages/detail/detail.js` | 与本次提交逐字节一致；最终修改 `b9b19e3` |
| A | `examples/showcase/pages/detail/detail.json` | 与本次提交逐字节一致；最终修改 `b9b19e3` |
| A | `examples/showcase/pages/detail/detail.wxml` | 最终版本不同，见后续修改；最终修改 `e57606f` |
| A | `examples/showcase/pages/index/index.js` | 与本次提交逐字节一致；最终修改 `b9b19e3` |
| A | `examples/showcase/pages/index/index.json` | 与本次提交逐字节一致；最终修改 `b9b19e3` |
| A | `examples/showcase/pages/index/index.wxml` | 最终版本不同，见后续修改；最终修改 `e57606f` |
| A | `examples/showcase/pages/index/index.wxss` | 与本次提交逐字节一致；最终修改 `b9b19e3` |
| A | `examples/showcase/pages/mine/mine.js` | 与本次提交逐字节一致；最终修改 `b9b19e3` |
| A | `examples/showcase/pages/mine/mine.json` | 与本次提交逐字节一致；最终修改 `b9b19e3` |
| A | `examples/showcase/pages/mine/mine.wxml` | 最终版本不同，见后续修改；最终修改 `3a2992b` |
| A | `examples/showcase/project.config.json` | 最终版本不同，见后续修改；最终修改 `3a2992b` |
| A | `examples/showcase/project.private.config.json` | 与本次提交逐字节一致；最终修改 `b9b19e3` |
| A | `examples/showcase/sitemap.json` | 与本次提交逐字节一致；最终修改 `b9b19e3` |
| A | `examples/showcase/utils/format.wxs` | 与本次提交逐字节一致；最终修改 `b9b19e3` |
| A | `examples/showcase/utils/store.js` | 与本次提交逐字节一致；最终修改 `b9b19e3` |
| A | `examples/tabbar/app.js` | 与本次提交逐字节一致；最终修改 `f6e7679` |
| A | `examples/tabbar/app.json` | 与本次提交逐字节一致；最终修改 `f6e7679` |
| A | `examples/tabbar/app.wxss` | 与本次提交逐字节一致；最终修改 `f6e7679` |
| A | `examples/tabbar/manifest.json` | 与本次提交逐字节一致；最终修改 `f6e7679` |
| A | `examples/tabbar/pages/index/index.js` | 与本次提交逐字节一致；最终修改 `f6e7679` |
| A | `examples/tabbar/pages/index/index.json` | 与本次提交逐字节一致；最终修改 `f6e7679` |
| A | `examples/tabbar/pages/index/index.wxml` | 与本次提交逐字节一致；最终修改 `f6e7679` |
| A | `examples/tabbar/pages/index/index.wxss` | 与本次提交逐字节一致；最终修改 `f6e7679` |
| A | `examples/tabbar/pages/test/test.js` | 与本次提交逐字节一致；最终修改 `f6e7679` |
| A | `examples/tabbar/pages/test/test.json` | 与本次提交逐字节一致；最终修改 `f6e7679` |
| A | `examples/tabbar/pages/test/test.wxml` | 与本次提交逐字节一致；最终修改 `f6e7679` |
| A | `examples/tabbar/pages/test/test.wxss` | 与本次提交逐字节一致；最终修改 `f6e7679` |
| A | `examples/tabbar/project.config.json` | 与本次提交逐字节一致；最终修改 `f6e7679` |
| A | `examples/tabbar/project.private.config.json` | 与本次提交逐字节一致；最终修改 `f6e7679` |
| A | `examples/tabbar/sitemap.json` | 与本次提交逐字节一致；最终修改 `f6e7679` |
| A | `package.json` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| A | `packages/cli/bin/wxa-runner.js` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `packages/cli/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| A | `packages/compiler/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| A | `packages/compiler/src/exec.ts` | 与本次提交逐字节一致；最终修改 `b9b19e3` |
| A | `packages/compiler/src/index.ts` | 与本次提交逐字节一致；最终修改 `b9b19e3` |
| A | `packages/compiler/src/locate.ts` | 最终版本不同，见后续修改；最终修改 `2560988` |
| A | `packages/compiler/src/wcc.ts` | 最终版本不同，见后续修改；最终修改 `b99e2d9` |
| A | `packages/compiler/src/wcsc.ts` | 与本次提交逐字节一致；最终修改 `b9b19e3` |
| A | `packages/compiler/tsup.config.ts` | 与本次提交逐字节一致；最终修改 `b9b19e3` |
| A | `packages/core/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| A | `packages/core/src/index.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `packages/core/src/project/AppBuilder.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `packages/core/src/project/MiniProgram.ts` | 最终版本不同，见后续修改；最终修改 `3a2992b` |
| A | `packages/core/src/project/wxConfig.ts` | 与本次提交逐字节一致；最终修改 `b9b19e3` |
| A | `packages/core/src/runtime/frame.ts` | 最终版本不同，见后续修改；最终修改 `c398e73` |
| A | `packages/core/src/runtime/host/Host.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `packages/core/src/runtime/host/PageStack.ts` | 与本次提交逐字节一致；最终修改 `b9b19e3` |
| A | `packages/core/src/runtime/host/PageView.ts` | 最终版本不同，见后续修改；最终修改 `4ea9be2` |
| A | `packages/core/src/runtime/host/api/misc.ts` | 最终版本不同，见后续修改；最终修改 `c2acebc` |
| A | `packages/core/src/runtime/host/api/network.ts` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| A | `packages/core/src/runtime/host/api/registry.ts` | 最终版本不同，见后续修改；最终修改 `78b2fa7` |
| A | `packages/core/src/runtime/host/api/storage.ts` | 最终版本不同，见后续修改；最终修改 `a82ec85` |
| A | `packages/core/src/runtime/host/api/system.ts` | 最终版本不同，见后续修改；最终修改 `a345afc` |
| A | `packages/core/src/runtime/host/api/ui.ts` | 最终版本不同，见后续修改；最终修改 `be01f8e` |
| A | `packages/core/src/runtime/host/index.ts` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| A | `packages/core/src/runtime/host/testApi.ts` | 最终版本不同，见后续修改；最终修改 `2179b91` |
| A | `packages/core/src/runtime/host/ui/PhoneShell.ts` | 最终版本不同，见后续修改；最终修改 `80845da` |
| A | `packages/core/src/runtime/host/ui/styles.ts` | 最终版本不同，见后续修改；最终修改 `be01f8e` |
| A | `packages/core/src/runtime/types.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `packages/core/src/server/DevServer.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `packages/core/src/server/html.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `packages/core/src/server/proxy.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `packages/core/tsup.config.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `packages/extractor/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| A | `packages/extractor/src/baselib.ts` | 最终版本不同，见后续修改；最终修改 `0729521` |
| A | `packages/extractor/src/devtools.ts` | 最终版本不同，见后续修改；最终修改 `779f045` |
| A | `packages/extractor/src/index.ts` | 与本次提交逐字节一致；最终修改 `b9b19e3` |
| A | `packages/extractor/src/wxvpkg.ts` | 与本次提交逐字节一致；最终修改 `b9b19e3` |
| A | `packages/extractor/tsup.config.ts` | 与本次提交逐字节一致；最终修改 `b9b19e3` |
| A | `pnpm-lock.yaml` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| A | `pnpm-workspace.yaml` | 最终版本不同，见后续修改；最终修改 `69364c2` |
| A | `tests/e2e/showcase.test.ts` | 最终版本不同，见后续修改；最终修改 `3a2992b` |
| A | `tests/helpers.ts` | 最终版本不同，见后续修改；最终修改 `c2acebc` |
| A | `tests/integration/devserver.test.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `tests/integration/proxy.test.ts` | 最终版本不同，见后续修改；最终修改 `80845da` |
| A | `tests/unit/apis.test.ts` | 最终版本不同，见后续修改；最终修改 `be01f8e` |
| A | `tests/unit/builder.test.ts` | 最终版本不同，见后续修改；最终修改 `3a2992b` |
| A | `tests/unit/compiler.test.ts` | 最终版本不同，见后续修改；最终修改 `4bf81f8` |
| A | `tests/unit/extractor.test.ts` | 最终版本不同，见后续修改；最终修改 `55e4c94` |
| A | `tests/unit/project.test.ts` | 最终版本不同，见后续修改；最终修改 `e781937` |
| A | `tests/unit/runtime.test.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `tsconfig.json` | 与本次提交逐字节一致；最终修改 `b9b19e3` |
| A | `vitest.config.ts` | 最终版本不同，见后续修改；最终修改 `80845da` |

<a id="commit-607d303"></a>

## 2. fix: 广告 API 缺伴生 SDK 子包时不再阻断页面

Commit：`607d3032635264fa8f80903e37506e34ba9a95d0`；父提交：`b9b19e3`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `packages/core/src/runtime/frame.ts` | 最终版本不同，见后续修改；最终修改 `c398e73` |
| A | `packages/core/src/runtime/sdkStubs.ts` | 与本次提交逐字节一致；最终修改 `607d303` |
| A | `tests/e2e/sdkStubs.test.ts` | 最终版本不同，见后续修改；最终修改 `250012e` |
| A | `tests/unit/sdkStubs.test.ts` | 与本次提交逐字节一致；最终修改 `607d303` |

<a id="commit-a345afc"></a>

## 3. feat: 默认模拟 iPhone X，外壳还原刘海屏质感

Commit：`a345afc69a5e5ba09ef2317a44319a4196bf1112`；父提交：`607d303`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `PROJECT_DESIGN.md` | 最终版本不同，见后续修改；最终修改 `5045160` |
| M | `packages/core/src/runtime/host/Host.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/runtime/host/api/system.ts` | 与本次提交逐字节一致；最终修改 `a345afc` |
| M | `packages/core/src/runtime/host/ui/PhoneShell.ts` | 最终版本不同，见后续修改；最终修改 `80845da` |
| M | `packages/core/src/runtime/host/ui/styles.ts` | 最终版本不同，见后续修改；最终修改 `be01f8e` |
| M | `packages/core/src/runtime/types.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/server/DevServer.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `tests/unit/apis.test.ts` | 最终版本不同，见后续修改；最终修改 `be01f8e` |

<a id="commit-23c6f46"></a>

## 4. feat: Playwright 测试可跨跳转定位当前页，并提供 __wxa_test_api__ 类型声明

Commit：`23c6f463cb35f133dede02f4e399794993a992bb`；父提交：`a345afc`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `PROJECT_DESIGN.md` | 最终版本不同，见后续修改；最终修改 `5045160` |
| M | `README.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/core/src/index.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/runtime/host/PageView.ts` | 最终版本不同，见后续修改；最终修改 `4ea9be2` |
| M | `packages/core/src/runtime/host/testApi.ts` | 最终版本不同，见后续修改；最终修改 `2179b91` |
| A | `packages/core/src/test-api.ts` | 最终版本不同，见后续修改；最终修改 `0cf0775` |
| M | `packages/core/tsup.config.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `tests/e2e/sdkStubs.test.ts` | 最终版本不同，见后续修改；最终修改 `250012e` |
| M | `tests/e2e/showcase.test.ts` | 最终版本不同，见后续修改；最终修改 `3a2992b` |

<a id="commit-60f130d"></a>

## 5. test: setup 启动前环境准备的验收场景

Commit：`60f130dc6629e530acc6e1d8bba611a62116148b`；父提交：`23c6f46`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| A | `tests/e2e/setup.test.ts` | 最终版本不同，见后续修改；最终修改 `250012e` |
| A | `tests/integration/setup.test.ts` | 最终版本不同，见后续修改；最终修改 `84247d6` |
| A | `tests/unit/setup.test.ts` | 最终版本不同，见后续修改；最终修改 `80845da` |

<a id="commit-a82ec85"></a>

## 6. feat: setup 在小程序启动前预置存储、覆盖原生 API

Commit：`a82ec85d0bb7e5e0c5439b6601f2fe9e87ccc87d`；父提交：`60f130d`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `README.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/cli/bin/wxa-runner.js` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/core/src/index.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/project/MiniProgram.ts` | 最终版本不同，见后续修改；最终修改 `3a2992b` |
| M | `packages/core/src/runtime/host/api/network.ts` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `packages/core/src/runtime/host/api/storage.ts` | 与本次提交逐字节一致；最终修改 `a82ec85` |
| M | `packages/core/src/runtime/host/index.ts` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| A | `packages/core/src/runtime/host/setup.ts` | 最终版本不同，见后续修改；最终修改 `38c63eb` |
| M | `packages/core/src/runtime/host/testApi.ts` | 最终版本不同，见后续修改；最终修改 `2179b91` |
| M | `packages/core/src/runtime/types.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/server/DevServer.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `packages/core/src/server/setup.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `packages/core/src/setup.ts` | 最终版本不同，见后续修改；最终修改 `366521a` |
| M | `packages/core/tsup.config.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `tests/integration/setup.test.ts` | 最终版本不同，见后续修改；最终修改 `84247d6` |
| M | `tests/unit/setup.test.ts` | 最终版本不同，见后续修改；最终修改 `80845da` |

<a id="commit-12ee1a1"></a>

## 7. test: 热更新保留页面状态的验收场景

Commit：`12ee1a184113f0651f897892b287661a7d749701`；父提交：`a82ec85`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| A | `tests/e2e/hmr.test.ts` | 最终版本不同，见后续修改；最终修改 `250012e` |
| A | `tests/unit/hmr.test.ts` | 最终版本不同，见后续修改；最终修改 `3a2992b` |

<a id="commit-b9eb842"></a>

## 8. feat: 页面与组件 WXML、页面 JS 热更新，保留页面状态

Commit：`b9eb842c088dece94cbba6c8ab093cc1317d7f12`；父提交：`12ee1a1`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `README.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/project/AppBuilder.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/runtime/host/Host.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `packages/core/src/runtime/host/hmr.ts` | 最终版本不同，见后续修改；最终修改 `80845da` |
| M | `packages/core/src/runtime/host/index.ts` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `packages/core/src/server/DevServer.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `packages/core/src/server/hmr.ts` | 最终版本不同，见后续修改；最终修改 `3a2992b` |
| M | `packages/core/src/server/html.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `tests/e2e/hmr.test.ts` | 最终版本不同，见后续修改；最终修改 `250012e` |

<a id="commit-192362e"></a>

## 9. test: uni-app 场景的热更新验收（重写未变文件、Component 页面、组件 JS）

Commit：`192362eed312f459824e4d1734f7f46f77c03bff`；父提交：`b9eb842`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `tests/e2e/hmr.test.ts` | 最终版本不同，见后续修改；最终修改 `250012e` |
| M | `tests/unit/hmr.test.ts` | 最终版本不同，见后续修改；最终修改 `3a2992b` |

<a id="commit-f204993"></a>

## 10. test: 构建进行中有新变化时另起构建；渲染层热更新模板不含样式

Commit：`f204993713ddf4236e164959c08ca6e077f5c5ac`；父提交：`192362e`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `tests/unit/builder.test.ts` | 最终版本不同，见后续修改；最终修改 `3a2992b` |

<a id="commit-ef06a41"></a>

## 11. feat: 热更新支持 uni-app 等 Component 构造的页面，按内容判断改动

Commit：`ef06a415fe9ba21ec2e7d658c249cfd78998ecb1`；父提交：`f204993`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `README.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/project/AppBuilder.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/runtime/host/hmr.ts` | 最终版本不同，见后续修改；最终修改 `80845da` |
| M | `packages/core/src/runtime/host/index.ts` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `packages/core/src/server/DevServer.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/server/hmr.ts` | 最终版本不同，见后续修改；最终修改 `3a2992b` |

<a id="commit-e57606f"></a>

## 12. fix: 页面样式里的 env(safe-area-inset-*) 按页面窗口取值

Commit：`e57606f6f846f6af39df73678086d315dafbb1e7`；父提交：`ef06a41`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `README.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `examples/showcase/pages/detail/detail.wxml` | 与本次提交逐字节一致；最终修改 `e57606f` |
| A | `examples/showcase/pages/detail/detail.wxss` | 与本次提交逐字节一致；最终修改 `e57606f` |
| M | `examples/showcase/pages/index/index.wxml` | 与本次提交逐字节一致；最终修改 `e57606f` |
| M | `packages/core/src/project/AppBuilder.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/runtime/host/Host.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/runtime/host/PageView.ts` | 最终版本不同，见后续修改；最终修改 `4ea9be2` |
| M | `packages/core/src/runtime/host/ui/PhoneShell.ts` | 最终版本不同，见后续修改；最终修改 `80845da` |
| M | `tests/e2e/showcase.test.ts` | 最终版本不同，见后续修改；最终修改 `3a2992b` |
| M | `tests/unit/builder.test.ts` | 最终版本不同，见后续修改；最终修改 `3a2992b` |

<a id="commit-cdd3c3b"></a>

## 13. test: @import 的共享样式文件参与编译

Commit：`cdd3c3b2c8f2f62081119f133106452a0d3c4831`；父提交：`e57606f`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `tests/unit/builder.test.ts` | 最终版本不同，见后续修改；最终修改 `3a2992b` |

<a id="commit-15f2035"></a>

## 14. fix: 项目里的 wxss 全部交给 wcsc，@import 的共享样式不再报找不到

Commit：`15f20356176769c7e7fda86e6c5c384b6ed95589`；父提交：`cdd3c3b`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `packages/core/src/project/AppBuilder.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |

<a id="commit-0ce302b"></a>

## 15. test: setup 拦截请求（network.routes）的验收场景

Commit：`0ce302b44a792d4e4de6d1649309000a4bdecaf9`；父提交：`15f2035`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `tests/e2e/setup.test.ts` | 最终版本不同，见后续修改；最终修改 `250012e` |
| M | `tests/unit/setup.test.ts` | 最终版本不同，见后续修改；最终修改 `80845da` |

<a id="commit-4c3e760"></a>

## 16. feat: setup 支持拦截 wx.request（network.routes）

Commit：`4c3e760b4e82c027d79f2971914f9f85cbdf0d16`；父提交：`0ce302b`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `README.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/index.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/runtime/host/Host.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/runtime/host/api/network.ts` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| A | `packages/core/src/runtime/host/api/routes.ts` | 最终版本不同，见后续修改；最终修改 `80845da` |
| M | `packages/core/src/runtime/host/setup.ts` | 最终版本不同，见后续修改；最终修改 `38c63eb` |
| M | `packages/core/src/setup.ts` | 最终版本不同，见后续修改；最终修改 `366521a` |
| M | `tests/unit/setup.test.ts` | 最终版本不同，见后续修改；最终修改 `80845da` |

<a id="commit-541f71e"></a>

## 17. test: 拦截规则模拟网络延迟，延迟中可以 abort

Commit：`541f71e37a35ce3093c51b82a03aa8a5f4b44594`；父提交：`4c3e760`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `tests/unit/setup.test.ts` | 最终版本不同，见后续修改；最终修改 `80845da` |

<a id="commit-bbe28b1"></a>

## 18. feat: 拦截规则支持 delay 模拟网络耗时

Commit：`bbe28b199dd6d5f809a037c40dc433e481a25107`；父提交：`541f71e`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `README.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/runtime/host/api/network.ts` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `packages/core/src/runtime/host/api/routes.ts` | 最终版本不同，见后续修改；最终修改 `80845da` |
| M | `packages/core/src/setup.ts` | 最终版本不同，见后续修改；最终修改 `366521a` |

<a id="commit-ca1c896"></a>

## 19. feat: 模拟器可按窗口缩放手机，页面隐藏滚动条

Commit：`ca1c896935885966cfa6cd39a43f19737219c2fb`；父提交：`bbe28b1`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `packages/core/src/runtime/host/ui/PhoneShell.ts` | 最终版本不同，见后续修改；最终修改 `80845da` |
| M | `packages/core/src/runtime/host/ui/styles.ts` | 最终版本不同，见后续修改；最终修改 `be01f8e` |
| M | `packages/core/src/server/html.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `tests/e2e/showcase.test.ts` | 最终版本不同，见后续修改；最终修改 `3a2992b` |

<a id="commit-a7fc30c"></a>

## 20. docs: 说明伴生 SDK 子包占位的设计

Commit：`a7fc30c7583649e866f5648b9851e44d54b7e131`；父提交：`ca1c896`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `PROJECT_DESIGN.md` | 最终版本不同，见后续修改；最终修改 `5045160` |

<a id="commit-c012b85"></a>

## 21. docs: 真实 wx.login code 获取方案调研

Commit：`c012b856de3f49831774e5dd9b69bfd0f71143ed`；父提交：`a7fc30c`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| A | `docs/REAL_LOGIN_SOLUTION.md` | 与本次提交逐字节一致；最终修改 `f6e7679` |
| A | `docs/WECHAT_AUTH_REVERSE_ENGINEERING_REPORT.md` | 与本次提交逐字节一致；最终修改 `f6e7679` |

<a id="commit-ad60421"></a>

## 22. test: 旧版 canvas 绘制、导出图片与拍照的验收场景

Commit：`ad604212a165d31f9843bcbc3bc7e35845d3dd50`；父提交：`c012b85`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| A | `tests/e2e/media.test.ts` | 最终版本不同，见后续修改；最终修改 `4ea9be2` |
| A | `tests/e2e/runner.ts` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `tests/integration/devserver.test.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |

<a id="commit-e6f4eb9"></a>

## 23. fix: 旧版 canvas 可以绘制：不指定目标的 publish 发给所有页面，内置组件样式在首屏渲染前注入

Commit：`e6f4eb9b327aa5d7391034aba438620361cc674c`；父提交：`ad60421`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `packages/core/src/runtime/frame.ts` | 最终版本不同，见后续修改；最终修改 `c398e73` |
| M | `packages/core/src/runtime/host/Host.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |

<a id="commit-9ea9de3"></a>

## 24. feat: canvas 导出与拍照的临时文件存到开发服务器，返回可直接显示的地址

Commit：`9ea9de3144ae7cf7ca422590e6b93a9a63881d9f`；父提交：`e6f4eb9`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `packages/core/src/runtime/host/api/misc.ts` | 最终版本不同，见后续修改；最终修改 `c2acebc` |
| M | `packages/core/src/server/DevServer.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |

<a id="commit-9a2e9c2"></a>

## 25. test: picker 选择器（普通、日期、时间、多列、地区）的验收场景

Commit：`9a2e9c2dd1dcb045f69c21a09392a3af07acbfc9`；父提交：`9ea9de3`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| A | `tests/e2e/picker.test.ts` | 最终版本不同，见后续修改；最终修改 `4ea9be2` |
| M | `tests/integration/devserver.test.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `tests/unit/extractor.test.ts` | 最终版本不同，见后续修改；最终修改 `55e4c94` |
| A | `tests/unit/picker.test.ts` | 最终版本不同，见后续修改；最终修改 `4ea9be2` |

<a id="commit-5473f37"></a>

## 26. feat: picker 选择器由宿主弹出，支持普通、多列、日期、时间和地区

Commit：`5473f377b21a8c3fb423eb05e8adbbd913720d65`；父提交：`9a2e9c2`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `packages/core/src/runtime/host/Host.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `packages/core/src/runtime/host/api/picker.ts` | 最终版本不同，见后续修改；最终修改 `4ea9be2` |
| M | `packages/core/src/runtime/host/ui/PhoneShell.ts` | 最终版本不同，见后续修改；最终修改 `80845da` |
| A | `packages/core/src/runtime/host/ui/Picker.ts` | 最终版本不同，见后续修改；最终修改 `4ea9be2` |
| A | `packages/core/src/runtime/host/ui/dom.ts` | 与本次提交逐字节一致；最终修改 `5473f37` |
| M | `packages/core/src/runtime/host/ui/styles.ts` | 最终版本不同，见后续修改；最终修改 `be01f8e` |
| M | `packages/core/src/server/DevServer.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/extractor/src/devtools.ts` | 最终版本不同，见后续修改；最终修改 `779f045` |
| M | `tests/e2e/picker.test.ts` | 最终版本不同，见后续修改；最终修改 `4ea9be2` |

<a id="commit-ab20371"></a>

## 27. test: web-view 显示网页、切换地址、随页面关闭的验收场景

Commit：`ab203710f390d733323a012a936820bbb96b1ac2`；父提交：`5473f37`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| A | `tests/e2e/webView.test.ts` | 最终版本不同，见后续修改；最终修改 `10246d8` |

<a id="commit-cc83e3a"></a>

## 28. feat: web-view 在所在页面里嵌入网页，加载完成触发 load

Commit：`cc83e3a264c8ed6cbeeea7f7e508b3eefe3a3f94`；父提交：`ab20371`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `packages/core/src/runtime/host/Host.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/runtime/host/api/misc.ts` | 最终版本不同，见后续修改；最终修改 `c2acebc` |
| M | `packages/core/src/runtime/host/api/registry.ts` | 最终版本不同，见后续修改；最终修改 `78b2fa7` |
| A | `packages/core/src/runtime/host/api/webView.ts` | 最终版本不同，见后续修改；最终修改 `4dacf41` |
| M | `vitest.config.ts` | 最终版本不同，见后续修改；最终修改 `80845da` |

<a id="commit-f511b74"></a>

## 29. docs: 原生组件的支持情况与实现方式

Commit：`f511b74101a28ff10b47153c00c47889cf5f0746`；父提交：`cc83e3a`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `PROJECT_DESIGN.md` | 最终版本不同，见后续修改；最终修改 `5045160` |

<a id="commit-ee55cc4"></a>

## 30. test: web-view 换地址的场景由页面自己改 src，不在逻辑层里执行脚本（兼容 2.32.3）

Commit：`ee55cc476a1e42eb49c14aee3d08cd3b2493cd7e`；父提交：`f511b74`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `tests/e2e/webView.test.ts` | 最终版本不同，见后续修改；最终修改 `10246d8` |

<a id="commit-10246d8"></a>

## 31. test: web-view 网页内跳转后收到新地址的 load；旧版 canvas 导出图片

Commit：`10246d86e3069d0d041586d0e6f9718fc68d2090`；父提交：`ee55cc4`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `tests/e2e/media.test.ts` | 最终版本不同，见后续修改；最终修改 `4ea9be2` |
| M | `tests/e2e/webView.test.ts` | 与本次提交逐字节一致；最终修改 `10246d8` |

<a id="commit-4dacf41"></a>

## 32. fix: web-view 网页内跳转报告真实地址，不再用旧地址触发 load；不再保留已关闭页面的网页引用

Commit：`4dacf41c06e11a4243b7d894dfc1c58c4fea8ffc`；父提交：`10246d8`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `PROJECT_DESIGN.md` | 最终版本不同，见后续修改；最终修改 `5045160` |
| M | `packages/core/src/runtime/frame.ts` | 最终版本不同，见后续修改；最终修改 `c398e73` |
| M | `packages/core/src/runtime/host/api/webView.ts` | 与本次提交逐字节一致；最终修改 `4dacf41` |

<a id="commit-34fb10c"></a>

## 33. test: 整页刷新后恢复整个页面栈，手动刷新只恢复当前页

Commit：`34fb10c1f089a94a4aee6e75e73da41c7d732f55`；父提交：`c012b85`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `tests/e2e/hmr.test.ts` | 最终版本不同，见后续修改；最终修改 `250012e` |

<a id="commit-074c8f5"></a>

## 34. feat: wxa-runner 触发的整页刷新后恢复整个页面栈

Commit：`074c8f5cc56506e64f600dd54f87e7b521dc310e`；父提交：`34fb10c`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `README.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/runtime/host/index.ts` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| A | `packages/core/src/runtime/host/pageStackRestore.ts` | 最终版本不同，见后续修改；最终修改 `5cbf3be` |
| M | `vitest.config.ts` | 最终版本不同，见后续修改；最终修改 `80845da` |

<a id="commit-14e8662"></a>

## 35. test: 恢复途中再次刷新不丢页面；启动失败后手动刷新只恢复当前页（CR 意见）

Commit：`14e866293c7956830c3c3f76678491bcd7c2fbb0`；父提交：`074c8f5`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `tests/e2e/hmr.test.ts` | 最终版本不同，见后续修改；最终修改 `250012e` |

<a id="commit-5cbf3be"></a>

## 36. fix: 恢复页面栈途中再次刷新不丢页面，启动失败后手动刷新只恢复当前页（CR 意见）

Commit：`5cbf3be1ade23b116d427e148af366112a0383bd`；父提交：`14e8662`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `packages/core/src/runtime/host/index.ts` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `packages/core/src/runtime/host/pageStackRestore.ts` | 与本次提交逐字节一致；最终修改 `5cbf3be` |

<a id="commit-18bf78d"></a>

## 37. Merge branch 'feat/restore-page-stack'：整页刷新后恢复页面栈

Commit：`18bf78d92a41565e865495493162fe38b7e7d7d1`；父提交：`4dacf41`、`5cbf3be`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `README.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/runtime/host/index.ts` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| A | `packages/core/src/runtime/host/pageStackRestore.ts` | 与本次提交逐字节一致；最终修改 `5cbf3be` |
| M | `tests/e2e/hmr.test.ts` | 最终版本不同，见后续修改；最终修改 `250012e` |
| M | `vitest.config.ts` | 最终版本不同，见后续修改；最终修改 `80845da` |

<a id="commit-c130f63"></a>

## 38. fix: e2e 限制为最多 2 个文件并发，避免多个 Chrome 同时运行时卡死导致 beforeAll 超时

Commit：`c130f634da99f604698b9eb24ae40a15b1a5e7e8`；父提交：`18bf78d`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `vitest.config.ts` | 最终版本不同，见后续修改；最终修改 `80845da` |

<a id="commit-ffed828"></a>

## 39. feat: --real-login 用开发者工具的登录态获取真实的 wx.login code 和手机号

Commit：`ffed8280397bd85cbda0ab457fcb486a23269249`；父提交：`c130f63`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `packages/cli/bin/wxa-runner.js` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/runtime/host/Host.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/runtime/host/api/misc.ts` | 最终版本不同，见后续修改；最终修改 `c2acebc` |
| M | `packages/core/src/runtime/types.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/server/DevServer.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `packages/core/src/server/realLogin.ts` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `packages/extractor/src/devtools.ts` | 最终版本不同，见后续修改；最终修改 `779f045` |
| A | `tests/integration/realLogin.test.ts` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `tests/unit/apis.test.ts` | 最终版本不同，见后续修改；最终修改 `be01f8e` |
| M | `tests/unit/extractor.test.ts` | 最终版本不同，见后续修改；最终修改 `55e4c94` |

<a id="commit-84247d6"></a>

## 40. test: 没有开发者工具时使用内置基础库和 miniprogram-compiler 编译器的验收用例

Commit：`84247d6635ea8c6532ea860dd1dd8bf76ba52517`；父提交：`ffed828`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `tests/e2e/hmr.test.ts` | 最终版本不同，见后续修改；最终修改 `250012e` |
| M | `tests/e2e/runner.ts` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `tests/e2e/sdkStubs.test.ts` | 最终版本不同，见后续修改；最终修改 `250012e` |
| M | `tests/e2e/setup.test.ts` | 最终版本不同，见后续修改；最终修改 `250012e` |
| M | `tests/e2e/showcase.test.ts` | 最终版本不同，见后续修改；最终修改 `3a2992b` |
| M | `tests/helpers.ts` | 最终版本不同，见后续修改；最终修改 `c2acebc` |
| M | `tests/integration/devserver.test.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `tests/integration/setup.test.ts` | 与本次提交逐字节一致；最终修改 `84247d6` |
| M | `tests/unit/builder.test.ts` | 最终版本不同，见后续修改；最终修改 `3a2992b` |
| M | `tests/unit/compiler.test.ts` | 最终版本不同，见后续修改；最终修改 `4bf81f8` |
| M | `tests/unit/extractor.test.ts` | 最终版本不同，见后续修改；最终修改 `55e4c94` |

<a id="commit-2560988"></a>

## 41. feat: 没有微信开发者工具时（Linux / CI）使用内置基础库和 miniprogram-compiler 的编译器

Commit：`256098865253a72a89665e6d44b80169f3d3b3f9`；父提交：`84247d6`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `README.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `docs/CAPABILITY_GAP_ANALYSIS.md` | 与本次提交逐字节一致；最终修改 `f6e7679` |
| M | `packages/cli/bin/wxa-runner.js` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/compiler/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/compiler/src/locate.ts` | 与本次提交逐字节一致；最终修改 `2560988` |
| M | `packages/extractor/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/extractor/src/baselib.ts` | 最终版本不同，见后续修改；最终修改 `0729521` |
| M | `pnpm-lock.yaml` | 最终版本不同，见后续修改；最终修改 `f6e7679` |

<a id="commit-87c2877"></a>

## 42. ci: GitHub Actions 在 Linux 上跑全部测试

Commit：`87c2877ff6943b807bc252e1346a14cd48deb930`；父提交：`2560988`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| A | `.github/workflows/ci.yml` | 最终版本不同，见后续修改；最终修改 `0cf0775` |

<a id="commit-14f9827"></a>

## 43. Merge branch 'feat/real-auth-minimal'：--real-login 真实登录；没有开发者工具时（Linux / CI）也能运行

Commit：`14f982753329a2c95e2eaeabf02975844bd158f0`；父提交：`c130f63`、`87c2877`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| A | `.github/workflows/ci.yml` | 最终版本不同，见后续修改；最终修改 `0cf0775` |
| M | `README.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `docs/CAPABILITY_GAP_ANALYSIS.md` | 与本次提交逐字节一致；最终修改 `f6e7679` |
| M | `packages/cli/bin/wxa-runner.js` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/compiler/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/compiler/src/locate.ts` | 与本次提交逐字节一致；最终修改 `2560988` |
| M | `packages/core/src/runtime/host/Host.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/runtime/host/api/misc.ts` | 最终版本不同，见后续修改；最终修改 `c2acebc` |
| M | `packages/core/src/runtime/types.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/server/DevServer.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `packages/core/src/server/realLogin.ts` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `packages/extractor/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/extractor/src/baselib.ts` | 最终版本不同，见后续修改；最终修改 `0729521` |
| M | `packages/extractor/src/devtools.ts` | 最终版本不同，见后续修改；最终修改 `779f045` |
| M | `pnpm-lock.yaml` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `tests/e2e/hmr.test.ts` | 最终版本不同，见后续修改；最终修改 `250012e` |
| M | `tests/e2e/runner.ts` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `tests/e2e/sdkStubs.test.ts` | 最终版本不同，见后续修改；最终修改 `250012e` |
| M | `tests/e2e/setup.test.ts` | 最终版本不同，见后续修改；最终修改 `250012e` |
| M | `tests/e2e/showcase.test.ts` | 最终版本不同，见后续修改；最终修改 `3a2992b` |
| M | `tests/helpers.ts` | 最终版本不同，见后续修改；最终修改 `c2acebc` |
| M | `tests/integration/devserver.test.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `tests/integration/realLogin.test.ts` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `tests/integration/setup.test.ts` | 与本次提交逐字节一致；最终修改 `84247d6` |
| M | `tests/unit/apis.test.ts` | 最终版本不同，见后续修改；最终修改 `be01f8e` |
| M | `tests/unit/builder.test.ts` | 最终版本不同，见后续修改；最终修改 `3a2992b` |
| M | `tests/unit/compiler.test.ts` | 最终版本不同，见后续修改；最终修改 `4bf81f8` |
| M | `tests/unit/extractor.test.ts` | 最终版本不同，见后续修改；最终修改 `55e4c94` |

<a id="commit-19ca28b"></a>

## 44. docs: README 只留帮读者做决定和上手的内容，细节移到 docs/；新增英文 README 和 CONTRIBUTING

Commit：`19ca28bd200a8ea77e4d0e97ddea222d00609c83`；父提交：`14f9827`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| A | `CONTRIBUTING.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `README.en.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `README.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| D | `docs/CAPABILITY_GAP_ANALYSIS.md` | 本次删除，最终已恢复；最终修改 `f6e7679` |
| D | `docs/REAL_LOGIN_SOLUTION.md` | 本次删除，最终已恢复；最终修改 `f6e7679` |
| D | `docs/WECHAT_AUTH_REVERSE_ENGINEERING_REPORT.md` | 本次删除，最终已恢复；最终修改 `f6e7679` |
| A | `docs/cli.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `docs/hot-reload.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `docs/setup.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `docs/testing.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `examples/hello-world/README.md` | 与本次提交逐字节一致；最终修改 `19ca28b` |
| M | `packages/core/src/server/realLogin.ts` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `tests/integration/realLogin.test.ts` | 最终版本不同，见后续修改；最终修改 `f6e7679` |

<a id="commit-7c06426"></a>

## 45. test: showcase 中自己打开的页面先等测试 API 装好再读 ready

Commit：`7c06426d1b4c01f4607b0068686db7c3f0501f8c`；父提交：`19ca28b`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `tests/e2e/showcase.test.ts` | 最终版本不同，见后续修改；最终修改 `3a2992b` |

<a id="commit-b265f09"></a>

## 46. Merge branch 'docs/readme-funnel'：README 按读者漏斗重写，细节移到 docs/，新增英文 README 和 CONTRIBUTING

Commit：`b265f0980f583a6660c987437b7dc1c5742f3425`；父提交：`14f9827`、`7c06426`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| A | `CONTRIBUTING.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `README.en.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `README.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| D | `docs/CAPABILITY_GAP_ANALYSIS.md` | 本次删除，最终已恢复；最终修改 `f6e7679` |
| D | `docs/REAL_LOGIN_SOLUTION.md` | 本次删除，最终已恢复；最终修改 `f6e7679` |
| D | `docs/WECHAT_AUTH_REVERSE_ENGINEERING_REPORT.md` | 本次删除，最终已恢复；最终修改 `f6e7679` |
| A | `docs/cli.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `docs/hot-reload.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `docs/setup.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `docs/testing.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `examples/hello-world/README.md` | 与本次提交逐字节一致；最终修改 `19ca28b` |
| M | `packages/core/src/server/realLogin.ts` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `tests/e2e/showcase.test.ts` | 最终版本不同，见后续修改；最终修改 `3a2992b` |
| M | `tests/integration/realLogin.test.ts` | 最终版本不同，见后续修改；最终修改 `f6e7679` |

<a id="commit-b34a60b"></a>

## 47. test: 未实现的原生 API 记入 errors() 的验收用例

Commit：`b34a60b3c455b8165bccee1ae96a99218308bc4c`；父提交：`b265f09`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| A | `tests/e2e/unimplementedApis.test.ts` | 最终版本不同，见后续修改；最终修改 `c55958a` |
| M | `tests/unit/runtime.test.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |

<a id="commit-baed5bc"></a>

## 48. feat: 未实现的原生 API 记入 errors()，测试不再「假通过」

Commit：`baed5bc2b75fb8df26eeff138e9bbefa8f721850`；父提交：`b34a60b`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `README.en.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `README.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `docs/testing.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/runtime/host/Host.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/runtime/host/api/registry.ts` | 最终版本不同，见后续修改；最终修改 `78b2fa7` |

<a id="commit-b62e570"></a>

## 49. test: 基础库内部调用的原生接口不记入 errors() 的验收用例

Commit：`b62e570a055e38679cd32dba218b40da50844a67`；父提交：`baed5bc`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `tests/e2e/runner.ts` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `tests/e2e/unimplementedApis.test.ts` | 最终版本不同，见后续修改；最终修改 `c55958a` |
| M | `tests/unit/runtime.test.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |

<a id="commit-acb0207"></a>

## 50. fix: errors() 只记业务代码调用的未实现 wx API，不记基础库内部调用的原生接口

Commit：`acb02073d49baf0e99e6a23e4bdf363829fddf0e`；父提交：`b62e570`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `PROJECT_DESIGN.md` | 最终版本不同，见后续修改；最终修改 `5045160` |
| M | `docs/testing.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/runtime/host/Host.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/runtime/host/api/registry.ts` | 最终版本不同，见后续修改；最终修改 `78b2fa7` |

<a id="commit-2770d0c"></a>

## 51. Merge branch 'feat/unimplemented-api-errors'：业务代码调用未实现的 wx API 时记入 errors()，测试不再「假通过」

Commit：`2770d0cc39d3eacd71fb098dd75506d787769615`；父提交：`b265f09`、`acb0207`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `PROJECT_DESIGN.md` | 最终版本不同，见后续修改；最终修改 `5045160` |
| M | `README.en.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `README.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `docs/testing.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/runtime/host/Host.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/runtime/host/api/registry.ts` | 最终版本不同，见后续修改；最终修改 `78b2fa7` |
| M | `tests/e2e/runner.ts` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| A | `tests/e2e/unimplementedApis.test.ts` | 最终版本不同，见后续修改；最终修改 `c55958a` |
| M | `tests/unit/runtime.test.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |

<a id="commit-b8b0389"></a>

## 52. feat: wxss 改动热替换，不再整页刷新

Commit：`b8b03892e075dc91df504c853585f48a4009d2a6`；父提交：`2770d0c`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `README.en.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `README.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `docs/hot-reload.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/project/AppBuilder.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/runtime/host/hmr.ts` | 最终版本不同，见后续修改；最终修改 `80845da` |
| M | `packages/core/src/runtime/host/index.ts` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `packages/core/src/server/DevServer.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/server/hmr.ts` | 最终版本不同，见后续修改；最终修改 `3a2992b` |
| M | `tests/e2e/hmr.test.ts` | 最终版本不同，见后续修改；最终修改 `250012e` |
| M | `tests/unit/builder.test.ts` | 最终版本不同，见后续修改；最终修改 `3a2992b` |
| M | `tests/unit/hmr.test.ts` | 最终版本不同，见后续修改；最终修改 `3a2992b` |

<a id="commit-7389b85"></a>

## 53. Merge branch 'feat/wxss-hot-replace'：wxss 改动热替换，不再整页刷新，data 和页面栈保留

Commit：`7389b859d5a3c77529e931e57dc968bd0d78cd5f`；父提交：`2770d0c`、`b8b0389`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `README.en.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `README.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `docs/hot-reload.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/project/AppBuilder.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/runtime/host/hmr.ts` | 最终版本不同，见后续修改；最终修改 `80845da` |
| M | `packages/core/src/runtime/host/index.ts` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `packages/core/src/server/DevServer.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/server/hmr.ts` | 最终版本不同，见后续修改；最终修改 `3a2992b` |
| M | `tests/e2e/hmr.test.ts` | 最终版本不同，见后续修改；最终修改 `250012e` |
| M | `tests/unit/builder.test.ts` | 最终版本不同，见后续修改；最终修改 `3a2992b` |
| M | `tests/unit/hmr.test.ts` | 最终版本不同，见后续修改；最终修改 `3a2992b` |

<a id="commit-a62d04e"></a>

## 54. test: 文件监听拆出 DevServer 前的单元测试

Commit：`a62d04ea28d91c459b1bbdede92aa384c06969da`；父提交：`7389b85`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| A | `tests/unit/watcher.test.ts` | 与本次提交逐字节一致；最终修改 `a62d04e` |

<a id="commit-21a58c9"></a>

## 55. refactor: 文件监听从 DevServer 拆到 server/watcher.ts

Commit：`21a58c94b5f0601e3c4686fce27da4337483ebad`；父提交：`a62d04e`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `packages/core/src/server/DevServer.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `packages/core/src/server/watcher.ts` | 最终版本不同，见后续修改；最终修改 `3a2992b` |

<a id="commit-626016c"></a>

## 56. test: 选图、预览与保存图片的验收用例

Commit：`626016c222110b46aa27201c30a24e94b18dba17`；父提交：`21a58c9`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| A | `tests/e2e/chooseImage.test.ts` | 最终版本不同，见后续修改；最终修改 `968a679` |
| M | `tests/helpers.ts` | 最终版本不同，见后续修改；最终修改 `c2acebc` |
| A | `tests/unit/media.test.ts` | 与本次提交逐字节一致；最终修改 `626016c` |

<a id="commit-f1150d0"></a>

## 57. test: mock 过的未实现 API 用例改用 chooseInvoiceTitle

Commit：`f1150d02182a5084f4b0981a59676e1570fef9c6`；父提交：`626016c`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `tests/e2e/unimplementedApis.test.ts` | 最终版本不同，见后续修改；最终修改 `c55958a` |

<a id="commit-765dea1"></a>

## 58. feat: 支持选图、预览与保存图片：chooseImage / chooseMedia / previewImage / getImageInfo / saveImageToPhotosAlbum

Commit：`765dea1d75d649189951f642a0f16c0ca9ce45f5`；父提交：`f1150d0`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `PROJECT_DESIGN.md` | 最终版本不同，见后续修改；最终修改 `5045160` |
| M | `README.en.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `README.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `docs/testing.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/runtime/host/Host.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `packages/core/src/runtime/host/api/media.ts` | 最终版本不同，见后续修改；最终修改 `4ea9be2` |
| M | `packages/core/src/runtime/host/api/misc.ts` | 最终版本不同，见后续修改；最终修改 `c2acebc` |
| A | `packages/core/src/runtime/host/api/tempFiles.ts` | 最终版本不同，见后续修改；最终修改 `c398e73` |
| A | `packages/core/src/runtime/host/ui/ImagePreview.ts` | 与本次提交逐字节一致；最终修改 `765dea1` |
| M | `packages/core/src/runtime/host/ui/PhoneShell.ts` | 最终版本不同，见后续修改；最终修改 `80845da` |
| A | `packages/core/src/runtime/host/ui/fileChooser.ts` | 与本次提交逐字节一致；最终修改 `765dea1` |
| M | `packages/core/src/runtime/host/ui/styles.ts` | 最终版本不同，见后续修改；最终修改 `be01f8e` |

<a id="commit-66fb5e9"></a>

## 59. test: downloadFile 下载的网络图片，临时路径要能直接作为 image 显示

Commit：`66fb5e960c0d00c5ef13d609b54a9969bf153095`；父提交：`765dea1`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `tests/e2e/chooseImage.test.ts` | 最终版本不同，见后续修改；最终修改 `968a679` |
| M | `tests/unit/apis.test.ts` | 最终版本不同，见后续修改；最终修改 `be01f8e` |

<a id="commit-1447747"></a>

## 60. fix: downloadFile 下载的文件存成开发服务器上的临时文件，临时路径能直接显示

Commit：`1447747a0fee02147cb74cfff4a187722b32ba92`；父提交：`66fb5e9`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `PROJECT_DESIGN.md` | 最终版本不同，见后续修改；最终修改 `5045160` |
| M | `packages/core/src/runtime/host/api/media.ts` | 最终版本不同，见后续修改；最终修改 `4ea9be2` |
| M | `packages/core/src/runtime/host/api/network.ts` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `packages/core/src/runtime/host/api/tempFiles.ts` | 最终版本不同，见后续修改；最终修改 `c398e73` |

<a id="commit-a5a7436"></a>

## 61. Merge branch 'feat/media-choose'：支持选图、预览与保存图片，downloadFile 的临时路径能直接显示

Commit：`a5a7436061e1cceab072a20c8a70dd170f5265fa`；父提交：`7389b85`、`1447747`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `PROJECT_DESIGN.md` | 最终版本不同，见后续修改；最终修改 `5045160` |
| M | `README.en.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `README.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `docs/testing.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/runtime/host/Host.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `packages/core/src/runtime/host/api/media.ts` | 最终版本不同，见后续修改；最终修改 `4ea9be2` |
| M | `packages/core/src/runtime/host/api/misc.ts` | 最终版本不同，见后续修改；最终修改 `c2acebc` |
| M | `packages/core/src/runtime/host/api/network.ts` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| A | `packages/core/src/runtime/host/api/tempFiles.ts` | 最终版本不同，见后续修改；最终修改 `c398e73` |
| A | `packages/core/src/runtime/host/ui/ImagePreview.ts` | 与本次提交逐字节一致；最终修改 `765dea1` |
| M | `packages/core/src/runtime/host/ui/PhoneShell.ts` | 最终版本不同，见后续修改；最终修改 `80845da` |
| A | `packages/core/src/runtime/host/ui/fileChooser.ts` | 与本次提交逐字节一致；最终修改 `765dea1` |
| M | `packages/core/src/runtime/host/ui/styles.ts` | 最终版本不同，见后续修改；最终修改 `be01f8e` |
| M | `packages/core/src/server/DevServer.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `packages/core/src/server/watcher.ts` | 最终版本不同，见后续修改；最终修改 `3a2992b` |
| A | `tests/e2e/chooseImage.test.ts` | 最终版本不同，见后续修改；最终修改 `968a679` |
| M | `tests/e2e/unimplementedApis.test.ts` | 最终版本不同，见后续修改；最终修改 `c55958a` |
| M | `tests/helpers.ts` | 最终版本不同，见后续修改；最终修改 `c2acebc` |
| M | `tests/unit/apis.test.ts` | 最终版本不同，见后续修改；最终修改 `be01f8e` |
| A | `tests/unit/media.test.ts` | 与本次提交逐字节一致；最终修改 `626016c` |
| A | `tests/unit/watcher.test.ts` | 与本次提交逐字节一致；最终修改 `a62d04e` |

<a id="commit-b742725"></a>

## 62. docs: PROJECT_DESIGN 目录结构补上 watcher.ts、媒体 API 等新增模块

Commit：`b7427253d80ff6d76a88a3fa36dc1a1b6872c5d0`；父提交：`a5a7436`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `PROJECT_DESIGN.md` | 最终版本不同，见后续修改；最终修改 `5045160` |

<a id="commit-bfced3a"></a>

## 63. test: 测试 API 读取页面 data、调用页面方法、记录和拦截请求、启动前声明 mock 的验收用例

Commit：`bfced3a262fb251982e3a23264ad24f3e794bfc3`；父提交：`b742725`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| A | `tests/e2e/testApi.test.ts` | 最终版本不同，见后续修改；最终修改 `7595877` |
| A | `tests/unit/testApiDocs.test.ts` | 最终版本不同，见后续修改；最终修改 `4bf81f8` |

<a id="commit-38c63eb"></a>

## 64. feat: 测试 API 增加 pageData / callPageMethod / route / requests，支持启动前声明 mock

Commit：`38c63ebc7cf794573540825f1815bb95f6f8c564`；父提交：`bfced3a`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `docs/testing.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/index.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/runtime/host/Host.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/runtime/host/api/network.ts` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `packages/core/src/runtime/host/api/routes.ts` | 最终版本不同，见后续修改；最终修改 `80845da` |
| M | `packages/core/src/runtime/host/index.ts` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `packages/core/src/runtime/host/setup.ts` | 与本次提交逐字节一致；最终修改 `38c63eb` |
| M | `packages/core/src/runtime/host/testApi.ts` | 最终版本不同，见后续修改；最终修改 `2179b91` |
| M | `packages/core/src/setup.ts` | 最终版本不同，见后续修改；最终修改 `366521a` |
| M | `packages/core/src/test-api.ts` | 最终版本不同，见后续修改；最终修改 `0cf0775` |
| M | `tests/unit/testApiDocs.test.ts` | 最终版本不同，见后续修改；最终修改 `4bf81f8` |

<a id="commit-466b742"></a>

## 65. test: Playwright fixture 的验收用例

Commit：`466b742eea54ace7dfb48e76e75831b9eecf74e3`；父提交：`38c63eb`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| A | `playwright.config.ts` | 与本次提交逐字节一致；最终修改 `466b742` |
| A | `tests/playwright/app/app.js` | 与本次提交逐字节一致；最终修改 `466b742` |
| A | `tests/playwright/app/app.json` | 最终版本不同，见后续修改；最终修改 `26d36d4` |
| A | `tests/playwright/app/pages/detail/detail.js` | 与本次提交逐字节一致；最终修改 `466b742` |
| A | `tests/playwright/app/pages/detail/detail.json` | 与本次提交逐字节一致；最终修改 `466b742` |
| A | `tests/playwright/app/pages/detail/detail.wxml` | 与本次提交逐字节一致；最终修改 `466b742` |
| A | `tests/playwright/app/pages/index/index.js` | 最终版本不同，见后续修改；最终修改 `f202651` |
| A | `tests/playwright/app/pages/index/index.json` | 与本次提交逐字节一致；最终修改 `466b742` |
| A | `tests/playwright/app/pages/index/index.wxml` | 与本次提交逐字节一致；最终修改 `466b742` |
| A | `tests/playwright/app/project.config.json` | 与本次提交逐字节一致；最终修改 `466b742` |
| A | `tests/playwright/mocks.spec.ts` | 最终版本不同，见后续修改；最终修改 `7595877` |
| A | `tests/playwright/pages.spec.ts` | 最终版本不同，见后续修改；最终修改 `7595877` |
| A | `tests/playwright/requests.spec.ts` | 最终版本不同，见后续修改；最终修改 `f202651` |
| A | `tests/unit/playwrightRequest.test.ts` | 与本次提交逐字节一致；最终修改 `466b742` |

<a id="commit-26d36d4"></a>

## 66. test: 页面里没处理的错误记入 errors() 时要保留原本的 message 和 stack

Commit：`26d36d4c5704631e4ad7a36ae68d9736848c8cdd`；父提交：`466b742`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `tests/e2e/testApi.test.ts` | 最终版本不同，见后续修改；最终修改 `7595877` |
| M | `tests/playwright/app/app.json` | 与本次提交逐字节一致；最终修改 `26d36d4` |

<a id="commit-4659af7"></a>

## 67. fix: iframe 里抛出的错误记入 errors() 时保留原本的 message 和 stack

Commit：`4659af7b66f792160d095bc7c704a476369ccf91`；父提交：`26d36d4`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `packages/core/src/runtime/host/Host.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |

<a id="commit-6cbe315"></a>

## 68. feat: 新增 @open-wxa/wxa-runner-playwright：Playwright fixture

Commit：`6cbe315ca05bcd3376d539bcf504c819df879a4a`；父提交：`4659af7`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `.github/workflows/ci.yml` | 最终版本不同，见后续修改；最终修改 `0cf0775` |
| M | `.gitignore` | 最终版本不同，见后续修改；最终修改 `1235617` |
| M | `package.json` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| A | `packages/playwright/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| A | `packages/playwright/src/index.ts` | 最终版本不同，见后续修改；最终修改 `292ed93` |
| A | `packages/playwright/src/matchers.ts` | 与本次提交逐字节一致；最终修改 `6cbe315` |
| A | `packages/playwright/src/miniProgram.ts` | 最终版本不同，见后续修改；最终修改 `0cf0775` |
| A | `packages/playwright/src/request.ts` | 与本次提交逐字节一致；最终修改 `6cbe315` |
| A | `packages/playwright/tsup.config.ts` | 与本次提交逐字节一致；最终修改 `6cbe315` |
| M | `pnpm-lock.yaml` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `tests/unit/testApiDocs.test.ts` | 最终版本不同，见后续修改；最终修改 `4bf81f8` |

<a id="commit-a5b2888"></a>

## 69. docs: 在 Playwright 中测试改为以 fixture 为主，补上不用 fixture 时的 webServer 接法

Commit：`a5b288863d6a5b389cfaa136f47c3e95447d9912`；父提交：`6cbe315`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `CONTRIBUTING.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `PROJECT_DESIGN.md` | 最终版本不同，见后续修改；最终修改 `5045160` |
| M | `README.en.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `README.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `docs/testing.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `packages/playwright/README.md` | 最终版本不同，见后续修改；最终修改 `d15d392` |

<a id="commit-7595877"></a>

## 70. test: CR 意见的验收用例

Commit：`759587707162555ebbb20d10095d4cfdb4198a9f`；父提交：`a5b2888`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `tests/e2e/testApi.test.ts` | 与本次提交逐字节一致；最终修改 `7595877` |
| M | `tests/playwright/mocks.spec.ts` | 与本次提交逐字节一致；最终修改 `7595877` |
| M | `tests/playwright/pages.spec.ts` | 与本次提交逐字节一致；最终修改 `7595877` |
| M | `tests/playwright/requests.spec.ts` | 最终版本不同，见后续修改；最终修改 `f202651` |
| A | `tests/playwright/setup.spec.ts` | 与本次提交逐字节一致；最终修改 `7595877` |
| A | `tests/playwright/setup/declared.setup.js` | 与本次提交逐字节一致；最终修改 `7595877` |
| A | `tests/unit/playwrightServer.test.ts` | 与本次提交逐字节一致；最终修改 `7595877` |
| A | `tests/unit/requestLog.test.ts` | 与本次提交逐字节一致；最终修改 `7595877` |

<a id="commit-48df8f4"></a>

## 71. fix: errors() 记录 DOMException 等错误时保留 message；请求记录只保留最近 1000 个

Commit：`48df8f49a08d62fd956f293db59ecd475d7e9770`；父提交：`7595877`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `docs/testing.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/runtime/host/Host.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/runtime/host/api/network.ts` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `packages/core/src/runtime/host/testApi.ts` | 最终版本不同，见后续修改；最终修改 `2179b91` |

<a id="commit-292ed93"></a>

## 72. fix: fixture 按 CR 意见修正 mock / route 的重放、open() 和开发服务器参数

Commit：`292ed93d435205f9067ea2202ac28c0c9baa9a86`；父提交：`48df8f4`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `PROJECT_DESIGN.md` | 最终版本不同，见后续修改；最终修改 `5045160` |
| M | `docs/testing.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/playwright/src/index.ts` | 与本次提交逐字节一致；最终修改 `292ed93` |
| M | `packages/playwright/src/miniProgram.ts` | 最终版本不同，见后续修改；最终修改 `0cf0775` |
| A | `packages/playwright/src/server.ts` | 与本次提交逐字节一致；最终修改 `292ed93` |

<a id="commit-24ad8f6"></a>

## 73. Merge branch 'feat/playwright-fixture'：提供 Playwright fixture 包，读取页面 data、断言请求

Commit：`24ad8f698aac58c2215d811ec53461ee458d3888`；父提交：`b742725`、`292ed93`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `.github/workflows/ci.yml` | 最终版本不同，见后续修改；最终修改 `0cf0775` |
| M | `.gitignore` | 最终版本不同，见后续修改；最终修改 `1235617` |
| M | `CONTRIBUTING.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `PROJECT_DESIGN.md` | 最终版本不同，见后续修改；最终修改 `5045160` |
| M | `README.en.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `README.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `docs/testing.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `package.json` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `packages/core/src/index.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/runtime/host/Host.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/runtime/host/api/network.ts` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `packages/core/src/runtime/host/api/routes.ts` | 最终版本不同，见后续修改；最终修改 `80845da` |
| M | `packages/core/src/runtime/host/index.ts` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `packages/core/src/runtime/host/setup.ts` | 与本次提交逐字节一致；最终修改 `38c63eb` |
| M | `packages/core/src/runtime/host/testApi.ts` | 最终版本不同，见后续修改；最终修改 `2179b91` |
| M | `packages/core/src/setup.ts` | 最终版本不同，见后续修改；最终修改 `366521a` |
| M | `packages/core/src/test-api.ts` | 最终版本不同，见后续修改；最终修改 `0cf0775` |
| A | `packages/playwright/README.md` | 最终版本不同，见后续修改；最终修改 `d15d392` |
| A | `packages/playwright/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| A | `packages/playwright/src/index.ts` | 与本次提交逐字节一致；最终修改 `292ed93` |
| A | `packages/playwright/src/matchers.ts` | 与本次提交逐字节一致；最终修改 `6cbe315` |
| A | `packages/playwright/src/miniProgram.ts` | 最终版本不同，见后续修改；最终修改 `0cf0775` |
| A | `packages/playwright/src/request.ts` | 与本次提交逐字节一致；最终修改 `6cbe315` |
| A | `packages/playwright/src/server.ts` | 与本次提交逐字节一致；最终修改 `292ed93` |
| A | `packages/playwright/tsup.config.ts` | 与本次提交逐字节一致；最终修改 `6cbe315` |
| A | `playwright.config.ts` | 与本次提交逐字节一致；最终修改 `466b742` |
| M | `pnpm-lock.yaml` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| A | `tests/e2e/testApi.test.ts` | 与本次提交逐字节一致；最终修改 `7595877` |
| A | `tests/playwright/app/app.js` | 与本次提交逐字节一致；最终修改 `466b742` |
| A | `tests/playwright/app/app.json` | 与本次提交逐字节一致；最终修改 `26d36d4` |
| A | `tests/playwright/app/pages/detail/detail.js` | 与本次提交逐字节一致；最终修改 `466b742` |
| A | `tests/playwright/app/pages/detail/detail.json` | 与本次提交逐字节一致；最终修改 `466b742` |
| A | `tests/playwright/app/pages/detail/detail.wxml` | 与本次提交逐字节一致；最终修改 `466b742` |
| A | `tests/playwright/app/pages/index/index.js` | 最终版本不同，见后续修改；最终修改 `f202651` |
| A | `tests/playwright/app/pages/index/index.json` | 与本次提交逐字节一致；最终修改 `466b742` |
| A | `tests/playwright/app/pages/index/index.wxml` | 与本次提交逐字节一致；最终修改 `466b742` |
| A | `tests/playwright/app/project.config.json` | 与本次提交逐字节一致；最终修改 `466b742` |
| A | `tests/playwright/mocks.spec.ts` | 与本次提交逐字节一致；最终修改 `7595877` |
| A | `tests/playwright/pages.spec.ts` | 与本次提交逐字节一致；最终修改 `7595877` |
| A | `tests/playwright/requests.spec.ts` | 最终版本不同，见后续修改；最终修改 `f202651` |
| A | `tests/playwright/setup.spec.ts` | 与本次提交逐字节一致；最终修改 `7595877` |
| A | `tests/playwright/setup/declared.setup.js` | 与本次提交逐字节一致；最终修改 `7595877` |
| A | `tests/unit/playwrightRequest.test.ts` | 与本次提交逐字节一致；最终修改 `466b742` |
| A | `tests/unit/playwrightServer.test.ts` | 与本次提交逐字节一致；最终修改 `7595877` |
| A | `tests/unit/requestLog.test.ts` | 与本次提交逐字节一致；最终修改 `7595877` |
| A | `tests/unit/testApiDocs.test.ts` | 最终版本不同，见后续修改；最终修改 `4bf81f8` |

<a id="commit-4f1eaba"></a>

## 74. feat: 命令行包改名为 wxa-runner，各包补上发布到 npm 需要的字段

Commit：`4f1eaba8fa858a7e2d58ff924526afa399fc0f79`；父提交：`24ad8f6`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `package.json` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `packages/cli/bin/wxa-runner.js` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/cli/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/compiler/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/core/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/extractor/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/playwright/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `pnpm-lock.yaml` | 最终版本不同，见后续修改；最终修改 `f6e7679` |

<a id="commit-9064249"></a>

## 75. feat: 推送 v* tag 时由 GitHub Actions 发布到 npm，CI 里打包试装

Commit：`90642490348b5b50f17761035c4fa7db2130a5e1`；父提交：`4f1eaba`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `.github/workflows/ci.yml` | 最终版本不同，见后续修改；最终修改 `0cf0775` |
| A | `.github/workflows/release.yml` | 最终版本不同，见后续修改；最终修改 `2485efa` |
| A | `scripts/release.mjs` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |

<a id="commit-d7518a8"></a>

## 76. docs: 安装说明改为从 npm 安装，各包补上 README，CONTRIBUTING 补上发布流程

Commit：`d7518a810111be7be075d608a2dd2c1c367bc576`；父提交：`9064249`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `CONTRIBUTING.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `PROJECT_DESIGN.md` | 最终版本不同，见后续修改；最终修改 `5045160` |
| M | `README.en.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `README.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `docs/testing.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `packages/cli/README.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `packages/compiler/README.md` | 与本次提交逐字节一致；最终修改 `d7518a8` |
| A | `packages/core/README.md` | 最终版本不同，见后续修改；最终修改 `d15d392` |
| A | `packages/extractor/README.md` | 最终版本不同，见后续修改；最终修改 `57af9dd` |
| M | `packages/playwright/README.md` | 最终版本不同，见后续修改；最终修改 `d15d392` |

<a id="commit-4927bd1"></a>

## 77. Merge branch 'feat/npm-publish'：发布到 npm，npx wxa-runner 即可使用

Commit：`4927bd178c30d970e378f273fc3cf88a47fd95c3`；父提交：`24ad8f6`、`d7518a8`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `.github/workflows/ci.yml` | 最终版本不同，见后续修改；最终修改 `0cf0775` |
| A | `.github/workflows/release.yml` | 最终版本不同，见后续修改；最终修改 `2485efa` |
| M | `CONTRIBUTING.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `PROJECT_DESIGN.md` | 最终版本不同，见后续修改；最终修改 `5045160` |
| M | `README.en.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `README.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `docs/testing.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `package.json` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| A | `packages/cli/README.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/cli/bin/wxa-runner.js` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/cli/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| A | `packages/compiler/README.md` | 与本次提交逐字节一致；最终修改 `d7518a8` |
| M | `packages/compiler/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| A | `packages/core/README.md` | 最终版本不同，见后续修改；最终修改 `d15d392` |
| M | `packages/core/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| A | `packages/extractor/README.md` | 最终版本不同，见后续修改；最终修改 `57af9dd` |
| M | `packages/extractor/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/playwright/README.md` | 最终版本不同，见后续修改；最终修改 `d15d392` |
| M | `packages/playwright/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `pnpm-lock.yaml` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| A | `scripts/release.mjs` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |

<a id="commit-168bdfc"></a>

## 78. test: 新版基础库隔离上下文、基础库内部请求、业务域名、忽略列表的验收用例

Commit：`168bdfc91cc5506867a1427bdfa2bf4f4a8b0af4`；父提交：`4927bd1`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| A | `tests/e2e/isolatedContext.test.ts` | 与本次提交逐字节一致；最终修改 `168bdfc` |
| A | `tests/e2e/realm.test.ts` | 最终版本不同，见后续修改；最终修改 `bed0689` |
| M | `tests/e2e/runner.ts` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| A | `tests/fakeBaseLib.ts` | 最终版本不同，见后续修改；最终修改 `78b7dd2` |
| M | `tests/integration/devserver.test.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `tests/unit/apis.test.ts` | 最终版本不同，见后续修改；最终修改 `be01f8e` |
| M | `tests/unit/extractor.test.ts` | 最终版本不同，见后续修改；最终修改 `55e4c94` |

<a id="commit-0729521"></a>

## 79. feat: 支持 3.7.1 起的基础库：模拟 WeixinJSContext，业务代码运行在隔离的子上下文里

Commit：`0729521aaa9b5fb790c4d1508afa6878c327c135`；父提交：`168bdfc`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `CONTRIBUTING.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `PROJECT_DESIGN.md` | 最终版本不同，见后续修改；最终修改 `5045160` |
| M | `docs/cli.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `packages/core/src/runtime/context.ts` | 最终版本不同，见后续修改；最终修改 `80845da` |
| M | `packages/core/src/runtime/frame.ts` | 最终版本不同，见后续修改；最终修改 `c398e73` |
| M | `packages/core/src/runtime/host/Host.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/runtime/host/api/misc.ts` | 最终版本不同，见后续修改；最终修改 `c2acebc` |
| M | `packages/core/src/runtime/host/api/network.ts` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `packages/core/src/runtime/host/hmr.ts` | 最终版本不同，见后续修改；最终修改 `80845da` |
| M | `packages/core/src/runtime/types.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/server/DevServer.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/server/html.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `packages/core/src/server/ignoreList.ts` | 与本次提交逐字节一致；最终修改 `0729521` |
| M | `packages/extractor/src/baselib.ts` | 与本次提交逐字节一致；最终修改 `0729521` |

<a id="commit-b229ae4"></a>

## 80. Merge branch 'feat/isolated-context-spike'：支持 3.7.1 起的基础库，业务代码运行在隔离的子上下文里

Commit：`b229ae4877f35a19804925086740c3e9d68b44bc`；父提交：`4927bd1`、`0729521`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `CONTRIBUTING.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `PROJECT_DESIGN.md` | 最终版本不同，见后续修改；最终修改 `5045160` |
| M | `docs/cli.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `packages/core/src/runtime/context.ts` | 最终版本不同，见后续修改；最终修改 `80845da` |
| M | `packages/core/src/runtime/frame.ts` | 最终版本不同，见后续修改；最终修改 `c398e73` |
| M | `packages/core/src/runtime/host/Host.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/runtime/host/api/misc.ts` | 最终版本不同，见后续修改；最终修改 `c2acebc` |
| M | `packages/core/src/runtime/host/api/network.ts` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `packages/core/src/runtime/host/hmr.ts` | 最终版本不同，见后续修改；最终修改 `80845da` |
| M | `packages/core/src/runtime/types.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/server/DevServer.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/server/html.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `packages/core/src/server/ignoreList.ts` | 与本次提交逐字节一致；最终修改 `0729521` |
| M | `packages/extractor/src/baselib.ts` | 与本次提交逐字节一致；最终修改 `0729521` |
| A | `tests/e2e/isolatedContext.test.ts` | 与本次提交逐字节一致；最终修改 `168bdfc` |
| A | `tests/e2e/realm.test.ts` | 最终版本不同，见后续修改；最终修改 `bed0689` |
| M | `tests/e2e/runner.ts` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| A | `tests/fakeBaseLib.ts` | 最终版本不同，见后续修改；最终修改 `78b7dd2` |
| M | `tests/integration/devserver.test.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `tests/unit/apis.test.ts` | 最终版本不同，见后续修改；最终修改 `be01f8e` |
| M | `tests/unit/extractor.test.ts` | 最终版本不同，见后续修改；最终修改 `55e4c94` |

<a id="commit-2a98b08"></a>

## 81. chore: 0.2.0

Commit：`2a98b084c05b50aca118b979b593f10af078d89d`；父提交：`b229ae4`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `package.json` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `packages/cli/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/compiler/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/core/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/extractor/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/playwright/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |

<a id="commit-a92deab"></a>

## 82. test: 真实登录失败时页面在手机外面提示开发者的验收用例

Commit：`a92deab1d6c54aa0088b81e23b42b29891006acb`；父提交：`2a98b08`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| A | `tests/e2e/realLogin.test.ts` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `tests/e2e/runner.ts` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `tests/unit/apis.test.ts` | 最终版本不同，见后续修改；最终修改 `be01f8e` |

<a id="commit-9c12149"></a>

## 83. feat: 真实登录失败时在页面右上角提示原因，不再只能翻控制台

Commit：`9c1214970a016bb9fc0cb9b827a8f8b20492c7fb`；父提交：`a92deab`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `packages/core/src/runtime/host/Host.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/runtime/host/api/misc.ts` | 最终版本不同，见后续修改；最终修改 `c2acebc` |
| M | `packages/core/src/runtime/host/ui/PhoneShell.ts` | 最终版本不同，见后续修改；最终修改 `80845da` |
| M | `packages/core/src/runtime/host/ui/styles.ts` | 最终版本不同，见后续修改；最终修改 `be01f8e` |

<a id="commit-0a39ee1"></a>

## 84. Merge branch 'feat/real-login-notice'：真实登录失败时在页面右上角提示原因

Commit：`0a39ee12d3284abf5deac5a1a8ff92770947f4ba`；父提交：`2a98b08`、`9c12149`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `packages/core/src/runtime/host/Host.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/runtime/host/api/misc.ts` | 最终版本不同，见后续修改；最终修改 `c2acebc` |
| M | `packages/core/src/runtime/host/ui/PhoneShell.ts` | 最终版本不同，见后续修改；最终修改 `80845da` |
| M | `packages/core/src/runtime/host/ui/styles.ts` | 最终版本不同，见后续修改；最终修改 `be01f8e` |
| A | `tests/e2e/realLogin.test.ts` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `tests/e2e/runner.ts` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `tests/unit/apis.test.ts` | 最终版本不同，见后续修改；最终修改 `be01f8e` |

<a id="commit-7cb2fd3"></a>

## 85. docs: README 不再把热更新列为选用理由，开发者工具打开热重载后同样能局部更新

Commit：`7cb2fd3ac38ad5647881aae78c2a5b58f542f537`；父提交：`0a39ee1`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `README.en.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `README.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |

<a id="commit-1678d53"></a>

## 86. chore: 0.2.1

Commit：`1678d53fbc9eac4858cdc12916d0dc35b7e23d47`；父提交：`7cb2fd3`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `package.json` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `packages/cli/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/compiler/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/core/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/extractor/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/playwright/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |

<a id="commit-77f7287"></a>

## 87. test: 页面和组件里的旧版 canvas 画临时文件图片后能读回图片颜色的验收用例

Commit：`77f728738520ff8319d1f5c1e2231feb378bf931`；父提交：`1678d53`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `tests/e2e/media.test.ts` | 最终版本不同，见后续修改；最终修改 `4ea9be2` |

<a id="commit-e5de0cf"></a>

## 88. fix: 旧版 canvas 能画出临时文件里的图片：转发绘制指令时把临时文件地址换成根路径，基础库不再当成网络图片跳过

Commit：`e5de0cfc224066627948e14f38056054f0c2268f`；父提交：`77f7287`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `PROJECT_DESIGN.md` | 最终版本不同，见后续修改；最终修改 `5045160` |
| M | `packages/core/src/runtime/host/Host.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/runtime/host/api/tempFiles.ts` | 最终版本不同，见后续修改；最终修改 `c398e73` |

<a id="commit-827ddf4"></a>

## 89. Merge branch 'fix/legacy-canvas-draw-temp-file'：旧版 canvas 能画出临时文件里的图片

Commit：`827ddf4ce3ae9eca87da2812cb9a61f97a1b083e`；父提交：`1678d53`、`e5de0cf`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `PROJECT_DESIGN.md` | 最终版本不同，见后续修改；最终修改 `5045160` |
| M | `packages/core/src/runtime/host/Host.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/runtime/host/api/tempFiles.ts` | 最终版本不同，见后续修改；最终修改 `c398e73` |
| M | `tests/e2e/media.test.ts` | 最终版本不同，见后续修改；最终修改 `4ea9be2` |

<a id="commit-9824883"></a>

## 90. test: 临时文件能查到大小、能保存成文件并管理保存记录的验收用例

Commit：`9824883087d5593117dbbb40b5a4b1e14e907d5a`；父提交：`1678d53`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| A | `tests/e2e/savedFiles.test.ts` | 与本次提交逐字节一致；最终修改 `9824883` |
| M | `tests/integration/devserver.test.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |

<a id="commit-c4c00fc"></a>

## 91. fix: 临时文件能用 getFileInfo 查到大小，saveFile 等保存文件的接口按真机行为实现，Painter 的图片缓存不再报错

Commit：`c4c00fc1e306ad7a5dc6abd29368dedf8742fbb5`；父提交：`9824883`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `PROJECT_DESIGN.md` | 最终版本不同，见后续修改；最终修改 `5045160` |
| M | `packages/core/src/runtime/host/Host.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/runtime/host/api/misc.ts` | 最终版本不同，见后续修改；最终修改 `c2acebc` |
| A | `packages/core/src/runtime/host/api/savedFiles.ts` | 最终版本不同，见后续修改；最终修改 `c398e73` |
| M | `packages/core/src/runtime/host/api/tempFiles.ts` | 最终版本不同，见后续修改；最终修改 `c398e73` |
| M | `packages/core/src/server/DevServer.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |

<a id="commit-eaf54dc"></a>

## 92. Merge branch 'fix/temp-file-apis'：临时文件能用 getFileInfo 查大小，saveFile 等保存文件的接口按真机行为实现

Commit：`eaf54dc631362f2fa368d4bf7d2053ca9a0b53f1`；父提交：`827ddf4`、`c4c00fc`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `PROJECT_DESIGN.md` | 最终版本不同，见后续修改；最终修改 `5045160` |
| M | `packages/core/src/runtime/host/Host.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/runtime/host/api/misc.ts` | 最终版本不同，见后续修改；最终修改 `c2acebc` |
| A | `packages/core/src/runtime/host/api/savedFiles.ts` | 最终版本不同，见后续修改；最终修改 `c398e73` |
| M | `packages/core/src/runtime/host/api/tempFiles.ts` | 最终版本不同，见后续修改；最终修改 `c398e73` |
| M | `packages/core/src/server/DevServer.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `tests/e2e/savedFiles.test.ts` | 与本次提交逐字节一致；最终修改 `9824883` |
| M | `tests/integration/devserver.test.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |

<a id="commit-2485efa"></a>

## 93. ci: 合并到 main 后由 release-please 开发布 PR，合并发布 PR 即自动发布到 npm，并生成 CHANGELOG

Commit：`2485efa69dbc01ee57d079fc49bb2fc48716d250`；父提交：`1678d53`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `.github/workflows/release.yml` | 与本次提交逐字节一致；最终修改 `2485efa` |
| A | `.release-please-manifest.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| A | `CHANGELOG.md` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `CONTRIBUTING.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `release-please-config.json` | 与本次提交逐字节一致；最终修改 `2485efa` |
| M | `scripts/release.mjs` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |

<a id="commit-63b8316"></a>

## 94. Merge branch 'ci/release-please'：合并到 main 后由 release-please 开发布 PR，合并发布 PR 即自动发布到 npm

Commit：`63b8316141bc56f3f17a4df9c6beda1ef43e62c5`；父提交：`eaf54dc`、`2485efa`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `.github/workflows/release.yml` | 与本次提交逐字节一致；最终修改 `2485efa` |
| A | `.release-please-manifest.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| A | `CHANGELOG.md` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `CONTRIBUTING.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `release-please-config.json` | 与本次提交逐字节一致；最终修改 `2485efa` |
| M | `scripts/release.mjs` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |

<a id="commit-9990eee"></a>

## 95. chore: release 0.2.2 (#24)

Commit：`9990eee4e6c1d7656ca87b2adb8dd15c0ba19472`；父提交：`63b8316`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `.release-please-manifest.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `CHANGELOG.md` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `package.json` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `packages/cli/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/compiler/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/core/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/extractor/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/playwright/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |

<a id="commit-5fea57f"></a>

## 96. test: 使用 miniprogram-compiler 的编译器时任何时刻编译都不会崩溃的回归用例

Commit：`5fea57f19209c327e6b2184a860c0b21f4d06438`；父提交：`9990eee`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `tests/unit/compiler.test.ts` | 最终版本不同，见后续修改；最终修改 `4bf81f8` |

<a id="commit-b99e2d9"></a>

## 97. fix: 没装开发者工具时（Linux、CI）偶发 wcc 编译崩溃：组件配置的分隔符固定为 4 位数字，不再取自当前毫秒数

Commit：`b99e2d9a88c8bb227edab16c216dfa95f351ab47`；父提交：`5fea57f`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `packages/compiler/src/wcc.ts` | 与本次提交逐字节一致；最终修改 `b99e2d9` |

<a id="commit-d006989"></a>

## 98. Merge branch 'fix/wcc-split'：没装开发者工具时（Linux、CI）偶发 wcc 编译崩溃

Commit：`d006989d1c2f10b0684690b5f9359009ce1c2566`；父提交：`9990eee`、`b99e2d9`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `packages/compiler/src/wcc.ts` | 与本次提交逐字节一致；最终修改 `b99e2d9` |
| M | `tests/unit/compiler.test.ts` | 最终版本不同，见后续修改；最终修改 `4bf81f8` |

<a id="commit-de78d1a"></a>

## 99. chore: release 0.2.3 (#26)

Commit：`de78d1a7b7b7e245b60776d1116336d33bcbceba`；父提交：`d006989`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `.release-please-manifest.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `CHANGELOG.md` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `package.json` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `packages/cli/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/compiler/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/core/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/extractor/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/playwright/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |

<a id="commit-8270ea0"></a>

## 100. test: 提交信息和分支名规范的验收用例

Commit：`8270ea04bb3a2c115d9b6107316b341034d23a23`；父提交：`de78d1a`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| A | `tests/unit/conventions.test.ts` | 最终版本不同，见后续修改；最终修改 `4bf81f8` |

<a id="commit-da783d4"></a>

## 101. test: 中文描述以英文专有名词开头的提交信息也能通过

Commit：`da783d4c228a1d986fe126535c7b3f508908c0ee`；父提交：`8270ea0`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `tests/unit/conventions.test.ts` | 最终版本不同，见后续修改；最终修改 `4bf81f8` |

<a id="commit-ac09e9d"></a>

## 102. chore: 用 commitlint 和 husky 检查提交信息与分支名，PR 上的 CI 兜底

Commit：`ac09e9d93f64156ae646682a65d318d51c88b4c9`；父提交：`da783d4`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `.github/workflows/ci.yml` | 最终版本不同，见后续修改；最终修改 `0cf0775` |
| A | `.husky/commit-msg` | 与本次提交逐字节一致；最终修改 `ac09e9d` |
| A | `.husky/pre-push` | 与本次提交逐字节一致；最终修改 `ac09e9d` |
| M | `CONTRIBUTING.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `commitlint.config.mjs` | 与本次提交逐字节一致；最终修改 `ac09e9d` |
| M | `package.json` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `pnpm-lock.yaml` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| A | `scripts/check-branch-name.mjs` | 与本次提交逐字节一致；最终修改 `ac09e9d` |

<a id="commit-d444323"></a>

## 103. Merge branch 'chore/commit-conventions'：用 commitlint 和 husky 检查提交信息与分支名，PR 上的 CI 兜底

Commit：`d4443230abdf802a2a03cc3c243d8b9f52805e1f`；父提交：`de78d1a`、`ac09e9d`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `.github/workflows/ci.yml` | 最终版本不同，见后续修改；最终修改 `0cf0775` |
| A | `.husky/commit-msg` | 与本次提交逐字节一致；最终修改 `ac09e9d` |
| A | `.husky/pre-push` | 与本次提交逐字节一致；最终修改 `ac09e9d` |
| M | `CONTRIBUTING.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `commitlint.config.mjs` | 与本次提交逐字节一致；最终修改 `ac09e9d` |
| M | `package.json` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `pnpm-lock.yaml` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| A | `scripts/check-branch-name.mjs` | 与本次提交逐字节一致；最终修改 `ac09e9d` |
| A | `tests/unit/conventions.test.ts` | 最终版本不同，见后续修改；最终修改 `4bf81f8` |

<a id="commit-55e4c94"></a>

## 104. test: 新版开发者工具（Electron）里的编译器和行政区划数据也能找到的验收用例

Commit：`55e4c940ea976db04ad5370641ef0bcbe4cdeaa4`；父提交：`d444323`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `tests/helpers.ts` | 最终版本不同，见后续修改；最终修改 `c2acebc` |
| M | `tests/integration/devserver.test.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `tests/unit/compiler.test.ts` | 最终版本不同，见后续修改；最终修改 `4bf81f8` |
| M | `tests/unit/extractor.test.ts` | 与本次提交逐字节一致；最终修改 `55e4c94` |

<a id="commit-98e6827"></a>

## 105. fix: 支持新版开发者工具（Electron）：编译器从 app.asar.unpacked 找，地区选择器的行政区划数据从 app.asar 读

Commit：`98e682789eed8d4f603738691414b5c24dc46643`；父提交：`55e4c94`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `PROJECT_DESIGN.md` | 最终版本不同，见后续修改；最终修改 `5045160` |
| M | `docs/cli.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/server/DevServer.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `packages/extractor/src/asar.ts` | 与本次提交逐字节一致；最终修改 `98e6827` |
| M | `packages/extractor/src/devtools.ts` | 最终版本不同，见后续修改；最终修改 `779f045` |

<a id="commit-2e16f50"></a>

## 106. Merge branch 'fix/devtools-electron'：支持新版开发者工具（Electron）的目录结构

Commit：`2e16f50b6c705d76becdfbaa62a7154c0cd6bfd6`；父提交：`d444323`、`98e6827`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `PROJECT_DESIGN.md` | 最终版本不同，见后续修改；最终修改 `5045160` |
| M | `docs/cli.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/server/DevServer.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `packages/extractor/src/asar.ts` | 与本次提交逐字节一致；最终修改 `98e6827` |
| M | `packages/extractor/src/devtools.ts` | 最终版本不同，见后续修改；最终修改 `779f045` |
| M | `tests/helpers.ts` | 最终版本不同，见后续修改；最终修改 `c2acebc` |
| M | `tests/integration/devserver.test.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `tests/unit/compiler.test.ts` | 最终版本不同，见后续修改；最终修改 `4bf81f8` |
| M | `tests/unit/extractor.test.ts` | 与本次提交逐字节一致；最终修改 `55e4c94` |

<a id="commit-73af4c5"></a>

## 107. test: 真实登录在新版开发者工具（Electron）上向正在运行的开发者工具要 ticket 的验收用例

Commit：`73af4c521bf20d55496cb2475364a5d645362f95`；父提交：`2e16f50`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `package.json` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `pnpm-lock.yaml` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `tests/e2e/realLogin.test.ts` | 与本次提交逐字节一致；最终修改 `f6e7679` |
| A | `tests/integration/developerTicket.test.ts` | 最终版本不同，见后续修改；最终修改 `c2acebc` |
| M | `tests/integration/realLogin.test.ts` | 最终版本不同，见后续修改；最终修改 `f6e7679` |

<a id="commit-779f045"></a>

## 108. fix: 新版开发者工具（Electron）上真实登录向正在运行的开发者工具要 ticket，不再用磁盘上作废的旧 ticket

Commit：`779f0454abeb08e8cf3e2a38fc8ca6feddbadb5b`；父提交：`73af4c5`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `PROJECT_DESIGN.md` | 最终版本不同，见后续修改；最终修改 `5045160` |
| M | `docs/cli.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `docs/setup.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/server/DevServer.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `packages/core/src/server/developerTicket.ts` | 最终版本不同，见后续修改；最终修改 `c2acebc` |
| M | `packages/core/src/server/realLogin.ts` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `packages/extractor/src/devtools.ts` | 与本次提交逐字节一致；最终修改 `779f045` |

<a id="commit-876b8ae"></a>

## 109. test: 自动化接口广播非对象消息、命令行用双引号或直接打印对象时的验收用例

Commit：`876b8aec062dd28bda96582efe9543588cf2dfb5`；父提交：`779f045`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `tests/integration/developerTicket.test.ts` | 最终版本不同，见后续修改；最终修改 `c2acebc` |

<a id="commit-ae1b582"></a>

## 110. fix: 自动化接口收到非对象消息时不再让开发服务器崩溃，命令行错误原因用双引号或不是 JSON 时也能取出

Commit：`ae1b582804f47ee392e787f2c69e6b6c54b826b9`；父提交：`876b8ae`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `docs/cli.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/server/developerTicket.ts` | 最终版本不同，见后续修改；最终修改 `c2acebc` |

<a id="commit-847bf57"></a>

## 111. Merge branch 'fix/real-login-devtools-ticket'：新版开发者工具（Electron）上真实登录向正在运行的开发者工具要 ticket

Commit：`847bf573331009ff494bb7a15a5fa573885138a9`；父提交：`2e16f50`、`ae1b582`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `PROJECT_DESIGN.md` | 最终版本不同，见后续修改；最终修改 `5045160` |
| M | `docs/cli.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `docs/setup.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `package.json` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `packages/core/src/server/DevServer.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `packages/core/src/server/developerTicket.ts` | 最终版本不同，见后续修改；最终修改 `c2acebc` |
| M | `packages/core/src/server/realLogin.ts` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `packages/extractor/src/devtools.ts` | 与本次提交逐字节一致；最终修改 `779f045` |
| M | `pnpm-lock.yaml` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `tests/e2e/realLogin.test.ts` | 与本次提交逐字节一致；最终修改 `f6e7679` |
| A | `tests/integration/developerTicket.test.ts` | 最终版本不同，见后续修改；最终修改 `c2acebc` |
| M | `tests/integration/realLogin.test.ts` | 最终版本不同，见后续修改；最终修改 `f6e7679` |

<a id="commit-26c07b9"></a>

## 112. chore: release 0.2.4 (#29)

Commit：`26c07b9dd5b189915ebf0f52787067773fedfc84`；父提交：`847bf57`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `.release-please-manifest.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `CHANGELOG.md` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `package.json` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `packages/cli/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/compiler/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/core/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/extractor/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/playwright/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |

<a id="commit-eff5a6e"></a>

## 113. docs: 3.7.1 起的基础库已支持，需显式指定版本

Commit：`eff5a6e20262760886d85808fe3c85c38c1349b3`；父提交：`26c07b9`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `PROJECT_DESIGN.md` | 最终版本不同，见后续修改；最终修改 `5045160` |
| M | `README.en.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `README.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `docs/cli.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/cli/README.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |

<a id="commit-59720de"></a>

## 114. Merge branch 'docs/isolated-context-baselib'：3.7.1 起的基础库已支持，需显式指定版本

Commit：`59720dee4a9e447dc9befd88f023fd68ec7614d6`；父提交：`26c07b9`、`eff5a6e`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `PROJECT_DESIGN.md` | 最终版本不同，见后续修改；最终修改 `5045160` |
| M | `README.en.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `README.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `docs/cli.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/cli/README.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |

<a id="commit-4933bfd"></a>

## 115. test: InnerAudioContext 播放网络和代码包里的音频、视频播放中跳转、读取代码包文件的验收用例

Commit：`4933bfdb739915ab00a43defc98a36c5b8c73f65`；父提交：`59720de`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| A | `tests/e2e/audioVideo.test.ts` | 最终版本不同，见后续修改；最终修改 `ad177f4` |
| A | `tests/e2e/fixtures/clip-2s.webm` | 与本次提交逐字节一致；最终修改 `4933bfd` |
| M | `tests/unit/apis.test.ts` | 最终版本不同，见后续修改；最终修改 `be01f8e` |

<a id="commit-504fd06"></a>

## 116. fix: InnerAudioContext 能播放网络和代码包里的音频，readFile 能读代码包里的文件

Commit：`504fd0664e9f1b59043645f8f85e227130f72c14`；父提交：`4933bfd`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `packages/core/src/runtime/host/Host.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/runtime/host/api/misc.ts` | 最终版本不同，见后续修改；最终修改 `c2acebc` |
| M | `packages/core/src/runtime/host/api/network.ts` | 最终版本不同，见后续修改；最终修改 `f6e7679` |

<a id="commit-78b7dd2"></a>

## 117. test: 旧版基础库的原生音频接口、渲染层按需加载基础库文件的验收用例

Commit：`78b7dd249cdd3b584e367a837043f505aee564eb`；父提交：`504fd06`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| A | `tests/e2e/lazyLibFiles.test.ts` | 与本次提交逐字节一致；最终修改 `78b7dd2` |
| M | `tests/fakeBaseLib.ts` | 与本次提交逐字节一致；最终修改 `78b7dd2` |
| A | `tests/unit/audio.test.ts` | 最终版本不同，见后续修改；最终修改 `ad177f4` |

<a id="commit-5f7a102"></a>

## 118. fix: 旧版基础库上 InnerAudioContext 能播放音频、video 组件能显示

Commit：`5f7a102940f546947c2a8b998813c44f69d6fe6c`；父提交：`78b7dd2`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `packages/core/src/runtime/context.ts` | 最终版本不同，见后续修改；最终修改 `80845da` |
| M | `packages/core/src/runtime/host/Host.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `packages/core/src/runtime/host/api/audio.ts` | 最终版本不同，见后续修改；最终修改 `aa1f34c` |
| A | `packages/core/src/runtime/host/api/libFiles.ts` | 与本次提交逐字节一致；最终修改 `5f7a102` |
| M | `packages/core/src/runtime/host/api/network.ts` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| A | `packages/core/src/runtime/syncScript.ts` | 与本次提交逐字节一致；最终修改 `5f7a102` |
| M | `tests/unit/audio.test.ts` | 最终版本不同，见后续修改；最终修改 `ad177f4` |
| M | `vitest.config.ts` | 最终版本不同，见后续修改；最终修改 `80845da` |

<a id="commit-860193e"></a>

## 119. docs: README 和设计文档同步音视频支持

Commit：`860193e2fa33bd3098820c7ec7a0827d6080318d`；父提交：`5f7a102`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `PROJECT_DESIGN.md` | 最终版本不同，见后续修改；最终修改 `5045160` |
| M | `README.en.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `README.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |

<a id="commit-ad177f4"></a>

## 120. test: 原生音频的 stop、pause 顺序和 startTime，readFile 读代码包的边界，音频播放中跳转的验收用例

Commit：`ad177f40ae96015aa1c8d073565f0f7ac1af02cd`；父提交：`860193e`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `tests/e2e/audioVideo.test.ts` | 与本次提交逐字节一致；最终修改 `ad177f4` |
| M | `tests/unit/apis.test.ts` | 最终版本不同，见后续修改；最终修改 `be01f8e` |
| M | `tests/unit/audio.test.ts` | 与本次提交逐字节一致；最终修改 `ad177f4` |

<a id="commit-aa1f34c"></a>

## 121. fix: 原生音频 stop 后不再收到多余的 pause 等事件，未播放时设置 startTime 立即生效，readFile 读对代码包文件

Commit：`aa1f34cab5aaed3566da50b3e70be2f56ee2378c`；父提交：`ad177f4`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `PROJECT_DESIGN.md` | 最终版本不同，见后续修改；最终修改 `5045160` |
| M | `packages/core/src/runtime/host/api/audio.ts` | 与本次提交逐字节一致；最终修改 `aa1f34c` |
| M | `packages/core/src/runtime/host/api/misc.ts` | 最终版本不同，见后续修改；最终修改 `c2acebc` |

<a id="commit-ab66979"></a>

## 122. Merge branch 'fix/inner-audio-playback'：InnerAudioContext 能播放音频，旧版基础库的 video 能显示（#8）

Commit：`ab66979eeb21eaee1d0320dafb2b8d6e8a5c7bb4`；父提交：`59720de`、`aa1f34c`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `PROJECT_DESIGN.md` | 最终版本不同，见后续修改；最终修改 `5045160` |
| M | `README.en.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `README.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/runtime/context.ts` | 最终版本不同，见后续修改；最终修改 `80845da` |
| M | `packages/core/src/runtime/host/Host.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `packages/core/src/runtime/host/api/audio.ts` | 与本次提交逐字节一致；最终修改 `aa1f34c` |
| A | `packages/core/src/runtime/host/api/libFiles.ts` | 与本次提交逐字节一致；最终修改 `5f7a102` |
| M | `packages/core/src/runtime/host/api/misc.ts` | 最终版本不同，见后续修改；最终修改 `c2acebc` |
| M | `packages/core/src/runtime/host/api/network.ts` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| A | `packages/core/src/runtime/syncScript.ts` | 与本次提交逐字节一致；最终修改 `5f7a102` |
| A | `tests/e2e/audioVideo.test.ts` | 与本次提交逐字节一致；最终修改 `ad177f4` |
| A | `tests/e2e/fixtures/clip-2s.webm` | 与本次提交逐字节一致；最终修改 `4933bfd` |
| A | `tests/e2e/lazyLibFiles.test.ts` | 与本次提交逐字节一致；最终修改 `78b7dd2` |
| M | `tests/fakeBaseLib.ts` | 与本次提交逐字节一致；最终修改 `78b7dd2` |
| M | `tests/unit/apis.test.ts` | 最终版本不同，见后续修改；最终修改 `be01f8e` |
| A | `tests/unit/audio.test.ts` | 与本次提交逐字节一致；最终修改 `ad177f4` |
| M | `vitest.config.ts` | 最终版本不同，见后续修改；最终修改 `80845da` |

<a id="commit-4bd0a39"></a>

## 123. chore: release 0.2.5 (#33)

Commit：`4bd0a393f01521dfb8f7a3354bca6fab09c117e8`；父提交：`ab66979`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `.release-please-manifest.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `CHANGELOG.md` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `package.json` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `packages/cli/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/compiler/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/core/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/extractor/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/playwright/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |

<a id="commit-6e4461f"></a>

## 124. test: 二进制数据的收发：arraybuffer 响应、拦截规则返回二进制、WebSocket 二进制消息的验收用例

Commit：`6e4461fdede4c860309c7b2d52cf3dba880c4322`；父提交：`4bd0a39`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| A | `tests/e2e/binary.test.ts` | 与本次提交逐字节一致；最终修改 `6e4461f` |
| M | `tests/unit/apis.test.ts` | 最终版本不同，见后续修改；最终修改 `be01f8e` |
| M | `tests/unit/setup.test.ts` | 最终版本不同，见后续修改；最终修改 `80845da` |

<a id="commit-65b09d8"></a>

## 125. test: Playwright 里用 Node 的 Buffer 作为拦截的响应体的验收用例

Commit：`65b09d8f11eb475f2dd352df4c78ed3674242d51`；父提交：`6e4461f`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `tests/playwright/app/pages/index/index.js` | 最终版本不同，见后续修改；最终修改 `f202651` |
| M | `tests/playwright/requests.spec.ts` | 最终版本不同，见后续修改；最终修改 `f202651` |

<a id="commit-366521a"></a>

## 126. fix: wx.request 按 responseType: arraybuffer 拿到 ArrayBuffer，WebSocket 能收到二进制消息（#34）

Commit：`366521a6fa0378355de9d1a16d3b1210ebaeec56`；父提交：`65b09d8`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `packages/core/src/runtime/host/Host.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/runtime/host/api/network.ts` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `packages/core/src/runtime/host/api/routes.ts` | 最终版本不同，见后续修改；最终修改 `80845da` |
| M | `packages/core/src/setup.ts` | 与本次提交逐字节一致；最终修改 `366521a` |
| M | `packages/playwright/src/miniProgram.ts` | 最终版本不同，见后续修改；最终修改 `0cf0775` |

<a id="commit-35a829d"></a>

## 127. docs: 拦截规则返回二进制、请求按 responseType 拿到 ArrayBuffer、WebSocket 二进制消息

Commit：`35a829db6c74dd27da73051bc96b0be03bfd99e6`；父提交：`366521a`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `PROJECT_DESIGN.md` | 最终版本不同，见后续修改；最终修改 `5045160` |
| M | `docs/setup.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |

<a id="commit-f202651"></a>

## 128. test: Playwright 里拿到小程序发出的二进制请求体、打开页面后声明二进制响应的验收用例

Commit：`f20265157a507d382d4655747fcc79ae1cb8a205`；父提交：`35a829d`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `tests/playwright/app/pages/index/index.js` | 与本次提交逐字节一致；最终修改 `f202651` |
| M | `tests/playwright/requests.spec.ts` | 与本次提交逐字节一致；最终修改 `f202651` |

<a id="commit-2d5ab5f"></a>

## 129. fix: Playwright 里 route 的函数和 requests() 能拿到小程序发出的二进制请求体

Commit：`2d5ab5f560b1d48f8e6b86db04c004ef47490558`；父提交：`f202651`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `PROJECT_DESIGN.md` | 最终版本不同，见后续修改；最终修改 `5045160` |
| M | `packages/playwright/src/miniProgram.ts` | 最终版本不同，见后续修改；最终修改 `0cf0775` |

<a id="commit-bcee27c"></a>

## 130. test: map 组件的标记点、气泡、地图点击和拖动事件，moveToLocation 的验收用例

Commit：`bcee27c06b1dd7bef84da3258f26d2b9b7119f62`；父提交：`2d5ab5f`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| A | `tests/e2e/fixtures/tmap.js` | 与本次提交逐字节一致；最终修改 `bcee27c` |
| A | `tests/e2e/map.test.ts` | 与本次提交逐字节一致；最终修改 `bcee27c` |
| A | `tests/unit/map.test.ts` | 最终版本不同，见后续修改；最终修改 `1902782` |

<a id="commit-78b2fa7"></a>

## 131. feat: map 组件的 moveToLocation 能用，地图上的当前位置就是 wx.getLocation 的位置（#35）

Commit：`78b2fa7387eb0fc6f6b7499dfaaa05227bc784b3`；父提交：`bcee27c`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `packages/core/src/runtime/host/Host.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `packages/core/src/runtime/host/api/map.ts` | 最终版本不同，见后续修改；最终修改 `15ba22b` |
| M | `packages/core/src/runtime/host/api/registry.ts` | 与本次提交逐字节一致；最终修改 `78b2fa7` |
| M | `packages/core/src/runtime/types.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `tests/unit/apis.test.ts` | 最终版本不同，见后续修改；最终修改 `be01f8e` |
| M | `tests/unit/map.test.ts` | 最终版本不同，见后续修改；最终修改 `1902782` |

<a id="commit-1902782"></a>

## 132. test: 3.10.1 起带经纬度的 moveToLocation 调原生 moveToMapLocation 的验收用例

Commit：`1902782fbb574d55d8af129141c6c4671d2fcce1`；父提交：`78b2fa7`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `tests/unit/map.test.ts` | 与本次提交逐字节一致；最终修改 `1902782` |

<a id="commit-15ba22b"></a>

## 133. feat: 3.10.1 起的基础库上，带经纬度的 moveToLocation 能移动地图

Commit：`15ba22bb52a5500f27f61efc3427459cae77f551`；父提交：`1902782`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `packages/core/src/runtime/host/Host.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/runtime/host/api/map.ts` | 与本次提交逐字节一致；最终修改 `15ba22b` |

<a id="commit-779dfca"></a>

## 134. docs: map 组件已验证的 MapContext 方法和事件、宿主配合的原生接口、网页实现不支持的方法

Commit：`779dfca83fb997f80abb924105fa90133159d1e8`；父提交：`15ba22b`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `PROJECT_DESIGN.md` | 最终版本不同，见后续修改；最终修改 `5045160` |
| M | `README.en.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `README.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |

<a id="commit-bb24880"></a>

## 135. test: 各个已验证的基础库上，业务调用要做隐私检查的接口都能收到回调的验收用例

Commit：`bb248800e6bbf8dbbcc49d017971ac90b72fcc87`；父提交：`779dfca`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `tests/e2e/unimplementedApis.test.ts` | 最终版本不同，见后续修改；最终修改 `c55958a` |
| M | `tests/unit/apis.test.ts` | 最终版本不同，见后续修改；最终修改 `be01f8e` |

<a id="commit-75243b6"></a>

## 136. test: showcase 断言 text 组件看得见的文字，3.3.x 及更早版本上不再读到两遍

Commit：`75243b68e066d2f016032ffdbe89b91a804a86b7`；父提交：`bb24880`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `tests/e2e/showcase.test.ts` | 最终版本不同，见后续修改；最终修改 `3a2992b` |

<a id="commit-ccf47de"></a>

## 137. fix: 2.32.3 上 chooseImage、authorize、getLocation 等要做隐私检查的接口能收到回调（#36）

Commit：`ccf47deac9fc52862b80bde772111fb0145d51d3`；父提交：`75243b6`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `packages/core/src/runtime/host/api/misc.ts` | 最终版本不同，见后续修改；最终修改 `c2acebc` |
| M | `tests/e2e/unimplementedApis.test.ts` | 最终版本不同，见后续修改；最终修改 `c55958a` |

<a id="commit-4e3c744"></a>

## 138. docs: 已验证的基础库版本注明 CI 只覆盖内置的 3.7.0，旧版 text 组件的文字要读 innerText

Commit：`4e3c7443a98d044e997aa3cbc381d0765a50c60a`；父提交：`ccf47de`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `README.en.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `README.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `docs/testing.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |

<a id="commit-e8daceb"></a>

## 139. Merge branch 'fix/binary-map-old-baselib'：网络的二进制数据、map 的 MapContext 和事件、旧版基础库 2.32.3 和 3.3.4 上的失败（#34 #35 #36）

Commit：`e8dacebc06e592935bbf269c2a783482167740bb`；父提交：`4bd0a39`、`4e3c744`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `PROJECT_DESIGN.md` | 最终版本不同，见后续修改；最终修改 `5045160` |
| M | `README.en.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `README.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `docs/setup.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `docs/testing.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/runtime/host/Host.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `packages/core/src/runtime/host/api/map.ts` | 与本次提交逐字节一致；最终修改 `15ba22b` |
| M | `packages/core/src/runtime/host/api/misc.ts` | 最终版本不同，见后续修改；最终修改 `c2acebc` |
| M | `packages/core/src/runtime/host/api/network.ts` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `packages/core/src/runtime/host/api/registry.ts` | 与本次提交逐字节一致；最终修改 `78b2fa7` |
| M | `packages/core/src/runtime/host/api/routes.ts` | 最终版本不同，见后续修改；最终修改 `80845da` |
| M | `packages/core/src/runtime/types.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/setup.ts` | 与本次提交逐字节一致；最终修改 `366521a` |
| M | `packages/playwright/src/miniProgram.ts` | 最终版本不同，见后续修改；最终修改 `0cf0775` |
| A | `tests/e2e/binary.test.ts` | 与本次提交逐字节一致；最终修改 `6e4461f` |
| A | `tests/e2e/fixtures/tmap.js` | 与本次提交逐字节一致；最终修改 `bcee27c` |
| A | `tests/e2e/map.test.ts` | 与本次提交逐字节一致；最终修改 `bcee27c` |
| M | `tests/e2e/showcase.test.ts` | 最终版本不同，见后续修改；最终修改 `3a2992b` |
| M | `tests/e2e/unimplementedApis.test.ts` | 最终版本不同，见后续修改；最终修改 `c55958a` |
| M | `tests/playwright/app/pages/index/index.js` | 与本次提交逐字节一致；最终修改 `f202651` |
| M | `tests/playwright/requests.spec.ts` | 与本次提交逐字节一致；最终修改 `f202651` |
| M | `tests/unit/apis.test.ts` | 最终版本不同，见后续修改；最终修改 `be01f8e` |
| A | `tests/unit/map.test.ts` | 与本次提交逐字节一致；最终修改 `1902782` |
| M | `tests/unit/setup.test.ts` | 最终版本不同，见后续修改；最终修改 `80845da` |

<a id="commit-f53294d"></a>

## 140. chore: release 0.3.0 (#39)

Commit：`f53294db2543876681e41952c27475dd218d8d77`；父提交：`e8daceb`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `.release-please-manifest.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `CHANGELOG.md` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `package.json` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `packages/cli/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/compiler/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/core/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/extractor/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/playwright/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |

<a id="commit-30089d0"></a>

## 141. test: 按 MutationObserver 判断环境的库（如 core-js 2）在逻辑层照常运行、小程序能启动的验收用例

Commit：`30089d036ae33f67025ff7090f8954228df52dec`；父提交：`f53294d`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| A | `tests/e2e/serviceGlobals.test.ts` | 与本次提交逐字节一致；最终修改 `30089d0` |

<a id="commit-e7d8029"></a>

## 142. fix: 逻辑层去掉真机上没有的 MutationObserver，用 core-js 2 等按它判断环境的库的小程序能启动

Commit：`e7d8029cadd60c97d0bc50cbcaf1b6d00fd03b37`；父提交：`30089d0`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `packages/core/src/runtime/frame.ts` | 最终版本不同，见后续修改；最终修改 `c398e73` |

<a id="commit-9fa3c37"></a>

## 143. Merge branch 'fix/service-mutation-observer'：逻辑层去掉真机上没有的 MutationObserver，用 core-js 2 等按它判断环境的库的小程序能启动

Commit：`9fa3c37cd2acd9a04efa0a3f62f76d3109dff65c`；父提交：`f53294d`、`e7d8029`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `packages/core/src/runtime/frame.ts` | 最终版本不同，见后续修改；最终修改 `c398e73` |
| A | `tests/e2e/serviceGlobals.test.ts` | 与本次提交逐字节一致；最终修改 `30089d0` |

<a id="commit-8ce3596"></a>

## 144. chore: release 0.3.1 (#41)

Commit：`8ce3596525742e2aeb223c3a6b0d9d4a84b2a153`；父提交：`9fa3c37`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `.release-please-manifest.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `CHANGELOG.md` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `package.json` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `packages/cli/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/compiler/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/core/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/extractor/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/playwright/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |

<a id="commit-250012e"></a>

## 145. test: e2e 在 macOS 上关掉 Chrome 的 App Nap，多个 Chrome 同时运行时不再偶发卡住（#37）

Commit：`250012e20a334bca879929a158c52504ab7e5a68`；父提交：`f53294d`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| A | `tests/e2e/chrome-no-app-nap.sh` | 与本次提交逐字节一致；最终修改 `250012e` |
| M | `tests/e2e/hmr.test.ts` | 与本次提交逐字节一致；最终修改 `250012e` |
| M | `tests/e2e/runner.ts` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `tests/e2e/sdkStubs.test.ts` | 与本次提交逐字节一致；最终修改 `250012e` |
| M | `tests/e2e/setup.test.ts` | 与本次提交逐字节一致；最终修改 `250012e` |
| M | `tests/e2e/showcase.test.ts` | 最终版本不同，见后续修改；最终修改 `3a2992b` |
| M | `vitest.config.ts` | 最终版本不同，见后续修改；最终修改 `80845da` |

<a id="commit-0a76225"></a>

## 146. Merge branch 'fix/e2e-startup-timeout'：e2e 在 macOS 上关掉 Chrome 的 App Nap，多个 Chrome 同时运行时不再偶发卡住（#37）

Commit：`0a762254dd61a9c7aefba9b93ad223889d3bea50`；父提交：`8ce3596`、`250012e`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| A | `tests/e2e/chrome-no-app-nap.sh` | 与本次提交逐字节一致；最终修改 `250012e` |
| M | `tests/e2e/hmr.test.ts` | 与本次提交逐字节一致；最终修改 `250012e` |
| M | `tests/e2e/runner.ts` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `tests/e2e/sdkStubs.test.ts` | 与本次提交逐字节一致；最终修改 `250012e` |
| M | `tests/e2e/setup.test.ts` | 与本次提交逐字节一致；最终修改 `250012e` |
| M | `tests/e2e/showcase.test.ts` | 最终版本不同，见后续修改；最终修改 `3a2992b` |
| M | `vitest.config.ts` | 最终版本不同，见后续修改；最终修改 `80845da` |

<a id="commit-bed0689"></a>

## 147. test: 渲染层收到的原生事件里的二进制数据是渲染层自己的 ArrayBuffer 的验收用例

Commit：`bed0689ffc7e8d562184289ea4771774e8354b65`；父提交：`f53294d`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `tests/e2e/realm.test.ts` | 与本次提交逐字节一致；最终修改 `bed0689` |

<a id="commit-2179b91"></a>

## 148. refactor: 跨 iframe 复制数据的函数移到 realm.ts，发给渲染层的原生事件也保留 ArrayBuffer

Commit：`2179b91f3b7824ec9e47ab416278990bbec61cc8`；父提交：`bed0689`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `packages/core/src/runtime/host/Host.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `packages/core/src/runtime/host/realm.ts` | 与本次提交逐字节一致；最终修改 `2179b91` |
| M | `packages/core/src/runtime/host/testApi.ts` | 与本次提交逐字节一致；最终修改 `2179b91` |
| M | `vitest.config.ts` | 最终版本不同，见后续修改；最终修改 `80845da` |

<a id="commit-89ff17b"></a>

## 149. test: readFileSync 同步返回、只读内存文件系统，不向开发服务器取代码包里的文件的验收用例

Commit：`89ff17bd4fc7efa9b287e016704cddcf759557f9`；父提交：`2179b91`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `tests/unit/apis.test.ts` | 最终版本不同，见后续修改；最终修改 `be01f8e` |

<a id="commit-961bfc2"></a>

## 150. refactor: 内存文件系统和文件接口从 misc.ts 拆到 fs.ts，readFile 和 readFileSync 分别定义

Commit：`961bfc21f1616defde7aa87651d2ca26c9414d83`；父提交：`89ff17b`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `PROJECT_DESIGN.md` | 最终版本不同，见后续修改；最终修改 `5045160` |
| M | `packages/core/src/runtime/host/Host.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `packages/core/src/runtime/host/api/fs.ts` | 最终版本不同，见后续修改；最终修改 `c398e73` |
| M | `packages/core/src/runtime/host/api/misc.ts` | 最终版本不同，见后续修改；最终修改 `c2acebc` |
| M | `tests/unit/apis.test.ts` | 最终版本不同，见后续修改；最终修改 `be01f8e` |
| M | `tests/unit/runtime.test.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |

<a id="commit-259ef2b"></a>

## 151. Merge branch 'refactor/host-clone-and-fs'：跨 iframe 复制数据的函数移到 realm.ts，文件系统接口从 misc.ts 拆到 fs.ts

Commit：`259ef2be1bd06283f6a820e9231f3d73319775ff`；父提交：`0a76225`、`961bfc2`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `PROJECT_DESIGN.md` | 最终版本不同，见后续修改；最终修改 `5045160` |
| M | `packages/core/src/runtime/host/Host.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `packages/core/src/runtime/host/api/fs.ts` | 最终版本不同，见后续修改；最终修改 `c398e73` |
| M | `packages/core/src/runtime/host/api/misc.ts` | 最终版本不同，见后续修改；最终修改 `c2acebc` |
| A | `packages/core/src/runtime/host/realm.ts` | 与本次提交逐字节一致；最终修改 `2179b91` |
| M | `packages/core/src/runtime/host/testApi.ts` | 与本次提交逐字节一致；最终修改 `2179b91` |
| M | `tests/e2e/realm.test.ts` | 与本次提交逐字节一致；最终修改 `bed0689` |
| M | `tests/unit/apis.test.ts` | 最终版本不同，见后续修改；最终修改 `be01f8e` |
| M | `tests/unit/runtime.test.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `vitest.config.ts` | 最终版本不同，见后续修改；最终修改 `80845da` |

<a id="commit-1d1925c"></a>

## 152. test: 压缩成一行、export 不在行首的 ES Module 能正常加载的验收用例

Commit：`1d1925cab4435f920538b051878484aa2b6bf5f8`；父提交：`8ce3596`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `tests/unit/builder.test.ts` | 最终版本不同，见后续修改；最终修改 `3a2992b` |

<a id="commit-18b3037"></a>

## 153. fix: 压缩成一行、export 不在行首的 ES Module 也转换为 CommonJS，能正常加载

Commit：`18b3037c7f584c44814e5a0339e695453a5e68e5`；父提交：`1d1925c`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `packages/core/src/project/AppBuilder.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |

<a id="commit-54430ff"></a>

## 154. Merge branch 'fix/esm-export-mid-line'：压缩成一行、export 不在行首的 ES Module 也转换为 CommonJS，能正常加载

Commit：`54430ff8fba410d8a5592b638a08af16c0c920dc`；父提交：`259ef2b`、`18b3037`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `packages/core/src/project/AppBuilder.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `tests/unit/builder.test.ts` | 最终版本不同，见后续修改；最终修改 `3a2992b` |

<a id="commit-aee310d"></a>

## 155. chore: release 0.3.2 (#45)

Commit：`aee310d64abaf544e4a83ebe00cf4e1b89139043`；父提交：`54430ff`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `.release-please-manifest.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `CHANGELOG.md` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `package.json` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `packages/cli/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/compiler/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/core/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/extractor/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/playwright/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |

<a id="commit-1235617"></a>

## 156. docs: 用 VitePress 搭建文档站点，重写使用文档

Commit：`1235617347ddf8efcf92db905d0469a773584a4f`；父提交：`aee310d`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| A | `.github/workflows/docs.yml` | 与本次提交逐字节一致；最终修改 `1235617` |
| M | `.gitignore` | 与本次提交逐字节一致；最终修改 `1235617` |
| M | `CONTRIBUTING.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `docs/.vitepress/config.mts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `docs/.vitepress/theme/custom.css` | 与本次提交逐字节一致；最终修改 `1235617` |
| A | `docs/.vitepress/theme/index.ts` | 与本次提交逐字节一致；最终修改 `1235617` |
| M | `docs/cli.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `docs/features.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `docs/getting-started.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `docs/hot-reload.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `docs/index.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `docs/public/apple-touch-icon.png` | 与本次提交逐字节一致；最终修改 `1235617` |
| A | `docs/public/favicon.ico` | 与本次提交逐字节一致；最终修改 `1235617` |
| A | `docs/public/icon-192.png` | 与本次提交逐字节一致；最终修改 `1235617` |
| A | `docs/public/logo-dark.png` | 与本次提交逐字节一致；最终修改 `1235617` |
| A | `docs/public/logo.png` | 与本次提交逐字节一致；最终修改 `1235617` |
| A | `docs/public/og.png` | 与本次提交逐字节一致；最终修改 `1235617` |
| A | `docs/real-login.md` | 最终版本不同，见后续修改；最终修改 `c2acebc` |
| M | `docs/setup.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `docs/test-api.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `docs/testing.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `package.json` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `pnpm-lock.yaml` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `tests/unit/testApiDocs.test.ts` | 最终版本不同，见后续修改；最终修改 `4bf81f8` |

<a id="commit-d15d392"></a>

## 157. docs: README 精简为项目入口，详细用法见文档站点

Commit：`d15d3928d4bfd0a3cf4999875749ee724b6ce914`；父提交：`1235617`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `README.en.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `README.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/cli/README.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/README.md` | 与本次提交逐字节一致；最终修改 `d15d392` |
| M | `packages/extractor/README.md` | 最终版本不同，见后续修改；最终修改 `57af9dd` |
| M | `packages/playwright/README.md` | 与本次提交逐字节一致；最终修改 `d15d392` |

<a id="commit-1ff8022"></a>

## 158. chore: npm 包的主页指向文档站点，wxa-runner 和 Playwright fixture 补充关键词

Commit：`1ff80224ecf812e74e901b4dbcf63e512c23e8e5`；父提交：`d15d392`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `package.json` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `packages/cli/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/compiler/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/core/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/extractor/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/playwright/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |

<a id="commit-3c346be"></a>

## 159. docs: 设计文档去掉实施路线图等历史内容，按当前代码更新

Commit：`3c346bee7b0864e7e74772900ffa3c42bf9b8972`；父提交：`1ff8022`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `PROJECT_DESIGN.md` | 最终版本不同，见后续修改；最终修改 `5045160` |

<a id="commit-f06c9ce"></a>

## 160. Merge branch 'docs/vitepress-site'：用 VitePress 搭建文档站点，重写使用文档

Commit：`f06c9ceaec455948546490bea1d2137e8c9aed4b`；父提交：`aee310d`、`3c346be`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| A | `.github/workflows/docs.yml` | 与本次提交逐字节一致；最终修改 `1235617` |
| M | `.gitignore` | 与本次提交逐字节一致；最终修改 `1235617` |
| M | `CONTRIBUTING.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `PROJECT_DESIGN.md` | 最终版本不同，见后续修改；最终修改 `5045160` |
| M | `README.en.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `README.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `docs/.vitepress/config.mts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `docs/.vitepress/theme/custom.css` | 与本次提交逐字节一致；最终修改 `1235617` |
| A | `docs/.vitepress/theme/index.ts` | 与本次提交逐字节一致；最终修改 `1235617` |
| M | `docs/cli.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `docs/features.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `docs/getting-started.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `docs/hot-reload.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `docs/index.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `docs/public/apple-touch-icon.png` | 与本次提交逐字节一致；最终修改 `1235617` |
| A | `docs/public/favicon.ico` | 与本次提交逐字节一致；最终修改 `1235617` |
| A | `docs/public/icon-192.png` | 与本次提交逐字节一致；最终修改 `1235617` |
| A | `docs/public/logo-dark.png` | 与本次提交逐字节一致；最终修改 `1235617` |
| A | `docs/public/logo.png` | 与本次提交逐字节一致；最终修改 `1235617` |
| A | `docs/public/og.png` | 与本次提交逐字节一致；最终修改 `1235617` |
| A | `docs/real-login.md` | 最终版本不同，见后续修改；最终修改 `c2acebc` |
| M | `docs/setup.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `docs/test-api.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `docs/testing.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `package.json` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `packages/cli/README.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/cli/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/compiler/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/core/README.md` | 与本次提交逐字节一致；最终修改 `d15d392` |
| M | `packages/core/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/extractor/README.md` | 最终版本不同，见后续修改；最终修改 `57af9dd` |
| M | `packages/extractor/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/playwright/README.md` | 与本次提交逐字节一致；最终修改 `d15d392` |
| M | `packages/playwright/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `pnpm-lock.yaml` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `tests/unit/testApiDocs.test.ts` | 最终版本不同，见后续修改；最终修改 `4bf81f8` |

<a id="commit-90cdbb4"></a>

## 161. docs: 站点加上 Google Search Console 的验证标记

Commit：`90cdbb483b050005e4566efc8e26c339065ae6ef`；父提交：`f06c9ce`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `docs/.vitepress/config.mts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |

<a id="commit-3f005c8"></a>

## 162. Merge branch 'docs/google-site-verification'：站点加上 Google Search Console 的验证标记

Commit：`3f005c8b2a5c1d62965dd94b4af0d6cff597c918`；父提交：`f06c9ce`、`90cdbb4`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `docs/.vitepress/config.mts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |

<a id="commit-c55958a"></a>

## 163. feat: 支持分包异步化，补齐分包加载任务协议 (#48)

Commit：`c55958ab08a90f97527f468bacb3d6128e7a092f`；父提交：`3f005c8`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `CONTRIBUTING.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `PROJECT_DESIGN.md` | 最终版本不同，见后续修改；最终修改 `5045160` |
| M | `README.en.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `docs/features.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `examples/subpackages/app.js` | 与本次提交逐字节一致；最终修改 `c55958a` |
| A | `examples/subpackages/app.json` | 与本次提交逐字节一致；最终修改 `c55958a` |
| A | `examples/subpackages/app.wxss` | 与本次提交逐字节一致；最终修改 `c55958a` |
| A | `examples/subpackages/packageA/components/card-skeleton/card-skeleton.js` | 与本次提交逐字节一致；最终修改 `c55958a` |
| A | `examples/subpackages/packageA/components/card-skeleton/card-skeleton.json` | 与本次提交逐字节一致；最终修改 `c55958a` |
| A | `examples/subpackages/packageA/components/card-skeleton/card-skeleton.wxml` | 与本次提交逐字节一致；最终修改 `c55958a` |
| A | `examples/subpackages/packageA/components/card-skeleton/card-skeleton.wxss` | 与本次提交逐字节一致；最终修改 `c55958a` |
| A | `examples/subpackages/packageA/pages/list/list.js` | 与本次提交逐字节一致；最终修改 `c55958a` |
| A | `examples/subpackages/packageA/pages/list/list.json` | 与本次提交逐字节一致；最终修改 `c55958a` |
| A | `examples/subpackages/packageA/pages/list/list.wxml` | 与本次提交逐字节一致；最终修改 `c55958a` |
| A | `examples/subpackages/packageB/components/badge/badge.js` | 与本次提交逐字节一致；最终修改 `c55958a` |
| A | `examples/subpackages/packageB/components/badge/badge.json` | 与本次提交逐字节一致；最终修改 `c55958a` |
| A | `examples/subpackages/packageB/components/badge/badge.wxml` | 与本次提交逐字节一致；最终修改 `c55958a` |
| A | `examples/subpackages/packageB/components/badge/badge.wxss` | 与本次提交逐字节一致；最终修改 `c55958a` |
| A | `examples/subpackages/packageB/components/goods-card/goods-card.js` | 与本次提交逐字节一致；最终修改 `c55958a` |
| A | `examples/subpackages/packageB/components/goods-card/goods-card.json` | 与本次提交逐字节一致；最终修改 `c55958a` |
| A | `examples/subpackages/packageB/components/goods-card/goods-card.wxml` | 与本次提交逐字节一致；最终修改 `c55958a` |
| A | `examples/subpackages/packageB/components/goods-card/goods-card.wxss` | 与本次提交逐字节一致；最终修改 `c55958a` |
| A | `examples/subpackages/packageB/pages/brand/brand.js` | 与本次提交逐字节一致；最终修改 `c55958a` |
| A | `examples/subpackages/packageB/pages/brand/brand.json` | 与本次提交逐字节一致；最终修改 `c55958a` |
| A | `examples/subpackages/packageB/pages/brand/brand.wxml` | 与本次提交逐字节一致；最终修改 `c55958a` |
| A | `examples/subpackages/packageB/utils/price.js` | 与本次提交逐字节一致；最终修改 `c55958a` |
| A | `examples/subpackages/pages/index/index.js` | 与本次提交逐字节一致；最终修改 `c55958a` |
| A | `examples/subpackages/pages/index/index.json` | 与本次提交逐字节一致；最终修改 `c55958a` |
| A | `examples/subpackages/pages/index/index.wxml` | 与本次提交逐字节一致；最终修改 `c55958a` |
| A | `examples/subpackages/project.config.json` | 与本次提交逐字节一致；最终修改 `c55958a` |
| M | `packages/core/src/runtime/host/Host.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `packages/core/src/runtime/host/api/subpackages.ts` | 最终版本不同，见后续修改；最终修改 `f89bf3a` |
| M | `tests/e2e/runner.ts` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| A | `tests/e2e/subpackages.test.ts` | 与本次提交逐字节一致；最终修改 `c55958a` |
| M | `tests/e2e/unimplementedApis.test.ts` | 与本次提交逐字节一致；最终修改 `c55958a` |
| A | `tests/unit/subpackages.test.ts` | 最终版本不同，见后续修改；最终修改 `f89bf3a` |

<a id="commit-0a1ca0f"></a>

## 164. chore: release 0.4.0 (#49)

Commit：`0a1ca0fb093f3a695a9d4dd7e9b84364dcedb781`；父提交：`c55958a`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `.release-please-manifest.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `CHANGELOG.md` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `package.json` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `packages/cli/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/compiler/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/core/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/extractor/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/playwright/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |

<a id="commit-c0822ce"></a>

## 165. fix: 修复隐式组件入口遗漏导致自定义 tabBar 不显示 (#47)

Commit：`c0822ce2bcf1d20f3ced69828c89201a0689313f`；父提交：`0a1ca0f`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `CONTRIBUTING.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `PROJECT_DESIGN.md` | 最终版本不同，见后续修改；最终修改 `5045160` |
| M | `README.en.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `docs/features.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `examples/custom-tabbar/README.md` | 与本次提交逐字节一致；最终修改 `c0822ce` |
| A | `examples/custom-tabbar/app.js` | 与本次提交逐字节一致；最终修改 `c0822ce` |
| A | `examples/custom-tabbar/app.json` | 与本次提交逐字节一致；最终修改 `c0822ce` |
| A | `examples/custom-tabbar/app.wxss` | 与本次提交逐字节一致；最终修改 `c0822ce` |
| A | `examples/custom-tabbar/custom-tab-bar/index.js` | 与本次提交逐字节一致；最终修改 `c0822ce` |
| A | `examples/custom-tabbar/custom-tab-bar/index.json` | 与本次提交逐字节一致；最终修改 `c0822ce` |
| A | `examples/custom-tabbar/custom-tab-bar/index.wxml` | 与本次提交逐字节一致；最终修改 `c0822ce` |
| A | `examples/custom-tabbar/custom-tab-bar/index.wxss` | 与本次提交逐字节一致；最终修改 `c0822ce` |
| A | `examples/custom-tabbar/detail/detail.js` | 与本次提交逐字节一致；最终修改 `c0822ce` |
| A | `examples/custom-tabbar/detail/detail.json` | 与本次提交逐字节一致；最终修改 `c0822ce` |
| A | `examples/custom-tabbar/detail/detail.wxml` | 与本次提交逐字节一致；最终修改 `c0822ce` |
| A | `examples/custom-tabbar/image/icon_API.png` | 与本次提交逐字节一致；最终修改 `c0822ce` |
| A | `examples/custom-tabbar/image/icon_API_HL.png` | 与本次提交逐字节一致；最终修改 `c0822ce` |
| A | `examples/custom-tabbar/image/icon_component.png` | 与本次提交逐字节一致；最终修改 `c0822ce` |
| A | `examples/custom-tabbar/image/icon_component_HL.png` | 与本次提交逐字节一致；最终修改 `c0822ce` |
| A | `examples/custom-tabbar/index/index.js` | 与本次提交逐字节一致；最终修改 `c0822ce` |
| A | `examples/custom-tabbar/index/index.json` | 与本次提交逐字节一致；最终修改 `c0822ce` |
| A | `examples/custom-tabbar/index/index.wxml` | 与本次提交逐字节一致；最终修改 `c0822ce` |
| A | `examples/custom-tabbar/index/index2.js` | 与本次提交逐字节一致；最终修改 `c0822ce` |
| A | `examples/custom-tabbar/index/index2.json` | 与本次提交逐字节一致；最终修改 `c0822ce` |
| A | `examples/custom-tabbar/index/index2.wxml` | 与本次提交逐字节一致；最终修改 `c0822ce` |
| A | `examples/custom-tabbar/project.config.json` | 与本次提交逐字节一致；最终修改 `c0822ce` |
| M | `packages/core/src/project/MiniProgram.ts` | 最终版本不同，见后续修改；最终修改 `3a2992b` |
| A | `tests/e2e/customTabBar.test.ts` | 与本次提交逐字节一致；最终修改 `c0822ce` |
| A | `tests/unit/customTabBar.test.ts` | 与本次提交逐字节一致；最终修改 `c0822ce` |

<a id="commit-c39915b"></a>

## 166. chore: release 0.4.1 (#50)

Commit：`c39915b258a5de1f01f70ea1522f2491cd18ae74`；父提交：`c0822ce`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `.release-please-manifest.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `CHANGELOG.md` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `package.json` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `packages/cli/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/compiler/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/core/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/extractor/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/playwright/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |

<a id="commit-4ea9be2"></a>

## 167. feat: 原生组件与 API 向开发者工具看齐（选视频、画布、picker、swiper 拖动） (#51)

Commit：`4ea9be24e9c55f5868c73cab2fcd6a257c6ca48d`；父提交：`c39915b`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `CONTRIBUTING.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `PROJECT_DESIGN.md` | 最终版本不同，见后续修改；最终修改 `5045160` |
| M | `README.en.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `docs/features.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `examples/showcase/README.md` | 最终版本不同，见后续修改；最终修改 `3a2992b` |
| M | `examples/showcase/app.json` | 最终版本不同，见后续修改；最终修改 `c2acebc` |
| M | `examples/showcase/app.wxss` | 与本次提交逐字节一致；最终修改 `f6e7679` |
| A | `examples/showcase/assets/clip.mp4` | 与本次提交逐字节一致；最终修改 `4ea9be2` |
| A | `examples/showcase/assets/logo.png` | 与本次提交逐字节一致；最终修改 `4ea9be2` |
| A | `examples/showcase/assets/scale.mp3` | 与本次提交逐字节一致；最终修改 `4ea9be2` |
| A | `examples/showcase/components/log-panel/log-panel.js` | 与本次提交逐字节一致；最终修改 `4ea9be2` |
| A | `examples/showcase/components/log-panel/log-panel.json` | 与本次提交逐字节一致；最终修改 `4ea9be2` |
| A | `examples/showcase/components/log-panel/log-panel.wxml` | 与本次提交逐字节一致；最终修改 `4ea9be2` |
| A | `examples/showcase/components/log-panel/log-panel.wxss` | 与本次提交逐字节一致；最终修改 `4ea9be2` |
| A | `examples/showcase/pages/audio/audio.js` | 与本次提交逐字节一致；最终修改 `4ea9be2` |
| A | `examples/showcase/pages/audio/audio.json` | 与本次提交逐字节一致；最终修改 `4ea9be2` |
| A | `examples/showcase/pages/audio/audio.wxml` | 与本次提交逐字节一致；最终修改 `4ea9be2` |
| A | `examples/showcase/pages/camera/camera.js` | 与本次提交逐字节一致；最终修改 `4ea9be2` |
| A | `examples/showcase/pages/camera/camera.json` | 与本次提交逐字节一致；最终修改 `4ea9be2` |
| A | `examples/showcase/pages/camera/camera.wxml` | 与本次提交逐字节一致；最终修改 `4ea9be2` |
| A | `examples/showcase/pages/camera/camera.wxss` | 与本次提交逐字节一致；最终修改 `4ea9be2` |
| A | `examples/showcase/pages/canvas/canvas.js` | 与本次提交逐字节一致；最终修改 `4ea9be2` |
| A | `examples/showcase/pages/canvas/canvas.json` | 与本次提交逐字节一致；最终修改 `4ea9be2` |
| A | `examples/showcase/pages/canvas/canvas.wxml` | 与本次提交逐字节一致；最终修改 `4ea9be2` |
| A | `examples/showcase/pages/canvas/canvas.wxss` | 与本次提交逐字节一致；最终修改 `4ea9be2` |
| A | `examples/showcase/pages/device/device.js` | 最终版本不同，见后续修改；最终修改 `8caced3` |
| A | `examples/showcase/pages/device/device.json` | 与本次提交逐字节一致；最终修改 `4ea9be2` |
| A | `examples/showcase/pages/device/device.wxml` | 最终版本不同，见后续修改；最终修改 `8caced3` |
| A | `examples/showcase/pages/device/device.wxss` | 与本次提交逐字节一致；最终修改 `4ea9be2` |
| A | `examples/showcase/pages/form/form.js` | 与本次提交逐字节一致；最终修改 `4ea9be2` |
| A | `examples/showcase/pages/form/form.json` | 与本次提交逐字节一致；最终修改 `4ea9be2` |
| A | `examples/showcase/pages/form/form.wxml` | 与本次提交逐字节一致；最终修改 `4ea9be2` |
| A | `examples/showcase/pages/form/form.wxss` | 与本次提交逐字节一致；最终修改 `4ea9be2` |
| A | `examples/showcase/pages/gesture/gesture.js` | 与本次提交逐字节一致；最终修改 `4ea9be2` |
| A | `examples/showcase/pages/gesture/gesture.json` | 与本次提交逐字节一致；最终修改 `4ea9be2` |
| A | `examples/showcase/pages/gesture/gesture.wxml` | 与本次提交逐字节一致；最终修改 `4ea9be2` |
| A | `examples/showcase/pages/gesture/gesture.wxss` | 与本次提交逐字节一致；最终修改 `4ea9be2` |
| A | `examples/showcase/pages/image/image.js` | 与本次提交逐字节一致；最终修改 `4ea9be2` |
| A | `examples/showcase/pages/image/image.json` | 与本次提交逐字节一致；最终修改 `4ea9be2` |
| A | `examples/showcase/pages/image/image.wxml` | 与本次提交逐字节一致；最终修改 `4ea9be2` |
| A | `examples/showcase/pages/image/image.wxss` | 与本次提交逐字节一致；最终修改 `4ea9be2` |
| A | `examples/showcase/pages/lab/lab.js` | 最终版本不同，见后续修改；最终修改 `c2acebc` |
| A | `examples/showcase/pages/lab/lab.json` | 与本次提交逐字节一致；最终修改 `4ea9be2` |
| A | `examples/showcase/pages/lab/lab.wxml` | 与本次提交逐字节一致；最终修改 `4ea9be2` |
| A | `examples/showcase/pages/lab/lab.wxss` | 与本次提交逐字节一致；最终修改 `4ea9be2` |
| A | `examples/showcase/pages/map/map.js` | 与本次提交逐字节一致；最终修改 `4ea9be2` |
| A | `examples/showcase/pages/map/map.json` | 与本次提交逐字节一致；最终修改 `4ea9be2` |
| A | `examples/showcase/pages/map/map.wxml` | 与本次提交逐字节一致；最终修改 `4ea9be2` |
| A | `examples/showcase/pages/map/map.wxss` | 与本次提交逐字节一致；最终修改 `4ea9be2` |
| A | `examples/showcase/pages/picker/picker.js` | 与本次提交逐字节一致；最终修改 `4ea9be2` |
| A | `examples/showcase/pages/picker/picker.json` | 与本次提交逐字节一致；最终修改 `4ea9be2` |
| A | `examples/showcase/pages/picker/picker.wxml` | 与本次提交逐字节一致；最终修改 `4ea9be2` |
| A | `examples/showcase/pages/picker/picker.wxss` | 与本次提交逐字节一致；最终修改 `4ea9be2` |
| A | `examples/showcase/pages/route/route.js` | 与本次提交逐字节一致；最终修改 `4ea9be2` |
| A | `examples/showcase/pages/route/route.json` | 与本次提交逐字节一致；最终修改 `4ea9be2` |
| A | `examples/showcase/pages/route/route.wxml` | 与本次提交逐字节一致；最终修改 `4ea9be2` |
| A | `examples/showcase/pages/ui/ui.js` | 与本次提交逐字节一致；最终修改 `4ea9be2` |
| A | `examples/showcase/pages/ui/ui.json` | 与本次提交逐字节一致；最终修改 `4ea9be2` |
| A | `examples/showcase/pages/ui/ui.wxml` | 与本次提交逐字节一致；最终修改 `4ea9be2` |
| A | `examples/showcase/pages/video/video.js` | 与本次提交逐字节一致；最终修改 `4ea9be2` |
| A | `examples/showcase/pages/video/video.json` | 与本次提交逐字节一致；最终修改 `4ea9be2` |
| A | `examples/showcase/pages/video/video.wxml` | 与本次提交逐字节一致；最终修改 `4ea9be2` |
| A | `examples/showcase/pages/video/video.wxss` | 与本次提交逐字节一致；最终修改 `4ea9be2` |
| A | `examples/showcase/pages/webview/webview.js` | 与本次提交逐字节一致；最终修改 `4ea9be2` |
| A | `examples/showcase/pages/webview/webview.json` | 与本次提交逐字节一致；最终修改 `4ea9be2` |
| A | `examples/showcase/pages/webview/webview.wxml` | 与本次提交逐字节一致；最终修改 `4ea9be2` |
| A | `examples/showcase/utils/log.js` | 与本次提交逐字节一致；最终修改 `4ea9be2` |
| D | `examples/tabbar/app.js` | 本次删除，最终已恢复；最终修改 `f6e7679` |
| D | `examples/tabbar/app.json` | 本次删除，最终已恢复；最终修改 `f6e7679` |
| D | `examples/tabbar/app.wxss` | 本次删除，最终已恢复；最终修改 `f6e7679` |
| D | `examples/tabbar/manifest.json` | 本次删除，最终已恢复；最终修改 `f6e7679` |
| D | `examples/tabbar/pages/index/index.js` | 本次删除，最终已恢复；最终修改 `f6e7679` |
| D | `examples/tabbar/pages/index/index.json` | 本次删除，最终已恢复；最终修改 `f6e7679` |
| D | `examples/tabbar/pages/index/index.wxml` | 本次删除，最终已恢复；最终修改 `f6e7679` |
| D | `examples/tabbar/pages/index/index.wxss` | 本次删除，最终已恢复；最终修改 `f6e7679` |
| D | `examples/tabbar/pages/test/test.js` | 本次删除，最终已恢复；最终修改 `f6e7679` |
| D | `examples/tabbar/pages/test/test.json` | 本次删除，最终已恢复；最终修改 `f6e7679` |
| D | `examples/tabbar/pages/test/test.wxml` | 本次删除，最终已恢复；最终修改 `f6e7679` |
| D | `examples/tabbar/pages/test/test.wxss` | 本次删除，最终已恢复；最终修改 `f6e7679` |
| D | `examples/tabbar/project.config.json` | 本次删除，最终已恢复；最终修改 `f6e7679` |
| D | `examples/tabbar/project.private.config.json` | 本次删除，最终已恢复；最终修改 `f6e7679` |
| D | `examples/tabbar/sitemap.json` | 本次删除，最终已恢复；最终修改 `f6e7679` |
| M | `packages/core/src/runtime/frame.ts` | 最终版本不同，见后续修改；最终修改 `c398e73` |
| M | `packages/core/src/runtime/host/Host.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/runtime/host/PageView.ts` | 与本次提交逐字节一致；最终修改 `4ea9be2` |
| M | `packages/core/src/runtime/host/api/media.ts` | 与本次提交逐字节一致；最终修改 `4ea9be2` |
| M | `packages/core/src/runtime/host/api/picker.ts` | 与本次提交逐字节一致；最终修改 `4ea9be2` |
| M | `packages/core/src/runtime/host/ui/Picker.ts` | 与本次提交逐字节一致；最终修改 `4ea9be2` |
| M | `packages/core/src/runtime/host/ui/styles.ts` | 最终版本不同，见后续修改；最终修改 `be01f8e` |
| M | `packages/core/src/runtime/types.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/server/DevServer.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/server/html.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `tests/e2e/chooseImage.test.ts` | 最终版本不同，见后续修改；最终修改 `968a679` |
| M | `tests/e2e/media.test.ts` | 与本次提交逐字节一致；最终修改 `4ea9be2` |
| M | `tests/e2e/picker.test.ts` | 与本次提交逐字节一致；最终修改 `4ea9be2` |
| M | `tests/e2e/showcase.test.ts` | 最终版本不同，见后续修改；最终修改 `3a2992b` |
| M | `tests/helpers.ts` | 最终版本不同，见后续修改；最终修改 `c2acebc` |
| M | `tests/integration/devserver.test.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `tests/unit/picker.test.ts` | 与本次提交逐字节一致；最终修改 `4ea9be2` |

<a id="commit-931aa93"></a>

## 168. chore: release 0.5.0 (#52)

Commit：`931aa93c9e0fd8ae3de665bc95b0126298cc1ed0`；父提交：`4ea9be2`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `.release-please-manifest.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `CHANGELOG.md` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `package.json` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `packages/cli/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/compiler/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/core/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/extractor/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/playwright/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |

<a id="commit-968a679"></a>

## 169. test: 选中视频的跳转用例偶发失败，等元数据加载完再播放

Commit：`968a679559b5279cbd2f2235a380e41059f33bb1`；父提交：`931aa93`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `tests/e2e/chooseImage.test.ts` | 与本次提交逐字节一致；最终修改 `968a679` |

<a id="commit-6ad2eb2"></a>

## 170. docs: 文档站按搜索意图调整标题，新增 CI、uni-app、常见问题和 miniprogram-automator 对比页 (#53)

Commit：`6ad2eb2b239bf24437256614e6dc1da67d92d9a8`；父提交：`968a679`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `README.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `docs/.vitepress/config.mts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `docs/ci.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `docs/faq.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `docs/index.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `docs/testing.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `docs/uni-app.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `docs/vs-miniprogram-automator.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |

<a id="commit-4bf81f8"></a>

## 171. test: 测试套件在 Windows 上可运行（模拟开发者工具、编译器文件名、路径分隔符、CRLF、Chrome 路径） (#57)

Commit：`4bf81f816cbd5f94b42c58f63075f8d2bbb6a639`；父提交：`6ad2eb2`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| A | `.gitattributes` | 与本次提交逐字节一致；最终修改 `4bf81f8` |
| M | `CONTRIBUTING.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `tests/e2e/runner.ts` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `tests/integration/developerTicket.test.ts` | 最终版本不同，见后续修改；最终修改 `c2acebc` |
| M | `tests/unit/compiler.test.ts` | 与本次提交逐字节一致；最终修改 `4bf81f8` |
| M | `tests/unit/conventions.test.ts` | 与本次提交逐字节一致；最终修改 `4bf81f8` |
| M | `tests/unit/project.test.ts` | 最终版本不同，见后续修改；最终修改 `e781937` |
| M | `tests/unit/testApiDocs.test.ts` | 与本次提交逐字节一致；最终修改 `4bf81f8` |

<a id="commit-0cf0775"></a>

## 172. chore: lint 和格式化改用 oxc（oxlint 替换 ESLint，oxfmt 替换 Prettier） (#58)

Commit：`0cf0775d8ea0eab1799c37be5857b79514c70542`；父提交：`4bf81f8`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `.github/workflows/ci.yml` | 与本次提交逐字节一致；最终修改 `0cf0775` |
| A | `.oxfmtrc.json` | 与本次提交逐字节一致；最终修改 `0cf0775` |
| A | `.oxlintrc.json` | 与本次提交逐字节一致；最终修改 `0cf0775` |
| M | `CONTRIBUTING.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `package.json` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `packages/core/src/project/AppBuilder.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/project/MiniProgram.ts` | 最终版本不同，见后续修改；最终修改 `3a2992b` |
| M | `packages/core/src/server/developerTicket.ts` | 最终版本不同，见后续修改；最终修改 `c2acebc` |
| M | `packages/core/src/test-api.ts` | 与本次提交逐字节一致；最终修改 `0cf0775` |
| M | `packages/playwright/src/miniProgram.ts` | 与本次提交逐字节一致；最终修改 `0cf0775` |
| M | `pnpm-lock.yaml` | 最终版本不同，见后续修改；最终修改 `f6e7679` |

<a id="commit-69364c2"></a>

## 173. chore: pnpm-workspace.yaml 放行 esbuild 的安装脚本，pnpm 11 起安装不再失败 (#61)

Commit：`69364c2a5338e324d8a3e4805d8d2c9b8e748345`；父提交：`0cf0775`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `pnpm-workspace.yaml` | 与本次提交逐字节一致；最终修改 `69364c2` |

<a id="commit-f89bf3a"></a>

## 174. feat: 支持 Worker（wx.createWorker） (#59)

Commit：`f89bf3aed0d3899d907c341399f601e2ddb252fa`；父提交：`69364c2`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `CONTRIBUTING.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `PROJECT_DESIGN.md` | 最终版本不同，见后续修改；最终修改 `5045160` |
| M | `README.en.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `docs/faq.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `docs/features.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `docs/vs-miniprogram-automator.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `examples/worker/app.js` | 与本次提交逐字节一致；最终修改 `f89bf3a` |
| A | `examples/worker/app.json` | 与本次提交逐字节一致；最终修改 `f89bf3a` |
| A | `examples/worker/app.wxss` | 与本次提交逐字节一致；最终修改 `f89bf3a` |
| A | `examples/worker/pages/index/index.js` | 与本次提交逐字节一致；最终修改 `f89bf3a` |
| A | `examples/worker/pages/index/index.json` | 与本次提交逐字节一致；最终修改 `f89bf3a` |
| A | `examples/worker/pages/index/index.wxml` | 与本次提交逐字节一致；最终修改 `f89bf3a` |
| A | `examples/worker/project.config.json` | 与本次提交逐字节一致；最终修改 `f89bf3a` |
| A | `examples/worker/workers/index.js` | 与本次提交逐字节一致；最终修改 `f89bf3a` |
| A | `examples/worker/workers/utils/math.js` | 与本次提交逐字节一致；最终修改 `f89bf3a` |
| M | `packages/core/src/project/AppBuilder.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/project/MiniProgram.ts` | 最终版本不同，见后续修改；最终修改 `3a2992b` |
| M | `packages/core/src/runtime/frame.ts` | 最终版本不同，见后续修改；最终修改 `c398e73` |
| M | `packages/core/src/runtime/host/Host.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/runtime/host/api/subpackages.ts` | 与本次提交逐字节一致；最终修改 `f89bf3a` |
| M | `packages/core/src/runtime/types.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `packages/core/src/runtime/worker.ts` | 与本次提交逐字节一致；最终修改 `f89bf3a` |
| A | `packages/core/src/runtime/workers.ts` | 最终版本不同，见后续修改；最终修改 `c398e73` |
| M | `packages/core/src/server/DevServer.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/server/html.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/tsup.config.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/extractor/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `pnpm-lock.yaml` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| A | `tests/e2e/worker.test.ts` | 与本次提交逐字节一致；最终修改 `f89bf3a` |
| M | `tests/integration/devserver.test.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `tests/unit/builder.test.ts` | 最终版本不同，见后续修改；最终修改 `3a2992b` |
| M | `tests/unit/subpackages.test.ts` | 与本次提交逐字节一致；最终修改 `f89bf3a` |

<a id="commit-94c4a7d"></a>

## 175. chore: release 0.6.0 (#63)

Commit：`94c4a7dd8be186b59f5a28bd7c39f2ce8f8b4845`；父提交：`f89bf3a`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `.release-please-manifest.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `CHANGELOG.md` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `package.json` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `packages/cli/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/compiler/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/core/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/extractor/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/playwright/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |

<a id="commit-8caced3"></a>

## 176. feat: --real-login 时真实调用服务市场 wx.serviceMarket (#60)

Commit：`8caced388545bc00c00ac84e066b2bdd815a0a26`；父提交：`94c4a7d`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `docs/cli.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `docs/features.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `docs/real-login.md` | 最终版本不同，见后续修改；最终修改 `c2acebc` |
| M | `examples/showcase/README.md` | 最终版本不同，见后续修改；最终修改 `3a2992b` |
| M | `examples/showcase/pages/device/device.js` | 与本次提交逐字节一致；最终修改 `8caced3` |
| M | `examples/showcase/pages/device/device.wxml` | 与本次提交逐字节一致；最终修改 `8caced3` |
| M | `examples/showcase/pages/lab/lab.js` | 最终版本不同，见后续修改；最终修改 `c2acebc` |
| M | `examples/showcase/project.config.json` | 最终版本不同，见后续修改；最终修改 `3a2992b` |
| M | `packages/core/src/runtime/host/api/misc.ts` | 最终版本不同，见后续修改；最终修改 `c2acebc` |
| M | `packages/core/src/server/DevServer.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/server/realLogin.ts` | 与本次提交逐字节一致；最终修改 `f6e7679` |
| A | `tests/e2e/serviceMarket.test.ts` | 最终版本不同，见后续修改；最终修改 `c2acebc` |
| M | `tests/integration/realLogin.test.ts` | 与本次提交逐字节一致；最终修改 `f6e7679` |
| M | `tests/unit/apis.test.ts` | 最终版本不同，见后续修改；最终修改 `be01f8e` |

<a id="commit-c2acebc"></a>

## 177. feat: 支持插件页面（plugin://），--real-login 改名为 --devtools-login (#62)

Commit：`c2acebc9f58893100a9188f58f22ca0c17855bc9`；父提交：`8caced3`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `PROJECT_DESIGN.md` | 最终版本不同，见后续修改；最终修改 `5045160` |
| M | `README.en.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `README.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `docs/.vitepress/config.mts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `docs/ci.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `docs/cli.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `docs/devtools-login.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `docs/faq.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `docs/features.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `docs/real-login.md` | 与本次提交逐字节一致；最终修改 `c2acebc` |
| M | `docs/setup.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `docs/testing.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `docs/vs-miniprogram-automator.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `examples/showcase/README.md` | 最终版本不同，见后续修改；最终修改 `3a2992b` |
| M | `examples/showcase/app.json` | 与本次提交逐字节一致；最终修改 `c2acebc` |
| M | `examples/showcase/pages/lab/lab.js` | 与本次提交逐字节一致；最终修改 `c2acebc` |
| A | `examples/showcase/pages/plugin/plugin.js` | 与本次提交逐字节一致；最终修改 `c2acebc` |
| A | `examples/showcase/pages/plugin/plugin.json` | 与本次提交逐字节一致；最终修改 `c2acebc` |
| A | `examples/showcase/pages/plugin/plugin.wxml` | 与本次提交逐字节一致；最终修改 `c2acebc` |
| A | `examples/showcase/pages/plugin/plugin.wxss` | 与本次提交逐字节一致；最终修改 `c2acebc` |
| M | `packages/cli/bin/wxa-runner.js` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/runtime/host/Host.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/runtime/host/api/misc.ts` | 与本次提交逐字节一致；最终修改 `c2acebc` |
| M | `packages/core/src/runtime/host/api/network.ts` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `packages/core/src/runtime/host/ui/PhoneShell.ts` | 最终版本不同，见后续修改；最终修改 `80845da` |
| M | `packages/core/src/runtime/types.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/server/DevServer.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/server/developerTicket.ts` | 与本次提交逐字节一致；最终修改 `c2acebc` |
| A | `packages/core/src/server/devtoolsLogin.ts` | 与本次提交逐字节一致；最终修改 `c2acebc` |
| M | `packages/core/src/server/html.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `packages/core/src/server/plugins.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| D | `packages/core/src/server/realLogin.ts` | 本次删除，最终已恢复；最终修改 `f6e7679` |
| A | `packages/core/src/server/wechatDev.ts` | 与本次提交逐字节一致；最终修改 `c2acebc` |
| A | `tests/e2e/devtoolsLogin.test.ts` | 与本次提交逐字节一致；最终修改 `c2acebc` |
| A | `tests/e2e/plugin.test.ts` | 与本次提交逐字节一致；最终修改 `c2acebc` |
| D | `tests/e2e/realLogin.test.ts` | 本次删除，最终已恢复；最终修改 `f6e7679` |
| M | `tests/e2e/runner.ts` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `tests/e2e/serviceMarket.test.ts` | 与本次提交逐字节一致；最终修改 `c2acebc` |
| A | `tests/fakePlugin.ts` | 与本次提交逐字节一致；最终修改 `c2acebc` |
| M | `tests/helpers.ts` | 与本次提交逐字节一致；最终修改 `c2acebc` |
| M | `tests/integration/developerTicket.test.ts` | 与本次提交逐字节一致；最终修改 `c2acebc` |
| A | `tests/integration/devtoolsLogin.test.ts` | 与本次提交逐字节一致；最终修改 `c2acebc` |
| A | `tests/integration/plugins.test.ts` | 与本次提交逐字节一致；最终修改 `c2acebc` |
| D | `tests/integration/realLogin.test.ts` | 本次删除，最终已恢复；最终修改 `f6e7679` |
| M | `tests/unit/apis.test.ts` | 最终版本不同，见后续修改；最终修改 `be01f8e` |

<a id="commit-8f6018c"></a>

## 178. chore: release 0.7.0 (#64)

Commit：`8f6018c62eabcf60c1a2a8ed3c719ec754f03260`；父提交：`c2acebc`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `.release-please-manifest.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `CHANGELOG.md` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `package.json` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `packages/cli/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/compiler/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/core/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/extractor/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/playwright/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |

<a id="commit-e189f98"></a>

## 179. feat: 报错转发到终端，默认端口被占用时自动换端口，--host 开放局域网访问 (#65)

Commit：`e189f98478a3acd5f5424cb03448c54172da6f8d`；父提交：`8f6018c`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `docs/cli.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/cli/bin/wxa-runner.js` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/cli/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/core/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/core/src/index.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `packages/core/src/runtime/consoleHook.ts` | 与本次提交逐字节一致；最终修改 `e189f98` |
| M | `packages/core/src/runtime/frame.ts` | 最终版本不同，见后续修改；最终修改 `c398e73` |
| A | `packages/core/src/runtime/host/ConsoleForwarder.ts` | 最终版本不同，见后续修改；最终修改 `f43c003` |
| M | `packages/core/src/runtime/host/Host.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/runtime/host/index.ts` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `packages/core/src/runtime/types.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/server/DevServer.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `packages/core/src/server/forwardConsole.ts` | 与本次提交逐字节一致；最终修改 `e189f98` |
| M | `pnpm-lock.yaml` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| A | `tests/e2e/forwardConsole.test.ts` | 最终版本不同，见后续修改；最终修改 `f43c003` |
| M | `tests/e2e/runner.ts` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| A | `tests/integration/cli.test.ts` | 最终版本不同，见后续修改；最终修改 `5045160` |
| M | `tests/integration/devserver.test.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `tests/unit/consoleForwarder.test.ts` | 最终版本不同，见后续修改；最终修改 `f43c003` |

<a id="commit-45edad9"></a>

## 180. fix: 在低于 18 的 Node.js 上运行命令行时直接退出，说明要求的版本和怎么切换 (#66)

Commit：`45edad9d988a878e5c3e80c4947720400178ac63`；父提交：`e189f98`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `packages/cli/bin/wxa-runner.js` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `tests/unit/cliNodeVersion.test.ts` | 与本次提交逐字节一致；最终修改 `45edad9` |

<a id="commit-2e0d794"></a>

## 181. fix: 流式转发 wx.request 分块并传播请求取消 (#69)

Commit：`2e0d79417a6ee29f3fd81a7a0c402ac6635f5d09`；父提交：`45edad9`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `packages/core/src/runtime/host/api/network.ts` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `packages/core/src/server/proxy.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `tests/e2e/requestStreaming.test.ts` | 与本次提交逐字节一致；最终修改 `2e0d794` |

<a id="commit-01d584f"></a>

## 182. feat: Network 面板里显示请求的原地址，被拦截的请求也能看到 (#72)

Commit：`01d584f3790595f71c9bb3932d6370d9402379fc`；父提交：`2e0d794`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `PROJECT_DESIGN.md` | 最终版本不同，见后续修改；最终修改 `5045160` |
| M | `docs/getting-started.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/runtime/frame.ts` | 最终版本不同，见后续修改；最终修改 `c398e73` |
| M | `packages/core/src/runtime/host/Host.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `packages/core/src/runtime/host/api/mockMirror.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/runtime/host/api/network.ts` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `packages/core/src/runtime/host/api/routes.ts` | 最终版本不同，见后续修改；最终修改 `80845da` |
| A | `packages/core/src/runtime/networkPanel.ts` | 与本次提交逐字节一致；最终修改 `01d584f` |
| A | `packages/core/src/runtime/sw.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/server/DevServer.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/server/proxy.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/tsup.config.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `tests/e2e/networkPanel.test.ts` | 与本次提交逐字节一致；最终修改 `01d584f` |
| M | `tests/integration/devserver.test.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `tests/integration/proxy.test.ts` | 最终版本不同，见后续修改；最终修改 `80845da` |
| M | `tests/unit/apis.test.ts` | 最终版本不同，见后续修改；最终修改 `be01f8e` |
| A | `tests/unit/mockMirror.test.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `tests/unit/networkPanel.test.ts` | 与本次提交逐字节一致；最终修改 `01d584f` |

<a id="commit-c398e73"></a>

## 183. fix: 下载文件支持二进制读取和用户目录复制 (#71)

Commit：`c398e73bef1d383137fb5938a6f1dc515f8e5b1b`；父提交：`01d584f`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `PROJECT_DESIGN.md` | 最终版本不同，见后续修改；最终修改 `5045160` |
| M | `docs/testing.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `packages/core/src/runtime/fileSession.ts` | 与本次提交逐字节一致；最终修改 `c398e73` |
| M | `packages/core/src/runtime/frame.ts` | 与本次提交逐字节一致；最终修改 `c398e73` |
| M | `packages/core/src/runtime/host/Host.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/runtime/host/api/fs.ts` | 与本次提交逐字节一致；最终修改 `c398e73` |
| M | `packages/core/src/runtime/host/api/network.ts` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `packages/core/src/runtime/host/api/savedFiles.ts` | 与本次提交逐字节一致；最终修改 `c398e73` |
| M | `packages/core/src/runtime/host/api/tempFiles.ts` | 与本次提交逐字节一致；最终修改 `c398e73` |
| M | `packages/core/src/runtime/workers.ts` | 与本次提交逐字节一致；最终修改 `c398e73` |
| M | `packages/core/src/server/DevServer.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `packages/core/src/server/FileStore.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/server/html.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `tests/e2e/downloadedFiles.test.ts` | 与本次提交逐字节一致；最终修改 `c398e73` |
| M | `tests/integration/devserver.test.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `tests/unit/apis.test.ts` | 最终版本不同，见后续修改；最终修改 `be01f8e` |
| M | `tests/unit/runtime.test.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |

<a id="commit-e0918bd"></a>

## 184. chore: release 0.8.0 (#67)

Commit：`e0918bd152dff127b7b3e30f334554943e64847d`；父提交：`c398e73`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `.release-please-manifest.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `CHANGELOG.md` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `package.json` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `packages/cli/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/compiler/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/core/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/extractor/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/playwright/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |

<a id="commit-e781937"></a>

## 185. fix: 组件引用在编译时解析成组件路径，按包名引用的 npm 组件和省略 /index 的目录组件能渲染 (#74)

Commit：`e7819374bcd9ffe6d3b4e1af2f1319ccdc3efd8e`；父提交：`e0918bd`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `packages/core/src/project/MiniProgram.ts` | 最终版本不同，见后续修改；最终修改 `3a2992b` |
| A | `tests/e2e/componentRefs.test.ts` | 与本次提交逐字节一致；最终修改 `e781937` |
| M | `tests/unit/project.test.ts` | 与本次提交逐字节一致；最终修改 `e781937` |

<a id="commit-be01f8e"></a>

## 186. fix: 实现 wx.hideTabBar / showTabBar 和 tabBar 徽标、红点、样式、文字的修改 (#76)

Commit：`be01f8eda0c37ba16c8374dd7dbe9b9e44e8743f`；父提交：`e781937`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `packages/core/src/runtime/host/Host.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/runtime/host/api/ui.ts` | 与本次提交逐字节一致；最终修改 `be01f8e` |
| M | `packages/core/src/runtime/host/ui/PhoneShell.ts` | 最终版本不同，见后续修改；最终修改 `80845da` |
| M | `packages/core/src/runtime/host/ui/styles.ts` | 与本次提交逐字节一致；最终修改 `be01f8e` |
| M | `tests/e2e/showcase.test.ts` | 最终版本不同，见后续修改；最终修改 `3a2992b` |
| M | `tests/unit/apis.test.ts` | 与本次提交逐字节一致；最终修改 `be01f8e` |

<a id="commit-c4f1ee7"></a>

## 187. chore: release 0.8.1 (#77)

Commit：`c4f1ee73ca044b101eb87ae467d55fadd555a681`；父提交：`be01f8e`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `.release-please-manifest.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `CHANGELOG.md` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `package.json` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `packages/cli/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/compiler/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/core/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/extractor/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/playwright/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |

<a id="commit-57af9dd"></a>

## 188. chore: 内置基础库改为从 npm 安装 (#80)

Commit：`57af9ddd342baea0f3aa354d299b76c14a4c6c96`；父提交：`c4f1ee7`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `PROJECT_DESIGN.md` | 最终版本不同，见后续修改；最终修改 `5045160` |
| M | `README.en.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `docs/ci.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `docs/faq.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `docs/getting-started.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/cli/README.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/extractor/README.md` | 与本次提交逐字节一致；最终修改 `57af9dd` |
| M | `packages/extractor/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `pnpm-lock.yaml` | 最终版本不同，见后续修改；最终修改 `f6e7679` |

<a id="commit-52a8a87"></a>

## 189. chore: release 0.8.2 (#81)

Commit：`52a8a87af42bb56b9ed90ba2596bb251975d853a`；父提交：`57af9dd`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `.release-please-manifest.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `CHANGELOG.md` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `package.json` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `packages/cli/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/compiler/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/core/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/extractor/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/playwright/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |

<a id="commit-5045160"></a>

## 190. feat: 开发服务器扩展（extensions / --extension），开放 webviewScripts、middlewares、wxmlTransform 扩展点 (#78)

Commit：`5045160ab857037899f49da97515a28a91fa6d92`；父提交：`52a8a87`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `PROJECT_DESIGN.md` | 与本次提交逐字节一致；最终修改 `5045160` |
| M | `docs/cli.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/cli/bin/wxa-runner.js` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/index.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/project/AppBuilder.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `packages/core/src/project/WxmlMirror.ts` | 与本次提交逐字节一致；最终修改 `5045160` |
| M | `packages/core/src/server/DevServer.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `packages/core/src/server/extensions.ts` | 与本次提交逐字节一致；最终修改 `5045160` |
| M | `packages/core/src/server/html.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| A | `tests/e2e/devTools.test.ts` | 与本次提交逐字节一致；最终修改 `5045160` |
| M | `tests/e2e/runner.ts` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `tests/integration/cli.test.ts` | 与本次提交逐字节一致；最终修改 `5045160` |
| A | `tests/integration/devServerExtensions.test.ts` | 与本次提交逐字节一致；最终修改 `5045160` |

<a id="commit-1c001a2"></a>

## 191. fix: 别的进程监听所有地址时，监听 localhost 也换用空闲端口 (#82)

Commit：`1c001a234c317c9ad5302c11afe51c1197ba7209`；父提交：`5045160`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `packages/core/src/server/DevServer.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `tests/integration/devserver.test.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |

<a id="commit-b33b8a6"></a>

## 192. chore: release 0.9.0 (#83)

Commit：`b33b8a65d3091c583ce90006c3b3ed3b0a761079`；父提交：`1c001a2`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `.release-please-manifest.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `CHANGELOG.md` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `package.json` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `packages/cli/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/compiler/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/core/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/extractor/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/playwright/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |

<a id="commit-80845da"></a>

## 193. refactor: 按复杂度、重复度、变异测试补测试并拆分高复杂度函数 (#86)

Commit：`80845da8aeb345ba61e18cd5c885e172f322585f`；父提交：`b33b8a6`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `packages/core/src/runtime/context.ts` | 与本次提交逐字节一致；最终修改 `80845da` |
| M | `packages/core/src/runtime/host/api/routes.ts` | 与本次提交逐字节一致；最终修改 `80845da` |
| M | `packages/core/src/runtime/host/hmr.ts` | 与本次提交逐字节一致；最终修改 `80845da` |
| M | `packages/core/src/runtime/host/ui/PhoneShell.ts` | 与本次提交逐字节一致；最终修改 `80845da` |
| A | `packages/core/src/runtime/host/ui/tabBarView.ts` | 与本次提交逐字节一致；最终修改 `80845da` |
| M | `packages/core/src/server/FileStore.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/server/proxy.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `tests/integration/proxy.test.ts` | 与本次提交逐字节一致；最终修改 `80845da` |
| M | `tests/unit/hmr.test.ts` | 最终版本不同，见后续修改；最终修改 `3a2992b` |
| M | `tests/unit/runtime.test.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `tests/unit/setup.test.ts` | 与本次提交逐字节一致；最终修改 `80845da` |
| A | `tests/unit/tabBarView.test.ts` | 与本次提交逐字节一致；最终修改 `80845da` |
| A | `tests/unit/weixinJSContext.test.ts` | 与本次提交逐字节一致；最终修改 `80845da` |
| M | `vitest.config.ts` | 与本次提交逐字节一致；最终修改 `80845da` |

<a id="commit-3a2992b"></a>

## 194. feat: 支持开发者工具的 less / sass 编译插件（useCompilerPlugins） (#87)

Commit：`3a2992b48d2657f798d3675ce2a6d1d48d8d9218`；父提交：`80845da`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `README.en.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `docs/features.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `docs/hot-reload.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `examples/showcase/README.md` | 与本次提交逐字节一致；最终修改 `3a2992b` |
| A | `examples/showcase/app.less` | 与本次提交逐字节一致；最终修改 `3a2992b` |
| D | `examples/showcase/app.wxss` | 本次删除，最终已恢复；最终修改 `f6e7679` |
| A | `examples/showcase/pages/mine/mine.less` | 与本次提交逐字节一致；最终修改 `3a2992b` |
| M | `examples/showcase/pages/mine/mine.wxml` | 与本次提交逐字节一致；最终修改 `3a2992b` |
| M | `examples/showcase/project.config.json` | 与本次提交逐字节一致；最终修改 `3a2992b` |
| A | `examples/showcase/styles/mixins.less` | 与本次提交逐字节一致；最终修改 `3a2992b` |
| M | `packages/core/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/core/src/project/AppBuilder.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/project/MiniProgram.ts` | 与本次提交逐字节一致；最终修改 `3a2992b` |
| A | `packages/core/src/project/StyleMirror.ts` | 与本次提交逐字节一致；最终修改 `3a2992b` |
| M | `packages/core/src/server/DevServer.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/server/hmr.ts` | 与本次提交逐字节一致；最终修改 `3a2992b` |
| M | `packages/core/src/server/watcher.ts` | 与本次提交逐字节一致；最终修改 `3a2992b` |
| M | `packages/core/tsup.config.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `pnpm-lock.yaml` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `tests/e2e/showcase.test.ts` | 与本次提交逐字节一致；最终修改 `3a2992b` |
| M | `tests/integration/devserver.test.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `tests/unit/builder.test.ts` | 与本次提交逐字节一致；最终修改 `3a2992b` |
| M | `tests/unit/hmr.test.ts` | 与本次提交逐字节一致；最终修改 `3a2992b` |
| A | `tests/unit/styleMirror.test.ts` | 与本次提交逐字节一致；最终修改 `3a2992b` |

<a id="commit-cd3d649"></a>

## 195. chore: release 0.10.0 (#88)

Commit：`cd3d649ad8d8bc4a0ee73f62c3ea04a2e36eb633`；父提交：`3a2992b`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `.release-please-manifest.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `CHANGELOG.md` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `package.json` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `packages/cli/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/compiler/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/core/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/extractor/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/playwright/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |

<a id="commit-f43c003"></a>

## 196. fix: 逻辑层在首页创建前报错时，提示 getCurrentPages() 是空数组 (#90)

Commit：`f43c0039e96d4a6a84c781a27b1c30d6062ef11a`；父提交：`cd3d649`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `docs/cli.md` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `packages/core/src/runtime/host/ConsoleForwarder.ts` | 与本次提交逐字节一致；最终修改 `f43c003` |
| M | `packages/core/src/runtime/host/Host.ts` | 最终版本不同，见后续修改；最终修改 `9a09d3c` |
| M | `tests/e2e/forwardConsole.test.ts` | 与本次提交逐字节一致；最终修改 `f43c003` |
| M | `tests/unit/consoleForwarder.test.ts` | 与本次提交逐字节一致；最终修改 `f43c003` |

<a id="commit-bc5f554"></a>

## 197. chore: release 0.10.1 (#91)

Commit：`bc5f554380781471bfd372004748118f7382b87f`；父提交：`f43c003`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `.release-please-manifest.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `CHANGELOG.md` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `package.json` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `packages/cli/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/compiler/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/core/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/extractor/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/playwright/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |

<a id="commit-9a09d3c"></a>

## 198. feat: 新增 wxapack 查看器包，core 开放不依赖 Node 的 /web 入口 (#89)

Commit：`9a09d3ca8411527ab57741c575540089af08b3f4`；父提交：`bc5f554`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `CONTRIBUTING.md` | 与本次提交逐字节一致；最终修改 `9a09d3c` |
| M | `README.en.md` | 与本次提交逐字节一致；最终修改 `9a09d3c` |
| M | `README.md` | 与本次提交逐字节一致；最终修改 `9a09d3c` |
| M | `docs/.vitepress/config.mts` | 与本次提交逐字节一致；最终修改 `9a09d3c` |
| M | `docs/ci.md` | 与本次提交逐字节一致；最终修改 `9a09d3c` |
| M | `docs/cli.md` | 与本次提交逐字节一致；最终修改 `9a09d3c` |
| M | `docs/devtools-login.md` | 与本次提交逐字节一致；最终修改 `9a09d3c` |
| M | `docs/faq.md` | 与本次提交逐字节一致；最终修改 `9a09d3c` |
| M | `docs/features.md` | 与本次提交逐字节一致；最终修改 `9a09d3c` |
| M | `docs/getting-started.md` | 与本次提交逐字节一致；最终修改 `9a09d3c` |
| M | `docs/hot-reload.md` | 与本次提交逐字节一致；最终修改 `9a09d3c` |
| M | `docs/index.md` | 与本次提交逐字节一致；最终修改 `9a09d3c` |
| A | `docs/public/viewer-demo.png` | 与本次提交逐字节一致；最终修改 `9a09d3c` |
| M | `docs/setup.md` | 与本次提交逐字节一致；最终修改 `9a09d3c` |
| M | `docs/test-api.md` | 与本次提交逐字节一致；最终修改 `9a09d3c` |
| M | `docs/testing.md` | 与本次提交逐字节一致；最终修改 `9a09d3c` |
| M | `docs/uni-app.md` | 与本次提交逐字节一致；最终修改 `9a09d3c` |
| A | `docs/viewer.md` | 与本次提交逐字节一致；最终修改 `9a09d3c` |
| M | `docs/vs-miniprogram-automator.md` | 与本次提交逐字节一致；最终修改 `9a09d3c` |
| M | `packages/cli/README.md` | 与本次提交逐字节一致；最终修改 `9a09d3c` |
| M | `packages/cli/bin/wxa-runner.js` | 与本次提交逐字节一致；最终修改 `9a09d3c` |
| M | `packages/cli/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/core/package.json` | 最终版本不同，见后续修改；最终修改 `a386c47` |
| M | `packages/core/src/index.ts` | 与本次提交逐字节一致；最终修改 `9a09d3c` |
| M | `packages/core/src/project/AppBuilder.ts` | 与本次提交逐字节一致；最终修改 `9a09d3c` |
| A | `packages/core/src/project/toJs.ts` | 与本次提交逐字节一致；最终修改 `9a09d3c` |
| M | `packages/core/src/runtime/host/Host.ts` | 与本次提交逐字节一致；最终修改 `9a09d3c` |
| M | `packages/core/src/runtime/host/api/mockMirror.ts` | 与本次提交逐字节一致；最终修改 `9a09d3c` |
| M | `packages/core/src/runtime/host/index.ts` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| A | `packages/core/src/runtime/mockResponse.ts` | 与本次提交逐字节一致；最终修改 `9a09d3c` |
| A | `packages/core/src/runtime/setupModule.ts` | 与本次提交逐字节一致；最终修改 `9a09d3c` |
| M | `packages/core/src/runtime/sw.ts` | 与本次提交逐字节一致；最终修改 `9a09d3c` |
| M | `packages/core/src/runtime/types.ts` | 与本次提交逐字节一致；最终修改 `9a09d3c` |
| M | `packages/core/src/server/DevServer.ts` | 与本次提交逐字节一致；最终修改 `9a09d3c` |
| M | `packages/core/src/server/FileStore.ts` | 与本次提交逐字节一致；最终修改 `9a09d3c` |
| A | `packages/core/src/server/appRoutes.ts` | 与本次提交逐字节一致；最终修改 `9a09d3c` |
| M | `packages/core/src/server/html.ts` | 与本次提交逐字节一致；最终修改 `9a09d3c` |
| A | `packages/core/src/server/pluginCode.ts` | 与本次提交逐字节一致；最终修改 `9a09d3c` |
| M | `packages/core/src/server/plugins.ts` | 与本次提交逐字节一致；最终修改 `9a09d3c` |
| M | `packages/core/src/server/proxy.ts` | 与本次提交逐字节一致；最终修改 `9a09d3c` |
| A | `packages/core/src/server/proxyFetch.ts` | 与本次提交逐字节一致；最终修改 `9a09d3c` |
| M | `packages/core/src/server/setup.ts` | 与本次提交逐字节一致；最终修改 `9a09d3c` |
| A | `packages/core/src/web.ts` | 与本次提交逐字节一致；最终修改 `9a09d3c` |
| M | `packages/core/tsup.config.ts` | 与本次提交逐字节一致；最终修改 `9a09d3c` |
| A | `packages/viewer/README.md` | 与本次提交逐字节一致；最终修改 `9a09d3c` |
| A | `packages/viewer/package.json` | 与本次提交逐字节一致；最终修改 `9a09d3c` |
| A | `packages/viewer/src/index.ts` | 与本次提交逐字节一致；最终修改 `9a09d3c` |
| A | `packages/viewer/src/pack/createPack.ts` | 与本次提交逐字节一致；最终修改 `9a09d3c` |
| A | `packages/viewer/src/pack/format.ts` | 与本次提交逐字节一致；最终修改 `9a09d3c` |
| A | `packages/viewer/src/page/assets.d.ts` | 与本次提交逐字节一致；最终修改 `9a09d3c` |
| A | `packages/viewer/src/page/assets/icon.png` | 与本次提交逐字节一致；最终修改 `9a09d3c` |
| A | `packages/viewer/src/page/assets/logo.png` | 与本次提交逐字节一致；最终修改 `9a09d3c` |
| A | `packages/viewer/src/page/compileSetup.ts` | 与本次提交逐字节一致；最终修改 `9a09d3c` |
| A | `packages/viewer/src/page/dom.ts` | 与本次提交逐字节一致；最终修改 `9a09d3c` |
| A | `packages/viewer/src/page/index.ts` | 与本次提交逐字节一致；最终修改 `9a09d3c` |
| A | `packages/viewer/src/page/projects.ts` | 与本次提交逐字节一致；最终修改 `9a09d3c` |
| A | `packages/viewer/src/page/styles.ts` | 与本次提交逐字节一致；最终修改 `9a09d3c` |
| A | `packages/viewer/src/proxy.ts` | 与本次提交逐字节一致；最终修改 `9a09d3c` |
| A | `packages/viewer/src/server/ViewerServer.ts` | 与本次提交逐字节一致；最终修改 `9a09d3c` |
| A | `packages/viewer/src/server/viewerSite.ts` | 与本次提交逐字节一致；最终修改 `9a09d3c` |
| A | `packages/viewer/src/store.ts` | 与本次提交逐字节一致；最终修改 `9a09d3c` |
| A | `packages/viewer/src/sw/index.ts` | 与本次提交逐字节一致；最终修改 `9a09d3c` |
| A | `packages/viewer/src/sw/packRoutes.ts` | 与本次提交逐字节一致；最终修改 `9a09d3c` |
| A | `packages/viewer/tsup.config.ts` | 与本次提交逐字节一致；最终修改 `9a09d3c` |
| M | `pnpm-lock.yaml` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `scripts/release.mjs` | 与本次提交逐字节一致；最终修改 `9a09d3c` |
| A | `tests/e2e/viewer.test.ts` | 与本次提交逐字节一致；最终修改 `9a09d3c` |
| M | `tests/integration/devserver.test.ts` | 与本次提交逐字节一致；最终修改 `9a09d3c` |
| A | `tests/integration/viewerCli.test.ts` | 与本次提交逐字节一致；最终修改 `9a09d3c` |
| A | `tests/integration/viewerServer.test.ts` | 与本次提交逐字节一致；最终修改 `9a09d3c` |
| A | `tests/unit/fileStore.test.ts` | 与本次提交逐字节一致；最终修改 `9a09d3c` |
| M | `tests/unit/mockMirror.test.ts` | 与本次提交逐字节一致；最终修改 `9a09d3c` |
| A | `tests/unit/proxyFetch.test.ts` | 与本次提交逐字节一致；最终修改 `9a09d3c` |
| M | `tests/unit/runtime.test.ts` | 与本次提交逐字节一致；最终修改 `9a09d3c` |
| A | `tests/unit/viewer/boundary.test.ts` | 与本次提交逐字节一致；最终修改 `9a09d3c` |
| A | `tests/unit/viewer/pack.test.ts` | 与本次提交逐字节一致；最终修改 `9a09d3c` |
| A | `tests/unit/viewer/packRoutes.test.ts` | 与本次提交逐字节一致；最终修改 `9a09d3c` |
| A | `tests/unit/viewer/page.test.ts` | 与本次提交逐字节一致；最终修改 `9a09d3c` |
| A | `tests/unit/viewer/proxy.test.ts` | 与本次提交逐字节一致；最终修改 `9a09d3c` |

<a id="commit-a386c47"></a>

## 199. chore: release 0.11.0 (#93)

Commit：`a386c4742c7e1e346ba991bdc3406269fb6ac68a`；父提交：`9a09d3c`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| M | `.release-please-manifest.json` | 与本次提交逐字节一致；最终修改 `a386c47` |
| M | `CHANGELOG.md` | 与本次提交逐字节一致；最终修改 `a386c47` |
| M | `package.json` | 最终版本不同，见后续修改；最终修改 `f6e7679` |
| M | `packages/cli/package.json` | 与本次提交逐字节一致；最终修改 `a386c47` |
| M | `packages/compiler/package.json` | 与本次提交逐字节一致；最终修改 `a386c47` |
| M | `packages/core/package.json` | 与本次提交逐字节一致；最终修改 `a386c47` |
| M | `packages/extractor/package.json` | 与本次提交逐字节一致；最终修改 `a386c47` |
| M | `packages/playwright/package.json` | 与本次提交逐字节一致；最终修改 `a386c47` |

<a id="commit-f6e7679"></a>

## 200. fix: 恢复历史删除文件并保存 0.11 本地调试环境

Commit：`f6e767929e3f297d37c83925ee2849572d0746e9`；父提交：`a386c47`。

| 操作 | 文件 | 当前内容去向 |
| --- | --- | --- |
| A | `COMMIT_AUDIT.md` | 与本次提交逐字节一致；最终修改 `f6e7679` |
| A | `RESTORED_FILES.json` | 与本次提交逐字节一致；最终修改 `f6e7679` |
| A | `RUNNING.md` | 与本次提交逐字节一致；最终修改 `f6e7679` |
| A | `docs/CAPABILITY_GAP_ANALYSIS.md` | 与本次提交逐字节一致；最终修改 `f6e7679` |
| A | `docs/REAL_LOGIN_SOLUTION.md` | 与本次提交逐字节一致；最终修改 `f6e7679` |
| A | `docs/WECHAT_AUTH_REVERSE_ENGINEERING_REPORT.md` | 与本次提交逐字节一致；最终修改 `f6e7679` |
| A | `examples/showcase/app.wxss` | 与本次提交逐字节一致；最终修改 `f6e7679` |
| A | `examples/tabbar/app.js` | 与本次提交逐字节一致；最终修改 `f6e7679` |
| A | `examples/tabbar/app.json` | 与本次提交逐字节一致；最终修改 `f6e7679` |
| A | `examples/tabbar/app.wxss` | 与本次提交逐字节一致；最终修改 `f6e7679` |
| A | `examples/tabbar/manifest.json` | 与本次提交逐字节一致；最终修改 `f6e7679` |
| A | `examples/tabbar/pages/index/index.js` | 与本次提交逐字节一致；最终修改 `f6e7679` |
| A | `examples/tabbar/pages/index/index.json` | 与本次提交逐字节一致；最终修改 `f6e7679` |
| A | `examples/tabbar/pages/index/index.wxml` | 与本次提交逐字节一致；最终修改 `f6e7679` |
| A | `examples/tabbar/pages/index/index.wxss` | 与本次提交逐字节一致；最终修改 `f6e7679` |
| A | `examples/tabbar/pages/test/test.js` | 与本次提交逐字节一致；最终修改 `f6e7679` |
| A | `examples/tabbar/pages/test/test.json` | 与本次提交逐字节一致；最终修改 `f6e7679` |
| A | `examples/tabbar/pages/test/test.wxml` | 与本次提交逐字节一致；最终修改 `f6e7679` |
| A | `examples/tabbar/pages/test/test.wxss` | 与本次提交逐字节一致；最终修改 `f6e7679` |
| A | `examples/tabbar/project.config.json` | 与本次提交逐字节一致；最终修改 `f6e7679` |
| A | `examples/tabbar/project.private.config.json` | 与本次提交逐字节一致；最终修改 `f6e7679` |
| A | `examples/tabbar/sitemap.json` | 与本次提交逐字节一致；最终修改 `f6e7679` |
| M | `package.json` | 与本次提交逐字节一致；最终修改 `f6e7679` |
| M | `packages/core/src/runtime/host/api/network.ts` | 与本次提交逐字节一致；最终修改 `f6e7679` |
| M | `packages/core/src/runtime/host/index.ts` | 与本次提交逐字节一致；最终修改 `f6e7679` |
| A | `packages/core/src/runtime/host/ui/TrafficPanel.ts` | 与本次提交逐字节一致；最终修改 `f6e7679` |
| A | `packages/core/src/server/realLogin.ts` | 与本次提交逐字节一致；最终修改 `f6e7679` |
| M | `pnpm-lock.yaml` | 与本次提交逐字节一致；最终修改 `f6e7679` |
| A | `tests/e2e/realLogin.test.ts` | 与本次提交逐字节一致；最终修改 `f6e7679` |
| M | `tests/e2e/runner.ts` | 与本次提交逐字节一致；最终修改 `f6e7679` |
| A | `tests/integration/realLogin.test.ts` | 与本次提交逐字节一致；最终修改 `f6e7679` |
| A | `vendor/wxa-inspector-0.1.0.tgz` | 与本次提交逐字节一致；最终修改 `f6e7679` |
