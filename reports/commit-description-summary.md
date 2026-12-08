# 全部 commit 描述汇总

汇总快照：`6657f4a7b4fcc4baea2f1030b6ada4ee069a389e`，分支 `fix/restore-deleted-v0.11`。
范围为当前分支的全部可达提交：原仓库截至 v0.11.0 的 199 个，加本地恢复、审计、验证的 3 个，共 202 个。
其中主线 110 个、侧分支 92 个，130 个提交除标题外还有正文。没有去掉 merge、测试、文档、发布或重复描述。

完整逐条原文见 [commit-descriptions.md](commit-descriptions.md)，机器可读数据见 [commit-descriptions.json](commit-descriptions.json)。
本页依据提交文字归纳功能演进；提交作者写下的历史验证结论不等于本环境已经复验。当前测试结果另见 [VERIFICATION.md](../VERIFICATION.md)。

## 描述类型统计

| 类型 | 数量 | 描述内容 |
| --- | ---: | --- |
| feat | 36 | 新增功能和能力 |
| fix | 35 | 故障修复和兼容性修正 |
| test | 54 | 验收场景、回归用例及测试环境修正 |
| docs | 18 | 调研、用户文档、开发文档和站点 |
| refactor | 4 | 独立的重构提交；其他 squash 提交正文中也包含重构 |
| chore | 27 | 版本发布、依赖、规范和本地审计工具 |
| ci | 2 | Linux CI 和自动发布流程 |
| merge | 26 | 合并轮次及其说明 |
| 合计 | 202 | 全部标题和正文均保留 |

## 功能与修复总览

