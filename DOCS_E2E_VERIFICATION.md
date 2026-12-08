# 文档章节 E2E 验证记录

后续基础库补全已完成：**1092 通过、0 跳过、0 失败**，原 84 项均已执行通过，默认基础库为 3.18.2。最新结果见 [SDK_E2E_VERIFICATION.md](SDK_E2E_VERIFICATION.md)。下面保留首次文档验证时的 915/84 历史快照。

验证日期：2026-12-09。范围为 README 截图列出的 13 个文档章节，在 `fix/restore-deleted-v0.11` 的 0.11.0 恢复版本上执行。

## 结果与口径

| 验证 | 结果 |
| --- | --- |
| 新增文档场景 | 33 项浏览器 E2E 通过，0 跳过、0 失败 |
| 全仓库 Vitest | 915 通过、84 跳过、0 失败；83 个文件通过、1 个文件跳过 |
| 其中浏览器 E2E | 227 通过、83 跳过，已包含在上述 Vitest 中 |
| Playwright fixture | 35 项符合预期：32 正常通过、3 预期失败；0 意外失败、0 重试通过、0 跳过 |
| 用户信息兼容修复的补充回归 | 20 项通过；与全量中的同名用例重合，不重复计数 |
| uni-app 热更新完成等待的补充回归 | 2 项通过；与全量同名用例重合，不重复计数 |
| 真实在线腾讯地图 SDK | 6 项通过；与默认使用替身的地图用例重合，独立报告 |
| 构建、lint | 工作区构建通过，oxlint 无警告 |
| 外部用户安装 | 5 个 0.11.0 发布包在全新临时目录用 npm 安装成功，安装后的 CLI 经浏览器验证首页渲染及点击计数 |
| 文档站点 | VitePress 构建通过，13 个章节均在浏览器中返回 200、显示标题、无 pageerror；这只是站点检查，不替代功能 E2E |

环境：Linux x86-64、Node.js 22.23.2、pnpm 10.34.9、Chromium、内置官方基础库 3.7.0、miniprogram-compiler 的 Linux 编译器。没有微信开发者工具。

本轮固定使用仓库中的 0.11.0。官方 registry 上的 CLI、fixture、core 当前 latest 为 0.14.0，且 CLI/fixture 的 0.11.0 仍可查询；复现本报告应使用本仓库脚本或显式指定 `@0.11.0`，直接运行未指定版本的 npx 会选择其他版本。

逐项结果、原始用例标题、跳过项和源码 SHA-256 保存在 [机器可读记录](reports/docs-e2e/2026-12-09.json)。统计来自 Vitest 的 `assertionResults`，不把跳过项加进通过数。当前验证的是恢复分支的最终行为，不代表每个历史 commit 都分别检出并执行过全套 E2E。

## 逐章节对应

下表的“通过”限定为该行列出的本地场景。“Mock/协议”表示运行了浏览器或服务器，但外部系统被替换；不算真实微信联调。

