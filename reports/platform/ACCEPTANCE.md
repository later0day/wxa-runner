# 六板块管理平台验收记录

验收日期：2026-12-10（Asia/Shanghai）。环境：Linux、Node.js 22.23.2、Chromium 1248、wxa-runner 0.11、基础库 3.18.2。测试使用独立临时数据目录和管理员；生产目录 `/root/wxa/platform-data` 未预设管理员密码。

## 已实现并部署

六个入口、SQLite 持久化、迁移、管理员登录、设备快照与独立运行会话、指纹 CSV、wx 系统 API、包导入/版本、业务代理/巡检、能力目录、设置和备份恢复均已接入。设备必须显式打开预览，创建不启动。公共端口仍是 3000，systemd 服务是 `wxa-miniapp-preview.service`。

实际生产首页已用 Playwright Chromium 打开：HTTP 200，标题“wxa 设备管理”，显示“初始化管理员”，无页面 JS 错误、无崩溃。未替用户设置管理员密码，也没有把测试账号写入生产。该结论属于服务端所在机器的 Chromium 验证，不声称操控或验证了用户桌面浏览器。

[部署首页截图](./deployed-initialization.png) · [业务首页截图](./dingdong-business.png) · [生产浏览器检查](./deployed-browser.json)

## 自动化验证

首次组合回归 **13 个测试文件、227 个用例通过、0 跳过**；后续对存储突发写入、代理三次失败和版本哈希复用补充断言后，重跑全部平台相关 **6 个文件、24 个用例通过、0 跳过**。后者是前者对应测试的重跑，不能加成 251 个独立用例。

| 范围 | 用例数 | 验证内容 |
|---|---:|---|
| 既有 API、FileStore、code API、编译包 | 87 | 原功能回归 |
| 平台 API、CSV、导入适配器、迁移、代理 | 17 | 鉴权/CSRF、固定 appid、快照不跟随模板、锁定编辑、版本引用、备份恢复、失败清理、任务、凭据脱敏 |
| 平台真实浏览器 | 7 | 六板块实际操作；同 appid 双设备；关闭/重开；接管；浏览器资源代理；renderer 崩溃；服务重启 |
| 既有 catalog E2E | 8 | 原 catalog 入口、加载、路由 |
| 既有 Worker E2E | 98 | 不同基础库场景下的 Worker 能力 |
| 既有小游戏 E2E | 10 | 游戏入口及原运行路径 |

核心 build、类型声明生成、修改文件 oxlint `--deny-warnings`、`git diff --check` 和 VitePress 文档构建通过。文档构建发现旧 `app-catalog.md` 中 5 个指向 docs 目录外报告的死链，已改为对应 GitHub 文件链接。

复现命令（本机 Chromium 路径可替换）：

```bash
pnpm --filter @open-wxa/wxa-runner-core build
WXA_CHROME=/root/.cache/ms-playwright/chromium-1248/chrome-linux64/chrome \
WXA_RUNTIME_DIR=$PWD/packages/core/dist/runtime \
pnpm exec vitest run tests/platform \
  tests/unit/apis.test.ts tests/unit/fileStore.test.ts \
  tests/unit/codeApi.test.ts tests/unit/compiledImport.test.ts \
  tests/e2e/platform.test.ts tests/e2e/catalog.test.ts \
  tests/e2e/worker.test.ts tests/e2e/game.test.ts \
  --maxWorkers=1 --minWorkers=1
pnpm docs:build
```

迁移与全量 CSV 用例依赖本地原始应用和附件，不存在时明确 skip；本次源文件均存在，未跳过。跨机器可通过 `WXA_FINGERPRINT_CSV` 指定 CSV；迁移演练仍使用当前配置中的原应用目录。

## 具体证据与边界

- CSV 全量 **2,252 有效、1,733 重复、519 唯一、0 失败**；复导不增加模板，预检同时识别已存模板。测试覆盖转义 JSON、空 UA、坏 JSON/无几何字段及行号、网络与内存优先级、源信息保留；实际 wx 返回和 HTTP UA 也在浏览器中核对。
- 两台同 appid 设备交叉写读 wx Storage、SDK global storage、DOM localStorage/Cookie、服务端 Cookie、文件及 Worker，互不串用。code API fixture 实际收到各设备 wxid 和同一个固定 appid。
- 500 次快速 DOM Storage 修改只产生不超过 3 次存储提交，最终值服务端确认是 `499`。慢网测试的正常停止已完成，避免原来大量完整快照排队。
- 正常停止等待保存；新浏览器上下文重开恢复；通过 CDP `Page.crash` 真正终止 renderer，心跳回收后再重启平台，确认最后保存的存储/文件仍在。
- 第二个控制端不自动抢占；显式接管生成新 lease，旧 lease 返回 409。停止时设备配置被解锁；运行时修改指纹/代理被拒绝。启动并发上限包含正在启动的设备。
- HTTP、HTTPS、SOCKS5 三类可控代理，每种同时测试 HTTP/HTTPS 目标：请求体、重定向、图片、CSS、真实 WOFF2 字体及 206 Range。通过上游看到的不同 loopback 出口地址证明路径归属。断开代理后请求 502，目标没有收到直连流量；控制面的 code API 仍能返回 fixture code。
- 原生业务 WebSocket/TCP/UDP/QUIC 沿用明确失败策略。未把二进制协议伪改成 HTTP；回退是否能完成业务仍取决于应用自身。
- 代理用户名/密码和 code API 请求头不由管理读取接口返回；代理检查连续三次失败变为 unhealthy。成功检查恢复的代码路径已实现；实际公网代理、真实公网出口和持续数小时巡检属于部署后的运营验证，本次使用本地可控代理。
- 原包/分包/pagesidx 和 tar 备份归档复用现有脚本导入；缺分包返回具体原因。失败不发布包，临时目录清理。相同版本/哈希复用记录；不同版本同内容保留版本记录并共享只读文件；同版本不同内容保留冲突记录。删除某个共享版本不会删掉其他版本文件。
- 使用中的版本禁止删除；升级/清空前备份；恢复回旧版本和数据；平台备份后删除托管包，再恢复，包文件存在。真实 UI 也操作了导入、编辑、代理检查与历史、设置保存、升级、恢复、清空和删除。
- MCP 页和 `/tools` 使用同一能力注册表，逐项确认对应 HTTP 路由存在；明确 `mcpAvailable: false`。没有实现 MCP 传输服务，未声明调用成功。

