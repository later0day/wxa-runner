# 全部 commit 原始文字描述

快照：`6657f4a7b4fcc4baea2f1030b6ada4ee069a389e`；分支：`fix/restore-deleted-v0.11`。
共 202 个提交：原仓库截至 v0.11.0 的 199 个，本地恢复与验证 3 个。
主线 110 个、侧分支 92 个；有正文的提交 130 个。

下文完整保留每个 Git commit message 的标题、正文、合并说明和署名。正文按原文展示，没有因合并提交和侧分支描述重复而去重。
顺序为拓扑顺序从旧到新（父提交在子提交之前）；跨分支时间可能交错。标题和正文属于作者的历史描述，不表示这些功能已全部测试或仍以原实现运行。

按功能整理的总览见 [commit-description-summary.md](commit-description-summary.md)；可检索数据见 [commit-descriptions.json](commit-descriptions.json)。

## 全部提交索引

| 序号 | 提交 | 作者日期 | 历史来源 | 所在链路 | 原始标题 |
| ---: | --- | --- | --- | --- | --- |
| 1 | [`b9b19e3`](#commit-b9b19e3e3e18475a2b8c4bb88e392abef4a08930) | 2026-10-14 | 原仓库 | 主线 | feat: run mini programs in the browser on the official base library |
| 2 | [`607d303`](#commit-607d3032635264fa8f80903e37506e34ba9a95d0) | 2026-10-14 | 原仓库 | 主线 | fix: 广告 API 缺伴生 SDK 子包时不再阻断页面 |
| 3 | [`a345afc`](#commit-a345afc69a5e5ba09ef2317a44319a4196bf1112) | 2026-10-14 | 原仓库 | 主线 | feat: 默认模拟 iPhone X，外壳还原刘海屏质感 |
| 4 | [`23c6f46`](#commit-23c6f463cb35f133dede02f4e399794993a992bb) | 2026-10-14 | 原仓库 | 主线 | feat: Playwright 测试可跨跳转定位当前页，并提供 __wxa_test_api__ 类型声明 |
| 5 | [`60f130d`](#commit-60f130dc6629e530acc6e1d8bba611a62116148b) | 2026-10-14 | 原仓库 | 主线 | test: setup 启动前环境准备的验收场景 |
| 6 | [`a82ec85`](#commit-a82ec85d0bb7e5e0c5439b6601f2fe9e87ccc87d) | 2026-10-14 | 原仓库 | 主线 | feat: setup 在小程序启动前预置存储、覆盖原生 API |
| 7 | [`12ee1a1`](#commit-12ee1a184113f0651f897892b287661a7d749701) | 2026-10-14 | 原仓库 | 主线 | test: 热更新保留页面状态的验收场景 |
| 8 | [`b9eb842`](#commit-b9eb842c088dece94cbba6c8ab093cc1317d7f12) | 2026-10-14 | 原仓库 | 主线 | feat: 页面与组件 WXML、页面 JS 热更新，保留页面状态 |
| 9 | [`192362e`](#commit-192362eed312f459824e4d1734f7f46f77c03bff) | 2026-10-14 | 原仓库 | 主线 | test: uni-app 场景的热更新验收（重写未变文件、Component 页面、组件 JS） |
| 10 | [`f204993`](#commit-f204993713ddf4236e164959c08ca6e077f5c5ac) | 2026-10-14 | 原仓库 | 主线 | test: 构建进行中有新变化时另起构建；渲染层热更新模板不含样式 |
| 11 | [`ef06a41`](#commit-ef06a415fe9ba21ec2e7d658c249cfd78998ecb1) | 2026-10-14 | 原仓库 | 主线 | feat: 热更新支持 uni-app 等 Component 构造的页面，按内容判断改动 |
| 12 | [`e57606f`](#commit-e57606f6f846f6af39df73678086d315dafbb1e7) | 2026-10-14 | 原仓库 | 主线 | fix: 页面样式里的 env(safe-area-inset-*) 按页面窗口取值 |
| 13 | [`cdd3c3b`](#commit-cdd3c3b2c8f2f62081119f133106452a0d3c4831) | 2026-10-14 | 原仓库 | 主线 | test: @import 的共享样式文件参与编译 |
| 14 | [`15f2035`](#commit-15f20356176769c7e7fda86e6c5c384b6ed95589) | 2026-10-14 | 原仓库 | 主线 | fix: 项目里的 wxss 全部交给 wcsc，@import 的共享样式不再报找不到 |
| 15 | [`0ce302b`](#commit-0ce302b44a792d4e4de6d1649309000a4bdecaf9) | 2026-10-14 | 原仓库 | 主线 | test: setup 拦截请求（network.routes）的验收场景 |
| 16 | [`4c3e760`](#commit-4c3e760b4e82c027d79f2971914f9f85cbdf0d16) | 2026-10-14 | 原仓库 | 主线 | feat: setup 支持拦截 wx.request（network.routes） |
| 17 | [`541f71e`](#commit-541f71e37a35ce3093c51b82a03aa8a5f4b44594) | 2026-10-14 | 原仓库 | 主线 | test: 拦截规则模拟网络延迟，延迟中可以 abort |
| 18 | [`bbe28b1`](#commit-bbe28b199dd6d5f809a037c40dc433e481a25107) | 2026-10-14 | 原仓库 | 主线 | feat: 拦截规则支持 delay 模拟网络耗时 |
| 19 | [`ca1c896`](#commit-ca1c896935885966cfa6cd39a43f19737219c2fb) | 2026-10-14 | 原仓库 | 主线 | feat: 模拟器可按窗口缩放手机，页面隐藏滚动条 |
| 20 | [`a7fc30c`](#commit-a7fc30c7583649e866f5648b9851e44d54b7e131) | 2026-10-14 | 原仓库 | 主线 | docs: 说明伴生 SDK 子包占位的设计 |
| 21 | [`c012b85`](#commit-c012b856de3f49831774e5dd9b69bfd0f71143ed) | 2026-10-14 | 原仓库 | 主线 | docs: 真实 wx.login code 获取方案调研 |
| 22 | [`ad60421`](#commit-ad604212a165d31f9843bcbc3bc7e35845d3dd50) | 2026-10-14 | 原仓库 | 主线 | test: 旧版 canvas 绘制、导出图片与拍照的验收场景 |
| 23 | [`e6f4eb9`](#commit-e6f4eb9b327aa5d7391034aba438620361cc674c) | 2026-10-14 | 原仓库 | 主线 | fix: 旧版 canvas 可以绘制：不指定目标的 publish 发给所有页面，内置组件样式在首屏渲染前注入 |
| 24 | [`9ea9de3`](#commit-9ea9de3144ae7cf7ca422590e6b93a9a63881d9f) | 2026-10-14 | 原仓库 | 主线 | feat: canvas 导出与拍照的临时文件存到开发服务器，返回可直接显示的地址 |
| 25 | [`9a2e9c2`](#commit-9a2e9c2dd1dcb045f69c21a09392a3af07acbfc9) | 2026-10-14 | 原仓库 | 主线 | test: picker 选择器（普通、日期、时间、多列、地区）的验收场景 |
| 26 | [`5473f37`](#commit-5473f377b21a8c3fb423eb05e8adbbd913720d65) | 2026-10-14 | 原仓库 | 主线 | feat: picker 选择器由宿主弹出，支持普通、多列、日期、时间和地区 |
| 27 | [`ab20371`](#commit-ab203710f390d733323a012a936820bbb96b1ac2) | 2026-10-14 | 原仓库 | 主线 | test: web-view 显示网页、切换地址、随页面关闭的验收场景 |
| 28 | [`cc83e3a`](#commit-cc83e3a264c8ed6cbeeea7f7e508b3eefe3a3f94) | 2026-10-14 | 原仓库 | 主线 | feat: web-view 在所在页面里嵌入网页，加载完成触发 load |
| 29 | [`f511b74`](#commit-f511b74101a28ff10b47153c00c47889cf5f0746) | 2026-10-14 | 原仓库 | 主线 | docs: 原生组件的支持情况与实现方式 |
| 30 | [`ee55cc4`](#commit-ee55cc476a1e42eb49c14aee3d08cd3b2493cd7e) | 2026-10-14 | 原仓库 | 主线 | test: web-view 换地址的场景由页面自己改 src，不在逻辑层里执行脚本（兼容 2.32.3） |
| 31 | [`10246d8`](#commit-10246d86e3069d0d041586d0e6f9718fc68d2090) | 2026-10-14 | 原仓库 | 主线 | test: web-view 网页内跳转后收到新地址的 load；旧版 canvas 导出图片 |
| 32 | [`4dacf41`](#commit-4dacf41c06e11a4243b7d894dfc1c58c4fea8ffc) | 2026-10-14 | 原仓库 | 主线 | fix: web-view 网页内跳转报告真实地址，不再用旧地址触发 load；不再保留已关闭页面的网页引用 |
| 33 | [`34fb10c`](#commit-34fb10c1f089a94a4aee6e75e73da41c7d732f55) | 2026-10-14 | 原仓库 | 侧分支 | test: 整页刷新后恢复整个页面栈，手动刷新只恢复当前页 |
| 34 | [`074c8f5`](#commit-074c8f5cc56506e64f600dd54f87e7b521dc310e) | 2026-10-14 | 原仓库 | 侧分支 | feat: wxa-runner 触发的整页刷新后恢复整个页面栈 |
| 35 | [`14e8662`](#commit-14e866293c7956830c3c3f76678491bcd7c2fbb0) | 2026-10-14 | 原仓库 | 侧分支 | test: 恢复途中再次刷新不丢页面；启动失败后手动刷新只恢复当前页（CR 意见） |
| 36 | [`5cbf3be`](#commit-5cbf3be1ade23b116d427e148af366112a0383bd) | 2026-10-14 | 原仓库 | 侧分支 | fix: 恢复页面栈途中再次刷新不丢页面，启动失败后手动刷新只恢复当前页（CR 意见） |
| 37 | [`18bf78d`](#commit-18bf78d92a41565e865495493162fe38b7e7d7d1) | 2026-10-14 | 原仓库 | 主线 | Merge branch 'feat/restore-page-stack'：整页刷新后恢复页面栈 |
| 38 | [`c130f63`](#commit-c130f634da99f604698b9eb24ae40a15b1a5e7e8) | 2026-10-14 | 原仓库 | 主线 | fix: e2e 限制为最多 2 个文件并发，避免多个 Chrome 同时运行时卡死导致 beforeAll 超时 |
| 39 | [`ffed828`](#commit-ffed8280397bd85cbda0ab457fcb486a23269249) | 2026-10-15 | 原仓库 | 侧分支 | feat: --real-login 用开发者工具的登录态获取真实的 wx.login code 和手机号 |
| 40 | [`84247d6`](#commit-84247d6635ea8c6532ea860dd1dd8bf76ba52517) | 2026-10-15 | 原仓库 | 侧分支 | test: 没有开发者工具时使用内置基础库和 miniprogram-compiler 编译器的验收用例 |
| 41 | [`2560988`](#commit-256098865253a72a89665e6d44b80169f3d3b3f9) | 2026-10-15 | 原仓库 | 侧分支 | feat: 没有微信开发者工具时（Linux / CI）使用内置基础库和 miniprogram-compiler 的编译器 |
| 42 | [`87c2877`](#commit-87c2877ff6943b807bc252e1346a14cd48deb930) | 2026-10-15 | 原仓库 | 侧分支 | ci: GitHub Actions 在 Linux 上跑全部测试 |
| 43 | [`14f9827`](#commit-14f982753329a2c95e2eaeabf02975844bd158f0) | 2026-10-15 | 原仓库 | 主线 | Merge branch 'feat/real-auth-minimal'：--real-login 真实登录；没有开发者工具时（Linux / CI）也能运行 |
| 44 | [`19ca28b`](#commit-19ca28bd200a8ea77e4d0e97ddea222d00609c83) | 2026-10-15 | 原仓库 | 侧分支 | docs: README 只留帮读者做决定和上手的内容，细节移到 docs/；新增英文 README 和 CONTRIBUTING |
| 45 | [`7c06426`](#commit-7c06426d1b4c01f4607b0068686db7c3f0501f8c) | 2026-10-15 | 原仓库 | 侧分支 | test: showcase 中自己打开的页面先等测试 API 装好再读 ready |
| 46 | [`b265f09`](#commit-b265f0980f583a6660c987437b7dc1c5742f3425) | 2026-10-15 | 原仓库 | 主线 | Merge branch 'docs/readme-funnel'：README 按读者漏斗重写，细节移到 docs/，新增英文 README 和 CONTRIBUTING |
| 47 | [`b34a60b`](#commit-b34a60b3c455b8165bccee1ae96a99218308bc4c) | 2026-10-15 | 原仓库 | 侧分支 | test: 未实现的原生 API 记入 errors() 的验收用例 |
| 48 | [`baed5bc`](#commit-baed5bc2b75fb8df26eeff138e9bbefa8f721850) | 2026-10-15 | 原仓库 | 侧分支 | feat: 未实现的原生 API 记入 errors()，测试不再「假通过」 |
| 49 | [`b62e570`](#commit-b62e570a055e38679cd32dba218b40da50844a67) | 2026-10-15 | 原仓库 | 侧分支 | test: 基础库内部调用的原生接口不记入 errors() 的验收用例 |
| 50 | [`acb0207`](#commit-acb02073d49baf0e99e6a23e4bdf363829fddf0e) | 2026-10-15 | 原仓库 | 侧分支 | fix: errors() 只记业务代码调用的未实现 wx API，不记基础库内部调用的原生接口 |
| 51 | [`2770d0c`](#commit-2770d0cc39d3eacd71fb098dd75506d787769615) | 2026-10-15 | 原仓库 | 主线 | Merge branch 'feat/unimplemented-api-errors'：业务代码调用未实现的 wx API 时记入 errors()，测试不再「假通过」 |
| 52 | [`b8b0389`](#commit-b8b03892e075dc91df504c853585f48a4009d2a6) | 2026-10-15 | 原仓库 | 侧分支 | feat: wxss 改动热替换，不再整页刷新 |
| 53 | [`7389b85`](#commit-7389b859d5a3c77529e931e57dc968bd0d78cd5f) | 2026-10-15 | 原仓库 | 主线 | Merge branch 'feat/wxss-hot-replace'：wxss 改动热替换，不再整页刷新，data 和页面栈保留 |
| 54 | [`a62d04e`](#commit-a62d04ea28d91c459b1bbdede92aa384c06969da) | 2026-10-15 | 原仓库 | 侧分支 | test: 文件监听拆出 DevServer 前的单元测试 |
| 55 | [`21a58c9`](#commit-21a58c94b5f0601e3c4686fce27da4337483ebad) | 2026-10-15 | 原仓库 | 侧分支 | refactor: 文件监听从 DevServer 拆到 server/watcher.ts |
| 56 | [`626016c`](#commit-626016c222110b46aa27201c30a24e94b18dba17) | 2026-10-15 | 原仓库 | 侧分支 | test: 选图、预览与保存图片的验收用例 |
| 57 | [`f1150d0`](#commit-f1150d02182a5084f4b0981a59676e1570fef9c6) | 2026-10-15 | 原仓库 | 侧分支 | test: mock 过的未实现 API 用例改用 chooseInvoiceTitle |
| 58 | [`765dea1`](#commit-765dea1d75d649189951f642a0f16c0ca9ce45f5) | 2026-10-15 | 原仓库 | 侧分支 | feat: 支持选图、预览与保存图片：chooseImage / chooseMedia / previewImage / getImageInfo / saveImageToPhotosAlbum |
| 59 | [`66fb5e9`](#commit-66fb5e960c0d00c5ef13d609b54a9969bf153095) | 2026-10-15 | 原仓库 | 侧分支 | test: downloadFile 下载的网络图片，临时路径要能直接作为 image 显示 |
| 60 | [`1447747`](#commit-1447747a0fee02147cb74cfff4a187722b32ba92) | 2026-10-15 | 原仓库 | 侧分支 | fix: downloadFile 下载的文件存成开发服务器上的临时文件，临时路径能直接显示 |
| 61 | [`a5a7436`](#commit-a5a7436061e1cceab072a20c8a70dd170f5265fa) | 2026-10-15 | 原仓库 | 主线 | Merge branch 'feat/media-choose'：支持选图、预览与保存图片，downloadFile 的临时路径能直接显示 |
| 62 | [`b742725`](#commit-b7427253d80ff6d76a88a3fa36dc1a1b6872c5d0) | 2026-10-15 | 原仓库 | 主线 | docs: PROJECT_DESIGN 目录结构补上 watcher.ts、媒体 API 等新增模块 |
| 63 | [`bfced3a`](#commit-bfced3a262fb251982e3a23264ad24f3e794bfc3) | 2026-10-15 | 原仓库 | 侧分支 | test: 测试 API 读取页面 data、调用页面方法、记录和拦截请求、启动前声明 mock 的验收用例 |
| 64 | [`38c63eb`](#commit-38c63ebc7cf794573540825f1815bb95f6f8c564) | 2026-10-15 | 原仓库 | 侧分支 | feat: 测试 API 增加 pageData / callPageMethod / route / requests，支持启动前声明 mock |
| 65 | [`466b742`](#commit-466b742eea54ace7dfb48e76e75831b9eecf74e3) | 2026-10-15 | 原仓库 | 侧分支 | test: Playwright fixture 的验收用例 |
| 66 | [`26d36d4`](#commit-26d36d4c5704631e4ad7a36ae68d9736848c8cdd) | 2026-10-15 | 原仓库 | 侧分支 | test: 页面里没处理的错误记入 errors() 时要保留原本的 message 和 stack |
| 67 | [`4659af7`](#commit-4659af7b66f792160d095bc7c704a476369ccf91) | 2026-10-15 | 原仓库 | 侧分支 | fix: iframe 里抛出的错误记入 errors() 时保留原本的 message 和 stack |
| 68 | [`6cbe315`](#commit-6cbe315ca05bcd3376d539bcf504c819df879a4a) | 2026-10-15 | 原仓库 | 侧分支 | feat: 新增 @open-wxa/wxa-runner-playwright：Playwright fixture |
| 69 | [`a5b2888`](#commit-a5b288863d6a5b389cfaa136f47c3e95447d9912) | 2026-10-15 | 原仓库 | 侧分支 | docs: 在 Playwright 中测试改为以 fixture 为主，补上不用 fixture 时的 webServer 接法 |
| 70 | [`7595877`](#commit-759587707162555ebbb20d10095d4cfdb4198a9f) | 2026-10-15 | 原仓库 | 侧分支 | test: CR 意见的验收用例 |
| 71 | [`48df8f4`](#commit-48df8f49a08d62fd956f293db59ecd475d7e9770) | 2026-10-15 | 原仓库 | 侧分支 | fix: errors() 记录 DOMException 等错误时保留 message；请求记录只保留最近 1000 个 |
| 72 | [`292ed93`](#commit-292ed93d435205f9067ea2202ac28c0c9baa9a86) | 2026-10-15 | 原仓库 | 侧分支 | fix: fixture 按 CR 意见修正 mock / route 的重放、open() 和开发服务器参数 |
| 73 | [`24ad8f6`](#commit-24ad8f698aac58c2215d811ec53461ee458d3888) | 2026-10-15 | 原仓库 | 主线 | Merge branch 'feat/playwright-fixture'：提供 Playwright fixture 包，读取页面 data、断言请求 |
| 74 | [`4f1eaba`](#commit-4f1eaba8fa858a7e2d58ff924526afa399fc0f79) | 2026-10-17 | 原仓库 | 侧分支 | feat: 命令行包改名为 wxa-runner，各包补上发布到 npm 需要的字段 |
| 75 | [`9064249`](#commit-90642490348b5b50f17761035c4fa7db2130a5e1) | 2026-10-17 | 原仓库 | 侧分支 | feat: 推送 v* tag 时由 GitHub Actions 发布到 npm，CI 里打包试装 |
| 76 | [`d7518a8`](#commit-d7518a810111be7be075d608a2dd2c1c367bc576) | 2026-10-17 | 原仓库 | 侧分支 | docs: 安装说明改为从 npm 安装，各包补上 README，CONTRIBUTING 补上发布流程 |
| 77 | [`4927bd1`](#commit-4927bd178c30d970e378f273fc3cf88a47fd95c3) | 2026-10-17 | 原仓库 | 主线 | Merge branch 'feat/npm-publish'：发布到 npm，npx wxa-runner 即可使用 |
| 78 | [`168bdfc`](#commit-168bdfc91cc5506867a1427bdfa2bf4f4a8b0af4) | 2026-10-17 | 原仓库 | 侧分支 | test: 新版基础库隔离上下文、基础库内部请求、业务域名、忽略列表的验收用例 |
| 79 | [`0729521`](#commit-0729521aaa9b5fb790c4d1508afa6878c327c135) | 2026-10-17 | 原仓库 | 侧分支 | feat: 支持 3.7.1 起的基础库：模拟 WeixinJSContext，业务代码运行在隔离的子上下文里 |
| 80 | [`b229ae4`](#commit-b229ae4877f35a19804925086740c3e9d68b44bc) | 2026-10-17 | 原仓库 | 主线 | Merge branch 'feat/isolated-context-spike'：支持 3.7.1 起的基础库，业务代码运行在隔离的子上下文里 |
| 81 | [`2a98b08`](#commit-2a98b084c05b50aca118b979b593f10af078d89d) | 2026-10-17 | 原仓库 | 主线 | chore: 0.2.0 |
| 82 | [`a92deab`](#commit-a92deab1d6c54aa0088b81e23b42b29891006acb) | 2026-10-17 | 原仓库 | 侧分支 | test: 真实登录失败时页面在手机外面提示开发者的验收用例 |
| 83 | [`9c12149`](#commit-9c1214970a016bb9fc0cb9b827a8f8b20492c7fb) | 2026-10-17 | 原仓库 | 侧分支 | feat: 真实登录失败时在页面右上角提示原因，不再只能翻控制台 |
| 84 | [`0a39ee1`](#commit-0a39ee12d3284abf5deac5a1a8ff92770947f4ba) | 2026-10-17 | 原仓库 | 主线 | Merge branch 'feat/real-login-notice'：真实登录失败时在页面右上角提示原因 |
| 85 | [`7cb2fd3`](#commit-7cb2fd3ac38ad5647881aae78c2a5b58f542f537) | 2026-10-17 | 原仓库 | 主线 | docs: README 不再把热更新列为选用理由，开发者工具打开热重载后同样能局部更新 |
| 86 | [`1678d53`](#commit-1678d53fbc9eac4858cdc12916d0dc35b7e23d47) | 2026-10-17 | 原仓库 | 主线 | chore: 0.2.1 |
| 87 | [`77f7287`](#commit-77f728738520ff8319d1f5c1e2231feb378bf931) | 2026-10-17 | 原仓库 | 侧分支 | test: 页面和组件里的旧版 canvas 画临时文件图片后能读回图片颜色的验收用例 |
| 88 | [`e5de0cf`](#commit-e5de0cfc224066627948e14f38056054f0c2268f) | 2026-10-17 | 原仓库 | 侧分支 | fix: 旧版 canvas 能画出临时文件里的图片：转发绘制指令时把临时文件地址换成根路径，基础库不再当成网络图片跳过 |
| 89 | [`827ddf4`](#commit-827ddf4ce3ae9eca87da2812cb9a61f97a1b083e) | 2026-10-17 | 原仓库 | 主线 | Merge branch 'fix/legacy-canvas-draw-temp-file'：旧版 canvas 能画出临时文件里的图片 |
| 90 | [`9824883`](#commit-9824883087d5593117dbbb40b5a4b1e14e907d5a) | 2026-10-17 | 原仓库 | 侧分支 | test: 临时文件能查到大小、能保存成文件并管理保存记录的验收用例 |
| 91 | [`c4c00fc`](#commit-c4c00fc1e306ad7a5dc6abd29368dedf8742fbb5) | 2026-10-17 | 原仓库 | 侧分支 | fix: 临时文件能用 getFileInfo 查到大小，saveFile 等保存文件的接口按真机行为实现，Painter 的图片缓存不再报错 |
| 92 | [`eaf54dc`](#commit-eaf54dc631362f2fa368d4bf7d2053ca9a0b53f1) | 2026-10-17 | 原仓库 | 主线 | Merge branch 'fix/temp-file-apis'：临时文件能用 getFileInfo 查大小，saveFile 等保存文件的接口按真机行为实现 |
| 93 | [`2485efa`](#commit-2485efa69dbc01ee57d079fc49bb2fc48716d250) | 2026-10-17 | 原仓库 | 侧分支 | ci: 合并到 main 后由 release-please 开发布 PR，合并发布 PR 即自动发布到 npm，并生成 CHANGELOG |
| 94 | [`63b8316`](#commit-63b8316141bc56f3f17a4df9c6beda1ef43e62c5) | 2026-10-17 | 原仓库 | 主线 | Merge branch 'ci/release-please'：合并到 main 后由 release-please 开发布 PR，合并发布 PR 即自动发布到 npm |
| 95 | [`9990eee`](#commit-9990eee4e6c1d7656ca87b2adb8dd15c0ba19472) | 2026-10-17 | 原仓库 | 主线 | chore: release 0.2.2 (#24) |
| 96 | [`5fea57f`](#commit-5fea57f19209c327e6b2184a860c0b21f4d06438) | 2026-10-17 | 原仓库 | 侧分支 | test: 使用 miniprogram-compiler 的编译器时任何时刻编译都不会崩溃的回归用例 |
| 97 | [`b99e2d9`](#commit-b99e2d9a88c8bb227edab16c216dfa95f351ab47) | 2026-10-17 | 原仓库 | 侧分支 | fix: 没装开发者工具时（Linux、CI）偶发 wcc 编译崩溃：组件配置的分隔符固定为 4 位数字，不再取自当前毫秒数 |
| 98 | [`d006989`](#commit-d006989d1c2f10b0684690b5f9359009ce1c2566) | 2026-10-18 | 原仓库 | 主线 | Merge branch 'fix/wcc-split'：没装开发者工具时（Linux、CI）偶发 wcc 编译崩溃 |
| 99 | [`de78d1a`](#commit-de78d1a7b7b7e245b60776d1116336d33bcbceba) | 2026-10-18 | 原仓库 | 主线 | chore: release 0.2.3 (#26) |
| 100 | [`8270ea0`](#commit-8270ea04bb3a2c115d9b6107316b341034d23a23) | 2026-10-18 | 原仓库 | 侧分支 | test: 提交信息和分支名规范的验收用例 |
| 101 | [`da783d4`](#commit-da783d4c228a1d986fe126535c7b3f508908c0ee) | 2026-10-18 | 原仓库 | 侧分支 | test: 中文描述以英文专有名词开头的提交信息也能通过 |
| 102 | [`ac09e9d`](#commit-ac09e9d93f64156ae646682a65d318d51c88b4c9) | 2026-10-18 | 原仓库 | 侧分支 | chore: 用 commitlint 和 husky 检查提交信息与分支名，PR 上的 CI 兜底 |
| 103 | [`d444323`](#commit-d4443230abdf802a2a03cc3c243d8b9f52805e1f) | 2026-10-18 | 原仓库 | 主线 | Merge branch 'chore/commit-conventions'：用 commitlint 和 husky 检查提交信息与分支名，PR 上的 CI 兜底 |
| 104 | [`55e4c94`](#commit-55e4c940ea976db04ad5370641ef0bcbe4cdeaa4) | 2026-10-18 | 原仓库 | 侧分支 | test: 新版开发者工具（Electron）里的编译器和行政区划数据也能找到的验收用例 |
| 105 | [`98e6827`](#commit-98e682789eed8d4f603738691414b5c24dc46643) | 2026-10-18 | 原仓库 | 侧分支 | fix: 支持新版开发者工具（Electron）：编译器从 app.asar.unpacked 找，地区选择器的行政区划数据从 app.asar 读 |
| 106 | [`2e16f50`](#commit-2e16f50b6c705d76becdfbaa62a7154c0cd6bfd6) | 2026-10-18 | 原仓库 | 主线 | Merge branch 'fix/devtools-electron'：支持新版开发者工具（Electron）的目录结构 |
| 107 | [`73af4c5`](#commit-73af4c521bf20d55496cb2475364a5d645362f95) | 2026-10-18 | 原仓库 | 侧分支 | test: 真实登录在新版开发者工具（Electron）上向正在运行的开发者工具要 ticket 的验收用例 |
| 108 | [`779f045`](#commit-779f0454abeb08e8cf3e2a38fc8ca6feddbadb5b) | 2026-10-18 | 原仓库 | 侧分支 | fix: 新版开发者工具（Electron）上真实登录向正在运行的开发者工具要 ticket，不再用磁盘上作废的旧 ticket |
| 109 | [`876b8ae`](#commit-876b8aec062dd28bda96582efe9543588cf2dfb5) | 2026-10-18 | 原仓库 | 侧分支 | test: 自动化接口广播非对象消息、命令行用双引号或直接打印对象时的验收用例 |
| 110 | [`ae1b582`](#commit-ae1b582804f47ee392e787f2c69e6b6c54b826b9) | 2026-10-18 | 原仓库 | 侧分支 | fix: 自动化接口收到非对象消息时不再让开发服务器崩溃，命令行错误原因用双引号或不是 JSON 时也能取出 |
| 111 | [`847bf57`](#commit-847bf573331009ff494bb7a15a5fa573885138a9) | 2026-10-18 | 原仓库 | 主线 | Merge branch 'fix/real-login-devtools-ticket'：新版开发者工具（Electron）上真实登录向正在运行的开发者工具要 ticket |
| 112 | [`26c07b9`](#commit-26c07b9dd5b189915ebf0f52787067773fedfc84) | 2026-10-18 | 原仓库 | 主线 | chore: release 0.2.4 (#29) |
| 113 | [`eff5a6e`](#commit-eff5a6e20262760886d85808fe3c85c38c1349b3) | 2026-10-18 | 原仓库 | 侧分支 | docs: 3.7.1 起的基础库已支持，需显式指定版本 |
| 114 | [`59720de`](#commit-59720dee4a9e447dc9befd88f023fd68ec7614d6) | 2026-10-18 | 原仓库 | 主线 | Merge branch 'docs/isolated-context-baselib'：3.7.1 起的基础库已支持，需显式指定版本 |
| 115 | [`4933bfd`](#commit-4933bfdb739915ab00a43defc98a36c5b8c73f65) | 2026-10-18 | 原仓库 | 侧分支 | test: InnerAudioContext 播放网络和代码包里的音频、视频播放中跳转、读取代码包文件的验收用例 |
| 116 | [`504fd06`](#commit-504fd0664e9f1b59043645f8f85e227130f72c14) | 2026-10-18 | 原仓库 | 侧分支 | fix: InnerAudioContext 能播放网络和代码包里的音频，readFile 能读代码包里的文件 |
| 117 | [`78b7dd2`](#commit-78b7dd249cdd3b584e367a837043f505aee564eb) | 2026-10-18 | 原仓库 | 侧分支 | test: 旧版基础库的原生音频接口、渲染层按需加载基础库文件的验收用例 |
| 118 | [`5f7a102`](#commit-5f7a102940f546947c2a8b998813c44f69d6fe6c) | 2026-10-18 | 原仓库 | 侧分支 | fix: 旧版基础库上 InnerAudioContext 能播放音频、video 组件能显示 |
| 119 | [`860193e`](#commit-860193e2fa33bd3098820c7ec7a0827d6080318d) | 2026-10-18 | 原仓库 | 侧分支 | docs: README 和设计文档同步音视频支持 |
| 120 | [`ad177f4`](#commit-ad177f40ae96015aa1c8d073565f0f7ac1af02cd) | 2026-10-18 | 原仓库 | 侧分支 | test: 原生音频的 stop、pause 顺序和 startTime，readFile 读代码包的边界，音频播放中跳转的验收用例 |
| 121 | [`aa1f34c`](#commit-aa1f34cab5aaed3566da50b3e70be2f56ee2378c) | 2026-10-18 | 原仓库 | 侧分支 | fix: 原生音频 stop 后不再收到多余的 pause 等事件，未播放时设置 startTime 立即生效，readFile 读对代码包文件 |
| 122 | [`ab66979`](#commit-ab66979eeb21eaee1d0320dafb2b8d6e8a5c7bb4) | 2026-10-18 | 原仓库 | 主线 | Merge branch 'fix/inner-audio-playback'：InnerAudioContext 能播放音频，旧版基础库的 video 能显示（#8） |
| 123 | [`4bd0a39`](#commit-4bd0a393f01521dfb8f7a3354bca6fab09c117e8) | 2026-10-18 | 原仓库 | 主线 | chore: release 0.2.5 (#33) |
| 124 | [`6e4461f`](#commit-6e4461fdede4c860309c7b2d52cf3dba880c4322) | 2026-10-18 | 原仓库 | 侧分支 | test: 二进制数据的收发：arraybuffer 响应、拦截规则返回二进制、WebSocket 二进制消息的验收用例 |
| 125 | [`65b09d8`](#commit-65b09d8f11eb475f2dd352df4c78ed3674242d51) | 2026-10-18 | 原仓库 | 侧分支 | test: Playwright 里用 Node 的 Buffer 作为拦截的响应体的验收用例 |
| 126 | [`366521a`](#commit-366521a6fa0378355de9d1a16d3b1210ebaeec56) | 2026-10-18 | 原仓库 | 侧分支 | fix: wx.request 按 responseType: arraybuffer 拿到 ArrayBuffer，WebSocket 能收到二进制消息（#34） |
| 127 | [`35a829d`](#commit-35a829db6c74dd27da73051bc96b0be03bfd99e6) | 2026-10-18 | 原仓库 | 侧分支 | docs: 拦截规则返回二进制、请求按 responseType 拿到 ArrayBuffer、WebSocket 二进制消息 |
| 128 | [`f202651`](#commit-f20265157a507d382d4655747fcc79ae1cb8a205) | 2026-10-18 | 原仓库 | 侧分支 | test: Playwright 里拿到小程序发出的二进制请求体、打开页面后声明二进制响应的验收用例 |
| 129 | [`2d5ab5f`](#commit-2d5ab5f560b1d48f8e6b86db04c004ef47490558) | 2026-10-18 | 原仓库 | 侧分支 | fix: Playwright 里 route 的函数和 requests() 能拿到小程序发出的二进制请求体 |
| 130 | [`bcee27c`](#commit-bcee27c06b1dd7bef84da3258f26d2b9b7119f62) | 2026-10-18 | 原仓库 | 侧分支 | test: map 组件的标记点、气泡、地图点击和拖动事件，moveToLocation 的验收用例 |
| 131 | [`78b2fa7`](#commit-78b2fa7387eb0fc6f6b7499dfaaa05227bc784b3) | 2026-10-18 | 原仓库 | 侧分支 | feat: map 组件的 moveToLocation 能用，地图上的当前位置就是 wx.getLocation 的位置（#35） |
| 132 | [`1902782`](#commit-1902782fbb574d55d8af129141c6c4671d2fcce1) | 2026-10-18 | 原仓库 | 侧分支 | test: 3.10.1 起带经纬度的 moveToLocation 调原生 moveToMapLocation 的验收用例 |
| 133 | [`15ba22b`](#commit-15ba22bb52a5500f27f61efc3427459cae77f551) | 2026-10-18 | 原仓库 | 侧分支 | feat: 3.10.1 起的基础库上，带经纬度的 moveToLocation 能移动地图 |
| 134 | [`779dfca`](#commit-779dfca83fb997f80abb924105fa90133159d1e8) | 2026-10-18 | 原仓库 | 侧分支 | docs: map 组件已验证的 MapContext 方法和事件、宿主配合的原生接口、网页实现不支持的方法 |
| 135 | [`bb24880`](#commit-bb248800e6bbf8dbbcc49d017971ac90b72fcc87) | 2026-10-19 | 原仓库 | 侧分支 | test: 各个已验证的基础库上，业务调用要做隐私检查的接口都能收到回调的验收用例 |
| 136 | [`75243b6`](#commit-75243b68e066d2f016032ffdbe89b91a804a86b7) | 2026-10-19 | 原仓库 | 侧分支 | test: showcase 断言 text 组件看得见的文字，3.3.x 及更早版本上不再读到两遍 |
| 137 | [`ccf47de`](#commit-ccf47deac9fc52862b80bde772111fb0145d51d3) | 2026-10-19 | 原仓库 | 侧分支 | fix: 2.32.3 上 chooseImage、authorize、getLocation 等要做隐私检查的接口能收到回调（#36） |
| 138 | [`4e3c744`](#commit-4e3c7443a98d044e997aa3cbc381d0765a50c60a) | 2026-10-19 | 原仓库 | 侧分支 | docs: 已验证的基础库版本注明 CI 只覆盖内置的 3.7.0，旧版 text 组件的文字要读 innerText |
| 139 | [`e8daceb`](#commit-e8dacebc06e592935bbf269c2a783482167740bb) | 2026-10-19 | 原仓库 | 主线 | Merge branch 'fix/binary-map-old-baselib'：网络的二进制数据、map 的 MapContext 和事件、旧版基础库 2.32.3 和 3.3.4 上的失败（#34 #35 #36） |
| 140 | [`f53294d`](#commit-f53294db2543876681e41952c27475dd218d8d77) | 2026-10-19 | 原仓库 | 主线 | chore: release 0.3.0 (#39) |
| 141 | [`30089d0`](#commit-30089d036ae33f67025ff7090f8954228df52dec) | 2026-10-19 | 原仓库 | 侧分支 | test: 按 MutationObserver 判断环境的库（如 core-js 2）在逻辑层照常运行、小程序能启动的验收用例 |
| 142 | [`e7d8029`](#commit-e7d8029cadd60c97d0bc50cbcaf1b6d00fd03b37) | 2026-10-19 | 原仓库 | 侧分支 | fix: 逻辑层去掉真机上没有的 MutationObserver，用 core-js 2 等按它判断环境的库的小程序能启动 |
| 143 | [`9fa3c37`](#commit-9fa3c37cd2acd9a04efa0a3f62f76d3109dff65c) | 2026-10-19 | 原仓库 | 主线 | Merge branch 'fix/service-mutation-observer'：逻辑层去掉真机上没有的 MutationObserver，用 core-js 2 等按它判断环境的库的小程序能启动 |
| 144 | [`8ce3596`](#commit-8ce3596525742e2aeb223c3a6b0d9d4a84b2a153) | 2026-10-19 | 原仓库 | 主线 | chore: release 0.3.1 (#41) |
| 145 | [`250012e`](#commit-250012e20a334bca879929a158c52504ab7e5a68) | 2026-10-19 | 原仓库 | 侧分支 | test: e2e 在 macOS 上关掉 Chrome 的 App Nap，多个 Chrome 同时运行时不再偶发卡住（#37） |
| 146 | [`0a76225`](#commit-0a762254dd61a9c7aefba9b93ad223889d3bea50) | 2026-10-19 | 原仓库 | 主线 | Merge branch 'fix/e2e-startup-timeout'：e2e 在 macOS 上关掉 Chrome 的 App Nap，多个 Chrome 同时运行时不再偶发卡住（#37） |
| 147 | [`bed0689`](#commit-bed0689ffc7e8d562184289ea4771774e8354b65) | 2026-10-19 | 原仓库 | 侧分支 | test: 渲染层收到的原生事件里的二进制数据是渲染层自己的 ArrayBuffer 的验收用例 |
| 148 | [`2179b91`](#commit-2179b91f3b7824ec9e47ab416278990bbec61cc8) | 2026-10-19 | 原仓库 | 侧分支 | refactor: 跨 iframe 复制数据的函数移到 realm.ts，发给渲染层的原生事件也保留 ArrayBuffer |
| 149 | [`89ff17b`](#commit-89ff17bd4fc7efa9b287e016704cddcf759557f9) | 2026-10-19 | 原仓库 | 侧分支 | test: readFileSync 同步返回、只读内存文件系统，不向开发服务器取代码包里的文件的验收用例 |
| 150 | [`961bfc2`](#commit-961bfc21f1616defde7aa87651d2ca26c9414d83) | 2026-10-19 | 原仓库 | 侧分支 | refactor: 内存文件系统和文件接口从 misc.ts 拆到 fs.ts，readFile 和 readFileSync 分别定义 |
| 151 | [`259ef2b`](#commit-259ef2be1bd06283f6a820e9231f3d73319775ff) | 2026-10-19 | 原仓库 | 主线 | Merge branch 'refactor/host-clone-and-fs'：跨 iframe 复制数据的函数移到 realm.ts，文件系统接口从 misc.ts 拆到 fs.ts |
| 152 | [`1d1925c`](#commit-1d1925cab4435f920538b051878484aa2b6bf5f8) | 2026-10-19 | 原仓库 | 侧分支 | test: 压缩成一行、export 不在行首的 ES Module 能正常加载的验收用例 |
| 153 | [`18b3037`](#commit-18b3037c7f584c44814e5a0339e695453a5e68e5) | 2026-10-19 | 原仓库 | 侧分支 | fix: 压缩成一行、export 不在行首的 ES Module 也转换为 CommonJS，能正常加载 |
| 154 | [`54430ff`](#commit-54430ff8fba410d8a5592b638a08af16c0c920dc) | 2026-10-19 | 原仓库 | 主线 | Merge branch 'fix/esm-export-mid-line'：压缩成一行、export 不在行首的 ES Module 也转换为 CommonJS，能正常加载 |
| 155 | [`aee310d`](#commit-aee310d64abaf544e4a83ebe00cf4e1b89139043) | 2026-10-19 | 原仓库 | 主线 | chore: release 0.3.2 (#45) |
| 156 | [`1235617`](#commit-1235617347ddf8efcf92db905d0469a773584a4f) | 2026-10-19 | 原仓库 | 侧分支 | docs: 用 VitePress 搭建文档站点，重写使用文档 |
| 157 | [`d15d392`](#commit-d15d3928d4bfd0a3cf4999875749ee724b6ce914) | 2026-10-19 | 原仓库 | 侧分支 | docs: README 精简为项目入口，详细用法见文档站点 |
| 158 | [`1ff8022`](#commit-1ff80224ecf812e74e901b4dbcf63e512c23e8e5) | 2026-10-19 | 原仓库 | 侧分支 | chore: npm 包的主页指向文档站点，wxa-runner 和 Playwright fixture 补充关键词 |
| 159 | [`3c346be`](#commit-3c346bee7b0864e7e74772900ffa3c42bf9b8972) | 2026-10-19 | 原仓库 | 侧分支 | docs: 设计文档去掉实施路线图等历史内容，按当前代码更新 |
| 160 | [`f06c9ce`](#commit-f06c9ceaec455948546490bea1d2137e8c9aed4b) | 2026-10-19 | 原仓库 | 主线 | Merge branch 'docs/vitepress-site'：用 VitePress 搭建文档站点，重写使用文档 |
| 161 | [`90cdbb4`](#commit-90cdbb483b050005e4566efc8e26c339065ae6ef) | 2026-10-19 | 原仓库 | 侧分支 | docs: 站点加上 Google Search Console 的验证标记 |
| 162 | [`3f005c8`](#commit-3f005c8b2a5c1d62965dd94b4af0d6cff597c918) | 2026-10-19 | 原仓库 | 主线 | Merge branch 'docs/google-site-verification'：站点加上 Google Search Console 的验证标记 |
| 163 | [`c55958a`](#commit-c55958ab08a90f97527f468bacb3d6128e7a092f) | 2026-10-20 | 原仓库 | 主线 | feat: 支持分包异步化，补齐分包加载任务协议 (#48) |
| 164 | [`0a1ca0f`](#commit-0a1ca0fb093f3a695a9d4dd7e9b84364dcedb781) | 2026-10-20 | 原仓库 | 主线 | chore: release 0.4.0 (#49) |
| 165 | [`c0822ce`](#commit-c0822ce2bcf1d20f3ced69828c89201a0689313f) | 2026-10-20 | 原仓库 | 主线 | fix: 修复隐式组件入口遗漏导致自定义 tabBar 不显示 (#47) |
| 166 | [`c39915b`](#commit-c39915b258a5de1f01f70ea1522f2491cd18ae74) | 2026-10-20 | 原仓库 | 主线 | chore: release 0.4.1 (#50) |
| 167 | [`4ea9be2`](#commit-4ea9be24e9c55f5868c73cab2fcd6a257c6ca48d) | 2026-10-20 | 原仓库 | 主线 | feat: 原生组件与 API 向开发者工具看齐（选视频、画布、picker、swiper 拖动） (#51) |
| 168 | [`931aa93`](#commit-931aa93c9e0fd8ae3de665bc95b0126298cc1ed0) | 2026-10-20 | 原仓库 | 主线 | chore: release 0.5.0 (#52) |
| 169 | [`968a679`](#commit-968a679559b5279cbd2f2235a380e41059f33bb1) | 2026-10-20 | 原仓库 | 主线 | test: 选中视频的跳转用例偶发失败，等元数据加载完再播放 |
| 170 | [`6ad2eb2`](#commit-6ad2eb2b239bf24437256614e6dc1da67d92d9a8) | 2026-10-21 | 原仓库 | 主线 | docs: 文档站按搜索意图调整标题，新增 CI、uni-app、常见问题和 miniprogram-automator 对比页 (#53) |
| 171 | [`4bf81f8`](#commit-4bf81f816cbd5f94b42c58f63075f8d2bbb6a639) | 2026-10-22 | 原仓库 | 主线 | test: 测试套件在 Windows 上可运行（模拟开发者工具、编译器文件名、路径分隔符、CRLF、Chrome 路径） (#57) |
| 172 | [`0cf0775`](#commit-0cf0775d8ea0eab1799c37be5857b79514c70542) | 2026-10-22 | 原仓库 | 主线 | chore: lint 和格式化改用 oxc（oxlint 替换 ESLint，oxfmt 替换 Prettier） (#58) |
| 173 | [`69364c2`](#commit-69364c2a5338e324d8a3e4805d8d2c9b8e748345) | 2026-10-22 | 原仓库 | 主线 | chore: pnpm-workspace.yaml 放行 esbuild 的安装脚本，pnpm 11 起安装不再失败 (#61) |
| 174 | [`f89bf3a`](#commit-f89bf3aed0d3899d907c341399f601e2ddb252fa) | 2026-10-22 | 原仓库 | 主线 | feat: 支持 Worker（wx.createWorker） (#59) |
| 175 | [`94c4a7d`](#commit-94c4a7dd8be186b59f5a28bd7c39f2ce8f8b4845) | 2026-10-22 | 原仓库 | 主线 | chore: release 0.6.0 (#63) |
| 176 | [`8caced3`](#commit-8caced388545bc00c00ac84e066b2bdd815a0a26) | 2026-10-22 | 原仓库 | 主线 | feat: --real-login 时真实调用服务市场 wx.serviceMarket (#60) |
| 177 | [`c2acebc`](#commit-c2acebc9f58893100a9188f58f22ca0c17855bc9) | 2026-10-22 | 原仓库 | 主线 | feat: 支持插件页面（plugin://），--real-login 改名为 --devtools-login (#62) |
| 178 | [`8f6018c`](#commit-8f6018c62eabcf60c1a2a8ed3c719ec754f03260) | 2026-10-22 | 原仓库 | 主线 | chore: release 0.7.0 (#64) |
| 179 | [`e189f98`](#commit-e189f98478a3acd5f5424cb03448c54172da6f8d) | 2026-10-23 | 原仓库 | 主线 | feat: 报错转发到终端，默认端口被占用时自动换端口，--host 开放局域网访问 (#65) |
| 180 | [`45edad9`](#commit-45edad9d988a878e5c3e80c4947720400178ac63) | 2026-10-23 | 原仓库 | 主线 | fix: 在低于 18 的 Node.js 上运行命令行时直接退出，说明要求的版本和怎么切换 (#66) |
| 181 | [`2e0d794`](#commit-2e0d79417a6ee29f3fd81a7a0c402ac6635f5d09) | 2026-10-23 | 原仓库 | 主线 | fix: 流式转发 wx.request 分块并传播请求取消 (#69) |
| 182 | [`01d584f`](#commit-01d584f3790595f71c9bb3932d6370d9402379fc) | 2026-10-23 | 原仓库 | 主线 | feat: Network 面板里显示请求的原地址，被拦截的请求也能看到 (#72) |
| 183 | [`c398e73`](#commit-c398e73bef1d383137fb5938a6f1dc515f8e5b1b) | 2026-10-23 | 原仓库 | 主线 | fix: 下载文件支持二进制读取和用户目录复制 (#71) |
| 184 | [`e0918bd`](#commit-e0918bd152dff127b7b3e30f334554943e64847d) | 2026-10-23 | 原仓库 | 主线 | chore: release 0.8.0 (#67) |
| 185 | [`e781937`](#commit-e7819374bcd9ffe6d3b4e1af2f1319ccdc3efd8e) | 2026-10-24 | 原仓库 | 主线 | fix: 组件引用在编译时解析成组件路径，按包名引用的 npm 组件和省略 /index 的目录组件能渲染 (#74) |
| 186 | [`be01f8e`](#commit-be01f8eda0c37ba16c8374dd7dbe9b9e44e8743f) | 2026-10-24 | 原仓库 | 主线 | fix: 实现 wx.hideTabBar / showTabBar 和 tabBar 徽标、红点、样式、文字的修改 (#76) |
| 187 | [`c4f1ee7`](#commit-c4f1ee73ca044b101eb87ae467d55fadd555a681) | 2026-10-24 | 原仓库 | 主线 | chore: release 0.8.1 (#77) |
| 188 | [`57af9dd`](#commit-57af9ddd342baea0f3aa354d299b76c14a4c6c96) | 2026-10-26 | 原仓库 | 主线 | chore: 内置基础库改为从 npm 安装 (#80) |
| 189 | [`52a8a87`](#commit-52a8a87af42bb56b9ed90ba2596bb251975d853a) | 2026-10-26 | 原仓库 | 主线 | chore: release 0.8.2 (#81) |
| 190 | [`5045160`](#commit-5045160ab857037899f49da97515a28a91fa6d92) | 2026-10-27 | 原仓库 | 主线 | feat: 开发服务器扩展（extensions / --extension），开放 webviewScripts、middlewares、wxmlTransform 扩展点 (#78) |
| 191 | [`1c001a2`](#commit-1c001a234c317c9ad5302c11afe51c1197ba7209) | 2026-10-27 | 原仓库 | 主线 | fix: 别的进程监听所有地址时，监听 localhost 也换用空闲端口 (#82) |
| 192 | [`b33b8a6`](#commit-b33b8a65d3091c583ce90006c3b3ed3b0a761079) | 2026-10-27 | 原仓库 | 主线 | chore: release 0.9.0 (#83) |
| 193 | [`80845da`](#commit-80845da8aeb345ba61e18cd5c885e172f322585f) | 2026-10-28 | 原仓库 | 主线 | refactor: 按复杂度、重复度、变异测试补测试并拆分高复杂度函数 (#86) |
| 194 | [`3a2992b`](#commit-3a2992b48d2657f798d3675ce2a6d1d48d8d9218) | 2026-10-28 | 原仓库 | 主线 | feat: 支持开发者工具的 less / sass 编译插件（useCompilerPlugins） (#87) |
| 195 | [`cd3d649`](#commit-cd3d649ad8d8bc4a0ee73f62c3ea04a2e36eb633) | 2026-10-28 | 原仓库 | 主线 | chore: release 0.10.0 (#88) |
| 196 | [`f43c003`](#commit-f43c0039e96d4a6a84c781a27b1c30d6062ef11a) | 2026-10-29 | 原仓库 | 主线 | fix: 逻辑层在首页创建前报错时，提示 getCurrentPages() 是空数组 (#90) |
| 197 | [`bc5f554`](#commit-bc5f554380781471bfd372004748118f7382b87f) | 2026-10-29 | 原仓库 | 主线 | chore: release 0.10.1 (#91) |
| 198 | [`9a09d3c`](#commit-9a09d3ca8411527ab57741c575540089af08b3f4) | 2026-10-29 | 原仓库 | 主线 | feat: 新增 wxapack 查看器包，core 开放不依赖 Node 的 /web 入口 (#89) |
| 199 | [`a386c47`](#commit-a386c4742c7e1e346ba991bdc3406269fb6ac68a) | 2026-10-29 | 原仓库 | 主线 | chore: release 0.11.0 (#93) |
| 200 | [`f6e7679`](#commit-f6e767929e3f297d37c83925ee2849572d0746e9) | 2026-12-09 | 本地恢复与验证 | 主线 | fix: 恢复历史删除文件并保存 0.11 本地调试环境 |
| 201 | [`e3359d3`](#commit-e3359d31dd704ca6b2f8109f63cae216a7638540) | 2026-12-09 | 本地恢复与验证 | 主线 | chore: 保存逐提交内容核对清单和复核工具 |
| 202 | [`6657f4a`](#commit-6657f4a7b4fcc4baea2f1030b6ada4ee069a389e) | 2026-12-09 | 本地恢复与验证 | 主线 | test: 补充恢复分支开发面板 E2E 与验证记录 |

## 标题与正文全文

<a id="commit-b9b19e3e3e18475a2b8c4bb88e392abef4a08930"></a>

### 1. b9b19e3

- 完整哈希：`b9b19e3e3e18475a2b8c4bb88e392abef4a08930`
- 作者：DBAAZzz
- 作者时间：2026-10-14T01:11:31+08:00
- 提交时间：2026-10-14T01:11:31+08:00
- 来源：原仓库；主线
- 父提交：无（根提交）

```text
feat: run mini programs in the browser on the official base library

wxa-runner loads the official WAService.js / WAWebview.js from the local
WeChat DevTools installation and compiles WXML/WXSS with the official
wcc / wcsc, providing only the native layer the base library expects.

- extractor: locate DevTools, select and unpack base libraries (.wxvpkg)
- compiler: wcc / wcsc via the bundled CLI, with custom component config
- core: project build, dev server with request proxy and live reload,
  browser runtime (WeixinJSBridge, page stack, routing, wx.* APIs,
  navigation bar / tabBar / dialogs, __wxa_test_api__ for E2E)
- cli: `wxa-runner dev` and `wxa-runner baselib`
- examples, unit / integration / Playwright E2E tests

Supports base library versions up to 3.7.0.
```

<a id="commit-607d3032635264fa8f80903e37506e34ba9a95d0"></a>

### 2. 607d303

- 完整哈希：`607d3032635264fa8f80903e37506e34ba9a95d0`
- 作者：DBAAZzz
- 作者时间：2026-10-14T11:34:50+08:00
- 提交时间：2026-10-14T11:34:50+08:00
- 来源：原仓库；主线
- 父提交：`b9b19e3`

```text
fix: 广告 API 缺伴生 SDK 子包时不再阻断页面

广告、云开发等能力实现在基础库内部，由一组伴生文件提供（WAAppAd.js /
WACloud.js 等），真机和开发者工具由原生层调用 loadMainContextLibFile 把它们
同步加载进逻辑层上下文，再把导出挂到约定的全局名上。运行时没有这套机制。

缺失不会直接抛到业务代码：基础库把内部异常包成 appServiceSDKScriptError
自己吞掉，wx.createRewardedVideoAd() 返回 undefined，崩的是下一行业务代码的
ad.onError(...)，整个 onLoad 就断在那里。

因此占位放在 wx 这一层，返回接口齐全、load/show 必定失败并先回调 onError 的
广告对象，业务代码走自己的广告失败分支。覆盖 createRewardedVideoAd /
createInterstitialAd / createCustomAd / createSkitAd —— 实测只有这几个会阻断，
wx.cloud、serviceMarket 正常返回对象，requestMidasPayment 本来就是 undefined。

装占位只有一个时机：基础库初始化完会把这些接口改回返回 undefined 的函数，
所以在基础库加载前用存取器占住 globalThis.require，bootstrap 每次 require
业务模块前装一遍（installApiStubs 幂等）。不事后包装 require —— 基础库交出
全局的方式按版本而异，3.7.0 直接写 globalThis，并不调 __passWAServiceGlobal__。

不给 SkylineGlobal / NativeGlobal / xrFrame / WeixinJSContext 这类全局打桩：
基础库对它们做 typeof 检测，补上会让它走进依赖更多的分支，比缺失更糟。
```

<a id="commit-a345afc69a5e5ba09ef2317a44319a4196bf1112"></a>

### 3. a345afc

- 完整哈希：`a345afc69a5e5ba09ef2317a44319a4196bf1112`
- 作者：DBAAZzz
- 作者时间：2026-10-14T13:03:08+08:00
- 提交时间：2026-10-14T13:03:08+08:00
- 来源：原仓库；主线
- 父提交：`607d303`

```text
feat: 默认模拟 iPhone X，外壳还原刘海屏质感

- 默认机型改为 iPhone X（375×812 @3x，状态栏 44，底部安全区 34），
  DeviceProfile 新增 safeAreaBottom
- windowInfo 补齐 safeAreaInsets / windowTop / windowBottom，safeArea 扣除底部安全区，
  screenTop 随导航栏是否自定义变化，tabBar 页面的 windowHeight 同时扣除底部安全区
- 外壳绘制刘海、iOS 状态栏图标、Home Indicator，tabBar 留出底部安全区
- 胶囊按钮常驻（自定义导航栏也显示），位置与 getMenuButtonBoundingClientRect 共用计算
- 自定义导航栏时状态栏文字和胶囊配色跟随 navigationBarTextStyle，与微信一致
```

<a id="commit-23c6f463cb35f133dede02f4e399794993a992bb"></a>

### 4. 23c6f46

- 完整哈希：`23c6f463cb35f133dede02f4e399794993a992bb`
- 作者：DBAAZzz
- 作者时间：2026-10-14T13:14:28+08:00
- 提交时间：2026-10-14T13:14:28+08:00
- 来源：原仓库；主线
- 父提交：`a345afc`

```text
feat: Playwright 测试可跨跳转定位当前页，并提供 __wxa_test_api__ 类型声明

- 当前页 iframe 带 data-current，iframe[data-current] 始终指向当前页，
  跳转后无需重新获取 frame；showcase e2e 改用 frameLocator
- 新增 @open-wxa/wxa-runner-core/test-api：window.__wxa_test_api__ 的全局类型声明，
  按需引用，只引主入口不会带入；WxaTestApi、ApiHandler 等类型从主入口导出
- WxaTestApi.errors() 返回 FrameError[]，不再引用 Host 内部类型
- 修复伴生 SDK e2e 的错误断言：errors() 返回对象，原先 String(e) 永远匹配不到，断言恒为真
- README 更新 Playwright 用法；设计文档记录暂缓独立的 Playwright 辅助库
```

<a id="commit-60f130dc6629e530acc6e1d8bba611a62116148b"></a>

### 5. 60f130d

- 完整哈希：`60f130dc6629e530acc6e1d8bba611a62116148b`
- 作者：DBAAZzz
- 作者时间：2026-10-14T14:22:57+08:00
- 提交时间：2026-10-14T14:22:57+08:00
- 来源：原仓库；主线
- 父提交：`23c6f46`

```text
test: setup 启动前环境准备的验收场景
```

<a id="commit-a82ec85d0bb7e5e0c5439b6601f2fe9e87ccc87d"></a>

### 6. a82ec85

- 完整哈希：`a82ec85d0bb7e5e0c5439b6601f2fe9e87ccc87d`
- 作者：DBAAZzz
- 作者时间：2026-10-14T14:27:45+08:00
- 提交时间：2026-10-14T14:27:45+08:00
- 来源：原仓库；主线
- 父提交：`60f130d`

```text
feat: setup 在小程序启动前预置存储、覆盖原生 API

项目目录下的 wxa.setup.ts（或 --setup 指定）在 App.onLaunch 之前执行，
用来跳过登录等浏览器里走不通的环节。配置分 storage / mock / run 三类，
写错时报错并给出提示；只向浏览器暴露 WXA_ 前缀的环境变量。
```

<a id="commit-12ee1a184113f0651f897892b287661a7d749701"></a>

### 7. 12ee1a1

- 完整哈希：`12ee1a184113f0651f897892b287661a7d749701`
- 作者：DBAAZzz
- 作者时间：2026-10-14T15:19:20+08:00
- 提交时间：2026-10-14T15:19:20+08:00
- 来源：原仓库；主线
- 父提交：`a82ec85`

```text
test: 热更新保留页面状态的验收场景
```

<a id="commit-b9eb842c088dece94cbba6c8ab093cc1317d7f12"></a>

### 8. b9eb842

- 完整哈希：`b9eb842c088dece94cbba6c8ab093cc1317d7f12`
- 作者：DBAAZzz
- 作者时间：2026-10-14T15:25:29+08:00
- 提交时间：2026-10-14T15:25:29+08:00
- 来源：原仓库；主线
- 父提交：`12ee1a1`

```text
feat: 页面与组件 WXML、页面 JS 热更新，保留页面状态

借助基础库为开发者工具准备的 __virtualDOM__.updateWxAppCode：模板按路径更新，
用实例当前 data 重新渲染；页面逻辑不走基础库的重新挂载，而是把新方法换到活着的
页面实例上，再重新注册 Page 供之后新打开的页面使用。其余改动及任何失败都退回整页刷新。
```

<a id="commit-192362eed312f459824e4d1734f7f46f77c03bff"></a>

### 9. 192362e

- 完整哈希：`192362eed312f459824e4d1734f7f46f77c03bff`
- 作者：DBAAZzz
- 作者时间：2026-10-14T15:37:29+08:00
- 提交时间：2026-10-14T15:37:29+08:00
- 来源：原仓库；主线
- 父提交：`b9eb842`

```text
test: uni-app 场景的热更新验收（重写未变文件、Component 页面、组件 JS）
```

<a id="commit-f204993713ddf4236e164959c08ca6e077f5c5ac"></a>

### 10. f204993

- 完整哈希：`f204993713ddf4236e164959c08ca6e077f5c5ac`
- 作者：DBAAZzz
- 作者时间：2026-10-14T15:41:50+08:00
- 提交时间：2026-10-14T15:41:50+08:00
- 来源：原仓库；主线
- 父提交：`192362e`

```text
test: 构建进行中有新变化时另起构建；渲染层热更新模板不含样式
```

<a id="commit-ef06a415fe9ba21ec2e7d658c249cfd78998ecb1"></a>

### 11. ef06a41

- 完整哈希：`ef06a415fe9ba21ec2e7d658c249cfd78998ecb1`
- 作者：DBAAZzz
- 作者时间：2026-10-14T15:44:18+08:00
- 提交时间：2026-10-14T15:44:18+08:00
- 来源：原仓库；主线
- 父提交：`f204993`

```text
feat: 热更新支持 uni-app 等 Component 构造的页面，按内容判断改动

- 监听时记录文件内容指纹，构建工具重写但内容未变的文件不算改动（uni-app 每次保存重写全部产物）
- Component() 构造的页面和组件交给基础库重新挂载，页面栈与全局状态保留
- 渲染层热更新只执行模板，不再重复执行样式代码累积 rpx 重算回调（CR 意见）
- 构建进行中又有新变化时另起构建，不复用可能读到旧文件的那次（CR 意见）
- 热更新模块 id 改用宿主侧计数，同一构建版本被应用两次也不冲突
- 页面热更新补上新增的非函数字段，已有字段视为状态不覆盖
```

<a id="commit-e57606f6f846f6af39df73678086d315dafbb1e7"></a>

### 12. e57606f

- 完整哈希：`e57606f6f846f6af39df73678086d315dafbb1e7`
- 作者：DBAAZzz
- 作者时间：2026-10-14T16:02:18+08:00
- 提交时间：2026-10-14T16:02:18+08:00
- 来源：原仓库；主线
- 父提交：`ef06a41`

```text
fix: 页面样式里的 env(safe-area-inset-*) 按页面窗口取值

桌面浏览器里这些 env() 恒为 0，非 tabBar 页面底部的内容会压在 Home Indicator 上。

- 构建时把渲染层样式和模板里的 env() / constant(safe-area-inset-*) 改写成
  var(--wxa-safe-area-inset-*)，fallback 原样保留
- 宿主创建页面时按窗口位置写入变量：自定义导航栏的页面顶部为状态栏高度，
  非 tabBar 页面底部为底部安全区，其余为 0；在基础库加载前写入，首屏即正确
```

<a id="commit-cdd3c3b2c8f2f62081119f133106452a0d3c4831"></a>

### 13. cdd3c3b

- 完整哈希：`cdd3c3b2c8f2f62081119f133106452a0d3c4831`
- 作者：DBAAZzz
- 作者时间：2026-10-14T16:11:24+08:00
- 提交时间：2026-10-14T16:11:24+08:00
- 来源：原仓库；主线
- 父提交：`e57606f`

```text
test: @import 的共享样式文件参与编译
```

<a id="commit-15f20356176769c7e7fda86e6c5c384b6ed95589"></a>

### 14. 15f2035

- 完整哈希：`15f20356176769c7e7fda86e6c5c384b6ed95589`
- 作者：DBAAZzz
- 作者时间：2026-10-14T16:12:59+08:00
- 提交时间：2026-10-14T16:12:59+08:00
- 来源：原仓库；主线
- 父提交：`cdd3c3b`

```text
fix: 项目里的 wxss 全部交给 wcsc，@import 的共享样式不再报找不到

只传页面/组件样式和 app.wxss 时，被引用的 common/main.wxss（uni-app 产物）
等文件不在 wcsc 的输入里，编译报 path not found。与开发者工具一致改为全部传入。
```

<a id="commit-0ce302b44a792d4e4de6d1649309000a4bdecaf9"></a>

### 15. 0ce302b

- 完整哈希：`0ce302b44a792d4e4de6d1649309000a4bdecaf9`
- 作者：DBAAZzz
- 作者时间：2026-10-14T16:18:03+08:00
- 提交时间：2026-10-14T16:18:03+08:00
- 来源：原仓库；主线
- 父提交：`15f2035`

```text
test: setup 拦截请求（network.routes）的验收场景
```

<a id="commit-4c3e760b4e82c027d79f2971914f9f85cbdf0d16"></a>

### 16. 4c3e760

- 完整哈希：`4c3e760b4e82c027d79f2971914f9f85cbdf0d16`
- 作者：DBAAZzz
- 作者时间：2026-10-14T16:20:49+08:00
- 提交时间：2026-10-14T16:20:49+08:00
- 来源：原仓库；主线
- 父提交：`0ce302b`

```text
feat: setup 支持拦截 wx.request（network.routes）

规则写成 '[请求方法 ]地址'，* 匹配一段路径、** 匹配任意内容，可以不写域名按路径匹配；
值是响应或按请求返回响应的函数，run 里可用 wxa.route 添加。命中时控制台打印拦截记录，
没匹配上的请求照常发出。用于每次启动都静默登录、需要后端换 token 的项目。
```

<a id="commit-541f71e37a35ce3093c51b82a03aa8a5f4b44594"></a>

### 17. 541f71e

- 完整哈希：`541f71e37a35ce3093c51b82a03aa8a5f4b44594`
- 作者：DBAAZzz
- 作者时间：2026-10-14T16:31:27+08:00
- 提交时间：2026-10-14T16:31:27+08:00
- 来源：原仓库；主线
- 父提交：`4c3e760`

```text
test: 拦截规则模拟网络延迟，延迟中可以 abort
```

<a id="commit-bbe28b199dd6d5f809a037c40dc433e481a25107"></a>

### 18. bbe28b1

- 完整哈希：`bbe28b199dd6d5f809a037c40dc433e481a25107`
- 作者：DBAAZzz
- 作者时间：2026-10-14T16:32:28+08:00
- 提交时间：2026-10-14T16:32:28+08:00
- 来源：原仓库；主线
- 父提交：`541f71e`

```text
feat: 拦截规则支持 delay 模拟网络耗时

拦截的响应立即返回会比真机早到，暴露业务代码依赖网络耗时的时序假设
（如登录回调里读 getCurrentPages()[0]）。延迟期间请求被 abort 或超时时以失败结束。
```

<a id="commit-ca1c896935885966cfa6cd39a43f19737219c2fb"></a>

### 19. ca1c896

- 完整哈希：`ca1c896935885966cfa6cd39a43f19737219c2fb`
- 作者：DBAAZzz
- 作者时间：2026-10-14T17:11:03+08:00
- 提交时间：2026-10-14T17:11:03+08:00
- 来源：原仓库；主线
- 父提交：`bbe28b1`

```text
feat: 模拟器可按窗口缩放手机，页面隐藏滚动条

- 手动打开时默认适应窗口，放不下时整体缩小手机；自动化环境默认 1:1，截图即真实尺寸
- 页面和滚动容器不显示滚动条、不占页面宽度，与真机的浮层滚动条一致
```

<a id="commit-a7fc30c7583649e866f5648b9851e44d54b7e131"></a>

### 20. a7fc30c

- 完整哈希：`a7fc30c7583649e866f5648b9851e44d54b7e131`
- 作者：DBAAZzz
- 作者时间：2026-10-14T17:11:03+08:00
- 提交时间：2026-10-14T17:11:03+08:00
- 来源：原仓库；主线
- 父提交：`ca1c896`

```text
docs: 说明伴生 SDK 子包占位的设计
```

<a id="commit-c012b856de3f49831774e5dd9b69bfd0f71143ed"></a>

### 21. c012b85

- 完整哈希：`c012b856de3f49831774e5dd9b69bfd0f71143ed`
- 作者：DBAAZzz
- 作者时间：2026-10-14T17:11:03+08:00
- 提交时间：2026-10-14T17:11:03+08:00
- 来源：原仓库；主线
- 父提交：`a7fc30c`

```text
docs: 真实 wx.login code 获取方案调研
```

<a id="commit-ad604212a165d31f9843bcbc3bc7e35845d3dd50"></a>

### 22. ad60421

- 完整哈希：`ad604212a165d31f9843bcbc3bc7e35845d3dd50`
- 作者：DBAAZzz
- 作者时间：2026-10-14T18:15:17+08:00
- 提交时间：2026-10-14T18:15:17+08:00
- 来源：原仓库；主线
- 父提交：`c012b85`

```text
test: 旧版 canvas 绘制、导出图片与拍照的验收场景
```

<a id="commit-e6f4eb9b327aa5d7391034aba438620361cc674c"></a>

### 23. e6f4eb9

- 完整哈希：`e6f4eb9b327aa5d7391034aba438620361cc674c`
- 作者：DBAAZzz
- 作者时间：2026-10-14T18:21:55+08:00
- 提交时间：2026-10-14T18:21:55+08:00
- 来源：原仓库；主线
- 父提交：`ad60421`

```text
fix: 旧版 canvas 可以绘制：不指定目标的 publish 发给所有页面，内置组件样式在首屏渲染前注入
```

<a id="commit-9ea9de3144ae7cf7ca422590e6b93a9a63881d9f"></a>

### 24. 9ea9de3

- 完整哈希：`9ea9de3144ae7cf7ca422590e6b93a9a63881d9f`
- 作者：DBAAZzz
- 作者时间：2026-10-14T18:22:51+08:00
- 提交时间：2026-10-14T18:22:51+08:00
- 来源：原仓库；主线
- 父提交：`e6f4eb9`

```text
feat: canvas 导出与拍照的临时文件存到开发服务器，返回可直接显示的地址
```

<a id="commit-9a2e9c2dd1dcb045f69c21a09392a3af07acbfc9"></a>

### 25. 9a2e9c2

- 完整哈希：`9a2e9c2dd1dcb045f69c21a09392a3af07acbfc9`
- 作者：DBAAZzz
- 作者时间：2026-10-14T18:26:50+08:00
- 提交时间：2026-10-14T18:26:50+08:00
- 来源：原仓库；主线
- 父提交：`9ea9de3`

```text
test: picker 选择器（普通、日期、时间、多列、地区）的验收场景
```

<a id="commit-5473f377b21a8c3fb423eb05e8adbbd913720d65"></a>

### 26. 5473f37

- 完整哈希：`5473f377b21a8c3fb423eb05e8adbbd913720d65`
- 作者：DBAAZzz
- 作者时间：2026-10-14T18:35:01+08:00
- 提交时间：2026-10-14T18:35:01+08:00
- 来源：原仓库；主线
- 父提交：`9a2e9c2`

```text
feat: picker 选择器由宿主弹出，支持普通、多列、日期、时间和地区
```

<a id="commit-ab203710f390d733323a012a936820bbb96b1ac2"></a>

### 27. ab20371

- 完整哈希：`ab203710f390d733323a012a936820bbb96b1ac2`
- 作者：DBAAZzz
- 作者时间：2026-10-14T18:36:38+08:00
- 提交时间：2026-10-14T18:36:38+08:00
- 来源：原仓库；主线
- 父提交：`5473f37`

```text
test: web-view 显示网页、切换地址、随页面关闭的验收场景
```

<a id="commit-cc83e3a264c8ed6cbeeea7f7e508b3eefe3a3f94"></a>

### 28. cc83e3a

- 完整哈希：`cc83e3a264c8ed6cbeeea7f7e508b3eefe3a3f94`
- 作者：DBAAZzz
- 作者时间：2026-10-14T18:39:38+08:00
- 提交时间：2026-10-14T18:39:38+08:00
- 来源：原仓库；主线
- 父提交：`ab20371`

```text
feat: web-view 在所在页面里嵌入网页，加载完成触发 load
```

<a id="commit-f511b74101a28ff10b47153c00c47889cf5f0746"></a>

### 29. f511b74

- 完整哈希：`f511b74101a28ff10b47153c00c47889cf5f0746`
- 作者：DBAAZzz
- 作者时间：2026-10-14T18:40:19+08:00
- 提交时间：2026-10-14T18:40:19+08:00
- 来源：原仓库；主线
- 父提交：`cc83e3a`

```text
docs: 原生组件的支持情况与实现方式
```

<a id="commit-ee55cc476a1e42eb49c14aee3d08cd3b2493cd7e"></a>

### 30. ee55cc4

- 完整哈希：`ee55cc476a1e42eb49c14aee3d08cd3b2493cd7e`
- 作者：DBAAZzz
- 作者时间：2026-10-14T18:43:34+08:00
- 提交时间：2026-10-14T18:43:34+08:00
- 来源：原仓库；主线
- 父提交：`f511b74`

```text
test: web-view 换地址的场景由页面自己改 src，不在逻辑层里执行脚本（兼容 2.32.3）
```

<a id="commit-10246d86e3069d0d041586d0e6f9718fc68d2090"></a>

### 31. 10246d8

- 完整哈希：`10246d86e3069d0d041586d0e6f9718fc68d2090`
- 作者：DBAAZzz
- 作者时间：2026-10-14T20:40:32+08:00
- 提交时间：2026-10-14T20:40:32+08:00
- 来源：原仓库；主线
- 父提交：`ee55cc4`

```text
test: web-view 网页内跳转后收到新地址的 load；旧版 canvas 导出图片
```

<a id="commit-4dacf41c06e11a4243b7d894dfc1c58c4fea8ffc"></a>

### 32. 4dacf41

- 完整哈希：`4dacf41c06e11a4243b7d894dfc1c58c4fea8ffc`
- 作者：DBAAZzz
- 作者时间：2026-10-14T20:42:14+08:00
- 提交时间：2026-10-14T20:42:14+08:00
- 来源：原仓库；主线
- 父提交：`10246d8`

```text
fix: web-view 网页内跳转报告真实地址，不再用旧地址触发 load；不再保留已关闭页面的网页引用
```

<a id="commit-34fb10c1f089a94a4aee6e75e73da41c7d732f55"></a>

### 33. 34fb10c

- 完整哈希：`34fb10c1f089a94a4aee6e75e73da41c7d732f55`
- 作者：DBAAZzz
- 作者时间：2026-10-14T18:20:16+08:00
- 提交时间：2026-10-14T18:20:16+08:00
- 来源：原仓库；侧分支
- 父提交：`c012b85`

```text
test: 整页刷新后恢复整个页面栈，手动刷新只恢复当前页
```

<a id="commit-074c8f5cc56506e64f600dd54f87e7b521dc310e"></a>

### 34. 074c8f5

- 完整哈希：`074c8f5cc56506e64f600dd54f87e7b521dc310e`
- 作者：DBAAZzz
- 作者时间：2026-10-14T18:21:59+08:00
- 提交时间：2026-10-14T18:21:59+08:00
- 来源：原仓库；侧分支
- 父提交：`34fb10c`

```text
feat: wxa-runner 触发的整页刷新后恢复整个页面栈

改了无法热更新的文件或热更新失败时，刷新前把页面栈每一页的路径和参数记到 sessionStorage，
启动后先打开第一页再依次 navigateTo 其余页面；已不存在的页面及其之后的不恢复。
开发者手动刷新仍只按地址栏恢复当前页。
```

<a id="commit-14e866293c7956830c3c3f76678491bcd7c2fbb0"></a>

### 35. 14e8662

- 完整哈希：`14e866293c7956830c3c3f76678491bcd7c2fbb0`
- 作者：DBAAZzz
- 作者时间：2026-10-14T18:43:13+08:00
- 提交时间：2026-10-14T18:43:13+08:00
- 来源：原仓库；侧分支
- 父提交：`074c8f5`

```text
test: 恢复途中再次刷新不丢页面；启动失败后手动刷新只恢复当前页（CR 意见）
```

<a id="commit-5cbf3be1ade23b116d427e148af366112a0383bd"></a>

### 36. 5cbf3be

- 完整哈希：`5cbf3be1ade23b116d427e148af366112a0383bd`
- 作者：DBAAZzz
- 作者时间：2026-10-14T18:45:36+08:00
- 提交时间：2026-10-14T18:45:36+08:00
- 来源：原仓库；侧分支
- 父提交：`14e8662`

```text
fix: 恢复页面栈途中再次刷新不丢页面，启动失败后手动刷新只恢复当前页（CR 意见）

- 记下的页面栈在启动时就取出删掉，恢复完成前（含编译、setup 出错没能启动）
  被 wxa-runner 刷新时原样写回；开发者手动刷新不写回，只恢复当前页
- 整段恢复放进同一个路由任务，期间的返回、切 tab 排在恢复之后
- 存储 key 带上 appid，同一标签页换项目时不串用
```

<a id="commit-18bf78d92a41565e865495493162fe38b7e7d7d1"></a>

### 37. 18bf78d

- 完整哈希：`18bf78d92a41565e865495493162fe38b7e7d7d1`
- 作者：DBAAZzz
- 作者时间：2026-10-14T20:48:38+08:00
- 提交时间：2026-10-14T20:48:38+08:00
- 来源：原仓库；主线
- 父提交：`4dacf41`、`5cbf3be`

```text
Merge branch 'feat/restore-page-stack'：整页刷新后恢复页面栈
```

<a id="commit-c130f634da99f604698b9eb24ae40a15b1a5e7e8"></a>

### 38. c130f63

- 完整哈希：`c130f634da99f604698b9eb24ae40a15b1a5e7e8`
- 作者：DBAAZzz
- 作者时间：2026-10-14T21:34:20+08:00
- 提交时间：2026-10-14T21:34:20+08:00
- 来源：原仓库；主线
- 父提交：`18bf78d`

```text
fix: e2e 限制为最多 2 个文件并发，避免多个 Chrome 同时运行时卡死导致 beforeAll 超时
```

<a id="commit-ffed8280397bd85cbda0ab457fcb486a23269249"></a>

### 39. ffed828

- 完整哈希：`ffed8280397bd85cbda0ab457fcb486a23269249`
- 作者：DBAAZzz
- 作者时间：2026-10-15T00:10:20+08:00
- 提交时间：2026-10-15T00:10:20+08:00
- 来源：原仓库；侧分支
- 父提交：`c130f63`

```text
feat: --real-login 用开发者工具的登录态获取真实的 wx.login code 和手机号

- 开发服务器新增 /__wxa__/api/login、/__wxa__/api/phone-number（server/realLogin.ts），
  带着开发者 ticket 请求 servicewechat.com 的 jslogin / jsgetuserwxphone；只允许本机访问并校验 Host 头
- ticket 每次请求重新读取，开发者工具重新登录后不用重启；取当前用户的 ticket 和过期时间，
  没有登录态、已过期、登录数据读取失败分别给出处理办法
- 环境变量 WECHAT_DEV_TICKET 可直接指定 ticket；不用 WXA_ 前缀，避免随 setup 下发给浏览器
- 手机号原样转交微信返回的 data 字符串，基础库从中取 code；未开启时的模拟数据格式相同
- 浏览器端失败时明确返回 fail，不退回模拟数据
```

<a id="commit-84247d6635ea8c6532ea860dd1dd8bf76ba52517"></a>

### 40. 84247d6

- 完整哈希：`84247d6635ea8c6532ea860dd1dd8bf76ba52517`
- 作者：DBAAZzz
- 作者时间：2026-10-15T10:22:45+08:00
- 提交时间：2026-10-15T10:22:45+08:00
- 来源：原仓库；侧分支
- 父提交：`ffed828`

```text
test: 没有开发者工具时使用内置基础库和 miniprogram-compiler 编译器的验收用例

- 基础库：开发者工具有同一版本时用开发者工具的；没有时用内置的 3.7.0（开发者工具只有更旧
  或只有高于 3.7.0 的版本时也是）；指定的版本哪里都没有时列出可用版本并标出内置的
- 开发服务器在没有开发者工具基础库的机器上提供内置的 WAService.js / WAWebview.js
- 编译器：装了开发者工具时用开发者工具的；没有时用 miniprogram-compiler 自带的，并且可以直接执行
- hasDevtools 改名为 hasToolchain：编译器和基础库不再只来自开发者工具
```

<a id="commit-256098865253a72a89665e6d44b80169f3d3b3f9"></a>

### 41. 2560988

- 完整哈希：`256098865253a72a89665e6d44b80169f3d3b3f9`
- 作者：DBAAZzz
- 作者时间：2026-10-15T10:22:45+08:00
- 提交时间：2026-10-15T10:22:45+08:00
- 来源：原仓库；侧分支
- 父提交：`84247d6`

```text
feat: 没有微信开发者工具时（Linux / CI）使用内置基础库和 miniprogram-compiler 的编译器

- 基础库放在单独的 open-wxa/wxa-baselib 仓库，只含 3.7.0 的 WAService.js、WAWebview.js、
  WAVersion.json，作为 extractor 的可选依赖随 pnpm install 安装
- 同一版本优先用开发者工具的；不指定版本时在两者中选最新的兼容版本，默认总是 3.7.0，本地和 CI 一致
- 编译器依次查找 WXA_WCC/WXA_WCSC、开发者工具、miniprogram-compiler（compiler 的可选依赖）；
  npm 包里的 Linux 版没有可执行权限，使用前补上
- miniprogram-compiler 的编译内核为 20200413：页面编译结果与开发者工具相同，模板运行时有少量差异；
  Linux 只有 x86-64 版
- baselib list 标出内置版本，dev 启动时显示基础库来源
```

<a id="commit-87c2877ff6943b807bc252e1346a14cd48deb930"></a>

### 42. 87c2877

- 完整哈希：`87c2877ff6943b807bc252e1346a14cd48deb930`
- 作者：DBAAZzz
- 作者时间：2026-10-15T10:22:45+08:00
- 提交时间：2026-10-15T10:22:45+08:00
- 来源：原仓库；侧分支
- 父提交：`2560988`

```text
ci: GitHub Actions 在 Linux 上跑全部测试

测试前先确认编译器、基础库和 Chrome 都找得到：缺少时依赖它们的用例会自动跳过，CI 却显示通过
```

<a id="commit-14f982753329a2c95e2eaeabf02975844bd158f0"></a>

### 43. 14f9827

- 完整哈希：`14f982753329a2c95e2eaeabf02975844bd158f0`
- 作者：DBAA
- 作者时间：2026-10-15T10:43:47+08:00
- 提交时间：2026-10-15T10:43:47+08:00
- 来源：原仓库；主线
- 父提交：`c130f63`、`87c2877`

```text
Merge branch 'feat/real-auth-minimal'：--real-login 真实登录；没有开发者工具时（Linux / CI）也能运行

PR #1
- --real-login：用开发者工具的登录态获取真实的 wx.login code 和手机号
- 没有开发者工具时，基础库用 open-wxa/wxa-baselib，编译器用 miniprogram-compiler；新增 GitHub Actions 在 Linux 上跑全部测试
```

<a id="commit-19ca28bd200a8ea77e4d0e97ddea222d00609c83"></a>

### 44. 19ca28b

- 完整哈希：`19ca28bd200a8ea77e4d0e97ddea222d00609c83`
- 作者：DBAAZzz
- 作者时间：2026-10-15T11:26:41+08:00
- 提交时间：2026-10-15T11:26:41+08:00
- 来源：原仓库；侧分支
- 父提交：`14f9827`

```text
docs: README 只留帮读者做决定和上手的内容，细节移到 docs/；新增英文 README 和 CONTRIBUTING

- README 从 265 行压缩到 131 行：为什么用（要点）、快速开始（含 CLI 的真实输出）、
  最小用法示例、功能、已知限制
- 细节移到 docs/（只写中文）：cli.md、setup.md、hot-reload.md、testing.md
- 新增 README.en.md，与中文版结构一一对应，开头互相链接；去掉末尾的 English summary
- 维护者内容（目录结构、构建与测试、CI、工作原理）移到 CONTRIBUTING.md
- 删除 docs/ 下的旧文档，代码注释里对它们的引用一并去掉
- 修正过时内容：canvas、相机已支持；补上 --real-login；已知限制补上「未实现的原生 API 返回成功」，
  各条限制链接到对应 issue
- examples/hello-world/README.md 删去过时的 Phase 说明，运行命令改为能用的写法
```

<a id="commit-7c06426d1b4c01f4607b0068686db7c3f0501f8c"></a>

### 45. 7c06426

- 完整哈希：`7c06426d1b4c01f4607b0068686db7c3f0501f8c`
- 作者：DBAAZzz
- 作者时间：2026-10-15T11:30:13+08:00
- 提交时间：2026-10-15T11:30:13+08:00
- 来源：原仓库；侧分支
- 父提交：`19ca28b`

```text
test: showcase 中自己打开的页面先等测试 API 装好再读 ready

测试 API 在宿主页取回 app-info 之后才安装，page.goto 在 load 事件后就返回，CI 上偶尔读到 undefined。
与共用的 open() 一样，先 waitForFunction 等 window.__wxa_test_api__ 出现
```

<a id="commit-b265f0980f583a6660c987437b7dc1c5742f3425"></a>

### 46. b265f09

- 完整哈希：`b265f0980f583a6660c987437b7dc1c5742f3425`
- 作者：DBAA
- 作者时间：2026-10-15T11:34:03+08:00
- 提交时间：2026-10-15T11:34:03+08:00
- 来源：原仓库；主线
- 父提交：`14f9827`、`7c06426`

```text
Merge branch 'docs/readme-funnel'：README 按读者漏斗重写，细节移到 docs/，新增英文 README 和 CONTRIBUTING

PR #12
- README 从 265 行压缩到 131 行，细节移到 docs/（cli、setup、hot-reload、testing，只写中文）
- 新增 README.en.md 和 CONTRIBUTING.md，删除 docs/ 下的旧文档
- 修复 showcase E2E 中读取测试 API 的竞态
```

<a id="commit-b34a60b3c455b8165bccee1ae96a99218308bc4c"></a>

### 47. b34a60b

- 完整哈希：`b34a60b3c455b8165bccee1ae96a99218308bc4c`
- 作者：DBAAZzz
- 作者时间：2026-10-15T11:48:40+08:00
- 提交时间：2026-10-15T11:48:40+08:00
- 来源：原仓库；侧分支
- 父提交：`b265f09`

```text
test: 未实现的原生 API 记入 errors() 的验收用例

- 页面调用未实现的 API 后，errors() 里有一条带 API 名称的记录
- 测试 mock 过的 API、基础库内部的上报类接口不记录
- 同一个 API 只记一次

Refs #2
```

<a id="commit-baed5bc2b75fb8df26eeff138e9bbefa8f721850"></a>

### 48. baed5bc

- 完整哈希：`baed5bc2b75fb8df26eeff138e9bbefa8f721850`
- 作者：DBAAZzz
- 作者时间：2026-10-15T11:53:02+08:00
- 提交时间：2026-10-15T11:53:02+08:00
- 来源：原仓库；侧分支
- 父提交：`b34a60b`

```text
feat: 未实现的原生 API 记入 errors()，测试不再「假通过」

未实现的 API 仍返回成功，以免打断业务代码；同时在 errors() 里记一条，afterEach 里断言
errors() 为空的检查不用改就能发现。

- ApiRegistry 增加 onUnimplemented 回调，和控制台警告一样每个 API 触发一次；
  mock 过的（测试 API 或 setup）和基础库内部的上报类接口不触发
- FrameError 增加 api 字段，值为 API 名称
- docs/testing.md、README 中英文的已知限制说明这一行为

Closes #2
```

<a id="commit-b62e570a055e38679cd32dba218b40da50844a67"></a>

### 49. b62e570

- 完整哈希：`b62e570a055e38679cd32dba218b40da50844a67`
- 作者：DBAAZzz
- 作者时间：2026-10-15T12:20:22+08:00
- 提交时间：2026-10-15T12:20:22+08:00
- 来源：原仓库；侧分支
- 父提交：`baed5bc`

```text
test: 基础库内部调用的原生接口不记入 errors() 的验收用例

代码审查发现基础库自己会调用一些没有实现的原生接口（如 2.32.3 的 getAppContact、
3.3.4 / 3.5.8 渲染层的 loadLibFilesSync），它们被记进了 errors()。

- 在 README 列出的已验证基础库上（本机有哪个测哪个），页面只用已实现的 API 和原生组件时 errors() 为空
- mock 的用例改用真正未实现的 chooseImage：原来的 getClipboardData 已经实现，用例空转
- 逻辑层的记录 webviewId 为 0，与逻辑层的运行时错误一致
- 渲染层先调用过的接口，不影响之后逻辑层调用的上报
- e2e 的 startRunner 可以指定基础库版本

Refs #2
```

<a id="commit-acb02073d49baf0e99e6a23e4bdf363829fddf0e"></a>

### 50. acb0207

- 完整哈希：`acb02073d49baf0e99e6a23e4bdf363829fddf0e`
- 作者：DBAAZzz
- 作者时间：2026-10-15T12:22:37+08:00
- 提交时间：2026-10-15T12:22:37+08:00
- 来源：原仓库；侧分支
- 父提交：`b62e570`

```text
fix: errors() 只记业务代码调用的未实现 wx API，不记基础库内部调用的原生接口

上一版在原生调用这一层记录，分不清业务的 wx.xxx 和基础库自己的调用：2.32.3、3.3.4、
3.5.8 上，页面只用已实现的 API 和原生组件，errors() 里也会出现 getAppContact、
private_getBackgroundFetchData、loadLibFilesSync 等，文档推荐的 afterEach 检查会误报；
记下的名字也不是业务调用的 API，照着提示 mock 也消不掉。

- 业务代码只运行在逻辑层：只记逻辑层发起、名字在该版本 wx 上的调用。在四个已验证版本上
  核对过，误报的内部接口都不在 wx 上，addPhoneContact、chooseImage 等业务 API 都在
- 去重从控制台警告的集合移到 Host：渲染层先调过的接口不再挡住之后业务的调用
- 逻辑层的记录 webviewId 为 0，与逻辑层的运行时错误一致
- 提示和 docs/testing.md 写明：启动阶段就调用的 API 要在 setup 里 mock
- PROJECT_DESIGN.md 补上这条约定

已知缺口：2.32.3 的 wx.addPhoneContact 卡在隐私检查（getAppContact 没有真实数据），
不会调用到 addPhoneContact，所以不记录，与改动前一样

Refs #2
```

<a id="commit-2770d0cc39d3eacd71fb098dd75506d787769615"></a>

### 51. 2770d0c

- 完整哈希：`2770d0cc39d3eacd71fb098dd75506d787769615`
- 作者：DBAAZzz
- 作者时间：2026-10-15T12:55:59+08:00
- 提交时间：2026-10-15T12:55:59+08:00
- 来源：原仓库；主线
- 父提交：`b265f09`、`acb0207`

```text
Merge branch 'feat/unimplemented-api-errors'：业务代码调用未实现的 wx API 时记入 errors()，测试不再「假通过」

PR #14
- 未实现的 wx API 仍返回成功，但业务代码调用时在 errors() 里记一条（api 为 API 名称，每个 API 一次）；
  mock 过的、SILENT_APIS 里的不记
- 只记逻辑层发起、名字在该版本 wx 上的调用：基础库内部调用的原生接口（如 getAppContact、
  loadLibFilesSync）不记，在 2.32.3、3.3.4、3.5.8、3.7.0 上核对过不误报
- docs/testing.md 写明启动阶段就调用的 API 要在 setup 里 mock；README、PROJECT_DESIGN.md 同步
- 已知缺口：2.32.3 的 wx.addPhoneContact 卡在隐私检查，不会记录

Closes #2
```

<a id="commit-b8b03892e075dc91df504c853585f48a4009d2a6"></a>

### 52. b8b0389

- 完整哈希：`b8b03892e075dc91df504c853585f48a4009d2a6`
- 作者：DBAAZzz
- 作者时间：2026-10-15T13:00:00+08:00
- 提交时间：2026-10-15T13:00:11+08:00
- 来源：原仓库；侧分支
- 父提交：`2770d0c`

```text
feat: wxss 改动热替换，不再整页刷新

页面、组件、app.wxss 和被 @import 的样式改动，都在打开着的渲染层里原地替换，
data、页面栈都保留，页面栈里不在前台的页面也一起更新。

- 服务端：任何 .wxss 改动都走样式热替换；渲染层的样式单独下发（/__wxa__/page-styles.js），
  page-frame 由模板和样式两部分拼成
- 浏览器端：重新执行公共样式，再按基础库登记的「路径:组件 class 前缀」重放页面和组件样式，
  原地替换 <style>。不区分改了哪个文件，没改的样式写回相同内容，不用维护 @import 依赖
- 加载时为空的样式表第一次写入内容时会追加在 head 末尾，按登记顺序挪回原位，层叠结果与刷新后一致
- 替换后派发 pageReRender，与基础库自己更新样式时一样（movable-area 等据此重新计算尺寸）
- 不用基础库为 .wxss 登记的 updateWxAppCode 回调：它按组件的方式注入页面样式，页面里合法的
  ID、标签选择器每次都会报警告，page-isolated 的页面还会换成带前缀的另一份样式
- 没有样式表管理器的基础库退回整页刷新
- README 中英文、docs/hot-reload.md 的热更新表格同步

Closes #6
```

<a id="commit-7389b859d5a3c77529e931e57dc968bd0d78cd5f"></a>

### 53. 7389b85

- 完整哈希：`7389b859d5a3c77529e931e57dc968bd0d78cd5f`
- 作者：DBAA
- 作者时间：2026-10-15T13:04:01+08:00
- 提交时间：2026-10-15T13:04:01+08:00
- 来源：原仓库；主线
- 父提交：`2770d0c`、`b8b0389`

```text
Merge branch 'feat/wxss-hot-replace'：wxss 改动热替换，不再整页刷新，data 和页面栈保留

PR #15
- 页面、组件、app.wxss 和被 @import 的样式改动，都在打开着的渲染层里原地替换；data、页面栈保留，不在前台的页面也一起更新
- 不区分改了哪个文件、不维护 @import 依赖：重新执行公共样式，再按基础库登记的「路径:组件 class 前缀」重放全部样式
- 加载时为空的样式表第一次写入后挪回原位，层叠结果与刷新后一致；替换后派发 pageReRender
- 不用基础库为 .wxss 登记的 updateWxAppCode 回调：页面样式会误报警告，page-isolated 页面会换成带前缀的另一份
- 没有样式表管理器的基础库退回整页刷新

Closes #6
```

<a id="commit-a62d04ea28d91c459b1bbdede92aa384c06969da"></a>

### 54. a62d04e

- 完整哈希：`a62d04ea28d91c459b1bbdede92aa384c06969da`
- 作者：DBAAZzz
- 作者时间：2026-10-15T12:19:40+08:00
- 提交时间：2026-10-15T14:03:17+08:00
- 来源：原仓库；侧分支
- 父提交：`7389b85`

```text
test: 文件监听拆出 DevServer 前的单元测试

监听逻辑（防抖合并、内容指纹、新增删除判断、忽略目录、根目录外的 setup 文件）
此前只能靠起浏览器的热更新 e2e 覆盖。用真实临时目录写文件，改动没有报告的情况
用最后写入的哨兵文件确认。

macOS 的 FSEvents 会把开始监听前一刻的写入在 ready 之后补报，建好临时项目后
先等 300ms 再监听，与真实项目（文件早已存在、DevServer 先编译再监听）一致。
```

<a id="commit-21a58c94b5f0601e3c4686fce27da4337483ebad"></a>

### 55. 21a58c9

- 完整哈希：`21a58c94b5f0601e3c4686fce27da4337483ebad`
- 作者：DBAAZzz
- 作者时间：2026-10-15T12:25:55+08:00
- 提交时间：2026-10-15T14:03:17+08:00
- 来源：原仓库；侧分支
- 父提交：`a62d04e`

```text
refactor: 文件监听从 DevServer 拆到 server/watcher.ts

防抖合并、内容指纹、新增删除判断、忽略 node_modules/.git 移到 watchProject，
它只报告「哪些文件变了、有没有新增或删除」；重新编译、热更新还是整页刷新、
编译失败后的整页刷新、广播仍由 DevServer 决定。行为不变。
```

<a id="commit-626016c222110b46aa27201c30a24e94b18dba17"></a>

### 56. 626016c

- 完整哈希：`626016c222110b46aa27201c30a24e94b18dba17`
- 作者：DBAAZzz
- 作者时间：2026-10-15T13:09:18+08:00
- 提交时间：2026-10-15T14:03:17+08:00
- 来源：原仓库；侧分支
- 父提交：`21a58c9`

```text
test: 选图、预览与保存图片的验收用例

- 用户从相册选图后，临时路径能直接作为 image 显示，也能直接用 uploadFile 上传
- 相册和拍摄都可选时先弹菜单；只允许相册时直接打开文件选择框，count 大于 1 时可多选，多选的只取前 count 张
- 用户在菜单里取消、或关掉文件选择框时，页面收到 cancel
- chooseMedia 选图返回 type、tempFilePath、size、fileType；只要视频时明确失败
- previewImage 全屏显示 current 那张，可以切换和关闭
- getImageInfo 读所选图片和包内图片的宽高、格式；saveImageToPhotosAlbum 让浏览器下载

没有经过用户点击就选图时先弹菜单：Playwright 打开页面后宿主一直处于「刚点击过」的状态，
造不出这个场景，放在单元测试里用假的界面验证。

createProject 支持写入 Buffer，测试项目里可以放图片。

Refs #7
```

<a id="commit-f1150d02182a5084f4b0981a59676e1570fef9c6"></a>

### 57. f1150d0

- 完整哈希：`f1150d02182a5084f4b0981a59676e1570fef9c6`
- 作者：DBAAZzz
- 作者时间：2026-10-15T13:19:36+08:00
- 提交时间：2026-10-15T14:03:17+08:00
- 来源：原仓库；侧分支
- 父提交：`626016c`

```text
test: mock 过的未实现 API 用例改用 chooseInvoiceTitle

chooseImage 即将实现，用它验证「mock 过的未实现 API 不记入 errors()」会变成空转：
实现了的 API 本来就不记。换成运行时不会实现的 chooseInvoiceTitle。

Refs #7
```

<a id="commit-765dea1d75d649189951f642a0f16c0ca9ce45f5"></a>

### 58. 765dea1

- 完整哈希：`765dea1d75d649189951f642a0f16c0ca9ce45f5`
- 作者：DBAAZzz
- 作者时间：2026-10-15T13:19:58+08:00
- 提交时间：2026-10-15T14:03:17+08:00
- 来源：原仓库；侧分支
- 父提交：`f1150d0`

```text
feat: 支持选图、预览与保存图片：chooseImage / chooseMedia / previewImage / getImageInfo / saveImageToPhotosAlbum

- chooseImage、chooseMedia 打开浏览器的文件选择框，选中的文件存成开发服务器上的临时文件，
  返回 http 地址，能直接作为 image 显示，也能直接 uploadFile
- 和真机一样，相册和拍摄都可选时先弹菜单；没有经过用户点击时也先弹菜单，
  否则浏览器不打开选择框，回调永远不来
- 用户在菜单里取消或关掉选择框时返回 cancel；选的多于 count 时只取前 count 张
- chooseMedia 只支持图片，只要视频时明确失败
- previewImage 由宿主显示全屏预览层；getImageInfo 读取宽高和格式；
  saveImageToPhotosAlbum 让浏览器下载这张图片
- 保存临时文件抽成 saveTempFile，base64ToTempFilePath 共用
- README 功能表和已知限制、docs/testing.md 的「选择图片」、PROJECT_DESIGN.md 同步更新

Closes #7
```

<a id="commit-66fb5e960c0d00c5ef13d609b54a9969bf153095"></a>

### 59. 66fb5e9

- 完整哈希：`66fb5e960c0d00c5ef13d609b54a9969bf153095`
- 作者：DBAAZzz
- 作者时间：2026-10-15T13:22:12+08:00
- 提交时间：2026-10-15T14:03:17+08:00
- 来源：原仓库；侧分支
- 父提交：`765dea1`

```text
test: downloadFile 下载的网络图片，临时路径要能直接作为 image 显示

现在 downloadFile 返回 blob: 地址，image 组件把它当成页面相对路径，加载 404；
getImageInfo 读网络图片时基础库先 downloadFile，返回的 path 同样显示不出来。

- downloadFile 把下载的文件存成开发服务器上的临时文件，返回它的地址
- 页面用 downloadFile 下载的图片能直接显示
- getImageInfo 读网络图片返回的 path 能直接显示

Refs #7
```

<a id="commit-1447747a0fee02147cb74cfff4a187722b32ba92"></a>

### 60. 1447747

- 完整哈希：`1447747a0fee02147cb74cfff4a187722b32ba92`
- 作者：DBAAZzz
- 作者时间：2026-10-15T13:23:25+08:00
- 提交时间：2026-10-15T14:03:17+08:00
- 来源：原仓库；侧分支
- 父提交：`66fb5e9`

```text
fix: downloadFile 下载的文件存成开发服务器上的临时文件，临时路径能直接显示

此前返回 blob: 地址，image 组件把它当成页面相对路径，加载 404；getImageInfo 读网络图片时
基础库先 downloadFile，返回的 path 同样显示不出来。改为和 canvas 导出、选图一样存到
/__wxa__/tmp，返回 http 地址。扩展名优先取下载地址里的文件名，其次按 Content-Type。

推断扩展名的逻辑抽成 tempFileType，选图共用。

Refs #7
```

<a id="commit-a5a7436061e1cceab072a20c8a70dd170f5265fa"></a>

### 61. a5a7436

- 完整哈希：`a5a7436061e1cceab072a20c8a70dd170f5265fa`
- 作者：DBAAZzz
- 作者时间：2026-10-15T14:09:40+08:00
- 提交时间：2026-10-15T14:09:40+08:00
- 来源：原仓库；主线
- 父提交：`7389b85`、`1447747`

```text
Merge branch 'feat/media-choose'：支持选图、预览与保存图片，downloadFile 的临时路径能直接显示

PR #16
- chooseImage、chooseMedia 打开浏览器的文件选择框，选中的图片存成开发服务器上的临时文件，
  能直接显示和 uploadFile；相册和拍摄都可选、或没有经过用户点击时先弹菜单；取消返回 cancel
- previewImage 由宿主显示全屏预览层；getImageInfo 读宽高和格式；saveImageToPhotosAlbum 让浏览器下载
- chooseMedia 只支持图片，只要视频时明确失败
- downloadFile 下载的文件也存到开发服务器，返回 http 地址：此前的 blob: 地址 image 显示不出来
- 文件监听从 DevServer 拆到 server/watcher.ts，行为不变，补了单元测试

Closes #7
```

<a id="commit-b7427253d80ff6d76a88a3fa36dc1a1b6872c5d0"></a>

### 62. b742725

- 完整哈希：`b7427253d80ff6d76a88a3fa36dc1a1b6872c5d0`
- 作者：DBAAZzz
- 作者时间：2026-10-15T14:21:27+08:00
- 提交时间：2026-10-15T14:21:27+08:00
- 来源：原仓库；主线
- 父提交：`a5a7436`

```text
docs: PROJECT_DESIGN 目录结构补上 watcher.ts、媒体 API 等新增模块

- 文件监听已从 DevServer.ts 拆到 watcher.ts
- server/ 补上原本漏列的 hmr.ts、realLogin.ts、setup.ts
- api/ 补上 media，ui/ 补上图片预览、文件选择框，tests/unit 补上文件监听
```

<a id="commit-bfced3a262fb251982e3a23264ad24f3e794bfc3"></a>

### 63. bfced3a

- 完整哈希：`bfced3a262fb251982e3a23264ad24f3e794bfc3`
- 作者：DBAAZzz
- 作者时间：2026-10-15T15:27:25+08:00
- 提交时间：2026-10-15T15:27:25+08:00
- 来源：原仓库；侧分支
- 父提交：`b742725`

```text
test: 测试 API 读取页面 data、调用页面方法、记录和拦截请求、启动前声明 mock 的验收用例

- pageData 读当前页或页面栈里指定页的 data，跳转后读到新页面
- callPageMethod 调用当前页的方法，参数能更新页面，拿到返回值；方法不存在时报错
- requests 记录小程序发出的请求，被 route 拦截的和经代理转发的都有，可以按规则筛选、清空
- route / unroute 在运行中拦截请求，后加的规则优先
- mock('request') 提示改用 route
- 页面加载前定义的 __wxa_before_launch__ 在 App.onLaunch 之前执行，覆盖 setup 的同名 mock；出错时不启动
- 测试 API 的每个成员都写进 docs/testing.md 的表格，测试 API 和 fixture 的成员悬停都有说明

Refs #4
```

<a id="commit-38c63ebc7cf794573540825f1815bb95f6f8c564"></a>

### 64. 38c63eb

- 完整哈希：`38c63ebc7cf794573540825f1815bb95f6f8c564`
- 作者：DBAAZzz
- 作者时间：2026-10-15T15:31:26+08:00
- 提交时间：2026-10-15T15:31:26+08:00
- 来源：原仓库；侧分支
- 父提交：`bfced3a`

```text
feat: 测试 API 增加 pageData / callPageMethod / route / requests，支持启动前声明 mock

- pageData(path?) 从逻辑层的 getCurrentPages() 读页面 data，去掉基础库加的 __webviewId__；
  callPageMethod 调用当前页的方法，参数先复制到逻辑层的 realm
- 拦截规则在 wx.request 发出时就匹配，并把请求记录下来：被拦截的和经代理转发的都有，
  routedBy 是命中的规则。requests(pattern?) 按 route 的写法筛选
- route / unroute 在运行中增删拦截规则；mock('request') 等不会生效的调用直接报错，提示改用 route
- 宿主在 setup 之后、启动前执行 window.__wxa_before_launch__(api)，出错时同 setup：显示错误、不启动
- WxaTestApi 每个成员都写了注释；docs/testing.md 补上新成员和启动前声明 mock 的用法

Refs #4
```

<a id="commit-466b742eea54ace7dfb48e76e75831b9eecf74e3"></a>

### 65. 466b742

- 完整哈希：`466b742eea54ace7dfb48e76e75831b9eecf74e3`
- 作者：DBAAZzz
- 作者时间：2026-10-15T15:34:33+08:00
- 提交时间：2026-10-15T15:34:33+08:00
- 来源：原仓库；侧分支
- 父提交：`38c63eb`

```text
test: Playwright fixture 的验收用例

用 @open-wxa/wxa-runner-playwright 写，接法与外部项目相同（playwright.config.ts + tests/playwright）：

- 不用手动启动开发服务器，打开页面就能操作当前页；两个 worker 并行，各用例的 Storage 互不影响
- toHavePath / toHavePageData 自动重试，点击跳转后不用手动等待；路径不对时说明停在哪个页面
- 打开页面前 mock 的 API 在 App.onLaunch 里就生效，函数形式在 Node 里执行、能检查参数；
  整页重新加载后 mock 仍在；同步 API 传函数时立即报错；mock 函数抛错时用例失败
- 断言请求体：被拦截的、经代理转发的都能断言；route 的函数按请求体返回响应；
  waitForRequest 超时时列出已发出的请求
- 用例结束时有运行时错误则失败，可以用 wxaCheckErrors 关掉
- 请求体按 Content-Type 解析（JSON、表单），解析不了的原样返回

Refs #4
```

<a id="commit-26d36d4c5704631e4ad7a36ae68d9736848c8cdd"></a>

### 66. 26d36d4

- 完整哈希：`26d36d4c5704631e4ad7a36ae68d9736848c8cdd`
- 作者：DBAAZzz
- 作者时间：2026-10-15T15:39:15+08:00
- 提交时间：2026-10-15T15:39:15+08:00
- 来源：原仓库；侧分支
- 父提交：`466b742`

```text
test: 页面里没处理的错误记入 errors() 时要保留原本的 message 和 stack

现在 message 前面多了 "Error: "，stack 丢失：错误对象来自 iframe，宿主跨 realm 判断 instanceof Error 不成立。
fixture 在用例结束时检查 errors()，报错信息里需要能看到错误出在哪。

另外 fixture 用例的小程序补上 requiredPrivateInfos：没声明时基础库直接让 getLocation 失败，走不到 mock。

Refs #4
```

<a id="commit-4659af7b66f792160d095bc7c704a476369ccf91"></a>

### 67. 4659af7

- 完整哈希：`4659af7b66f792160d095bc7c704a476369ccf91`
- 作者：DBAAZzz
- 作者时间：2026-10-15T15:39:26+08:00
- 提交时间：2026-10-15T15:39:26+08:00
- 来源：原仓库；侧分支
- 父提交：`26d36d4`

```text
fix: iframe 里抛出的错误记入 errors() 时保留原本的 message 和 stack

逻辑层、渲染层的错误对象属于 iframe 的 realm，宿主里 instanceof Error 不成立，
此前按普通值处理：message 变成 "Error: xxx"，stack 丢失。改用 Object.prototype.toString 判断。

Refs #4
```

<a id="commit-6cbe315ca05bcd3376d539bcf504c819df879a4a"></a>

### 68. 6cbe315

- 完整哈希：`6cbe315ca05bcd3376d539bcf504c819df879a4a`
- 作者：DBAAZzz
- 作者时间：2026-10-15T15:40:35+08:00
- 提交时间：2026-10-15T15:40:35+08:00
- 来源：原仓库；侧分支
- 父提交：`4659af7`

```text
feat: 新增 @open-wxa/wxa-runner-playwright：Playwright fixture

外部项目装上依赖、写好 playwright.config.ts 就能跑 E2E，不用自己启动开发服务器：

- 每个 worker 启动一个开发服务器（随机端口、不监听文件），所有用例共用，编译只做一次；
  core 是普通依赖，浏览器里的运行时和 fixture 一定是同一个版本
- miniProgram：open 打开页面并等启动完成（编译、setup 出错时直接报错），current 始终指向当前页，
  其余成员转发测试 API，类型复用 WxaTestApi 的注释
- mock / route 的声明保存在 Node 侧，页面每次加载时经 __wxa_before_launch__ 取回：
  打开页面前声明的在 App.onLaunch 里就生效，整页重新加载后也还在。函数形式在 Node 里执行，
  经 page.exposeFunction 调用；同步 API 不能传函数。处理函数抛错时用例结束后失败，
  避免写在里面的断言失败了用例却通过
- requests / waitForRequest 返回按 Content-Type 解析好的 body；等不到时列出已发出的请求
- expect(miniProgram).toHavePath / toHavePageData 自动重试
- 用例结束时检查 errors() 为空，wxaCheckErrors 可以关掉

仓库自己的 tests/playwright 用这个包写，CI 里跑 pnpm test:playwright。

Refs #4
```

<a id="commit-a5b288863d6a5b389cfaa136f47c3e95447d9912"></a>

### 69. a5b2888

- 完整哈希：`a5b288863d6a5b389cfaa136f47c3e95447d9912`
- 作者：DBAAZzz
- 作者时间：2026-10-15T15:43:55+08:00
- 提交时间：2026-10-15T15:43:55+08:00
- 来源：原仓库；侧分支
- 父提交：`6cbe315`

```text
docs: 在 Playwright 中测试改为以 fixture 为主，补上不用 fixture 时的 webServer 接法

- docs/testing.md：先讲 fixture（配置、mock 和 route 传函数的限制、配置项），
  再讲直接使用测试 API：只用 webServer 的最小配置、测试 API 表格、__wxa_before_launch__
- 直接使用测试 API 的示例先等测试 API 装好再读 ready
- packages/playwright/README.md：npm 上的说明，含不用 fixture 的接法
- README 的测试示例改用 fixture；PROJECT_DESIGN 的 Phase 3 记下为什么最终做成了包；CONTRIBUTING 补上 pnpm test:playwright

Refs #4
```

<a id="commit-759587707162555ebbb20d10095d4cfdb4198a9f"></a>

### 70. 7595877

- 完整哈希：`759587707162555ebbb20d10095d4cfdb4198a9f`
- 作者：DBAAZzz
- 作者时间：2026-10-15T16:10:01+08:00
- 提交时间：2026-10-15T16:10:01+08:00
- 来源：原仓库；侧分支
- 父提交：`a5b2888`

```text
test: CR 意见的验收用例

- 请求发出后马上 unroute，已发出的请求仍由原来的 Node 函数处理（现在报「拦截规则已删除」）
- 基础库同步调用的 getSystemInfo、getMenuButtonBoundingClientRect 传函数时立即报错（现在只认 Sync 后缀）
- 再次 open() 之前出现的运行时错误，errors() 和用例结束时的检查都看得到（现在随重新加载丢失）
- open() 不存在的页面时报错（现在静默打开首页）；页面参数里带 ? 时原样传给页面（现在被截断）
- 撤销 setup 声明的 mock、拦截后再次 open()，不会恢复（现在 setup 重新执行后又回来了）
- 「撤销 mock 后恢复内置实现」改为断言内置的 code：原来的断言在文本为空时就通过，测不出 unmock 失效
- 页面里没处理的 DOMException 记入 errors() 时 message 是原本的（现在是 "AbortError: ..."）
- 宿主只保留最近 1000 个请求记录（现在没有上限）
- fixture 启动开发服务器时，setup 等路径参数相对 Playwright 配置文件所在目录（现在相对运行命令的目录）

Refs #4
```

<a id="commit-48df8f49a08d62fd956f293db59ecd475d7e9770"></a>

### 71. 48df8f4

- 完整哈希：`48df8f49a08d62fd956f293db59ecd475d7e9770`
- 作者：DBAAZzz
- 作者时间：2026-10-15T16:11:39+08:00
- 提交时间：2026-10-15T16:11:39+08:00
- 来源：原仓库；侧分支
- 父提交：`7595877`

```text
fix: errors() 记录 DOMException 等错误时保留 message；请求记录只保留最近 1000 个

- 上次按 [object Error] 判断，DOMException、自定义了 toStringTag 的 Error 子类仍按普通值处理，
  message 变成 "AbortError: xxx"、stack 丢失。改为看有没有字符串类型的 message
- 宿主平时调试、不跑测试时也记录每个 wx.request（含请求体），轮询接口会让内存一直增长。
  记录交给 RequestLog，只保留最近 1000 个

Refs #4
```

<a id="commit-292ed93d435205f9067ea2202ac28c0c9baa9a86"></a>

### 72. 292ed93

- 完整哈希：`292ed93d435205f9067ea2202ac28c0c9baa9a86`
- 作者：DBAAZzz
- 作者时间：2026-10-15T16:18:11+08:00
- 提交时间：2026-10-15T16:18:11+08:00
- 来源：原仓库；侧分支
- 父提交：`48df8f4`

```text
fix: fixture 按 CR 意见修正 mock / route 的重放、open() 和开发服务器参数

- mock、unmock、route、unroute 按调用顺序记下，页面加载时在 setup 之后重放：撤销 setup 声明的
  mock、拦截后再次 open() 不会恢复。Node 里的处理函数按编号保存、撤销后也保留，
  已经发出的请求、调用仍由原来的函数处理，不再报「拦截规则已删除」
- getSystemInfo、getMenuButtonBoundingClientRect 由基础库同步调用（wx.getWindowInfo、getSystemInfoSync 等都经过
  getSystemInfo），和 Sync 结尾的一样不能传函数
- open() 前先取出当前页面的 errors()，errors() 和用例结束时的检查都包含重新加载前的错误
- open() 的页面不在 app.json 里时报错，不再静默打开首页；参数只按第一个 ? 分开
- wxaServerOptions 里的 setup、baseLibCacheDir 也相对 Playwright 配置文件所在目录（server.ts）
- 文档写明 wxaProject、wxaServerOptions 只能在配置文件或用例文件顶层的 test.use 里修改

Refs #4
```

<a id="commit-24ad8f698aac58c2215d811ec53461ee458d3888"></a>

### 73. 24ad8f6

- 完整哈希：`24ad8f698aac58c2215d811ec53461ee458d3888`
- 作者：DBAA
- 作者时间：2026-10-15T16:33:35+08:00
- 提交时间：2026-10-15T16:33:35+08:00
- 来源：原仓库；主线
- 父提交：`b742725`、`292ed93`

```text
Merge branch 'feat/playwright-fixture'：提供 Playwright fixture 包，读取页面 data、断言请求

PR #17
- 新包 @open-wxa/wxa-runner-playwright：每个 worker 启动开发服务器，用例里拿到 miniProgram；
  mock / route 打开页面前声明即在 App.onLaunch 里生效，函数形式在 Node 里执行；
  toHavePath / toHavePageData 自动重试；waitForRequest 断言请求体；用例结束时检查运行时错误
- 测试 API 新增 pageData、callPageMethod、route / unroute、requests / clearRequests，
  启动前执行 window.__wxa_before_launch__；WxaTestApi 每个成员都有注释
- errors() 记录 iframe 里的错误时保留原本的 message 和 stack
- docs/testing.md 以 fixture 为主，补上只用 webServer 的接法；CI 增加 pnpm test:playwright

Refs #4
```

<a id="commit-4f1eaba8fa858a7e2d58ff924526afa399fc0f79"></a>

### 74. 4f1eaba

- 完整哈希：`4f1eaba8fa858a7e2d58ff924526afa399fc0f79`
- 作者：DBAAZzz
- 作者时间：2026-10-17T13:28:34+08:00
- 提交时间：2026-10-17T13:28:34+08:00
- 来源：原仓库；侧分支
- 父提交：`24ad8f6`

```text
feat: 命令行包改名为 wxa-runner，各包补上发布到 npm 需要的字段

- 命令行包名不带 scope，npx wxa-runner 即可使用
- 补上 license、repository、engines；publishConfig 设为公开发布，固定发到 registry.npmjs.org
- 内置基础库固定到 wxa-baselib 的一个提交，不再跟着默认分支变
- wxa-runner --version 读 package.json
```

<a id="commit-90642490348b5b50f17761035c4fa7db2130a5e1"></a>

### 75. 9064249

- 完整哈希：`90642490348b5b50f17761035c4fa7db2130a5e1`
- 作者：DBAAZzz
- 作者时间：2026-10-17T13:28:43+08:00
- 提交时间：2026-10-17T13:28:43+08:00
- 来源：原仓库；侧分支
- 父提交：`4f1eaba`

```text
feat: 推送 v* tag 时由 GitHub Actions 发布到 npm，CI 里打包试装

- scripts/release.mjs：打包、像外部用户一样在新目录里用 npm 安装并启动示例项目、按依赖顺序发布，
  npm 上已有的版本跳过；CI 和首次手动发布共用
- release.yml：先跑一遍 CI 再发布，认证用 Trusted Publishing，不需要 npm token
- ci.yml 最后执行 release.mjs --dry-run，在 Linux 上确认用上内置基础库和 miniprogram-compiler
```

<a id="commit-d7518a810111be7be075d608a2dd2c1c367bc576"></a>

### 76. d7518a8

- 完整哈希：`d7518a810111be7be075d608a2dd2c1c367bc576`
- 作者：DBAAZzz
- 作者时间：2026-10-17T13:28:43+08:00
- 提交时间：2026-10-17T13:28:43+08:00
- 来源：原仓库；侧分支
- 父提交：`9064249`

```text
docs: 安装说明改为从 npm 安装，各包补上 README，CONTRIBUTING 补上发布流程
```

<a id="commit-4927bd178c30d970e378f273fc3cf88a47fd95c3"></a>

### 77. 4927bd1

- 完整哈希：`4927bd178c30d970e378f273fc3cf88a47fd95c3`
- 作者：DBAA
- 作者时间：2026-10-17T13:37:01+08:00
- 提交时间：2026-10-17T13:37:01+08:00
- 来源：原仓库；主线
- 父提交：`24ad8f6`、`d7518a8`

```text
Merge branch 'feat/npm-publish'：发布到 npm，npx wxa-runner 即可使用

PR #19
- 命令行包改名为 wxa-runner（不带 scope），npx wxa-runner dev <项目> 即可使用
- 各包补上 license、repository、engines、publishConfig；内置基础库固定到 wxa-baselib 的提交 2c167c2
- scripts/release.mjs：打包、在新目录里用 npm 安装并启动示例项目、按依赖顺序发布；CI 和首次手动发布共用
- release.yml：推送 v* tag 时先跑 CI 再发布，认证用 Trusted Publishing；ci.yml 在 Linux 上打包试装
- 安装说明改为从 npm 安装，各包补上 README，CONTRIBUTING 补上发布流程

Refs #3
```

<a id="commit-168bdfc91cc5506867a1427bdfa2bf4f4a8b0af4"></a>

### 78. 168bdfc

- 完整哈希：`168bdfc91cc5506867a1427bdfa2bf4f4a8b0af4`
- 作者：DBAAZzz
- 作者时间：2026-10-17T17:01:56+08:00
- 提交时间：2026-10-17T17:02:03+08:00
- 来源：原仓库；侧分支
- 父提交：`4927bd1`

```text
test: 新版基础库隔离上下文、基础库内部请求、业务域名、忽略列表的验收用例
```

<a id="commit-0729521aaa9b5fb790c4d1508afa6878c327c135"></a>

### 79. 0729521

- 完整哈希：`0729521aaa9b5fb790c4d1508afa6878c327c135`
- 作者：DBAAZzz
- 作者时间：2026-10-17T17:01:56+08:00
- 提交时间：2026-10-17T17:02:28+08:00
- 来源：原仓库；侧分支
- 父提交：`168bdfc`

```text
feat: 支持 3.7.1 起的基础库：模拟 WeixinJSContext，业务代码运行在隔离的子上下文里

- 默认仍选 ≤ 3.7.0；更高的版本用 --baselib 或新增的环境变量 WXA_BASELIB 指定，全部测试在 3.7.1 / 3.8.8 上通过
- 交给逻辑层的值按业务代码所在的上下文克隆：instanceof 成立，事件里的数组能直接 setData
- 热更新改用 script 标签执行代码，新版基础库会删掉 eval
- 基础库自己的网络请求（数据上报、配置拉取）不再发往网络；从 getAppContact 拉业务域名时也明确失败
- 基础库脚本通过 source map 加入 DevTools 的忽略列表
```

<a id="commit-b229ae4877f35a19804925086740c3e9d68b44bc"></a>

### 80. b229ae4

- 完整哈希：`b229ae4877f35a19804925086740c3e9d68b44bc`
- 作者：DBAA
- 作者时间：2026-10-17T17:09:01+08:00
- 提交时间：2026-10-17T17:09:01+08:00
- 来源：原仓库；主线
- 父提交：`4927bd1`、`0729521`

```text
Merge branch 'feat/isolated-context-spike'：支持 3.7.1 起的基础库，业务代码运行在隔离的子上下文里

PR #20
- runtime/context.ts 模拟原生 WeixinJSContext：子上下文是逻辑层里的同源 iframe，业务代码在名为 app 的子上下文里执行；
  启动卡在某一步时超时报告停在哪一步
- 默认仍选 ≤ 3.7.0；更高的版本用 --baselib 或新增的环境变量 WXA_BASELIB 指定，全部测试在 3.8.8 上通过
- 交给逻辑层的值按业务代码所在的上下文克隆；热更新改用 script 标签执行代码
- 基础库自己的网络请求不再发往网络；从 getAppContact 拉业务域名时也明确失败
- 基础库脚本通过 source map 加入 DevTools 的忽略列表

Refs #9
```

<a id="commit-2a98b084c05b50aca118b979b593f10af078d89d"></a>

### 81. 2a98b08

- 完整哈希：`2a98b084c05b50aca118b979b593f10af078d89d`
- 作者：DBAAZzz
- 作者时间：2026-10-17T17:10:51+08:00
- 提交时间：2026-10-17T17:10:51+08:00
- 来源：原仓库；主线
- 父提交：`b229ae4`

```text
chore: 0.2.0
```

<a id="commit-a92deab1d6c54aa0088b81e23b42b29891006acb"></a>

### 82. a92deab

- 完整哈希：`a92deab1d6c54aa0088b81e23b42b29891006acb`
- 作者：DBAAZzz
- 作者时间：2026-10-17T18:02:21+08:00
- 提交时间：2026-10-17T18:02:21+08:00
- 来源：原仓库；侧分支
- 父提交：`2a98b08`

```text
test: 真实登录失败时页面在手机外面提示开发者的验收用例
```

<a id="commit-9c1214970a016bb9fc0cb9b827a8f8b20492c7fb"></a>

### 83. 9c12149

- 完整哈希：`9c1214970a016bb9fc0cb9b827a8f8b20492c7fb`
- 作者：DBAAZzz
- 作者时间：2026-10-17T18:02:21+08:00
- 提交时间：2026-10-17T18:02:21+08:00
- 来源：原仓库；侧分支
- 父提交：`a92deab`

```text
feat: 真实登录失败时在页面右上角提示原因，不再只能翻控制台
```

<a id="commit-0a39ee12d3284abf5deac5a1a8ff92770947f4ba"></a>

### 84. 0a39ee1

- 完整哈希：`0a39ee12d3284abf5deac5a1a8ff92770947f4ba`
- 作者：DBAAZzz
- 作者时间：2026-10-17T20:17:48+08:00
- 提交时间：2026-10-17T20:17:48+08:00
- 来源：原仓库；主线
- 父提交：`2a98b08`、`9c12149`

```text
Merge branch 'feat/real-login-notice'：真实登录失败时在页面右上角提示原因
```

<a id="commit-7cb2fd3ac38ad5647881aae78c2a5b58f542f537"></a>

### 85. 7cb2fd3

- 完整哈希：`7cb2fd3ac38ad5647881aae78c2a5b58f542f537`
- 作者：DBAAZzz
- 作者时间：2026-10-17T20:17:48+08:00
- 提交时间：2026-10-17T20:17:48+08:00
- 来源：原仓库；主线
- 父提交：`0a39ee1`

```text
docs: README 不再把热更新列为选用理由，开发者工具打开热重载后同样能局部更新
```

<a id="commit-1678d53fbc9eac4858cdc12916d0dc35b7e23d47"></a>

### 86. 1678d53

- 完整哈希：`1678d53fbc9eac4858cdc12916d0dc35b7e23d47`
- 作者：DBAAZzz
- 作者时间：2026-10-17T20:17:59+08:00
- 提交时间：2026-10-17T20:17:59+08:00
- 来源：原仓库；主线
- 父提交：`7cb2fd3`

```text
chore: 0.2.1
```

<a id="commit-77f728738520ff8319d1f5c1e2231feb378bf931"></a>

### 87. 77f7287

- 完整哈希：`77f728738520ff8319d1f5c1e2231feb378bf931`
- 作者：DBAAZzz
- 作者时间：2026-10-17T22:16:15+08:00
- 提交时间：2026-10-17T22:16:15+08:00
- 来源：原仓库；侧分支
- 父提交：`1678d53`

```text
test: 页面和组件里的旧版 canvas 画临时文件图片后能读回图片颜色的验收用例
```

<a id="commit-e5de0cfc224066627948e14f38056054f0c2268f"></a>

### 88. e5de0cf

- 完整哈希：`e5de0cfc224066627948e14f38056054f0c2268f`
- 作者：DBAAZzz
- 作者时间：2026-10-17T22:20:41+08:00
- 提交时间：2026-10-17T22:20:41+08:00
- 来源：原仓库；侧分支
- 父提交：`77f7287`

```text
fix: 旧版 canvas 能画出临时文件里的图片：转发绘制指令时把临时文件地址换成根路径，基础库不再当成网络图片跳过
```

<a id="commit-827ddf4ce3ae9eca87da2812cb9a61f97a1b083e"></a>

### 89. 827ddf4

- 完整哈希：`827ddf4ce3ae9eca87da2812cb9a61f97a1b083e`
- 作者：DBAA
- 作者时间：2026-10-17T23:39:25+08:00
- 提交时间：2026-10-17T23:39:25+08:00
- 来源：原仓库；主线
- 父提交：`1678d53`、`e5de0cf`

```text
Merge branch 'fix/legacy-canvas-draw-temp-file'：旧版 canvas 能画出临时文件里的图片
```

<a id="commit-9824883087d5593117dbbb40b5a4b1e14e907d5a"></a>

### 90. 9824883

- 完整哈希：`9824883087d5593117dbbb40b5a4b1e14e907d5a`
- 作者：DBAAZzz
- 作者时间：2026-10-17T22:33:59+08:00
- 提交时间：2026-10-17T22:33:59+08:00
- 来源：原仓库；侧分支
- 父提交：`1678d53`

```text
test: 临时文件能查到大小、能保存成文件并管理保存记录的验收用例
```

<a id="commit-c4c00fc1e306ad7a5dc6abd29368dedf8742fbb5"></a>

### 91. c4c00fc

- 完整哈希：`c4c00fc1e306ad7a5dc6abd29368dedf8742fbb5`
- 作者：DBAAZzz
- 作者时间：2026-10-17T22:38:51+08:00
- 提交时间：2026-10-17T22:38:51+08:00
- 来源：原仓库；侧分支
- 父提交：`9824883`

```text
fix: 临时文件能用 getFileInfo 查到大小，saveFile 等保存文件的接口按真机行为实现，Painter 的图片缓存不再报错
```

<a id="commit-eaf54dc631362f2fa368d4bf7d2053ca9a0b53f1"></a>

### 92. eaf54dc

- 完整哈希：`eaf54dc631362f2fa368d4bf7d2053ca9a0b53f1`
- 作者：DBAA
- 作者时间：2026-10-17T23:39:33+08:00
- 提交时间：2026-10-17T23:39:33+08:00
- 来源：原仓库；主线
- 父提交：`827ddf4`、`c4c00fc`

```text
Merge branch 'fix/temp-file-apis'：临时文件能用 getFileInfo 查大小，saveFile 等保存文件的接口按真机行为实现
```

<a id="commit-2485efa69dbc01ee57d079fc49bb2fc48716d250"></a>

### 93. 2485efa

- 完整哈希：`2485efa69dbc01ee57d079fc49bb2fc48716d250`
- 作者：DBAAZzz
- 作者时间：2026-10-17T23:10:40+08:00
- 提交时间：2026-10-17T23:10:40+08:00
- 来源：原仓库；侧分支
- 父提交：`1678d53`

```text
ci: 合并到 main 后由 release-please 开发布 PR，合并发布 PR 即自动发布到 npm，并生成 CHANGELOG
```

<a id="commit-63b8316141bc56f3f17a4df9c6beda1ef43e62c5"></a>

### 94. 63b8316

- 完整哈希：`63b8316141bc56f3f17a4df9c6beda1ef43e62c5`
- 作者：DBAA
- 作者时间：2026-10-17T23:39:42+08:00
- 提交时间：2026-10-17T23:39:42+08:00
- 来源：原仓库；主线
- 父提交：`eaf54dc`、`2485efa`

```text
Merge branch 'ci/release-please'：合并到 main 后由 release-please 开发布 PR，合并发布 PR 即自动发布到 npm
```

<a id="commit-9990eee4e6c1d7656ca87b2adb8dd15c0ba19472"></a>

### 95. 9990eee

- 完整哈希：`9990eee4e6c1d7656ca87b2adb8dd15c0ba19472`
- 作者：github-actions[bot]
- 作者时间：2026-10-17T23:41:11+08:00
- 提交时间：2026-10-17T23:41:11+08:00
- 来源：原仓库；主线
- 父提交：`63b8316`

```text
chore: release 0.2.2 (#24)

Co-authored-by: github-actions[bot] <41898282+github-actions[bot]@users.noreply.github.com>
```

<a id="commit-5fea57f19209c327e6b2184a860c0b21f4d06438"></a>

### 96. 5fea57f

- 完整哈希：`5fea57f19209c327e6b2184a860c0b21f4d06438`
- 作者：DBAAZzz
- 作者时间：2026-10-17T23:55:50+08:00
- 提交时间：2026-10-17T23:55:50+08:00
- 来源：原仓库；侧分支
- 父提交：`9990eee`

```text
test: 使用 miniprogram-compiler 的编译器时任何时刻编译都不会崩溃的回归用例
```

<a id="commit-b99e2d9a88c8bb227edab16c216dfa95f351ab47"></a>

### 97. b99e2d9

- 完整哈希：`b99e2d9a88c8bb227edab16c216dfa95f351ab47`
- 作者：DBAAZzz
- 作者时间：2026-10-17T23:58:56+08:00
- 提交时间：2026-10-17T23:58:56+08:00
- 来源：原仓库；侧分支
- 父提交：`5fea57f`

```text
fix: 没装开发者工具时（Linux、CI）偶发 wcc 编译崩溃：组件配置的分隔符固定为 4 位数字，不再取自当前毫秒数
```

<a id="commit-d006989d1c2f10b0684690b5f9359009ce1c2566"></a>

### 98. d006989

- 完整哈希：`d006989d1c2f10b0684690b5f9359009ce1c2566`
- 作者：DBAA
- 作者时间：2026-10-18T00:02:47+08:00
- 提交时间：2026-10-18T00:02:47+08:00
- 来源：原仓库；主线
- 父提交：`9990eee`、`b99e2d9`

```text
Merge branch 'fix/wcc-split'：没装开发者工具时（Linux、CI）偶发 wcc 编译崩溃
```

<a id="commit-de78d1a7b7b7e245b60776d1116336d33bcbceba"></a>

### 99. de78d1a

- 完整哈希：`de78d1a7b7b7e245b60776d1116336d33bcbceba`
- 作者：github-actions[bot]
- 作者时间：2026-10-18T00:09:57+08:00
- 提交时间：2026-10-18T00:09:57+08:00
- 来源：原仓库；主线
- 父提交：`d006989`

```text
chore: release 0.2.3 (#26)

Co-authored-by: github-actions[bot] <41898282+github-actions[bot]@users.noreply.github.com>
```

<a id="commit-8270ea04bb3a2c115d9b6107316b341034d23a23"></a>

### 100. 8270ea0

- 完整哈希：`8270ea04bb3a2c115d9b6107316b341034d23a23`
- 作者：DBAAZzz
- 作者时间：2026-10-18T00:24:39+08:00
- 提交时间：2026-10-18T00:24:39+08:00
- 来源：原仓库；侧分支
- 父提交：`de78d1a`

```text
test: 提交信息和分支名规范的验收用例
```

<a id="commit-da783d4c228a1d986fe126535c7b3f508908c0ee"></a>

### 101. da783d4

- 完整哈希：`da783d4c228a1d986fe126535c7b3f508908c0ee`
- 作者：DBAAZzz
- 作者时间：2026-10-18T00:29:18+08:00
- 提交时间：2026-10-18T00:29:18+08:00
- 来源：原仓库；侧分支
- 父提交：`8270ea0`

```text
test: 中文描述以英文专有名词开头的提交信息也能通过
```

<a id="commit-ac09e9d93f64156ae646682a65d318d51c88b4c9"></a>

### 102. ac09e9d

- 完整哈希：`ac09e9d93f64156ae646682a65d318d51c88b4c9`
- 作者：DBAAZzz
- 作者时间：2026-10-18T00:29:19+08:00
- 提交时间：2026-10-18T00:29:19+08:00
- 来源：原仓库；侧分支
- 父提交：`da783d4`

```text
chore: 用 commitlint 和 husky 检查提交信息与分支名，PR 上的 CI 兜底
```

<a id="commit-d4443230abdf802a2a03cc3c243d8b9f52805e1f"></a>

### 103. d444323

- 完整哈希：`d4443230abdf802a2a03cc3c243d8b9f52805e1f`
- 作者：DBAA
- 作者时间：2026-10-18T00:37:07+08:00
- 提交时间：2026-10-18T00:37:07+08:00
- 来源：原仓库；主线
- 父提交：`de78d1a`、`ac09e9d`

```text
Merge branch 'chore/commit-conventions'：用 commitlint 和 husky 检查提交信息与分支名，PR 上的 CI 兜底
```

<a id="commit-55e4c940ea976db04ad5370641ef0bcbe4cdeaa4"></a>

### 104. 55e4c94

- 完整哈希：`55e4c940ea976db04ad5370641ef0bcbe4cdeaa4`
- 作者：DBAAZzz
- 作者时间：2026-10-18T00:59:40+08:00
- 提交时间：2026-10-18T00:59:40+08:00
- 来源：原仓库；侧分支
- 父提交：`d444323`

```text
test: 新版开发者工具（Electron）里的编译器和行政区划数据也能找到的验收用例
```

<a id="commit-98e682789eed8d4f603738691414b5c24dc46643"></a>

### 105. 98e6827

- 完整哈希：`98e682789eed8d4f603738691414b5c24dc46643`
- 作者：DBAAZzz
- 作者时间：2026-10-18T01:03:50+08:00
- 提交时间：2026-10-18T01:03:50+08:00
- 来源：原仓库；侧分支
- 父提交：`55e4c94`

```text
fix: 支持新版开发者工具（Electron）：编译器从 app.asar.unpacked 找，地区选择器的行政区划数据从 app.asar 读
```

<a id="commit-2e16f50b6c705d76becdfbaa62a7154c0cd6bfd6"></a>

### 106. 2e16f50

- 完整哈希：`2e16f50b6c705d76becdfbaa62a7154c0cd6bfd6`
- 作者：DBAA
- 作者时间：2026-10-18T01:07:22+08:00
- 提交时间：2026-10-18T01:07:22+08:00
- 来源：原仓库；主线
- 父提交：`d444323`、`98e6827`

```text
Merge branch 'fix/devtools-electron'：支持新版开发者工具（Electron）的目录结构
```

<a id="commit-73af4c521bf20d55496cb2475364a5d645362f95"></a>

### 107. 73af4c5

- 完整哈希：`73af4c521bf20d55496cb2475364a5d645362f95`
- 作者：DBAAZzz
- 作者时间：2026-10-18T10:34:09+08:00
- 提交时间：2026-10-18T10:47:20+08:00
- 来源：原仓库；侧分支
- 父提交：`2e16f50`

```text
test: 真实登录在新版开发者工具（Electron）上向正在运行的开发者工具要 ticket 的验收用例

新版开发者工具把登录态加密存放，磁盘上只剩旧版留下的、已被作废的 ticket。
用例覆盖：为项目开启自动化后用 Tool.getTicket 取当前 ticket、端口没了或找不到项目窗口时重新开启、
各种设置没打开时的提示、环境变量优先、旧版开发者工具照旧读文件，以及 40001 的提示。
```

<a id="commit-779f0454abeb08e8cf3e2a38fc8ca6feddbadb5b"></a>

### 108. 779f045

- 完整哈希：`779f0454abeb08e8cf3e2a38fc8ca6feddbadb5b`
- 作者：DBAAZzz
- 作者时间：2026-10-18T10:47:21+08:00
- 提交时间：2026-10-18T10:47:21+08:00
- 来源：原仓库；侧分支
- 父提交：`73af4c5`

```text
fix: 新版开发者工具（Electron）上真实登录向正在运行的开发者工具要 ticket，不再用磁盘上作废的旧 ticket

新版把登录态加密存放，磁盘上只剩旧版留下的 ticket，用它换 code 会得到 40001。
装的是新版时，启动时用开发者工具的命令行（cli agent start）为项目开启自动化接口，
每次登录通过自动化协议的 Tool.getTicket 取当前的 ticket；旧版照旧读磁盘上的登录数据。

- 自动化接口连不上或不响应（项目窗口被关掉）时重新开启一次；项目窗口刚打开还没登记好时等它
- 服务端口、「允许获取工具登录票据」没打开，或开发者工具没登录时，提示去哪里设置
- 不调用 Tool.refreshTicket，免得让别人手里的 ticket 作废
- 微信返回 40001 时提示重新登录
```

<a id="commit-876b8aec062dd28bda96582efe9543588cf2dfb5"></a>

### 109. 876b8ae

- 完整哈希：`876b8aec062dd28bda96582efe9543588cf2dfb5`
- 作者：DBAAZzz
- 作者时间：2026-10-18T11:08:21+08:00
- 提交时间：2026-10-18T11:08:21+08:00
- 来源：原仓库；侧分支
- 父提交：`779f045`

```text
test: 自动化接口广播非对象消息、命令行用双引号或直接打印对象时的验收用例
```

<a id="commit-ae1b582804f47ee392e787f2c69e6b6c54b826b9"></a>

### 110. ae1b582

- 完整哈希：`ae1b582804f47ee392e787f2c69e6b6c54b826b9`
- 作者：DBAAZzz
- 作者时间：2026-10-18T11:10:43+08:00
- 提交时间：2026-10-18T11:10:43+08:00
- 来源：原仓库；侧分支
- 父提交：`876b8ae`

```text
fix: 自动化接口收到非对象消息时不再让开发服务器崩溃，命令行错误原因用双引号或不是 JSON 时也能取出

- 广播来的消息是 null、数字等时跳过，不再在 ws 回调里抛未捕获的 TypeError
- util.inspect 在原因里有单引号时改用双引号，以前只认单引号，用户只看到一个 {
- 命令行输出里不是 JSON 的对象块不再抛 SyntaxError，照常给出原因
- 注明 CLI 访问令牌由开发者工具命令行自己从 WECHAT_DEVTOOLS_CLI_TOKEN 读取
```

<a id="commit-847bf573331009ff494bb7a15a5fa573885138a9"></a>

### 111. 847bf57

- 完整哈希：`847bf573331009ff494bb7a15a5fa573885138a9`
- 作者：DBAA
- 作者时间：2026-10-18T11:37:18+08:00
- 提交时间：2026-10-18T11:37:18+08:00
- 来源：原仓库；主线
- 父提交：`2e16f50`、`ae1b582`

```text
Merge branch 'fix/real-login-devtools-ticket'：新版开发者工具（Electron）上真实登录向正在运行的开发者工具要 ticket
```

<a id="commit-26c07b9dd5b189915ebf0f52787067773fedfc84"></a>

### 112. 26c07b9

- 完整哈希：`26c07b9dd5b189915ebf0f52787067773fedfc84`
- 作者：github-actions[bot]
- 作者时间：2026-10-18T11:40:16+08:00
- 提交时间：2026-10-18T11:40:16+08:00
- 来源：原仓库；主线
- 父提交：`847bf57`

```text
chore: release 0.2.4 (#29)

Co-authored-by: github-actions[bot] <41898282+github-actions[bot]@users.noreply.github.com>
```

<a id="commit-eff5a6e20262760886d85808fe3c85c38c1349b3"></a>

### 113. eff5a6e

- 完整哈希：`eff5a6e20262760886d85808fe3c85c38c1349b3`
- 作者：DBAAZzz
- 作者时间：2026-10-18T17:21:11+08:00
- 提交时间：2026-10-18T17:21:11+08:00
- 来源：原仓库；侧分支
- 父提交：`26c07b9`

```text
docs: 3.7.1 起的基础库已支持，需显式指定版本

README、命令行文档和设计文档不再写只支持 3.7.0 及以下：默认仍选 ≤ 3.7.0，
3.7.1 起用 --baselib 或 WXA_BASELIB 指定，全部测试在 3.7.1 / 3.8.8 上通过。

Refs #9
```

<a id="commit-59720dee4a9e447dc9befd88f023fd68ec7614d6"></a>

### 114. 59720de

- 完整哈希：`59720dee4a9e447dc9befd88f023fd68ec7614d6`
- 作者：DBAA
- 作者时间：2026-10-18T17:28:33+08:00
- 提交时间：2026-10-18T17:28:33+08:00
- 来源：原仓库；主线
- 父提交：`26c07b9`、`eff5a6e`

```text
Merge branch 'docs/isolated-context-baselib'：3.7.1 起的基础库已支持，需显式指定版本
```

<a id="commit-4933bfdb739915ab00a43defc98a36c5b8c73f65"></a>

### 115. 4933bfd

- 完整哈希：`4933bfdb739915ab00a43defc98a36c5b8c73f65`
- 作者：DBAAZzz
- 作者时间：2026-10-18T17:33:30+08:00
- 提交时间：2026-10-18T18:42:59+08:00
- 来源：原仓库；侧分支
- 父提交：`59720de`

```text
test: InnerAudioContext 播放网络和代码包里的音频、视频播放中跳转、读取代码包文件的验收用例

平台是 devtools 时，基础库自己用 Web Audio 实现 InnerAudioContext：网络音频经带 __skipDomainCheck__ 的内部请求
下载成 ArrayBuffer，代码包里的音频经 readFile 读取，两条路现在都走不通。
视频由基础库渲染成 HTML 的 <video>，已经能用，用例保护播放、跳转和事件不退化。
```

<a id="commit-504fd0664e9f1b59043645f8f85e227130f72c14"></a>

### 116. 504fd06

- 完整哈希：`504fd0664e9f1b59043645f8f85e227130f72c14`
- 作者：DBAAZzz
- 作者时间：2026-10-18T17:42:49+08:00
- 提交时间：2026-10-18T18:42:59+08:00
- 来源：原仓库；侧分支
- 父提交：`4933bfd`

```text
fix: InnerAudioContext 能播放网络和代码包里的音频，readFile 能读代码包里的文件

基础库从 3.5.8 起，平台是 devtools 时用 Web Audio 实现 InnerAudioContext，音频先读成 ArrayBuffer：

- 网络音频经带 __skipDomainCheck__ 的内部请求下载，以前和数据上报一起被拦掉。现在按请求的形状
  （responseType 为 arraybuffer 且 enableCache）只放行这一种，经代理下载，不记入 requests()、不经拦截规则
- 代码包里的音频经 readFile 读取。内存文件系统里没有、路径又不带协议时，向开发服务器读代码包里的文件：
  不指定编码得到 ArrayBuffer，utf8 得到文本；readFileSync 仍只读内存文件系统
- 原生接口的结果和事件里的 ArrayBuffer 复制成目标 realm 的，以前经 JSON 克隆会变成 {}
```

<a id="commit-78b7dd249cdd3b584e367a837043f505aee564eb"></a>

### 117. 78b7dd2

- 完整哈希：`78b7dd249cdd3b584e367a837043f505aee564eb`
- 作者：DBAAZzz
- 作者时间：2026-10-18T17:48:50+08:00
- 提交时间：2026-10-18T18:42:59+08:00
- 来源：原仓库；侧分支
- 父提交：`504fd06`

```text
test: 旧版基础库的原生音频接口、渲染层按需加载基础库文件的验收用例

- 3.3.x 及更早版本的 InnerAudioContext 调原生接口（createAudioInstance、setAudioState、operateAudio 等）播放：
  用假的 <audio> 元素固定约定，时间以毫秒为单位，基础库每次改属性都带上全部状态
- 3.3.x、3.5.x 的 video 等组件放在单独的文件里，渲染层经 loadLibFilesSync 同步加载：模拟基础库新增 9.0.3
```

<a id="commit-5f7a102940f546947c2a8b998813c44f69d6fe6c"></a>

### 118. 5f7a102

- 完整哈希：`5f7a102940f546947c2a8b998813c44f69d6fe6c`
- 作者：DBAAZzz
- 作者时间：2026-10-18T18:02:19+08:00
- 提交时间：2026-10-18T18:42:59+08:00
- 来源：原仓库；侧分支
- 父提交：`78b7dd2`

```text
fix: 旧版基础库上 InnerAudioContext 能播放音频、video 组件能显示

- 3.3.x 及更早版本的 InnerAudioContext 默认调原生接口播放，以前全部返回默认成功、没有声音。
  现在用 <audio> 实现 createAudioInstance、setAudioState、getAudioState、operateAudio、
  destroyAudioInstance，推送 onAudioStateChange：时间以毫秒为单位；setAudioState 带来的进度
  是基础库缓存的旧值，只取 src、音量等能设置的属性；浏览器缓冲后只派发 playing，把它当作 play 推送，
  否则基础库停止更新进度；播到结尾不推送 pause
- 3.3.x、3.5.x 的 video 等组件放在单独的基础库文件里，渲染层用到时调 loadLibFilesSync，
  以前没有实现，组件不显示。现在同步读取文件，脚本在调用返回前于渲染层执行完，各文件的内容
  放在 __codes 里交回（基础库从中取 CSS）；逻辑层加载伴生 SDK 的调用照旧只返回成功
- 同步执行脚本的部分从 context.ts 抽到 syncScript.ts，两处共用
```

<a id="commit-860193e2fa33bd3098820c7ec7a0827d6080318d"></a>

### 119. 860193e

- 完整哈希：`860193e2fa33bd3098820c7ec7a0827d6080318d`
- 作者：DBAAZzz
- 作者时间：2026-10-18T18:02:36+08:00
- 提交时间：2026-10-18T18:42:59+08:00
- 来源：原仓库；侧分支
- 父提交：`5f7a102`

```text
docs: README 和设计文档同步音视频支持

README 把 video、map、InnerAudioContext 列入已支持，「已知限制」只留蓝牙等设备能力。
设计文档补充 InnerAudioContext 的两种实现、渲染层按需加载组件、ArrayBuffer 的跨 realm 复制，
以及基础库内部请求里唯一放行的音频下载。
```

<a id="commit-ad177f40ae96015aa1c8d073565f0f7ac1af02cd"></a>

### 120. ad177f4

- 完整哈希：`ad177f40ae96015aa1c8d073565f0f7ac1af02cd`
- 作者：DBAAZzz
- 作者时间：2026-10-18T18:35:46+08:00
- 提交时间：2026-10-18T18:42:59+08:00
- 来源：原仓库；侧分支
- 父提交：`860193e`

```text
test: 原生音频的 stop、pause 顺序和 startTime，readFile 读代码包的边界，音频播放中跳转的验收用例

来自代码审查（agy）中核实成立的问题：
- 先暂停再停止时依次收到 pause、stop；stop 把进度归零引起的 seeking、seeked、canplay 和随后的 pause 不推送
- 还没播放过时设置 startTime，已加载的也立即从这个位置开始；播放过之后再设置不跳转
- 用户目录下有同名文件时，不带协议的路径仍读代码包；文件名里的 # 和 ? 要编码
- 播放中跳转后继续收到 timeupdate、播到结束（Chrome 跳转后会派发 playing，保护这一点不退化）
```

<a id="commit-aa1f34cab5aaed3566da50b3e70be2f56ee2378c"></a>

### 121. aa1f34c

- 完整哈希：`aa1f34cab5aaed3566da50b3e70be2f56ee2378c`
- 作者：DBAAZzz
- 作者时间：2026-10-18T18:35:54+08:00
- 提交时间：2026-10-18T18:42:59+08:00
- 来源：原仓库；侧分支
- 父提交：`ad177f4`

```text
fix: 原生音频 stop 后不再收到多余的 pause 等事件，未播放时设置 startTime 立即生效，readFile 读对代码包文件

- pause 改由宿主在暂停时推送，不再转发浏览器的 pause 事件：它在 stop 之后才异步派发，业务会在 onStop
  之后又收到 onPause。stop 之后到下次播放、跳转或换 src 之前，归零引起的 seeking、seeked、canplay 也不推送
- 还没播放过时设置 startTime，已加载的也立即跳过去，与基础库自己的 Web Audio 实现一致
- 不带协议的路径直接读代码包：内存文件系统的路径去掉了协议，用户目录下的同名文件会顶替代码包里的
- 读代码包时逐段 encodeURIComponent，文件名里的 # 和 ? 不再被当成地址的片段和查询
```

<a id="commit-ab66979eeb21eaee1d0320dafb2b8d6e8a5c7bb4"></a>

### 122. ab66979

- 完整哈希：`ab66979eeb21eaee1d0320dafb2b8d6e8a5c7bb4`
- 作者：DBAA
- 作者时间：2026-10-18T18:48:01+08:00
- 提交时间：2026-10-18T18:48:01+08:00
- 来源：原仓库；主线
- 父提交：`59720de`、`aa1f34c`

```text
Merge branch 'fix/inner-audio-playback'：InnerAudioContext 能播放音频，旧版基础库的 video 能显示（#8）

PR #32
```

<a id="commit-4bd0a393f01521dfb8f7a3354bca6fab09c117e8"></a>

### 123. 4bd0a39

- 完整哈希：`4bd0a393f01521dfb8f7a3354bca6fab09c117e8`
- 作者：github-actions[bot]
- 作者时间：2026-10-18T19:04:32+08:00
- 提交时间：2026-10-18T19:04:32+08:00
- 来源：原仓库；主线
- 父提交：`ab66979`

```text
chore: release 0.2.5 (#33)

Co-authored-by: github-actions[bot] <41898282+github-actions[bot]@users.noreply.github.com>
```

<a id="commit-6e4461fdede4c860309c7b2d52cf3dba880c4322"></a>

### 124. 6e4461f

- 完整哈希：`6e4461fdede4c860309c7b2d52cf3dba880c4322`
- 作者：DBAAZzz
- 作者时间：2026-10-18T21:26:58+08:00
- 提交时间：2026-10-19T00:39:17+08:00
- 来源：原仓库；侧分支
- 父提交：`4bd0a39`

```text
test: 二进制数据的收发：arraybuffer 响应、拦截规则返回二进制、WebSocket 二进制消息的验收用例

- 按 responseType: arraybuffer 请求时拿到 ArrayBuffer，字节与服务器返回的一致，不按文本解码
- 拦截规则的 body 是 ArrayBuffer 或 Uint8Array（包括 Node 的 Buffer）时按二进制返回；
  请求的 responseType 决定拿到文本还是 ArrayBuffer，与真实网络一致
- WebSocket 收到的二进制消息以 ArrayBuffer 交给业务代码
- 业务发出的 ArrayBuffer 请求体和 WebSocket 消息，服务器收到的字节一致（已经成立，防止退化）
```

<a id="commit-65b09d8f11eb475f2dd352df4c78ed3674242d51"></a>

### 125. 65b09d8

- 完整哈希：`65b09d8f11eb475f2dd352df4c78ed3674242d51`
- 作者：DBAAZzz
- 作者时间：2026-10-18T21:34:48+08:00
- 提交时间：2026-10-19T00:39:17+08:00
- 来源：原仓库；侧分支
- 父提交：`6e4461f`

```text
test: Playwright 里用 Node 的 Buffer 作为拦截的响应体的验收用例

打开页面前声明的规则、Node 里函数的结果都经 exposeFunction 的通道传回浏览器，
Buffer 到了浏览器里变成普通对象，小程序拿到的是它的 JSON
```

<a id="commit-366521a6fa0378355de9d1a16d3b1210ebaeec56"></a>

### 126. 366521a

- 完整哈希：`366521a6fa0378355de9d1a16d3b1210ebaeec56`
- 作者：DBAAZzz
- 作者时间：2026-10-18T21:34:48+08:00
- 提交时间：2026-10-19T00:39:17+08:00
- 来源：原仓库；侧分支
- 父提交：`65b09d8`

```text
fix: wx.request 按 responseType: arraybuffer 拿到 ArrayBuffer，WebSocket 能收到二进制消息（#34）

- 请求按 responseType 读响应体，arraybuffer 时是 ArrayBuffer，不再一律按文本解码；
  拦截的响应和经代理的一样读，小程序拿到文本还是 ArrayBuffer 只看 responseType，与真机一致
- 拦截规则的 body 是 ArrayBuffer、Uint8Array 等时按二进制返回，不再当成 JSON
- WebSocket 的二进制消息原样以 ArrayBuffer 交给业务代码，不再是 '[binary message not supported]'
- Playwright 的 route：二进制响应体转成 base64 传回浏览器再还原，exposeFunction 的返回值保留不了 Buffer

业务发出的 ArrayBuffer（请求体、WebSocket 消息）基础库原样交给宿主，本来就能发出，用例确认了这一点。

Closes #34
```

<a id="commit-35a829db6c74dd27da73051bc96b0be03bfd99e6"></a>

### 127. 35a829d

- 完整哈希：`35a829db6c74dd27da73051bc96b0be03bfd99e6`
- 作者：DBAAZzz
- 作者时间：2026-10-18T21:34:49+08:00
- 提交时间：2026-10-19T00:39:17+08:00
- 来源：原仓库；侧分支
- 父提交：`366521a`

```text
docs: 拦截规则返回二进制、请求按 responseType 拿到 ArrayBuffer、WebSocket 二进制消息
```

<a id="commit-f20265157a507d382d4655747fcc79ae1cb8a205"></a>

### 128. f202651

- 完整哈希：`f20265157a507d382d4655747fcc79ae1cb8a205`
- 作者：DBAAZzz
- 作者时间：2026-10-18T22:12:21+08:00
- 提交时间：2026-10-19T00:39:17+08:00
- 来源：原仓库；侧分支
- 父提交：`35a829d`

```text
test: Playwright 里拿到小程序发出的二进制请求体、打开页面后声明二进制响应的验收用例

来自代码审查（agy）中核实成立的问题：小程序以 ArrayBuffer 作为请求体时，route 的函数和 requests()
在 Node 里拿到的 data 是 {}。Playwright 把浏览器传给 Node 的 ArrayBuffer 都变成 {}，与属于哪个 iframe 无关
```

<a id="commit-2d5ab5f560b1d48f8e6b86db04c004ef47490558"></a>

### 129. 2d5ab5f

- 完整哈希：`2d5ab5f560b1d48f8e6b86db04c004ef47490558`
- 作者：DBAAZzz
- 作者时间：2026-10-18T22:14:48+08:00
- 提交时间：2026-10-19T00:39:17+08:00
- 来源：原仓库；侧分支
- 父提交：`f202651`

```text
fix: Playwright 里 route 的函数和 requests() 能拿到小程序发出的二进制请求体

来自代码审查（agy）中核实成立的问题：Playwright 把浏览器传给 Node 的 ArrayBuffer 都变成 {}，
Uint8Array 能保留。小程序的二进制请求体在浏览器里包成 Uint8Array 传给 Node，再换回 ArrayBuffer，
和浏览器里的 RecordedRequest.data 一致
```

<a id="commit-bcee27c06b1dd7bef84da3258f26d2b9b7119f62"></a>

### 130. bcee27c

- 完整哈希：`bcee27c06b1dd7bef84da3258f26d2b9b7119f62`
- 作者：DBAAZzz
- 作者时间：2026-10-18T22:45:26+08:00
- 提交时间：2026-10-19T00:39:17+08:00
- 来源：原仓库；侧分支
- 父提交：`2d5ab5f`

```text
test: map 组件的标记点、气泡、地图点击和拖动事件，moveToLocation 的验收用例

- e2e 拦截腾讯地图 SDK 的地址换成替身（fixtures/tmap.js），其余发往腾讯服务器的请求都拒绝，CI 不依赖外网；
  WXA_MAP_SDK=online 时用真实 SDK 跑同样的用例，两者结果一致
- 点击标记点收到 markertap、点击气泡收到 callouttap、点击空白处收到带经纬度的 tap、拖动收到 regionchange 的 begin 和 end
- moveToLocation 带位置时移到这个位置，不带位置时移到 wx.getLocation 的位置（能 mock）
- 地图要当前位置时拿到 wx.getLocation 的结果，getLocation 失败时拿不到
```

<a id="commit-78b2fa7387eb0fc6f6b7499dfaaa05227bc784b3"></a>

### 131. 78b2fa7

- 完整哈希：`78b2fa7387eb0fc6f6b7499dfaaa05227bc784b3`
- 作者：DBAAZzz
- 作者时间：2026-10-18T22:58:04+08:00
- 提交时间：2026-10-19T00:39:17+08:00
- 来源：原仓库；侧分支
- 父提交：`bcee27c`

```text
feat: map 组件的 moveToLocation 能用，地图上的当前位置就是 wx.getLocation 的位置（#35）

平台是 devtools 时，基础库的地图网页实现要当前位置时（moveToLocation、show-location）调 private_geolocation，
把结果当作腾讯位置服务定位接口的 JSON 文本解析；没实现时 moveToLocation 不论带不带经纬度都失败。
现在取 wx.getLocation 的结果，和真机一样，mock 了 getLocation 时地图也跟着用。

原生接口的结果可以是字符串，原样交给基础库。
```

<a id="commit-1902782fbb574d55d8af129141c6c4671d2fcce1"></a>

### 132. 1902782

- 完整哈希：`1902782fbb574d55d8af129141c6c4671d2fcce1`
- 作者：DBAAZzz
- 作者时间：2026-10-18T22:58:22+08:00
- 提交时间：2026-10-19T00:39:17+08:00
- 来源：原仓库；侧分支
- 父提交：`78b2fa7`

```text
test: 3.10.1 起带经纬度的 moveToLocation 调原生 moveToMapLocation 的验收用例

3.10.1 起基础库不再把带经纬度的 moveToLocation 经 operateMap 发给 map 组件，改调原生的 moveToMapLocation；
没实现时返回默认成功，地图不动（3.17.4 上 e2e 的 moveToLocation 用例失败）
```

<a id="commit-15ba22bb52a5500f27f61efc3427459cae77f551"></a>

### 133. 15ba22b

- 完整哈希：`15ba22bb52a5500f27f61efc3427459cae77f551`
- 作者：DBAAZzz
- 作者时间：2026-10-18T23:07:06+08:00
- 提交时间：2026-10-19T00:39:18+08:00
- 来源：原仓库；侧分支
- 父提交：`1902782`

```text
feat: 3.10.1 起的基础库上，带经纬度的 moveToLocation 能移动地图

3.10.1 起基础库把带经纬度的 moveToLocation 改为调原生的 moveToMapLocation，没实现时返回默认成功、地图不动。
开发者工具上没有原生地图，宿主照基础库的格式经 operateMap 转给当前页的 map 组件，等它发回 operateMapCallback
再返回结果，之后读到的地图中心已经是新位置
```

<a id="commit-779dfca83fb997f80abb924105fa90133159d1e8"></a>

### 134. 779dfca

- 完整哈希：`779dfca83fb997f80abb924105fa90133159d1e8`
- 作者：DBAAZzz
- 作者时间：2026-10-18T23:10:00+08:00
- 提交时间：2026-10-19T00:39:18+08:00
- 来源：原仓库；侧分支
- 父提交：`15ba22b`

```text
docs: map 组件已验证的 MapContext 方法和事件、宿主配合的原生接口、网页实现不支持的方法
```

<a id="commit-bb248800e6bbf8dbbcc49d017971ac90b72fcc87"></a>

### 135. bb24880

- 完整哈希：`bb248800e6bbf8dbbcc49d017971ac90b72fcc87`
- 作者：DBAAZzz
- 作者时间：2026-10-19T00:00:12+08:00
- 提交时间：2026-10-19T00:39:18+08:00
- 来源：原仓库；侧分支
- 父提交：`779dfca`

```text
test: 各个已验证的基础库上，业务调用要做隐私检查的接口都能收到回调的验收用例

2.32.3 上 wx.authorize、wx.getLocation、wx.getClipboardData 都收不到回调（#36）：基础库做隐私检查时
从 operateWXData（webapi_getwxauserprivacyauthinfo）的结果里取 data，运行时没给，回调里抛错，检查一直不结束
```

<a id="commit-75243b68e066d2f016032ffdbe89b91a804a86b7"></a>

### 136. 75243b6

- 完整哈希：`75243b68e066d2f016032ffdbe89b91a804a86b7`
- 作者：DBAAZzz
- 作者时间：2026-10-19T00:00:13+08:00
- 提交时间：2026-10-19T00:39:18+08:00
- 来源：原仓库；侧分支
- 父提交：`bb24880`

```text
test: showcase 断言 text 组件看得见的文字，3.3.x 及更早版本上不再读到两遍

3.3.x 及更早版本的 text 组件把原文放在隐藏的 span 里，另外渲染一份显示出来（开发者工具上也一样），
textContent 会把两份都读到（#36）
```

<a id="commit-ccf47deac9fc52862b80bde772111fb0145d51d3"></a>

### 137. ccf47de

- 完整哈希：`ccf47deac9fc52862b80bde772111fb0145d51d3`
- 作者：DBAAZzz
- 作者时间：2026-10-19T00:10:50+08:00
- 提交时间：2026-10-19T00:39:18+08:00
- 来源：原仓库；侧分支
- 父提交：`75243b6`

```text
fix: 2.32.3 上 chooseImage、authorize、getLocation 等要做隐私检查的接口能收到回调（#36）

基础库调用涉及隐私的接口前先经 operateWXData（webapi_getwxauserprivacyauthinfo）拉取隐私授权信息，
从结果的 data 里解析。运行时没给 data，2.32.3 在回调里抛错，隐私检查一直不结束，这些接口都不回调。
现在返回「不用弹窗、没有未授权的接口」，等于用户已经同意了隐私协议；其他版本也不再在控制台报错。

逐个版本的用例共用一个开发服务器和浏览器，少启动一半 Chrome
```

<a id="commit-4e3c7443a98d044e997aa3cbc381d0765a50c60a"></a>

### 138. 4e3c744

- 完整哈希：`4e3c7443a98d044e997aa3cbc381d0765a50c60a`
- 作者：DBAAZzz
- 作者时间：2026-10-19T00:36:42+08:00
- 提交时间：2026-10-19T00:39:18+08:00
- 来源：原仓库；侧分支
- 父提交：`ccf47de`

```text
docs: 已验证的基础库版本注明 CI 只覆盖内置的 3.7.0，旧版 text 组件的文字要读 innerText
```

<a id="commit-e8dacebc06e592935bbf269c2a783482167740bb"></a>

### 139. e8daceb

- 完整哈希：`e8dacebc06e592935bbf269c2a783482167740bb`
- 作者：DBAA
- 作者时间：2026-10-19T01:01:19+08:00
- 提交时间：2026-10-19T01:01:19+08:00
- 来源：原仓库；主线
- 父提交：`4bd0a39`、`4e3c744`

```text
Merge branch 'fix/binary-map-old-baselib'：网络的二进制数据、map 的 MapContext 和事件、旧版基础库 2.32.3 和 3.3.4 上的失败（#34 #35 #36）

PR #38
```

<a id="commit-f53294db2543876681e41952c27475dd218d8d77"></a>

### 140. f53294d

- 完整哈希：`f53294db2543876681e41952c27475dd218d8d77`
- 作者：github-actions[bot]
- 作者时间：2026-10-19T01:03:07+08:00
- 提交时间：2026-10-19T01:03:07+08:00
- 来源：原仓库；主线
- 父提交：`e8daceb`

```text
chore: release 0.3.0 (#39)

Co-authored-by: github-actions[bot] <41898282+github-actions[bot]@users.noreply.github.com>
```

<a id="commit-30089d036ae33f67025ff7090f8954228df52dec"></a>

### 141. 30089d0

- 完整哈希：`30089d036ae33f67025ff7090f8954228df52dec`
- 作者：DBAAZzz
- 作者时间：2026-10-19T15:01:34+08:00
- 提交时间：2026-10-19T15:01:34+08:00
- 来源：原仓库；侧分支
- 父提交：`f53294d`

```text
test: 按 MutationObserver 判断环境的库（如 core-js 2）在逻辑层照常运行、小程序能启动的验收用例
```

<a id="commit-e7d8029cadd60c97d0bc50cbcaf1b6d00fd03b37"></a>

### 142. e7d8029

- 完整哈希：`e7d8029cadd60c97d0bc50cbcaf1b6d00fd03b37`
- 作者：DBAAZzz
- 作者时间：2026-10-19T15:01:34+08:00
- 提交时间：2026-10-19T15:01:34+08:00
- 来源：原仓库；侧分支
- 父提交：`30089d0`

```text
fix: 逻辑层去掉真机上没有的 MutationObserver，用 core-js 2 等按它判断环境的库的小程序能启动
```

<a id="commit-9fa3c37cd2acd9a04efa0a3f62f76d3109dff65c"></a>

### 143. 9fa3c37

- 完整哈希：`9fa3c37cd2acd9a04efa0a3f62f76d3109dff65c`
- 作者：DBAA
- 作者时间：2026-10-19T15:06:07+08:00
- 提交时间：2026-10-19T15:06:07+08:00
- 来源：原仓库；主线
- 父提交：`f53294d`、`e7d8029`

```text
Merge branch 'fix/service-mutation-observer'：逻辑层去掉真机上没有的 MutationObserver，用 core-js 2 等按它判断环境的库的小程序能启动

PR #40
```

<a id="commit-8ce3596525742e2aeb223c3a6b0d9d4a84b2a153"></a>

### 144. 8ce3596

- 完整哈希：`8ce3596525742e2aeb223c3a6b0d9d4a84b2a153`
- 作者：github-actions[bot]
- 作者时间：2026-10-19T15:07:10+08:00
- 提交时间：2026-10-19T15:07:10+08:00
- 来源：原仓库；主线
- 父提交：`9fa3c37`

```text
chore: release 0.3.1 (#41)

Co-authored-by: github-actions[bot] <41898282+github-actions[bot]@users.noreply.github.com>
```

<a id="commit-250012e20a334bca879929a158c52504ab7e5a68"></a>

### 145. 250012e

- 完整哈希：`250012e20a334bca879929a158c52504ab7e5a68`
- 作者：DBAAZzz
- 作者时间：2026-10-19T15:56:32+08:00
- 提交时间：2026-10-19T15:56:32+08:00
- 来源：原仓库；侧分支
- 父提交：`f53294d`

```text
test: e2e 在 macOS 上关掉 Chrome 的 App Nap，多个 Chrome 同时运行时不再偶发卡住（#37）

没有窗口的 Chrome 偶尔会在申请 App Nap 断言时一直等系统服务 RunningBoard，主线程卡住后 launch、newContext、
newPage 都不再返回，全量并行时表现为 beforeAll 60 秒超时。e2e 统一经 chromeLaunchOptions 启动 Chrome。
```

<a id="commit-0a762254dd61a9c7aefba9b93ad223889d3bea50"></a>

### 146. 0a76225

- 完整哈希：`0a762254dd61a9c7aefba9b93ad223889d3bea50`
- 作者：DBAA
- 作者时间：2026-10-19T16:04:11+08:00
- 提交时间：2026-10-19T16:04:11+08:00
- 来源：原仓库；主线
- 父提交：`8ce3596`、`250012e`

```text
Merge branch 'fix/e2e-startup-timeout'：e2e 在 macOS 上关掉 Chrome 的 App Nap，多个 Chrome 同时运行时不再偶发卡住（#37）

PR #42
```

<a id="commit-bed0689ffc7e8d562184289ea4771774e8354b65"></a>

### 147. bed0689

- 完整哈希：`bed0689ffc7e8d562184289ea4771774e8354b65`
- 作者：DBAAZzz
- 作者时间：2026-10-19T13:11:11+08:00
- 提交时间：2026-10-19T13:11:11+08:00
- 来源：原仓库；侧分支
- 父提交：`f53294d`

```text
test: 渲染层收到的原生事件里的二进制数据是渲染层自己的 ArrayBuffer 的验收用例
```

<a id="commit-2179b91f3b7824ec9e47ab416278990bbec61cc8"></a>

### 148. 2179b91

- 完整哈希：`2179b91f3b7824ec9e47ab416278990bbec61cc8`
- 作者：DBAAZzz
- 作者时间：2026-10-19T13:12:31+08:00
- 提交时间：2026-10-19T13:12:31+08:00
- 来源：原仓库；侧分支
- 父提交：`bed0689`

```text
refactor: 跨 iframe 复制数据的函数移到 realm.ts，发给渲染层的原生事件也保留 ArrayBuffer

原生接口的结果和事件交给 iframe 时保留 ArrayBuffer，但渲染层这一路还在用只做 JSON 复制的 cloneInto，
二进制数据会变成 {}。目前发给渲染层的原生事件（选择器、web-view）都不带二进制，没有可见的影响。
testApi.ts 不再为了一个工具函数依赖 Host 模块。
```

<a id="commit-89ff17bd4fc7efa9b287e016704cddcf759557f9"></a>

### 149. 89ff17b

- 完整哈希：`89ff17bd4fc7efa9b287e016704cddcf759557f9`
- 作者：DBAAZzz
- 作者时间：2026-10-19T13:13:25+08:00
- 提交时间：2026-10-19T13:13:25+08:00
- 来源：原仓库；侧分支
- 父提交：`2179b91`

```text
test: readFileSync 同步返回、只读内存文件系统，不向开发服务器取代码包里的文件的验收用例
```

<a id="commit-961bfc21f1616defde7aa87651d2ca26c9414d83"></a>

### 150. 961bfc2

- 完整哈希：`961bfc21f1616defde7aa87651d2ca26c9414d83`
- 作者：DBAAZzz
- 作者时间：2026-10-19T13:17:24+08:00
- 提交时间：2026-10-19T13:17:24+08:00
- 来源：原仓库；侧分支
- 父提交：`89ff17b`

```text
refactor: 内存文件系统和文件接口从 misc.ts 拆到 fs.ts，readFile 和 readFileSync 分别定义

misc.ts 原来混着文件系统、开放接口、剪贴板和基础库拉配置的接口。readFile 是先随其他接口生成 Sync 版本、
再整个替换掉的，readFileSync 只读内存文件系统要靠这个先后顺序保证；现在两个接口分别写出来。
接口名和行为不变，fs.ts 在 Host 里和 savedFiles 一起注册。
```

<a id="commit-259ef2be1bd06283f6a820e9231f3d73319775ff"></a>

### 151. 259ef2b

- 完整哈希：`259ef2be1bd06283f6a820e9231f3d73319775ff`
- 作者：DBAA
- 作者时间：2026-10-19T16:04:18+08:00
- 提交时间：2026-10-19T16:04:18+08:00
- 来源：原仓库；主线
- 父提交：`0a76225`、`961bfc2`

```text
Merge branch 'refactor/host-clone-and-fs'：跨 iframe 复制数据的函数移到 realm.ts，文件系统接口从 misc.ts 拆到 fs.ts

PR #43
```

<a id="commit-1d1925cab4435f920538b051878484aa2b6bf5f8"></a>

### 152. 1d1925c

- 完整哈希：`1d1925cab4435f920538b051878484aa2b6bf5f8`
- 作者：DBAAZzz
- 作者时间：2026-10-19T15:56:42+08:00
- 提交时间：2026-10-19T15:56:42+08:00
- 来源：原仓库；侧分支
- 父提交：`8ce3596`

```text
test: 压缩成一行、export 不在行首的 ES Module 能正常加载的验收用例
```

<a id="commit-18b3037c7f584c44814e5a0339e695453a5e68e5"></a>

### 153. 18b3037

- 完整哈希：`18b3037c7f584c44814e5a0339e695453a5e68e5`
- 作者：DBAAZzz
- 作者时间：2026-10-19T15:56:43+08:00
- 提交时间：2026-10-19T15:56:43+08:00
- 来源：原仓库；侧分支
- 父提交：`1d1925c`

```text
fix: 压缩成一行、export 不在行首的 ES Module 也转换为 CommonJS，能正常加载
```

<a id="commit-54430ff8fba410d8a5592b638a08af16c0c920dc"></a>

### 154. 54430ff

- 完整哈希：`54430ff8fba410d8a5592b638a08af16c0c920dc`
- 作者：DBAA
- 作者时间：2026-10-19T16:04:26+08:00
- 提交时间：2026-10-19T16:04:26+08:00
- 来源：原仓库；主线
- 父提交：`259ef2b`、`18b3037`

```text
Merge branch 'fix/esm-export-mid-line'：压缩成一行、export 不在行首的 ES Module 也转换为 CommonJS，能正常加载

PR #44
```

<a id="commit-aee310d64abaf544e4a83ebe00cf4e1b89139043"></a>

### 155. aee310d

- 完整哈希：`aee310d64abaf544e4a83ebe00cf4e1b89139043`
- 作者：github-actions[bot]
- 作者时间：2026-10-19T16:13:15+08:00
- 提交时间：2026-10-19T16:13:15+08:00
- 来源：原仓库；主线
- 父提交：`54430ff`

```text
chore: release 0.3.2 (#45)

Co-authored-by: github-actions[bot] <41898282+github-actions[bot]@users.noreply.github.com>
```

<a id="commit-1235617347ddf8efcf92db905d0469a773584a4f"></a>

### 156. 1235617

- 完整哈希：`1235617347ddf8efcf92db905d0469a773584a4f`
- 作者：DBAAZzz
- 作者时间：2026-10-19T19:33:06+08:00
- 提交时间：2026-10-19T19:33:06+08:00
- 来源：原仓库；侧分支
- 父提交：`aee310d`

```text
docs: 用 VitePress 搭建文档站点，重写使用文档

docs/ 同时作为站点的源文件。推送到 main 时由 docs.yml 部署到 GitHub Pages，PR 里只构建、检查死链。
站点带 sitemap、canonical、Open Graph 和 llms.txt（vitepress-plugin-llms），本地搜索按中文词典分词。

使用文档按「先上手、再按场景、最后查参考」重写：新增快速开始、功能与限制、真实登录、测试 API 几页；
setup、Playwright 测试、命令行几页先给最小示例再分场景说明，补上 uni-app 的用法和不 mock 时的默认返回。
测试 API 的成员表格移到 docs/test-api.md，testApiDocs 改为检查这一页。
```

<a id="commit-d15d3928d4bfd0a3cf4999875749ee724b6ce914"></a>

### 157. d15d392

- 完整哈希：`d15d3928d4bfd0a3cf4999875749ee724b6ce914`
- 作者：DBAAZzz
- 作者时间：2026-10-19T19:33:21+08:00
- 提交时间：2026-10-19T19:33:21+08:00
- 来源：原仓库；侧分支
- 父提交：`1235617`

```text
docs: README 精简为项目入口，详细用法见文档站点

README 只留一句话介绍、启动命令、卖点和文档目录，用法细节、功能表和已知限制都在站点上，不再维护两份。
各包 README 里的文档链接指向站点。站点只有中文，README.en.md 保留完整内容，只更新指向新页面的链接。
```

<a id="commit-1ff80224ecf812e74e901b4dbcf63e512c23e8e5"></a>

### 158. 1ff8022

- 完整哈希：`1ff80224ecf812e74e901b4dbcf63e512c23e8e5`
- 作者：DBAAZzz
- 作者时间：2026-10-19T19:33:23+08:00
- 提交时间：2026-10-19T19:33:23+08:00
- 来源：原仓库；侧分支
- 父提交：`d15d392`

```text
chore: npm 包的主页指向文档站点，wxa-runner 和 Playwright fixture 补充关键词
```

<a id="commit-3c346bee7b0864e7e74772900ffa3c42bf9b8972"></a>

### 159. 3c346be

- 完整哈希：`3c346bee7b0864e7e74772900ffa3c42bf9b8972`
- 作者：DBAAZzz
- 作者时间：2026-10-19T19:33:25+08:00
- 提交时间：2026-10-19T19:33:25+08:00
- 来源：原仓库；侧分支
- 父提交：`1ff8022`

```text
docs: 设计文档去掉实施路线图等历史内容，按当前代码更新

删掉路线图、「与最初方案的差异」、进度标记和与 CONTRIBUTING 重复的开发规范。基础库和编译器的来源补上
内置基础库和 miniprogram-compiler，热更新、服务器路由、项目结构、数据流按当前代码更新；新增热更新、
setup 与测试 API、Playwright fixture 三节，fixture 的设计原因从路线图移到正文。
```

<a id="commit-f06c9ceaec455948546490bea1d2137e8c9aed4b"></a>

### 160. f06c9ce

- 完整哈希：`f06c9ceaec455948546490bea1d2137e8c9aed4b`
- 作者：DBAAZzz
- 作者时间：2026-10-19T19:42:24+08:00
- 提交时间：2026-10-19T19:42:24+08:00
- 来源：原仓库；主线
- 父提交：`aee310d`、`3c346be`

```text
Merge branch 'docs/vitepress-site'：用 VitePress 搭建文档站点，重写使用文档
```

<a id="commit-90cdbb483b050005e4566efc8e26c339065ae6ef"></a>

### 161. 90cdbb4

- 完整哈希：`90cdbb483b050005e4566efc8e26c339065ae6ef`
- 作者：DBAAZzz
- 作者时间：2026-10-19T20:42:05+08:00
- 提交时间：2026-10-19T20:42:05+08:00
- 来源：原仓库；侧分支
- 父提交：`f06c9ce`

```text
docs: 站点加上 Google Search Console 的验证标记
```

<a id="commit-3f005c8b2a5c1d62965dd94b4af0d6cff597c918"></a>

### 162. 3f005c8

- 完整哈希：`3f005c8b2a5c1d62965dd94b4af0d6cff597c918`
- 作者：DBAAZzz
- 作者时间：2026-10-19T20:42:07+08:00
- 提交时间：2026-10-19T20:42:07+08:00
- 来源：原仓库；主线
- 父提交：`f06c9ce`、`90cdbb4`

```text
Merge branch 'docs/google-site-verification'：站点加上 Google Search Console 的验证标记
```

<a id="commit-c55958ab08a90f97527f468bacb3d6128e7a092f"></a>

### 163. c55958a

- 完整哈希：`c55958ab08a90f97527f468bacb3d6128e7a092f`
- 作者：HongXunPan
- 作者时间：2026-10-20T12:07:06+08:00
- 提交时间：2026-10-20T12:07:06+08:00
- 来源：原仓库；主线
- 父提交：`3f005c8`

```text
feat: 支持分包异步化，补齐分包加载任务协议 (#48)

补齐分包加载的原生协议，分包预下载和分包异步化在已验证的基础库上都能正常运行。

- createLoadSubPackageTask 同步返回任务 ID，随后推送进度和完成事件；未声明的分包明确失败
- 渲染层的 injectSubPackages 直接成功，分包的模板和样式已在 page-frame.js 里
- 跨分包组件（componentPlaceholder）之前渲染不出来，现在能替换掉占位组件；
  require.async 和 require 回调原本就能用，一并补上测试
- 新增 examples/subpackages，e2e 在本机已有的已验证基础库上逐个运行
- 文档：分包异步化从已知限制移到支持的能力

Co-authored-by: HongXunPan <me@kangxuanpeng.com>
Co-authored-by: DBAAZzz <1292094030@qq.com>
```

<a id="commit-0a1ca0fb093f3a695a9d4dd7e9b84364dcedb781"></a>

### 164. 0a1ca0f

- 完整哈希：`0a1ca0fb093f3a695a9d4dd7e9b84364dcedb781`
- 作者：github-actions[bot]
- 作者时间：2026-10-20T12:14:24+08:00
- 提交时间：2026-10-20T12:14:24+08:00
- 来源：原仓库；主线
- 父提交：`c55958a`

```text
chore: release 0.4.0 (#49)

Co-authored-by: github-actions[bot] <41898282+github-actions[bot]@users.noreply.github.com>
```

<a id="commit-c0822ce2bcf1d20f3ced69828c89201a0689313f"></a>

### 165. c0822ce

- 完整哈希：`c0822ce2bcf1d20f3ced69828c89201a0689313f`
- 作者：HongXunPan
- 作者时间：2026-10-20T13:00:52+08:00
- 提交时间：2026-10-20T13:00:52+08:00
- 来源：原仓库；主线
- 父提交：`0a1ca0f`

```text
fix: 修复隐式组件入口遗漏导致自定义 tabBar 不显示 (#47)

开启 tabBar.custom 时，基础库按固定路径 custom-tab-bar/index 创建 tabBar，页面不会在 usingComponents 里声明它。
组件收集之前只从页面出发，漏掉了这个入口，tabBar 渲染不出来；现在它和它引用的组件都会被收集，
模板、样式、逻辑和热更新都沿用组件的流程。

- 组件收集统一走 resolveComponent + enter，custom-tab-bar 同时写在 pages 里时只注册一次
- 新增 examples/custom-tabbar（官方文档的示例代码），e2e 在已验证的基础库上逐个运行
- 文档：功能表注明支持自定义 tabBar

Co-authored-by: HongXunPan <me@kangxuanpeng.com>
Co-authored-by: DBAAZzz <1292094030@qq.com>
```

<a id="commit-c39915b258a5de1f01f70ea1522f2491cd18ae74"></a>

### 166. c39915b

- 完整哈希：`c39915b258a5de1f01f70ea1522f2491cd18ae74`
- 作者：github-actions[bot]
- 作者时间：2026-10-20T13:08:23+08:00
- 提交时间：2026-10-20T13:08:23+08:00
- 来源：原仓库；主线
- 父提交：`c0822ce`

```text
chore: release 0.4.1 (#50)

Co-authored-by: github-actions[bot] <41898282+github-actions[bot]@users.noreply.github.com>
```

<a id="commit-4ea9be24e9c55f5868c73cab2fcd6a257c6ca48d"></a>

### 167. 4ea9be2

- 完整哈希：`4ea9be24e9c55f5868c73cab2fcd6a257c6ca48d`
- 作者：DBAA
- 作者时间：2026-10-20T17:58:57+08:00
- 提交时间：2026-10-20T17:58:57+08:00
- 来源：原仓库；主线
- 父提交：`c39915b`

```text
feat: 原生组件与 API 向开发者工具看齐（选视频、画布、picker、swiper 拖动） (#51)

在开发者工具和浏览器里逐项对照原生组件和 API，修掉发现的差异：

- showcase 新增「能力」页，13 个演示页带事件日志；删除没有用到的 tabbar 示例
- picker 选择器的外观与开发者工具一致
- type="2d" 和 webgl 画布显示在页面里，支持 canvas.createImage
- chooseMedia 可以选视频，新增 chooseVideo；临时文件支持分段请求，video 组件播放所选视频时能跳转
- 用鼠标横向拖动 swiper 不再被当成竖向滑动，拖不到 8px 就松手的小幅拖动也不丢
```

<a id="commit-931aa93c9e0fd8ae3de665bc95b0126298cc1ed0"></a>

### 168. 931aa93

- 完整哈希：`931aa93c9e0fd8ae3de665bc95b0126298cc1ed0`
- 作者：github-actions[bot]
- 作者时间：2026-10-20T18:18:31+08:00
- 提交时间：2026-10-20T18:18:31+08:00
- 来源：原仓库；主线
- 父提交：`4ea9be2`

```text
chore: release 0.5.0 (#52)

Co-authored-by: github-actions[bot] <41898282+github-actions[bot]@users.noreply.github.com>
```

<a id="commit-968a679559b5279cbd2f2235a380e41059f33bb1"></a>

### 169. 968a679

- 完整哈希：`968a679559b5279cbd2f2235a380e41059f33bb1`
- 作者：DBAAZzz
- 作者时间：2026-10-20T18:22:22+08:00
- 提交时间：2026-10-20T18:22:22+08:00
- 来源：原仓库；主线
- 父提交：`931aa93`

```text
test: 选中视频的跳转用例偶发失败，等元数据加载完再播放

元数据加载完之前就开始播放时，基础库的 video 组件有时不派发 play，用例在 bindplay 里发起的跳转不会发生，
视频从头播到尾。和音视频的用例一样，等 bindloadedmetadata 之后再点播放。
```

<a id="commit-6ad2eb2b239bf24437256614e6dc1da67d92d9a8"></a>

### 170. 6ad2eb2

- 完整哈希：`6ad2eb2b239bf24437256614e6dc1da67d92d9a8`
- 作者：DBAA
- 作者时间：2026-10-21T16:30:27+08:00
- 提交时间：2026-10-21T16:30:27+08:00
- 来源：原仓库；主线
- 父提交：`968a679`

```text
docs: 文档站按搜索意图调整标题，新增 CI、uni-app、常见问题和 miniprogram-automator 对比页 (#53)

- 子页标题带上「微信小程序 E2E 测试」，首页标题保留「在浏览器里运行微信小程序」，补上 E2E 测试
- 首页副标题和站点描述写明 CI 里不装开发者工具也能跑，新增「用它做什么」一节链到各场景
- 测试页标题改为「用 Playwright 写微信小程序 E2E 测试」
- 新增在 CI 中运行（GitHub Actions 配置、限制、排查）、uni-app 项目、常见问题、和 miniprogram-automator 对比
- README 文档列表加上 CI 和常见问题
```

<a id="commit-4bf81f816cbd5f94b42c58f63075f8d2bbb6a639"></a>

### 171. 4bf81f8

- 完整哈希：`4bf81f816cbd5f94b42c58f63075f8d2bbb6a639`
- 作者：DBAA
- 作者时间：2026-10-22T14:36:55+08:00
- 提交时间：2026-10-22T14:36:55+08:00
- 来源：原仓库；主线
- 父提交：`6ad2eb2`

```text
test: 测试套件在 Windows 上可运行（模拟开发者工具、编译器文件名、路径分隔符、CRLF、Chrome 路径） (#57)

- developerTicket：Windows 上按真实安装布局生成 cli.bat；LOCALAPPDATA 一并换到临时目录，不读本机登录态
- compiler：Windows 上开发者工具的编译器是 wcc.exe、wcsc.exe
- conventions：用 node 直接运行 commitlint 入口，.bin 下的 shim 在 Windows 上没法 spawn
- project：root 断言不依赖路径分隔符
- testApiDocs：解析前归一化 CRLF；新增 .gitattributes 统一按 LF 检出
- e2e：未设置 WXA_CHROME 时也查找 Windows 上 Chrome 的默认安装位置

Refs #54
```

<a id="commit-0cf0775d8ea0eab1799c37be5857b79514c70542"></a>

### 172. 0cf0775

- 完整哈希：`0cf0775d8ea0eab1799c37be5857b79514c70542`
- 作者：DBAA
- 作者时间：2026-10-22T14:38:20+08:00
- 提交时间：2026-10-22T14:38:20+08:00
- 来源：原仓库；主线
- 父提交：`4bf81f8`

```text
chore: lint 和格式化改用 oxc（oxlint 替换 ESLint，oxfmt 替换 Prettier） (#58)

- ESLint 没有配置文件，pnpm lint 一直跑不起来：改用 oxlint，有警告也算失败，CI 新增 lint 任务
- 处理 oxlint 报出的问题：去掉多余的 || {} 和 export {}，/Sync$/.test 改用 endsWith，过滤 ANSI 颜色的正则加行内豁免
- 关闭 unicorn/no-useless-spread：报出的都是遍历时要删除元素、需要先拷贝的地方
- oxfmt 配置尽量贴近现有风格，但现有代码是手工排版的，不整体格式化、CI 不检查格式
```

<a id="commit-69364c2a5338e324d8a3e4805d8d2c9b8e748345"></a>

### 173. 69364c2

- 完整哈希：`69364c2a5338e324d8a3e4805d8d2c9b8e748345`
- 作者：DBAA
- 作者时间：2026-10-22T14:58:06+08:00
- 提交时间：2026-10-22T14:58:06+08:00
- 来源：原仓库；主线
- 父提交：`0cf0775`

```text
chore: pnpm-workspace.yaml 放行 esbuild 的安装脚本，pnpm 11 起安装不再失败 (#61)

pnpm 11 起没放行的依赖构建脚本会让 pnpm install 直接失败（ERR_PNPM_IGNORED_BUILDS），放行配置改为 allowBuilds，
onlyBuiltDependencies 被忽略；pnpm 10 只认 onlyBuiltDependencies，没放行时只提示 Ignored build scripts。两种都写上。
```

<a id="commit-f89bf3aed0d3899d907c341399f601e2ddb252fa"></a>

### 174. f89bf3a

- 完整哈希：`f89bf3aed0d3899d907c341399f601e2ddb252fa`
- 作者：DBAA
- 作者时间：2026-10-22T17:45:28+08:00
- 提交时间：2026-10-22T17:45:28+08:00
- 来源：原仓库；主线
- 父提交：`69364c2`

```text
feat: 支持 Worker（wx.createWorker） (#59)

app.json 的 workers 目录此前不会被加载，wx.createWorker 报告 Worker 不存在。和开发者工具一样，每个 Worker 是
浏览器的 Web Worker，宿主实现基础库两端需要的原生 WeixinWorker：

- 构建：workers 目录下的 JS 不进逻辑层，/__wxa__/worker.js 依次加载 __wxConfig、Worker 端运行时、WAWorker.js
  和这些模块
- 逻辑层 runtime/workers.ts：create / postMsgToWorker / terminate；Worker 里 runtime/worker.ts：
  postMsgToAppService、appServiceMsgHandler、workerInvokeJsApi，异步接口转给宿主，只放行基础库给的 APIList
- 异常：基础库捕获的异常（含接口回调里抛出的）和启动失败都记入 errors() 并交给 worker.onError，各自只上报一次
- Worker 分包：workers.isSubpackage 时 wx.preDownloadSubpackage({ packageType: 'workers' }) 成功
- Worker 里只能用异步接口，同步接口和 request 等要同步拿到任务编号的接口明确失败
- 新增示例 examples/worker，文档和设计文档同步更新

Closes #55
```

<a id="commit-94c4a7dd8be186b59f5a28bd7c39f2ce8f8b4845"></a>

### 175. 94c4a7d

- 完整哈希：`94c4a7dd8be186b59f5a28bd7c39f2ce8f8b4845`
- 作者：github-actions[bot]
- 作者时间：2026-10-22T17:46:43+08:00
- 提交时间：2026-10-22T17:46:43+08:00
- 来源：原仓库；主线
- 父提交：`f89bf3a`

```text
chore: release 0.6.0 (#63)
```

<a id="commit-8caced388545bc00c00ac84e066b2bdd815a0a26"></a>

### 176. 8caced3

- 完整哈希：`8caced388545bc00c00ac84e066b2bdd815a0a26`
- 作者：DBAA
- 作者时间：2026-10-22T18:22:36+08:00
- 提交时间：2026-10-22T18:22:36+08:00
- 来源：原仓库；主线
- 父提交：`94c4a7d`

```text
feat: --real-login 时真实调用服务市场 wx.serviceMarket (#60)

加 --real-login 时，和开发者工具一样借本机开发者工具的登录态，真实调用微信服务市场。之前 invokeService
拿到空的成功，业务代码只看到 invokeService:fail undefined undefined。

- 开发服务器新增 POST /__wxa__/api/operate-wx-data，用开发者 ticket 请求 wxa-dev-logic/jsoperatewxdata；
  只转发服务市场（webapi_servicemarket_jsapi_comm），其他 operateWXData 返回 403
- 没开 --real-login 时明确失败并提示；失败结果带 err_code，业务代码能看到原因
- 文档新增「服务市场」一节；showcase「设备与开放接口」页演示 jokebot
- 需要 3.7.1 及以上的基础库，3.7.0 及以前加载不了 WACloud.js
```

<a id="commit-c2acebc9f58893100a9188f58f22ca0c17855bc9"></a>

### 177. c2acebc

- 完整哈希：`c2acebc9f58893100a9188f58f22ca0c17855bc9`
- 作者：DBAA
- 作者时间：2026-10-22T18:33:06+08:00
- 提交时间：2026-10-22T18:33:06+08:00
- 来源：原仓库；主线
- 父提交：`8caced3`

```text
feat: 支持插件页面（plugin://），--real-login 改名为 --devtools-login (#62)

wx.navigateTo、navigator 组件打开的 plugin://别名/页面 和真机一样显示插件页面，插件里的网络请求照常发出。

- 同开发者工具，开发服务器带开发者 ticket 向微信下载 app.json 声明的插件（wxa-dev/getplugincode），
  插件页面并入页面表；逻辑层在业务代码之前加载插件的 appservice.js，插件页面的渲染层只加载插件的模板和样式
- 转发基础库启动时的 verifyPlugin、batchGetContact；带签名头 X-WECHAT-HOSTSIGN 的插件请求照常放行
- 只在打开小程序时决定用哪些插件，下载失败时不再每个请求都重新下载
- 访问微信后台的代码收拢到 wechatDev.ts，统一处理 ticket、超时、HTTP 状态和登录态失效的提示
- --real-login 改名为 --devtools-login，旧名保留为别名，启动时提示改用新名
- showcase「能力 → 插件」演示快递100「快递跟踪」插件

Part of #56
```

<a id="commit-8f6018c62eabcf60c1a2a8ed3c719ec754f03260"></a>

### 178. 8f6018c

- 完整哈希：`8f6018c62eabcf60c1a2a8ed3c719ec754f03260`
- 作者：github-actions[bot]
- 作者时间：2026-10-22T18:39:39+08:00
- 提交时间：2026-10-22T18:39:39+08:00
- 来源：原仓库；主线
- 父提交：`c2acebc`

```text
chore: release 0.7.0 (#64)
```

<a id="commit-e189f98478a3acd5f5424cb03448c54172da6f8d"></a>

### 179. e189f98

- 完整哈希：`e189f98478a3acd5f5424cb03448c54172da6f8d`
- 作者：DBAA
- 作者时间：2026-10-23T13:01:39+08:00
- 提交时间：2026-10-23T13:01:39+08:00
- 来源：原仓库；主线
- 父提交：`8f6018c`

```text
feat: 报错转发到终端，默认端口被占用时自动换端口，--host 开放局域网访问 (#65)

- 报错转发：浏览器经 /__wxa__/ws 把报错发给开发服务器打印到终端，栈只留业务代码的帧。
  生命周期、事件处理函数里的错误被基础库捕获后只用 console.error 打印，所以包装 iframe 的 console；
  包装代码在 frame.js 的 source map 里列入忽略列表，DevTools 的来源链接仍指向业务代码
- CLI 默认转发报错；用 @vercel/detect-agent 检测到编程助手时再转发 console.warn / console.error。
  DevServer 作为库使用时默认不转发（forwardConsole 选项）
- 服务端去掉控制字符、截断、每秒限 20 条；ws 连接出错只断开这个连接，不再让进程退出
- 没指定端口时从 3000 往后找空闲端口；监听所有地址时先探测回环地址，免得 localhost 进到别的服务
- --host 不带值时监听 0.0.0.0，启动信息列出局域网地址；默认仍只监听本机
- esbuild 升级到 0.28（GHSA-g7r4-m6w7-qqqr）。chokidar 留在 3：4 去掉了 fsevents，
  macOS 上负载高时会漏掉文件变化
```

<a id="commit-45edad9d988a878e5c3e80c4947720400178ac63"></a>

### 180. 45edad9

- 完整哈希：`45edad9d988a878e5c3e80c4947720400178ac63`
- 作者：DBAA
- 作者时间：2026-10-23T13:02:05+08:00
- 提交时间：2026-10-23T13:02:05+08:00
- 来源：原仓库；主线
- 父提交：`e189f98`

```text
fix: 在低于 18 的 Node.js 上运行命令行时直接退出，说明要求的版本和怎么切换 (#66)

npm / npx 对 engines 只警告不拦截：在 Node.js 16 上能启动，到借开发者工具登录态、转发 wx.request 时才报
fetch is not defined，看不出是版本的问题。命令行先于加载依赖检查版本，要求的版本取自 package.json 的 engines
```

<a id="commit-2e0d79417a6ee29f3fd81a7a0c402ac6635f5d09"></a>

### 181. 2e0d794

- 完整哈希：`2e0d79417a6ee29f3fd81a7a0c402ac6635f5d09`
- 作者：Zexi
- 作者时间：2026-10-23T15:32:06+08:00
- 提交时间：2026-10-23T15:32:06+08:00
- 来源：原仓库；主线
- 父提交：`45edad9`

```text
fix: 流式转发 wx.request 分块并传播请求取消 (#69)

* fix: 流式转发 wx.request 分块并传播请求取消

* fix: 取消请求后不再尝试发送代理错误
```

<a id="commit-01d584f3790595f71c9bb3932d6370d9402379fc"></a>

### 182. 01d584f

- 完整哈希：`01d584f3790595f71c9bb3932d6370d9402379fc`
- 作者：DBAA
- 作者时间：2026-10-23T15:36:40+08:00
- 提交时间：2026-10-23T15:36:40+08:00
- 来源：原仓库；主线
- 父提交：`2e0d794`

```text
feat: Network 面板里显示请求的原地址，被拦截的请求也能看到 (#72)
```

<a id="commit-c398e73bef1d383137fb5938a6f1dc515f8e5b1b"></a>

### 183. c398e73

- 完整哈希：`c398e73bef1d383137fb5938a6f1dc515f8e5b1b`
- 作者：Zexi
- 作者时间：2026-10-23T16:50:13+08:00
- 提交时间：2026-10-23T16:50:13+08:00
- 来源：原仓库；主线
- 父提交：`01d584f`

```text
fix: 下载文件支持二进制读取和用户目录复制 (#71)

* fix: 下载文件支持二进制读取和用户目录复制

* fix: 统一文件存储并覆盖交叉读写行为

* fix: 隔离浏览器会话的文件并保留异步接口语义

* fix: 基础库的 http://usr 日志目录照常可用，文件接口的正常失败不再留下请求错误

- 去掉 /__wxa__/fs 的会话目录路径限制：每个会话本来就是独立的 FileStore，限制挡不住越权，
  却把基础库写死的 http://usr/miniprogramLog/ 拒掉，wx.getLogManager 的日志写不进去
- 文件不存在等正常失败返回 200 和 error，不再在浏览器控制台留下 400（基础库每次启动都会读不存在的 wxfile://ad/…）；
  请求本身被拒绝（会话标识不合法、请求体超过上限）时只按状态码报错，不再把非 JSON 响应当 JSON 解析
- 用户目录、临时目录由 FileStore 构造时创建，rmdir 不能删它们和它们的上级目录；去掉已经执行不到的旧根目录判断
- 会话标识只在服务端校验一次；USER_DATA_PATH 改在 frame.js 里设置，去掉 html 里重复的一份会话逻辑

---------

Co-authored-by: DBAAZzz <1292094030@qq.com>
```

<a id="commit-e0918bd152dff127b7b3e30f334554943e64847d"></a>

### 184. e0918bd

- 完整哈希：`e0918bd152dff127b7b3e30f334554943e64847d`
- 作者：github-actions[bot]
- 作者时间：2026-10-23T17:06:01+08:00
- 提交时间：2026-10-23T17:06:01+08:00
- 来源：原仓库；主线
- 父提交：`c398e73`

```text
chore: release 0.8.0 (#67)

Co-authored-by: github-actions[bot] <41898282+github-actions[bot]@users.noreply.github.com>
```

<a id="commit-e7819374bcd9ffe6d3b4e1af2f1319ccdc3efd8e"></a>

### 185. e781937

- 完整哈希：`e7819374bcd9ffe6d3b4e1af2f1319ccdc3efd8e`
- 作者：DBAA
- 作者时间：2026-10-24T17:30:26+08:00
- 提交时间：2026-10-24T17:30:26+08:00
- 来源：原仓库；主线
- 父提交：`e0918bd`

```text
fix: 组件引用在编译时解析成组件路径，按包名引用的 npm 组件和省略 /index 的目录组件能渲染 (#74)

基础库运行时只把 usingComponents 里的引用和当前路径拼在一起，不查找 miniprogram_npm、不补 /index，
开发者工具编译时已经解析好。readUnitJson 之前只在收集组件时解析，写进 __wxAppCode__ 的还是原始引用，
这些组件静默渲染为空：

- app.json 全局 usingComponents 按包名引用的 npm 组件（Vant Weapp 文档推荐的写法）
- 页面/组件自己按包名引用的 npm 组件、省略 /index 的目录组件
- 全局以 / 开头但省略 /index 的引用
- componentGenerics 的默认实现

现在能解析到的引用都换成组件的绝对路径；插件组件（含 plugin-private://）原样保留，
分包 miniprogram_npm 里的组件也不展开全局组件。

Closes #73
```

<a id="commit-be01f8eda0c37ba16c8374dd7dbe9b9e44e8743f"></a>

### 186. be01f8e

- 完整哈希：`be01f8eda0c37ba16c8374dd7dbe9b9e44e8743f`
- 作者：DBAA
- 作者时间：2026-10-24T17:30:49+08:00
- 提交时间：2026-10-24T17:30:49+08:00
- 来源：原仓库；主线
- 父提交：`e781937`

```text
fix: 实现 wx.hideTabBar / showTabBar 和 tabBar 徽标、红点、样式、文字的修改 (#76)

wx.hideTabBar 之前没有实现，调用后返回成功但原生 tabBar 不隐藏，
自己画底栏的小程序会出现两条底栏。

- hideTabBar / showTabBar：隐藏状态对所有 tab 页生效；隐藏后页面窗口延伸到屏幕底边，
  windowHeight 和已打开 tab 页的 env(safe-area-inset-bottom) 一起更新
- setTabBarBadge：基础库把 removeTabBarBadge、showTabBarRedDot、hideTabBarRedDot
  都转成它，用 type 区分；每项最多一个标记，徽标和红点互相替换
- setTabBarStyle、setTabBarItem：只改传了的字段；index 越界时 fail

Closes #75
```

<a id="commit-c4f1ee73ca044b101eb87ae467d55fadd555a681"></a>

### 187. c4f1ee7

- 完整哈希：`c4f1ee73ca044b101eb87ae467d55fadd555a681`
- 作者：github-actions[bot]
- 作者时间：2026-10-24T18:17:53+08:00
- 提交时间：2026-10-24T18:17:53+08:00
- 来源：原仓库；主线
- 父提交：`be01f8e`

```text
chore: release 0.8.1 (#77)

Co-authored-by: github-actions[bot] <41898282+github-actions[bot]@users.noreply.github.com>
```

<a id="commit-57af9ddd342baea0f3aa354d299b76c14a4c6c96"></a>

### 188. 57af9dd

- 完整哈希：`57af9ddd342baea0f3aa354d299b76c14a4c6c96`
- 作者：DBAA
- 作者时间：2026-10-26T18:25:42+08:00
- 提交时间：2026-10-26T18:25:42+08:00
- 来源：原仓库；主线
- 父提交：`c4f1ee7`

```text
chore: 内置基础库改为从 npm 安装 (#80)

Release-As: 0.8.2
```

<a id="commit-52a8a87af42bb56b9ed90ba2596bb251975d853a"></a>

### 189. 52a8a87

- 完整哈希：`52a8a87af42bb56b9ed90ba2596bb251975d853a`
- 作者：github-actions[bot]
- 作者时间：2026-10-26T18:29:38+08:00
- 提交时间：2026-10-26T18:29:38+08:00
- 来源：原仓库；主线
- 父提交：`57af9dd`

```text
chore: release 0.8.2 (#81)

Co-authored-by: github-actions[bot] <41898282+github-actions[bot]@users.noreply.github.com>
```

<a id="commit-5045160ab857037899f49da97515a28a91fa6d92"></a>

### 190. 5045160

- 完整哈希：`5045160ab857037899f49da97515a28a91fa6d92`
- 作者：DBAA
- 作者时间：2026-10-27T16:56:40+08:00
- 提交时间：2026-10-27T16:56:40+08:00
- 来源：原仓库；主线
- 父提交：`52a8a87`

```text
feat: 开发服务器扩展（extensions / --extension），开放 webviewScripts、middlewares、wxmlTransform 扩展点 (#78)

* feat: 开发服务器加 webviewScripts、middlewares、wxmlTransform 扩展点，供检查器等开发工具接入

* feat: dev 加 --inspect，从用户项目加载 @open-wxa/wxa-inspector

* fix: webviewScripts 默认位置改到 body 开头，放在 body 末尾的脚本不会执行

* test: 开发工具依赖的约定加上端到端测试，写进设计文档

* refactor: --inspect 换成通用的 --extension，开发工具打包成开发服务器扩展接入，runner 不再认识具体的工具

* fix: 中间件只收字面量路径，扩展支持 ES 模块

- Express 匹配路径不区分大小写，还支持 * 和 :参数，'/__WXA__'、'/*'、'/:tool?' 都能绕过保留前缀的检查截走 runner 的请求。
  中间件路径改为只收字面量，按小写比较保留前缀
- 扩展改用 import() 加载：Node.js 22.12 之前 require() 不能加载 ES 模块，之后也不能加载带顶层 await 的。
  装了但解析不出入口时（如 exports 只给了 import 条件）报出原因，不再误报成没安装
- resolveForwardConsole 的注释放回它自己上面
```

<a id="commit-1c001a234c317c9ad5302c11afe51c1197ba7209"></a>

### 191. 1c001a2

- 完整哈希：`1c001a234c317c9ad5302c11afe51c1197ba7209`
- 作者：DBAA
- 作者时间：2026-10-27T16:56:53+08:00
- 提交时间：2026-10-27T16:56:53+08:00
- 来源：原仓库；主线
- 父提交：`5045160`

```text
fix: 别的进程监听所有地址时，监听 localhost 也换用空闲端口 (#82)

macOS 上一个进程监听所有地址（如不传 host 的 Node 服务）时，另一个进程照样能绑定同一端口的本机地址，
不会报 EADDRINUSE。此前只在监听所有地址时探测本机地址，反方向没有防住：runner 绑在 [::1]:3000 上，
打开 localhost 可能进到 runner，也可能进到另一个服务。

现在无论监听哪个地址，都先探测 127.0.0.1、::1、0.0.0.0、:: 四个地址，任何一个被占用就换端口。
```

<a id="commit-b33b8a65d3091c583ce90006c3b3ed3b0a761079"></a>

### 192. b33b8a6

- 完整哈希：`b33b8a65d3091c583ce90006c3b3ed3b0a761079`
- 作者：github-actions[bot]
- 作者时间：2026-10-27T17:06:57+08:00
- 提交时间：2026-10-27T17:06:57+08:00
- 来源：原仓库；主线
- 父提交：`1c001a2`

```text
chore: release 0.9.0 (#83)

Co-authored-by: github-actions[bot] <41898282+github-actions[bot]@users.noreply.github.com>
```

<a id="commit-80845da8aeb345ba61e18cd5c885e172f322585f"></a>

### 193. 80845da

- 完整哈希：`80845da8aeb345ba61e18cd5c885e172f322585f`
- 作者：DBAA
- 作者时间：2026-10-28T12:16:45+08:00
- 提交时间：2026-10-28T12:16:45+08:00
- 来源：原仓库；主线
- 父提交：`b33b8a6`

```text
refactor: 按复杂度、重复度、变异测试补测试并拆分高复杂度函数 (#86)

* test: 补上存储占用空间、拦截延迟为 0 和拦截规则值类型的测试

变异测试（mutator）在 storage.ts、routes.ts 里留下了存活的变异体，其中三处是真实的测试缺口：
- getStorageInfo 的 currentSize 从没被断言，算法写错也能通过（info 的 6 个变异全部存活）
- delay: 0 是合法的延迟，没有用例覆盖这个边界
- 拦截规则的值写成字符串时应报错，只覆盖了 null

请求拦截的 respond / sleep 的 signal 改为必填：唯一调用方 network.ts 总是传入，
signal?. 的可选分支走不到。

验证：routes.ts 变异得分 82% → 95.1%，剩下的 status ?? 200、{ once: true } 是等价变异；
storage.ts 的 info 0% → 100%。

* refactor: 拆分网络代理和文件存储里最复杂的两个函数，拆分前先补测试固定行为

crapper 给 handleProxy 打 34.6 分（圈复杂度 26、覆盖率 77%），FileStore.execute 打 49.9 分（23、63%），
都远超 10 的阈值。

先补测试把没覆盖到的行为固定下来：x-wxa-headers 不是合法 JSON、multipart 上传换用浏览器的
content-type、上游没有响应体、响应体传到一半上游断开；copyFile、getFileInfo、unlink、access 不存在的
路径、不支持的操作。proxy.ts 的行覆盖到 100%。

再拆分：
- handleProxy 拆出 forwardedRequestHeaders、parseHeaders、requestBody、fetchErrorMessage、
  relayResponse、sendProxyError
- FileStore.execute 的 switch 改为按操作名查表；access 和 stat 里重复的「不存在就报错」合成 existing，
  rmdir 不能删预置目录的规则抽成 assertNotRoot

验证：handleProxy 34.6 → 7.2，FileStore.execute 49.9 → 2.0，拆出的函数都在 10 以下；
单元、集成、e2e 全部通过（开发服务器从源码加载，e2e 覆盖了代理和文件接口）。

* refactor: 浏览器端的判断逻辑抽成能在 Node 里测试的代码（tabBar、热更新、WeixinJSContext）

浏览器端代码只有 e2e 覆盖，Node 的覆盖率工具统计不到，crapper 按 0% 覆盖率计分：
installWeixinJSContext 702、renderTabBar 272、applyHotUpdate 182。复杂的判断混在 DOM 操作里，
没有单元测试能证明它们对。

- tabBar：颜色、图标、徽标位置的计算移到 DOM 无关的 ui/tabBarView.ts，renderTabBar 只照着画。
  覆盖率统计的排除从 ui/** 改为只排除 ui 下的其他文件
- 热更新：导出 swapMethods（保留页面状态的规则）并补测试；applyHotUpdate 拆出 fetchHotCode
- WeixinJSContext：先用假 window 写 20 个测试固定基础库和宿主看得到的行为（创建子上下文、
  执行业务入口、回调时机、超时报告、销毁），变异得分 62.5% 暴露的缺口补齐到 97.9%；
  再把十几个共享状态的闭包改成 JsContexts 类的方法
- Codex 审查指出两个测试抓不到删掉热更新开关、提前回调 loadJsFiles，已加强，两个反例都会失败

验证：installWeixinJSContext 702 → 1（拆出的方法最高 7），tabBarView 最高 9；
重新打包后单元、集成、e2e、Playwright 全部通过。
```

<a id="commit-3a2992b48d2657f798d3675ce2a6d1d48d8d9218"></a>

### 194. 3a2992b

- 完整哈希：`3a2992b48d2657f798d3675ce2a6d1d48d8d9218`
- 作者：DBAA
- 作者时间：2026-10-28T14:11:36+08:00
- 提交时间：2026-10-28T14:11:36+08:00
- 来源：原仓库；主线
- 父提交：`80845da`

```text
feat: 支持开发者工具的 less / sass 编译插件（useCompilerPlugins） (#87)

project.config.json 开了 `"useCompilerPlugins": ["less"]` 的原生小程序，只有 .less 的页面样式
被静默丢弃：样式编译只把 .wxss 交给 wcsc，编译插件是开发者工具自己实现的，官方命令行编译器不认（#85）。

按开发者工具 summer 编译器的 summer-less、summer-sass 插件和 Resolver 的规则实现：
- .less / .scss / .sass 编译成同名 .wxss，与原有 .wxss 一起写进临时目录交给 wcsc（StyleMirror）
- 同一路径有预处理文件时覆盖 .wxss（开发者工具新建页面留下的空壳 .wxss 不再挡住样式）
- 每个 .less 自动引用根目录的 app.less（lessSetting.commonUseFilePath），
  .scss / .sass 自动 @use global.scss / global.sass
- @import "x.wxss"; 原样保留给 wcsc；支持 ["less", { globalVars }]
- less、sass 作为依赖内置，用 import() 按需加载；项目里装了就优先用项目的版本，
  旧版 sass 走 renderSync。sass 锁在 1.99，1.100 起要求 Node 20.19
- 热更新：预处理文件和它们引用的 .css 改动走样式热替换；
  改 project.config.json 的插件设置后重新编译，不用重启
- 项目里有 .less / .scss 但没开插件时启动提示（开发者工具同样不编译它们）

showcase 开启 less 插件：app.wxss 改为 app.less，「我的」页只有 mine.less，
用到 app.less 的变量和 @import 的 mixin。

Closes #85
```

<a id="commit-cd3d649ad8d8bc4a0ee73f62c3ea04a2e36eb633"></a>

### 195. cd3d649

- 完整哈希：`cd3d649ad8d8bc4a0ee73f62c3ea04a2e36eb633`
- 作者：github-actions[bot]
- 作者时间：2026-10-28T14:18:08+08:00
- 提交时间：2026-10-28T14:18:08+08:00
- 来源：原仓库；主线
- 父提交：`3a2992b`

```text
chore: release 0.10.0 (#88)

Co-authored-by: github-actions[bot] <41898282+github-actions[bot]@users.noreply.github.com>
```

<a id="commit-f43c0039e96d4a6a84c781a27b1c30d6062ef11a"></a>

### 196. f43c003

- 完整哈希：`f43c0039e96d4a6a84c781a27b1c30d6062ef11a`
- 作者：DBAA
- 作者时间：2026-10-29T15:56:21+08:00
- 提交时间：2026-10-29T15:56:21+08:00
- 来源：原仓库；主线
- 父提交：`cd3d649`

```text
fix: 逻辑层在首页创建前报错时，提示 getCurrentPages() 是空数组 (#90)

启动阶段（onLaunch、接口回调）读 getCurrentPages()[0] 时，报错只说读不到某个属性，看不出是首页还没创建。
setup 拦截的请求立即返回，回调比真机更容易早于首页执行，这类报错在 wxa-runner 里更常见。
```

<a id="commit-bc5f554380781471bfd372004748118f7382b87f"></a>

### 197. bc5f554

- 完整哈希：`bc5f554380781471bfd372004748118f7382b87f`
- 作者：github-actions[bot]
- 作者时间：2026-10-29T16:02:55+08:00
- 提交时间：2026-10-29T16:02:55+08:00
- 来源：原仓库；主线
- 父提交：`f43c003`

```text
chore: release 0.10.1 (#91)

Co-authored-by: github-actions[bot] <41898282+github-actions[bot]@users.noreply.github.com>
```

<a id="commit-9a09d3ca8411527ab57741c575540089af08b3f4"></a>

### 198. 9a09d3c

- 完整哈希：`9a09d3ca8411527ab57741c575540089af08b3f4`
- 作者：DBAA
- 作者时间：2026-10-29T18:56:01+08:00
- 提交时间：2026-10-29T18:56:01+08:00
- 来源：原仓库；主线
- 父提交：`bc5f554`

```text
feat: 新增 wxapack 查看器包，core 开放不依赖 Node 的 /web 入口 (#89)

* feat: 新增 wxapack 查看器包，core 开放不依赖 Node 的 /web 入口

新增 private 包 @open-wxa/wxa-viewer（packages/viewer）：wxa-viewer build 在本机把小程序
编译成 .wxapack，查看页面把包存进 IndexedDB，由 Service Worker 顶替开发服务器应答页面和代码；
setup 和 WXA_* 变量在页面里编辑，只存在浏览器里。export 导出纯静态站点和平台无关的
wx.request 转发处理函数。

core 的改动都是通用能力：页面与代码的路由抽成 routeApp，DevServer 改用它；代理改为标准
Fetch 接口（proxyFetch）；FileStore 去掉 Node 依赖；宿主新增 liveReload /
externalServiceWorker 开关；新增公开入口 @open-wxa/wxa-runner-core/web。
wxa-runner 命令行和文档不变；发布脚本跳过 private 的包。

* refactor: 查看器命令改为 wxa-runner viewer 子命令，去掉单独的 wxa-viewer

同一个仓库两个命令名不合理。pack / preview / export 挂到 wxa-runner viewer 下，
实现仍在 @open-wxa/wxa-viewer 里、执行时才加载；wxa-runner 只把它列为开发依赖，
npm 用户不会装上它，没装时命令提示怎么装。build 改名 pack，免得和构建小程序混淆。

* feat: viewer export 支持 --pack 带上默认包，首次打开查看器时自动导入

- 包复制到 site/__wxa__/preload/，viewer.json 的 defaultPacks 列出地址；浏览器里还没有项目、地址栏没带 pack 时导入
- 地址栏下载的一批包先整批校验再保存，有坏包时整批不导入，刷新后能重试
- 导出前按真实路径检查源文件，经符号链接指向要覆盖的 site/ 时拒绝，不误删
- preview 与 export 共用 resolvePackFiles 校验包

* docs: 新增查看器文档页和 README 在线预览入口，整理导航，精简正文 (#92)

- README 中英文加在线预览入口（截图 + 链接），注明演示接口都是 mock；补上漏掉的文档链接
- 新增 docs/viewer.md，查看器 README 只留简介和维护说明；cli.md 命令表加 viewer 命令
- 侧边栏改成「开始 / 开发调试 / 测试 / 参考」四组，顶部导航与之对应
- uni-app 改为推荐 @open-wxa/unplugin-wxa-runner Vite 插件，两个终端的方式作为备选
- 各页正文先给结论和常用做法，例外、原理和实现细节收进 <details> 折叠块；标题和锚点不变
```

<a id="commit-a386c4742c7e1e346ba991bdc3406269fb6ac68a"></a>

### 199. a386c47

- 完整哈希：`a386c4742c7e1e346ba991bdc3406269fb6ac68a`
- 作者：github-actions[bot]
- 作者时间：2026-10-29T19:04:30+08:00
- 提交时间：2026-10-29T19:04:30+08:00
- 来源：原仓库；主线
- 父提交：`9a09d3c`

```text
chore: release 0.11.0 (#93)

Co-authored-by: github-actions[bot] <41898282+github-actions[bot]@users.noreply.github.com>
```

<a id="commit-f6e767929e3f297d37c83925ee2849572d0746e9"></a>

### 200. f6e7679

- 完整哈希：`f6e767929e3f297d37c83925ee2849572d0746e9`
- 作者：Codex
- 作者时间：2026-12-09T00:28:26+08:00
- 提交时间：2026-12-09T00:28:26+08:00
- 来源：本地恢复与验证；主线
- 父提交：`a386c47`

```text
fix: 恢复历史删除文件并保存 0.11 本地调试环境
```

<a id="commit-e3359d31dd704ca6b2f8109f63cae216a7638540"></a>

### 201. e3359d3

- 完整哈希：`e3359d31dd704ca6b2f8109f63cae216a7638540`
- 作者：Codex
- 作者时间：2026-12-09T00:36:12+08:00
- 提交时间：2026-12-09T00:36:12+08:00
- 来源：本地恢复与验证；主线
- 父提交：`f6e7679`

```text
chore: 保存逐提交内容核对清单和复核工具
```

<a id="commit-6657f4a7b4fcc4baea2f1030b6ada4ee069a389e"></a>

### 202. 6657f4a

- 完整哈希：`6657f4a7b4fcc4baea2f1030b6ada4ee069a389e`
- 作者：Codex
- 作者时间：2026-12-09T00:48:58+08:00
- 提交时间：2026-12-09T00:48:58+08:00
- 来源：本地恢复与验证；主线
- 父提交：`e3359d3`

```text
test: 补充恢复分支开发面板 E2E 与验证记录
```