| 章节 | 实际检查内容 | 用例与结果 |
| --- | --- | --- |
| [快速开始](docs/getting-started.md) | 原生项目 CLI 启动、页面渲染与点击、直接 URL、真实 uni-app 编译、插件自动启动、控制台报错与网络显示 | `documentationCli.test.ts`、`uniAppDocs.test.ts`、`forwardConsole.test.ts`、`networkPanel.test.ts`、`scripts/release.mjs --dry-run`：通过 |
| [启动前准备 setup](docs/setup.md) | TS/import、typed Storage、token、异步 run/真实代理、原生 API Mock、路由匹配、慢请求、取消/超时、执行顺序、非法配置阻断、禁用 setup | `documentation.test.ts`、`setup.test.ts`、`testApi.test.ts`：通过；新场景细目见下表 |
| [借用开发者工具登录态](docs/devtools-login.md) | 过期登录的业务 fail/UI 提示、旧参数兼容、ticket/CLI 协议、插件页面渲染/参数/请求 | `devtoolsLogin.test.ts`、`realLogin.test.ts`、`plugin.test.ts`、集成测试：Mock/协议通过。真实 code、手机号、服务市场、插件下载：**待实测** |
| [热更新](docs/hot-reload.md) | WXML/WXSS、Page/Component JS、前后台页面、组件状态、app/globalData、整页回退、页面栈恢复、只改生命周期须刷新、重复写入相同文件、实际 Vue/Pinia | `hmr.test.ts` 20 项、`documentationStyles.test.ts` 4 项、`uniAppDocs.test.ts` 插件用例：通过 |
| [查看器](docs/viewer.md) | 打包、preview、真实代理、Service Worker、默认包、纯静态部署、环境变量/setup 修改与持久化、无效 setup/损坏包 | `viewer.test.ts`、`viewerStatic.test.ts`、viewer 集成测试：通过。core `/web` 的 Node 边界另由 `unit/viewer/boundary.test.ts` 验证 |
| [在 Playwright 中测试](docs/testing.md) | fixture 自动启停、页面 locator/断言、导航、Storage 隔离、Mock/unmock、Node 请求拦截与请求体、二进制、文件选择、错误检查 | `tests/playwright/*.spec.ts`：35 项符合预期；其中新增真实 uni-app fixture 用例 |
| [uni-app E2E](docs/uni-app.md) | 真正的 Vue 3/Pinia 源码编译到 mp-weixin，根目录 setup、订单请求、详情 query、返回状态、Vite 自动启动和 Vue 模板/函数热更新 | `uniAppDocs.test.ts` 2 项与 `playwright/uni-app.spec.ts`：通过。不是手写 Component 代替真实框架编译 |
| [在 CI 中运行](docs/ci.md) | Linux 无开发者工具，锁定依赖安装、构建、无头 Vitest/Playwright、外部试装 | 本机同类流水线通过；CI 已增加 uni-app 准备步骤。没有触发远端 GitHub Actions，不声称有远端运行结果 |
| [测试 API](docs/test-api.md) | ready、pageData 拷贝、callPageMethod、页面栈/参数、五种路由、等待超时、before-launch、Storage、请求/错误记录与重置 | `testApi.test.ts`、`documentation.test.ts`、`unit/testApiDocs.test.ts`：通过 |
| [命令与环境变量](docs/cli.md) | 独立 CLI 进程、相对 setup 路径、no-setup/no-watch、WXA_BASELIB、WXA_* 过滤、默认端口冲突、日志转发、扩展、baselib、viewer CLI | `documentationCli.test.ts` 4 项、CLI/devserver/extractor/compiler 集成和单元测试：通过。真实开发者票据的环境变量只验证协议，仍待联调 |
| [功能与限制](docs/features.md) | 官方渲染/WXS/组件、路由/十层栈、分包、Worker、弹层、picker、canvas、媒体、地图、web-view、网络/二进制/Storage/FS、less/sass、未实现 API 报错 | 对应 `tests/e2e` 用例通过；84 项环境依赖跳过另列。蓝牙成功返回不是能力通过，专门断言 errors() 能报告它 |
| [与 automator 对比](docs/vs-miniprogram-automator.md) | 右侧 wxa-runner 的启动、locator、状态、导航、Mock、route、清理写法 | 由 fixture 和直接 API 用例验证通过。方案建议、H5 对比是说明文字；未运行官方 automator、真机、预览或上传 |
| [常见问题](docs/faq.md) | 不装开发者工具运行、跳过登录、Mock/route、真实 uni-app、直接测试 API、Worker 与未实现 API 限制 | 对应上述用例通过。Taro、跨系统和真机的描述保留其未实测边界 |

表中未写目录的 `.test.ts` 位于 `tests/e2e`；集成测试位于 `tests/integration`，单元测试位于 `tests/unit`。

## 新增 33 项浏览器用例

| 用例标识 | 断言内容 | 数量 |
| --- | --- | ---: |
| setup.types | TS import，Storage 中的对象/数字/布尔/Date 在 App.onLaunch 前生效 | 1 |
| setup.run | 异步 run 经真实本地代理取 token，覆盖声明式 Mock/route 后才启动 | 1 |
| setup.storage | remove/clear 正确删除预置值 | 1 |
| setup.disabled | setup:false 不执行文件 | 1 |
| setup.mock | 根据真实 native scope 参数成功或失败，定位 Mock 返回指定值 | 1 |
| setup.defaults | 假登录 code、固定定位/授权/用户；getUserProfile 要点击手势；支付/扫码失败 | 1 |
| setup.setting | 新基础库的 getSetting 使用 setup/runtime Mock，失败和 unmock 生效 | 1 |
| setup.user | getUserInfo/getUserProfile 的对象 Mock 和函数失败均生效 | 1 |
| setup.routes | 单段/多段通配、方法/query、请求体、异步响应、headers、HTTP 500 仍走 success | 1 |
| setup.delay.abort / timeout | 取消和超时不会误当请求成功 | 2 |
| setup.invalid.* | 语法、Node import、错误 mock request/storage、未知配置均阻止启动并显示原因 | 5 |
| api.routing | 五种路由、query、栈和等待超时 | 1 |
| limits.stack | 第 11 层 navigateTo 失败，原 10 层保留 | 1 |
| api.copy-reset | pageData 拷贝、刷新撤销 runtime Mock/route 并清空请求 | 1 |
| limits.unimplemented | 蓝牙未实现时 errors() 记错，显式 Mock 后消除 | 1 |
| cli.setup | 自动 setup、自定义相对路径、no-setup；WXA 环境过滤、URL 参数、no-watch | 3 |
| cli.port | 默认 3000 被占用时换端口，浏览器仍可运行；显式固定端口的冲突行为由既有测试验证 | 1 |
| styles.less / scss / sass | 公共变量、同名 WXSS 优先级、修改后实际 computedStyle 改变、页面 data 保留 | 3 |
| styles.config | 同一服务器上关闭 useCompilerPlugins 后重新采用 WXSS | 1 |
| uni.production | DCloud 生产编译、页面操作、下单请求、详情参数、Pinia、返回状态 | 1 |
| uni.plugin-hmr | 历史 Vite 插件自动启动，实际改 Vue 模板/函数，栈/Pinia/宿主保留 | 1 |
| viewer.static | 只有静态 HTTP 文件服务器时，默认包、官方渲染、Mock 请求由 SW 完成 | 1 |
| viewer.persist | 静态部署中保存环境变量和 setup，刷新仍保留 | 1 |
| viewer.invalid | UI 导入损坏包显示错误，现有项目及配置保留 | 1 |
| **合计** | | **33** |