## 迁移结果

[迁移明细](./migration.json)：39 个应用、39 份历史报告原样保留，历史导入日期未知，迁移日期单独记录。**37 个结构完整，2 个缺插件而禁止设备绑定**：

| 应用 | appid | 缺少插件 |
|---|---|---|
| 王者荣耀 | wx4a0a73ec028e47d7 | wx52ee71ed810744ed |
| 同程旅行 | wx336dcaf6a1ecf632 | wx069ba97219f66d99、wx104a1a20c3f81ec2、wx9db2c16d0633c2e7 |

这 37 个结构完整仅表示入口、分包/页面文件与声明依赖存在，不代表所有业务页面可运行。包列表和版本详情继续区分结构、运行器、画面和业务结论。旧 CLI/catalog 可继续排查历史不完整包，设备平台不会把它们误标为可运行。

## 实际业务启动计时

使用叮咚买菜 `wx1e113254eda17715` 的真实包和 CSV 设备快照，未配置真实登录。指定业务标记为首页“新人特价任选1件”，存在商品内容，不用 phone 外壳或 runner-ready 替代业务首屏。[原始计时](./startup.json)。每种条件各一次冷启动、一次热启动，数值是本机观测，不是 p95 或长期性能保证。

所有时间从平台页面导航开始计算，含打开预览操作；“资源末次完成”为运行器/基础库等控制资源完成时间，“首次内容”为业务 iframe 首个非空内容（可能是骨架或定位提示），指定业务内容另列。

| 条件 | 缓存 | 资源末次完成 | 网络接管就绪 | 运行器就绪 | 首次内容 | 指定业务内容 |
|---|---|---:|---:|---:|---:|---:|
| 本机 | 冷 | 3.68s | 0.89s | 2.81s | 2.81s | 4.28s |
| 本机 | 热 | 0.72s | 0.71s | 2.37s | 2.37s | 2.37s |
| 500KB/s + 100ms | 冷 | 11.77s | 2.35s | 8.95s | 8.95s | 14.79s |
| 500KB/s + 100ms | 热 | 2.66s | 2.50s | 9.19s | 9.19s | 9.19s |

限速由 Chromium CDP 施加，服务端到业务上游的链路不在该浏览器限速范围。热缓存共享只读基础库，设备业务状态仍隔离。第一版不能保证每个第三方业务在两秒内出现；尚未进行全部 39 个应用的新平台业务端到端重验。

## 部署、回滚与保留的问题

[部署演练](./deployment.json)：原公共端口 3000 上新版启动 → 旧版回滚 → 新版重新部署 → 服务重启，四次 HTTP 检查成功；新版管理员状态保持未初始化。备份位置：`logs/platform/deploy-backup-20261210T033426/`，含旧 service 和旧 dist。数据库单独放在代码目录之外，不受代码回滚删除。

必须继续保留的限制：

1. [原 50 项严格业务失败](../catalog/LOADING_REPAIRS_6.md)仍未因本次平台重构变为通过；插件缺失、新原生能力、账号和上游响应仍需各业务处理。
2. [原低内存 OOM 记录](../catalog/WORKBENCH_STABILITY.md)保留。此次浏览器恢复测试是可控 crash，不是证明所有低内存场景已修复。
3. 真实 code 服务 URL/密钥仍未提供；真实微信登录、手机号、服务市场、线上插件与交易未实测。仅配置 appid/包不能生成有权限的登录票据。
4. 平台内备份是同一安装的状态快照。完整灾备需停服复制整个 `/root/wxa/platform-data`（含 SQLite、密钥和文件），并备份原只读 `/root/wxa/apps/catalog`；未把密钥、包和账号提交到 Git。
5. 指纹第一版覆盖 wx API 和业务 HTTP UA，不提供浏览器底层伪装。业务 Cookie 按设备保存；DOM Cookie 适配只覆盖运行器内的业务上下文，不等同于完整浏览器多域 Cookie 实现。