| 主题 | 提交描述的主要内容 | 代表提交原文 |
| --- | --- | --- |
| 初始运行架构 | 提取官方 WAService/WAWebview 基础库，使用官方 wcc/wcsc 编译 WXML/WXSS；实现基础库需要的原生层、页面栈、路由、wx API、代理、开发服务器及 CLI | [`b9b19e3`](commit-descriptions.md#commit-b9b19e3e3e18475a2b8c4bb88e392abef4a08930) |
| 基础库与无开发者工具运行 | Linux/CI 可用内置 3.7.0 与 miniprogram-compiler；编译器按环境变量、开发者工具、npm 编译器查找；后续把内置基础库依赖改为从 npm 安装 | [`2560988`](commit-descriptions.md#commit-256098865253a72a89665e6d44b80169f3d3b3f9)、[`57af9dd`](commit-descriptions.md#commit-57af9ddd342baea0f3aa354d299b76c14a4c6c96) |
| 新基础库隔离上下文 | 模拟 WeixinJSContext，支持 3.7.1 起业务代码运行在隔离子上下文；跨上下文复制数据；热更新避免依赖 eval；过滤基础库上报请求并设置 DevTools 忽略列表 | [`0729521`](commit-descriptions.md#commit-0729521aaa9b5fb790c4d1508afa6878c327c135) |
| 旧基础库与运行环境兼容 | 实现伴生文件按需加载，补齐旧版音视频和隐私检查回调；移除真机不存在的 MutationObserver，避免 core-js 2 判断错误；压缩到一行的 ESM 也能加载 | [`5f7a102`](commit-descriptions.md#commit-5f7a102940f546947c2a8b998813c44f69d6fe6c)、[`ccf47de`](commit-descriptions.md#commit-ccf47deac9fc52862b80bde772111fb0145d51d3)、[`e7d8029`](commit-descriptions.md#commit-e7d8029cadd60c97d0bc50cbcaf1b6d00fd03b37)、[`18b3037`](commit-descriptions.md#commit-18b3037c7f584c44814e5a0339e695453a5e68e5) |
| 模拟器外壳与安全区 | 默认 iPhone X，状态栏、刘海、胶囊、Home Indicator；按窗口缩放；隐藏滚动条；按页面实际窗口计算 env/constant 安全区 | [`a345afc`](commit-descriptions.md#commit-a345afc69a5e5ba09ef2317a44319a4196bf1112)、[`ca1c896`](commit-descriptions.md#commit-ca1c896935885966cfa6cd39a43f19737219c2fb)、[`e57606f`](commit-descriptions.md#commit-e57606f6f846f6af39df73678086d315dafbb1e7) |
| setup 与启动准备 | App.onLaunch 前执行 wxa.setup；预置 storage、覆盖 API、运行初始化代码；只向浏览器暴露 WXA_ 环境变量；配置错误时显示原因并停止启动 | [`a82ec85`](commit-descriptions.md#commit-a82ec85d0bb7e5e0c5439b6601f2fe9e87ccc87d)、[`60f130d`](commit-descriptions.md#commit-60f130dc6629e530acc6e1d8bba611a62116148b) |
| 请求拦截与网络时序 | network.routes 按方法/URL/通配符匹配；响应可为对象或函数；支持 delay，延迟期间可取消或超时；记录请求并限制数量；代理支持流式分块和取消传播 | [`4c3e760`](commit-descriptions.md#commit-4c3e760b4e82c027d79f2971914f9f85cbdf0d16)、[`bbe28b1`](commit-descriptions.md#commit-bbe28b199dd6d5f809a037c40dc433e481a25107)、[`48df8f4`](commit-descriptions.md#commit-48df8f49a08d62fd956f293db59ecd475d7e9770)、[`2e0d794`](commit-descriptions.md#commit-2e0d79417a6ee29f3fd81a7a0c402ac6635f5d09) |
| 网络可观察性与二进制 | wx.request 按 responseType 返回 ArrayBuffer；Mock 和 WebSocket 保留二进制；Playwright 的 Buffer/请求体可跨 Node 与浏览器传输；浏览器 DevTools Network 能看到代理与 Mock 请求 | [`366521a`](commit-descriptions.md#commit-366521a6fa0378355de9d1a16d3b1210ebaeec56)、[`2d5ab5f`](commit-descriptions.md#commit-2d5ab5f560b1d48f8e6b86db04c004ef47490558)、[`01d584f`](commit-descriptions.md#commit-01d584f3790595f71c9bb3932d6370d9402379fc) |
| 热更新 | 页面/组件 WXML、页面 JS、WXSS 更新保留状态；支持 uni-app 等 Component 页面；内容未变的重写不触发；组件/公共样式原地替换；构建期间新变化另起构建；失败时整页刷新 | [`b9eb842`](commit-descriptions.md#commit-b9eb842c088dece94cbba6c8ab093cc1317d7f12)、[`ef06a41`](commit-descriptions.md#commit-ef06a415fe9ba21ec2e7d658c249cfd78998ecb1)、[`b8b0389`](commit-descriptions.md#commit-b8b03892e075dc91df504c853585f48a4009d2a6) |
| 刷新恢复页面栈 | runner 触发整页刷新时保存并恢复整栈，手动刷新只恢复当前页；恢复途中再次刷新、启动失败、切换项目等边界不丢记录、不串用 | [`074c8f5`](commit-descriptions.md#commit-074c8f5cc56506e64f600dd54f87e7b521dc310e)、[`5cbf3be`](commit-descriptions.md#commit-5cbf3be1ade23b116d427e148af366112a0383bd) |
| 编译与组件解析 | 所有 WXSS 交给 wcsc，修复共享 @import；固定组件配置分隔符避免偶发 wcc 崩溃；支持 Electron 开发者工具目录；补齐自定义 tabBar 隐式入口、npm/目录组件和泛型默认实现的路径解析 | [`15f2035`](commit-descriptions.md#commit-15f20356176769c7e7fda86e6c5c384b6ed95589)、[`b99e2d9`](commit-descriptions.md#commit-b99e2d9a88c8bb227edab16c216dfa95f351ab47)、[`98e6827`](commit-descriptions.md#commit-98e682789eed8d4f603738691414b5c24dc46643)、[`c0822ce`](commit-descriptions.md#commit-c0822ce2bcf1d20f3ced69828c89201a0689313f)、[`e781937`](commit-descriptions.md#commit-e7819374bcd9ffe6d3b4e1af2f1319ccdc3efd8e) |
| less/sass 插件 | 按 useCompilerPlugins 编译 less/scss/sass；预处理结果覆盖同名 WXSS；自动引用公共变量/样式；优先项目编译器；兼容旧 sass；插件配置修改可重新编译，样式改动走热替换 | [`3a2992b`](commit-descriptions.md#commit-3a2992b48d2657f798d3675ce2a6d1d48d8d9218) |
| 选图、预览、拍照与视频 | 浏览器选择图片并保存临时文件；预览、读取图片信息、保存图片；canvas 导出和拍照返回可访问地址；后续支持选视频、视频分段请求及播放跳转 | [`765dea1`](commit-descriptions.md#commit-765dea1d75d649189951f642a0f16c0ca9ce45f5)、[`9ea9de3`](commit-descriptions.md#commit-9ea9de3144ae7cf7ca422590e6b93a9a63881d9f)、[`4ea9be2`](commit-descriptions.md#commit-4ea9be24e9c55f5868c73cab2fcd6a257c6ca48d) |
| canvas、picker、web-view、swiper | 修复旧 canvas 绘制及临时图片路径；实现 2D/WebGL/createImage；宿主显示各类 picker；web-view 嵌入、地址变更和 load；修正 swiper 横向及小幅拖动 | [`e6f4eb9`](commit-descriptions.md#commit-e6f4eb9b327aa5d7391034aba438620361cc674c)、[`e5de0cf`](commit-descriptions.md#commit-e5de0cfc224066627948e14f38056054f0c2268f)、[`5473f37`](commit-descriptions.md#commit-5473f377b21a8c3fb423eb05e8adbbd913720d65)、[`cc83e3a`](commit-descriptions.md#commit-cc83e3a264c8ed6cbeeea7f7e508b3eefe3a3f94)、[`4dacf41`](commit-descriptions.md#commit-4dacf41c06e11a4243b7d894dfc1c58c4fea8ffc)、[`4ea9be2`](commit-descriptions.md#commit-4ea9be24e9c55f5868c73cab2fcd6a257c6ca48d) |
| 音频与代码包文件 | InnerAudioContext 播放网络和代码包音频；旧基础库用宿主 audio 实现原生协议；修正 stop/pause/startTime；readFile 读取代码包，readFileSync 仍只读内存文件系统 | [`504fd06`](commit-descriptions.md#commit-504fd0664e9f1b59043645f8f85e227130f72c14)、[`5f7a102`](commit-descriptions.md#commit-5f7a102940f546947c2a8b998813c44f69d6fe6c)、[`aa1f34c`](commit-descriptions.md#commit-aa1f34cab5aaed3566da50b3e70be2f56ee2378c)、[`961bfc2`](commit-descriptions.md#commit-961bfc21f1616defde7aa87651d2ca26c9414d83) |
| 下载、保存与文件系统 | downloadFile 返回可显示的临时地址；文件大小和保存记录 API；下载文件可按二进制读取、复制到用户目录；统一 FileStore，隔离浏览器会话，维持异步接口行为 | [`1447747`](commit-descriptions.md#commit-1447747a0fee02147cb74cfff4a187722b32ba92)、[`c4c00fc`](commit-descriptions.md#commit-c4c00fc1e306ad7a5dc6abd29368dedf8742fbb5)、[`c398e73`](commit-descriptions.md#commit-c398e73bef1d383137fb5938a6f1dc515f8e5b1b) |
| 地图 | moveToLocation 使用 wx.getLocation；地图事件、标记和气泡验收；适配 3.10.1 起 moveToMapLocation 协议，带经纬度时移动到指定中心 | [`78b2fa7`](commit-descriptions.md#commit-78b2fa7387eb0fc6f6b7499dfaaa05227bc784b3)、[`15ba22b`](commit-descriptions.md#commit-15ba22bb52a5500f27f61efc3427459cae77f551)、[`bcee27c`](commit-descriptions.md#commit-bcee27c06b1dd7bef84da3258f26d2b9b7119f62) |
| tabBar | 自定义 tabBar 正确加载并走组件热更新；原生 tabBar 可隐藏/显示、改徽标/红点/样式/文字，并同步窗口高度与底部安全区 | [`c0822ce`](commit-descriptions.md#commit-c0822ce2bcf1d20f3ced69828c89201a0689313f)、[`be01f8e`](commit-descriptions.md#commit-be01f8eda0c37ba16c8374dd7dbe9b9e44e8743f) |
| 分包与 Worker | 完善分包加载任务、预下载、异步组件占位替换与 require.async；wx.createWorker 使用 Web Worker 和官方 Worker 基础库；转发消息、错误及允许的异步 API，支持 Worker 分包 | [`c55958a`](commit-descriptions.md#commit-c55958ab08a90f97527f468bacb3d6128e7a092f)、[`f89bf3a`](commit-descriptions.md#commit-f89bf3aed0d3899d907c341399f601e2ddb252fa) |
| 真实微信登录 | --real-login 借开发者工具 ticket 获取 code/手机号；支持环境变量 ticket；Electron 新工具改向运行中的工具取 ticket；失败明确显示原因；处理自动化协议异常和 CLI 错误格式 | [`ffed828`](commit-descriptions.md#commit-ffed8280397bd85cbda0ab457fcb486a23269249)、[`779f045`](commit-descriptions.md#commit-779f0454abeb08e8cf3e2a38fc8ca6feddbadb5b)、[`ae1b582`](commit-descriptions.md#commit-ae1b582804f47ee392e787f2c69e6b6c54b826b9)、[`9c12149`](commit-descriptions.md#commit-9c1214970a016bb9fc0cb9b827a8f8b20492c7fb) |
| 服务市场与插件 | 开发者工具登录态调用 wx.serviceMarket，补齐错误码；下载 app.json 声明的插件、加载 plugin:// 页面、模板/样式/业务代码；统一微信后台访问；参数改名 --devtools-login，旧名兼容 | [`8caced3`](commit-descriptions.md#commit-8caced388545bc00c00ac84e066b2bdd815a0a26)、[`c2acebc`](commit-descriptions.md#commit-c2acebc9f58893100a9188f58f22ca0c17855bc9) |
| 错误检测与诊断 | 业务调用未实现 API 记入 errors，过滤基础库内部调用；跨 iframe 错误保留 message/stack；页面错误转发终端；启动阶段读 getCurrentPages()[0] 报错时补充首页尚未创建的提示 | [`baed5bc`](commit-descriptions.md#commit-baed5bc2b75fb8df26eeff138e9bbefa8f721850)、[`acb0207`](commit-descriptions.md#commit-acb02073d49baf0e99e6a23e4bdf363829fddf0e)、[`4659af7`](commit-descriptions.md#commit-4659af7b66f792160d095bc7c704a476369ccf91)、[`e189f98`](commit-descriptions.md#commit-e189f98478a3acd5f5424cb03448c54172da6f8d)、[`f43c003`](commit-descriptions.md#commit-f43c0039e96d4a6a84c781a27b1c30d6062ef11a) |
| Playwright 与测试 API | 当前页定位和类型声明；pageData/callPageMethod/route/requests/启动前 Mock；fixture 自动启动服务器、重放 Mock、等待请求、检查错误；修正同步 API、撤销重放和重新打开页面的边界 | [`23c6f46`](commit-descriptions.md#commit-23c6f463cb35f133dede02f4e399794993a992bb)、[`38c63eb`](commit-descriptions.md#commit-38c63ebc7cf794573540825f1815bb95f6f8c564)、[`6cbe315`](commit-descriptions.md#commit-6cbe315ca05bcd3376d539bcf504c819df879a4a)、[`292ed93`](commit-descriptions.md#commit-292ed93d435205f9067ea2202ac28c0c9baa9a86) |
| CLI 与服务可达性 | npm/npx 命令入口、版本显示；Node <18 提前退出；--host 开放局域网；默认端口被占用自动换端口；同时探测 IPv4/IPv6 和回环/全部地址，避免 localhost 进入其他服务 | [`4f1eaba`](commit-descriptions.md#commit-4f1eaba8fa858a7e2d58ff924526afa399fc0f79)、[`45edad9`](commit-descriptions.md#commit-45edad9d988a878e5c3e80c4947720400178ac63)、[`e189f98`](commit-descriptions.md#commit-e189f98478a3acd5f5424cb03448c54172da6f8d)、[`1c001a2`](commit-descriptions.md#commit-1c001a234c317c9ad5302c11afe51c1197ba7209) |
| 开发工具扩展 | webviewScripts 在 head/body 注入，middlewares 挂路由，wxmlTransform 打源码标记；通用 --extension 从用户项目加载扩展；支持 ESM/顶层 await，检查保留路径与非法挂载 | [`5045160`](commit-descriptions.md#commit-5045160ab857037899f49da97515a28a91fa6d92) |
| wxapack 查看器与纯浏览器 core | viewer pack 编译成 wxapack；浏览器 IndexedDB 存包、Service Worker 提供代码和页面；编辑 setup/环境变量；preview/export 静态站点、默认包与请求代理；core 开放不依赖 Node 的 /web 入口 | [`9a09d3c`](commit-descriptions.md#commit-9a09d3ca8411527ab57741c575540089af08b3f4) |
| 重构和质量改进 | 拆分 watcher、realm、文件系统；补存储大小、delay:0、非法规则、代理和文件操作测试；拆低复杂度函数；抽出 tabBar/HMR/WeixinJSContext 可测逻辑；提交正文记录复杂度和变异测试结果 | [`21a58c9`](commit-descriptions.md#commit-21a58c94b5f0601e3c4686fce27da4337483ebad)、[`2179b91`](commit-descriptions.md#commit-2179b91f3b7824ec9e47ab416278990bbec61cc8)、[`961bfc2`](commit-descriptions.md#commit-961bfc21f1616defde7aa87651d2ca26c9414d83)、[`80845da`](commit-descriptions.md#commit-80845da8aeb345ba61e18cd5c885e172f322585f) |
| 测试运行环境 | Chrome 并发限制、macOS App Nap、Windows 路径/编译器名/CRLF 兼容；旧版 text 读取方式；视频元数据等待；Linux CI 先确认工具链和浏览器，避免全部跳过而假通过 | [`c130f63`](commit-descriptions.md#commit-c130f634da99f604698b9eb24ae40a15b1a5e7e8)、[`250012e`](commit-descriptions.md#commit-250012e20a334bca879929a158c52504ab7e5a68)、[`4bf81f8`](commit-descriptions.md#commit-4bf81f816cbd5f94b42c58f63075f8d2bbb6a639)、[`75243b6`](commit-descriptions.md#commit-75243b68e066d2f016032ffdbe89b91a804a86b7)、[`968a679`](commit-descriptions.md#commit-968a679559b5279cbd2f2235a380e41059f33bb1)、[`87c2877`](commit-descriptions.md#commit-87c2877ff6943b807bc252e1346a14cd48deb930) |
| 工程与发布 | npm 打包试装、Trusted Publishing、release-please、自动 CHANGELOG；commitlint/husky 和分支规范；oxlint/oxfmt 替换 ESLint/Prettier；pnpm 放行 esbuild 安装脚本 | [`9064249`](commit-descriptions.md#commit-90642490348b5b50f17761035c4fa7db2130a5e1)、[`2485efa`](commit-descriptions.md#commit-2485efa69dbc01ee57d079fc49bb2fc48716d250)、[`ac09e9d`](commit-descriptions.md#commit-ac09e9d93f64156ae646682a65d318d51c88b4c9)、[`0cf0775`](commit-descriptions.md#commit-0cf0775d8ea0eab1799c37be5857b79514c70542)、[`69364c2`](commit-descriptions.md#commit-69364c2a5338e324d8a3e4805d8d2c9b8e748345) |
| 文档与示例 | 从 README/调研文档整理为中英文入口、CONTRIBUTING 和 VitePress；补 CI、uni-app、FAQ、自动化工具比较、组件/API 支持边界；新增多个能力示例；查看器文档与在线预览 | [`19ca28b`](commit-descriptions.md#commit-19ca28bd200a8ea77e4d0e97ddea222d00609c83)、[`1235617`](commit-descriptions.md#commit-1235617347ddf8efcf92db905d0469a773584a4f)、[`6ad2eb2`](commit-descriptions.md#commit-6ad2eb2b239bf24437256614e6dc1da67d92d9a8)、[`4ea9be2`](commit-descriptions.md#commit-4ea9be24e9c55f5868c73cab2fcd6a257c6ca48d)、[`9a09d3c`](commit-descriptions.md#commit-9a09d3ca8411527ab57741c575540089af08b3f4) |
| 本地恢复与审计 | 恢复历史删除文件并保存 0.11 调试环境；保存逐提交内容核对清单和工具；补开发面板 E2E 与验证记录 | [`f6e7679`](commit-descriptions.md#commit-f6e767929e3f297d37c83925ee2849572d0746e9)、[`e3359d3`](commit-descriptions.md#commit-e3359d31dd704ca6b2f8109f63cae216a7638540)、[`6657f4a`](commit-descriptions.md#commit-6657f4a7b4fcc4baea2f1030b6ada4ee069a389e) |

## 从描述中需要保留的演进关系

- 最初兼容到基础库 3.7.0，后续增加更高版本的隔离上下文支持。历史正文提到某版本“全部测试通过”，是作者当时的结果，本机当前并未安装全部那些版本。
- 早期 chooseMedia 仅支持图片，后续 #51 加入视频；不能把早期正文中的限制当作 0.11 的最终能力。
- 登录参数先是 --real-login，后在 #62 改为 --devtools-login，保留旧名；旧 realLogin 模块被拆分、测试改名。
- #78 的正文先提 --inspect，随后同一提交又改成通用 --extension；最终应使用 --extension。
- #89 的正文先提独立 wxa-viewer/build，随后改为 wxa-runner viewer pack/preview/export；应以最终命令为准。
- #72 所说 Network 面板是浏览器 DevTools 的网络可观察性。当前应用内“网络流量”列表是在本地恢复阶段补的，不能归到原仓库的该提交。
- #86 写出的复杂度、覆盖率、变异得分都是其历史正文。本次只完整保留这些说明，没有重新执行全部质量分析工具。
- 旧研究文档被用户/开发指南替代；旧 tabbar 示例在 #51 被删除；app.wxss 在 #87 改为 app.less。当前恢复分支已将 22 个旧路径还原，新增实现仍保留。具体来源见 [RESTORED_FILES.json](../RESTORED_FILES.json)。
- 广告对象的占位设计是让业务进入失败分支，并不等于真实播放广告。服务市场、插件、微信登录等还依赖相应基础库和开发者工具登录态。

## 发布提交索引

| 版本 | 作者日期 | 提交原文 | 原始标题 |
| --- | --- | --- | --- |
| 0.2.0 | 2026-10-17 | [`2a98b08`](commit-descriptions.md#commit-2a98b084c05b50aca118b979b593f10af078d89d) | chore: 0.2.0 |
| 0.2.1 | 2026-10-17 | [`1678d53`](commit-descriptions.md#commit-1678d53fbc9eac4858cdc12916d0dc35b7e23d47) | chore: 0.2.1 |
| 0.2.2 | 2026-10-17 | [`9990eee`](commit-descriptions.md#commit-9990eee4e6c1d7656ca87b2adb8dd15c0ba19472) | chore: release 0.2.2 (#24) |
| 0.2.3 | 2026-10-18 | [`de78d1a`](commit-descriptions.md#commit-de78d1a7b7b7e245b60776d1116336d33bcbceba) | chore: release 0.2.3 (#26) |
| 0.2.4 | 2026-10-18 | [`26c07b9`](commit-descriptions.md#commit-26c07b9dd5b189915ebf0f52787067773fedfc84) | chore: release 0.2.4 (#29) |
| 0.2.5 | 2026-10-18 | [`4bd0a39`](commit-descriptions.md#commit-4bd0a393f01521dfb8f7a3354bca6fab09c117e8) | chore: release 0.2.5 (#33) |
| 0.3.0 | 2026-10-19 | [`f53294d`](commit-descriptions.md#commit-f53294db2543876681e41952c27475dd218d8d77) | chore: release 0.3.0 (#39) |
| 0.3.1 | 2026-10-19 | [`8ce3596`](commit-descriptions.md#commit-8ce3596525742e2aeb223c3a6b0d9d4a84b2a153) | chore: release 0.3.1 (#41) |
| 0.3.2 | 2026-10-19 | [`aee310d`](commit-descriptions.md#commit-aee310d64abaf544e4a83ebe00cf4e1b89139043) | chore: release 0.3.2 (#45) |
| 0.4.0 | 2026-10-20 | [`0a1ca0f`](commit-descriptions.md#commit-0a1ca0fb093f3a695a9d4dd7e9b84364dcedb781) | chore: release 0.4.0 (#49) |
| 0.4.1 | 2026-10-20 | [`c39915b`](commit-descriptions.md#commit-c39915b258a5de1f01f70ea1522f2491cd18ae74) | chore: release 0.4.1 (#50) |
| 0.5.0 | 2026-10-20 | [`931aa93`](commit-descriptions.md#commit-931aa93c9e0fd8ae3de665bc95b0126298cc1ed0) | chore: release 0.5.0 (#52) |
| 0.6.0 | 2026-10-22 | [`94c4a7d`](commit-descriptions.md#commit-94c4a7dd8be186b59f5a28bd7c39f2ce8f8b4845) | chore: release 0.6.0 (#63) |
| 0.7.0 | 2026-10-22 | [`8f6018c`](commit-descriptions.md#commit-8f6018c62eabcf60c1a2a8ed3c719ec754f03260) | chore: release 0.7.0 (#64) |
| 0.8.0 | 2026-10-23 | [`e0918bd`](commit-descriptions.md#commit-e0918bd152dff127b7b3e30f334554943e64847d) | chore: release 0.8.0 (#67) |
| 0.8.1 | 2026-10-24 | [`c4f1ee7`](commit-descriptions.md#commit-c4f1ee73ca044b101eb87ae467d55fadd555a681) | chore: release 0.8.1 (#77) |
| 0.8.2 | 2026-10-26 | [`52a8a87`](commit-descriptions.md#commit-52a8a87af42bb56b9ed90ba2596bb251975d853a) | chore: release 0.8.2 (#81) |
| 0.9.0 | 2026-10-27 | [`b33b8a6`](commit-descriptions.md#commit-b33b8a65d3091c583ce90006c3b3ed3b0a761079) | chore: release 0.9.0 (#83) |
| 0.10.0 | 2026-10-28 | [`cd3d649`](commit-descriptions.md#commit-cd3d649ad8d8bc4a0ee73f62c3ea04a2e36eb633) | chore: release 0.10.0 (#88) |
| 0.10.1 | 2026-10-29 | [`bc5f554`](commit-descriptions.md#commit-bc5f554380781471bfd372004748118f7382b87f) | chore: release 0.10.1 (#91) |
| 0.11.0 | 2026-10-29 | [`a386c47`](commit-descriptions.md#commit-a386c4742c7e1e346ba991bdc3406269fb6ac68a) | chore: release 0.11.0 (#93) |

## 全量逐条索引

202 个提交的完整标题列表、作者时间、主线/侧分支标识和原始正文均在 [commit-descriptions.md](commit-descriptions.md)。
JSON 中的 message 字段逐条与 git cat-file commit 的原始 message 字节核对一致。快照之后仅为保存本次汇总而产生的提交，不计入上述固定的 202 个。