## 本轮实际修复

1. 基础库 3.7.0 的 `wx.getSetting` 经 `operateWXData/webapi_getuserallappauth` 查询，原先落入默认空结果，文档中的默认授权和 Mock 不生效。现转换协议数据并调用同一 API 注册表，保留 Mock、失败和 unmock 行为。
2. `getUserInfo/getUserProfile` 同样有后台协议入口，原先返回空用户或头像配置失败。现通过注册表返回 Mock 用户；基础库的用户点击手势检查仍保留，并有浏览器断言。
3. 文档 authorize 示例的 scope 在该基础库中是数组，原先只比较字符串不能触发拒绝。示例现同时处理字符串和数组，已实测成功/失败两条路径。
4. 官方 npm registry 查询历史 uni-app 插件返回 404。保存并校验历史 `unplugin-wxa-runner@0.1.1` 包，说明来源、Node 要求及两个终端的替代方式；真实项目依赖用独立 package-lock 锁定。
5. 发布试装原来只检查 HTTP。现在设置 WXA_CHROME 时会运行安装后的 CLI，实际验证浏览器首页和点击。无浏览器时日志明确说明只做 HTTP 检查。

## 待实测与 84 项跳过

用户已明确回复：“目前没有，真实微信部分标记待实测”。因此以下项目保持待实测，不用 Mock 结果替代：真实微信 code、手机号、服务市场调用、开发者工具安全设置/票据续期、线上插件下载和权限。

| 跳过原因 | 数量 | 后续条件 |
| --- | ---: | --- |
| 缺少官方 2.32.3、3.3.4、3.5.8 基础库 | 78 | 下载这些真实版本后重跑对应跨版本用例 |
| 缺少开发者工具地区数据 | 3 | 提供数据后重跑 picker 的 2 项 E2E 和 devserver 的 1 项集成用例 |
| 服务市场要求 >=3.7.1，当前只有 3.7.0 | 3 | 安装新版官方基础库；真实服务调用还需要有权限 appid 和登录态 |
| **合计** | **84** | |

新版隔离上下文中使用合成基础库的用例是协议测试，不等于官方 3.7.1/3.8.8 实测。插件用例使用测试插件代码包，登录失败用例拦截服务器返回；这些均不等于线上微信成功联调。

本轮没有运行 Taro 实际项目、Windows/macOS、真机或远端 GitHub Actions，没有部署外网。腾讯地图另以真实在线 SDK 跑过 6 项事件/回调测试，不能据此声称地图画面、所有 MapContext 方法或真机渲染完全一致。

## 复跑

```bash
pnpm install --frozen-lockfile
pnpm build
pnpm test:docs:prepare
export WXA_CHROME=/path/to/chrome

# 新增文档场景
pnpm test:docs:e2e

# 全量回归和文档中的 fixture 接法
pnpm test
pnpm test:playwright

# 真实在线地图 SDK，依赖网络
WXA_MAP_SDK=online pnpm exec vitest run tests/e2e/map.test.ts

# 只试装，不发布 npm
node scripts/release.mjs --dry-run
pnpm lint
pnpm docs:build
pnpm test:docs:site
```

测试依赖准备脚本会执行真实 uni-app 项目的 `npm ci` 和生产编译。未准备时测试会明确报错，不会静默跳过。

原始日志和 JSON 在本机 `logs/docs-e2e/`，不提交浏览器缓存和 node_modules。`scripts/summarize-docs-e2e.mjs` 汇总原始 JSON 生成已提交的逐项记录。Git 中保留的源码、依赖锁文件、历史包和报告足以重新安装与回归。
