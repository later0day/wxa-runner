# 多业务工作台与统一登录

`wxa-runner catalog` 在一个公共端口提供业务列表和小程序预览。每个 appid 使用独立的项目服务器和 `/__apps__/<appid>/` 路径；切换业务不会替换其他标签中的项目。

## 运行当前目录

```bash
pnpm build
pnpm dev:catalog
```

打开 `http://localhost:3000/`。左侧按名称或 appid 搜索并点击业务；上方可直接打开页面路径、刷新预览、进入开发者面板或查看验证结果。列表中的“已导入”和“首屏有内容”分别表示文件已导入和检测到文本/媒体，不代表账号、下单、支付等流程已通过。

本机已导入的包在 `/root/wxa/apps/catalog/`，下载备份在 `/root/wxa/downloads/catalog/`，这两处不放入 Git。当前服务使用基础库 3.18.2，项目代码基于 wxa-runner 0.11.0。

## 配置 code API

统一调用链为 `wx.login → 当前业务的 /__wxa__/api/code-login → code API`。appid 由当前项目绑定，浏览器不能覆盖。每次登录重新向服务请求，不缓存、复用或生成假 code。

当前尚未收到真实接口和 wxid。`config/catalog-preview.json` 的空地址会使登录明确失败，未登录页面仍可检查。

建立仅保存在本机的配置文件，例如 `config/catalog-preview.local.json`：

```json
{
  "networkTransport": "http-only",
  "codeApi": {
    "url": "https://your-code-service.example/code",
    "method": "POST",
    "headers": { "Authorization": "Bearer YOUR_SERVER_TOKEN" },
    "codePath": "data.code",
    "timeoutMs": 15000
  },
  "setupByApp": {
    "wx336dcaf6a1ecf632": "./config/wx336dcaf6a1ecf632.setup.mjs"
  }
}
```

通过 `--config config/catalog-preview.local.json` 启动。`setupByApp` 的路径相对启动目录；目录文件中 `projectPath` 相对目录 JSON 所在目录。切换该本地配置后需重启服务。

默认 POST 请求体为 `{"wxid":"所选账号","appid":"当前业务"}`。GET 模式将两项放入 URL 查询参数，保留已有参数。返回默认读取顶层 `code` 或 `data.code`；其他格式用 `codePath` 指定。真实接口格式未匹配前不能认为登录已打通。

如果服务按 appid 分配账号、不需要 wxid，设置 `codeApi.requireWxid: false`，管理平台中对应“仅 appid”模式。空 wxid 不会阻止登录，也不会发送旧查询参数中的 wxid。请求中的 appid 始终覆盖为当前设备绑定的项目，响应若包含 appid，必须与项目一致；尚未完成的任务不能作为有效 code 返回。

`codeApi.timeoutMs` 控制取码超时，平台允许 1–120000 毫秒。HTTPS 默认验证证书；确需兼容未受信任证书的服务时，显式设置 `codeApi.allowInsecureTls: true`，仅作用于该 code 服务，其他请求仍保持证书验证。取码请求不跟随重定向，鉴权头不会被转发到跳转目标。响应给业务的内容只有 code，不包含服务密钥或上游设备、任务元数据。

在工作台输入 wxid，刷新预览生效；也可在服务器配置中设置默认 `codeApi.wxid`。鉴权头和服务地址仅用于服务器调用，不发送到预览页面。业务自身会收到 code 并向自身后台换会话。

业务缓存按 appid 隔离。若切换 wxid，应清理原业务登录缓存后重新预览，避免业务自身优先使用旧 token。code API 单独不能证明业务会话有效，因此默认 `checkSession` 返回失败，让业务重新登录。手机号授权、服务市场、支付、线上插件鉴权需要各自的真实能力；本接口提供登录 code，不把这些结果当作已授权。已有本地插件代码可独立导入。

## 仅使用 HTTP/HTTPS 的传输策略

当前 `config/catalog-preview.json` 已启用 `"networkTransport": "http-only"`，同时作用于小程序和小游戏。修改配置后重启服务。其他项目未设置时保持原来的 `browser` 策略，允许浏览器 WebSocket。

| 业务调用 | HTTP-only 下的结果 |
| --- | --- |
| `wx.request` / 上传 / 下载的 HTTP、HTTPS 地址 | 正常发出，HTTP 请求的 `enableQuic` 不开启 QUIC |
| `wx.createTCPSocket` / `createUDPSocket` / `createQUICSocket` | 返回可注册回调的对象，连接/发送异步触发错误和关闭，不发 TCP/UDP/QUIC 数据 |
| `wx.connectSocket` | `fail`、`complete`、任务 `onError` / `onClose`，不触发连接成功；已有的旧式全局 Socket 回调也接收失败 |
| 业务上下文中的 `new WebSocket` | 异步 error、close，状态变为 CLOSED，不建立连接 |
| 请求/上传/下载传入非 HTTP 地址 | 任务明确失败，错误标记为 `WXA_HTTP_ONLY`、`fallback: "http"`、`retryable: false` |

业务已有的错误回调负责发出 HTTP 请求。没有 HTTP 网关，不会把二进制 `tcp://` 地址改写成 `http://`；业务如果没有 HTTP 回退分支，仍然会失败。如果业务忽略错误标记并重新创建连接，也可能继续重试。流量面板记录被拒绝的传输尝试及后续真实 HTTP 请求，不伪造响应。

SDK 提供 `wx.canIUse` 时，对上述禁用的传输能力返回 false；WAGame 未提供该函数时保留原状。用户文件、包内资源、`data:` / `blob:` 图片不属于对外传输，继续正常使用。运行器宿主的 HMR 与检查器 WebSocket 保留。

验证使用官方基础库 3.18.2：两个真实 SDK 上下文分别触发 TCP、UDP、QUIC、SocketTask 和浏览器 WebSocket 的错误，再由业务回调调用本地 HTTP 服务；断言五次 HTTP 200、零业务 WebSocket 连接、错误/关闭各一次。另有直接原生调用绕过、旧式回调、关闭后写入与非 HTTP 上传/下载的检查。真实业务是否提供回退，仍以各业务实际结果为准。

## 从 CSV 恢复包

```bash
python3 scripts/prepare-app-catalog.py config/app-catalog.local.csv \
  --root /root/wxa/downloads/catalog --ca-file config/package-source-ca.pem --jobs 4
node scripts/import-app-catalog.mjs /root/wxa/downloads/catalog /root/wxa/apps/catalog config/app-catalog.json
```

下载器支持断点续传和哈希记录；只解出代码包与当前 appid 的 pagesidx，不导入手机备份中的账号数据。使用下载源证书时先核对来源和指纹。本次来源证书 SHA-256：`0be7ac80150482dd337f049c60091bd8f4e57d032dcc628a2a21f805ef92772f`。

用户提供的原始 CSV 保存在本机 `config/app-catalog.local.csv`，包含完整手机备份的下载链接，未提交到仓库。Git 中保留应用目录、版本与归档哈希。

导入器按 appid、版本和 pagesidx 选择唯一主包，只导入声明的分包和插件。插件缓存可能位于 `general/` 或 `firstParty/`，缓存版本号与业务版本号不同；缓存文件自身不能独立证明插件的线上语义版本。旧 `page-frame.html` 的内联脚本转成模板入口执行，业务 JS 保持原样。

按需加载由运行器自动完成。对 webpack 编译包，延迟入口回调保留原页面上下文，避免依赖分包到达后把 `Page()` 注册到其他页面。该适配保留 SDK 的 `require.async` 和模块缓存，不预加载整个应用。

## 手机发布包的按需依赖

逻辑层分包使用服务器准备的 `compiled-service` 入口，渲染层继续使用原始模板脚本。运行器记录正在加载和已经加载的包，失败时不标记成功；同步依赖缺失时，按完整模块 ID 与声明的包目录加载，保留 SDK 模块缓存和循环依赖。跨包异步依赖保留异步初始化时序。插件在执行前安装相同的加载适配，`requireMiniProgram()` 继续由 SDK 读取配置中的 `export`，该导出位于分包时自动加载，不把传入参数当作任意模块路径。

对交错的 `define` / 顶层 `require`，服务器分析静态依赖，只延后遇到尚未定义依赖的入口及其后续入口；保留此前的 App 初始化，并在执行入口时恢复其页面路由。跨包请求先初始化实际请求的模块，再执行该包其他入口，避免组件早于运行时初始化。

带有 `isPage` / `isComponent` 元信息的工厂使用自己的模块路径注册。一个组件提前引用另一个组件的导出时，被引用组件也按自己的路径注册；执行后恢复调用者上下文，继续使用基础库的缓存和循环依赖处理。

对需要按页面执行的已核对发布包，可配置 `lazyPageEntries: ["分包根路径"]`。注入时定义全部工厂、执行公共模块和组件；清单内的页面入口在导航创建渲染层之前自动执行，并在成功后移出待执行集合。同包未访问页面的异常不会阻断当前页；实际访问该错误页面仍会收到原始异常。未设置此项的包保持原执行方式。此配置不补造空入口页面，也不代表账号业务通过。

原始包存在错误路径或未声明的公共初始化依赖时，可在 `compiledByApp` 配置已核对的同版本修复，例如：

```json
{
  "compiledByApp": {
    "YOUR_APPID": {
      "version": "原始包版本",
      "dependencies": { "pages/detail": ["pages/index"] },
      "initializers": { "shared": ["shared/runtime.js"] },
      "moduleAliases": { "legacy/utils.js": "shared/utils.js" }
    }
  }
}
```

`dependencies` 只加载声明的真实分包；`initializers` 必须是该包实际定义的模块；别名目标也必须有精确 `define`，不按文件名猜测。版本、分包或模块不匹配时启动报错，避免升级包后静默套用旧修复。未提供这些配置的应用继续自动加载其正常依赖。配置不是假的模块、页面或登录结果。

直接通过 URL 冷启动分包页时，基础库也可能自行请求逻辑入口。该入口同样先加载 `dependencies`，记录加载状态，并在异常时清理；循环依赖不会反复注入。

手机包中的 Skyline 页面使用 WebView 渲染时，保留 Glass Easel 组件框架，路由事件携带渲染器和页面窗口配置。基础库仍检查包内 `glassEaselCompatible`，兼容页面才启用 Glass Easel WebView；不会将 builder 组件当作 exparser 页面。真实 SDK 回归覆盖冷启动、直接打开分包、导航和返回。

已经确认的业务源码缺陷可使用 `servicePatches`，原始导入文件保持不变。每项指定 `file`、原始完整内容的 `sha256` 和 `replacements: [{ from, to }]`。必须同时限定 `version`；入口须在导入清单内且不能重复，每条 `from` 必须恰好匹配一次。版本、哈希、匹配次数任一不符就报错，不静默套用。修补发生在服务端生成逻辑入口时，不向浏览器传送修补规则。

当前配置包括“什么值得买”两个页面在模块内补上真实 `getApp()` 绑定，以及唯品会将首页异步节点查询绑定到所属页面。后者保留节点不存在时的真实失败，不创建占位节点或吞掉 Promise 拒绝。叮咚的 Webpack 公共模块依赖、去哪儿的日期工具别名也限定原始版本。

美团 1599 版的 `gc`、酒店列表先加载真实 `max-mini-sdk`，酒店组件注册前对酒店自己的 `getWx` 对象执行 SDK `init`；`gnc` 修正了一处旧运行时导出名称，但提交订单页仍未注册，整包继续记失败。淘宝闪购 841 版两个消费者先加载真实 `ele-estore` 模块缓存提供包；主入口的 `baxiaMiniprogram` 初始化异常仍单独保留。

## 重跑验证

```bash
WXA_CHROME=/path/to/chrome WXA_CATALOG_URL=http://localhost:3000 node scripts/check-app-catalog.mjs
WXA_CHROME=/path/to/chrome WXA_CATALOG_URL=http://localhost:3000 node scripts/check-app-catalog-ui.mjs
```

第一个脚本对每个主包/分包创建全新的浏览器上下文，经普通导航触发加载，核对执行集合和该包全部页面注册；无页面包调用原生注入。同时检查逻辑入口、模板、页面和缓存插件的 HTTP 地址。每个分包只导航首个非插件页面，未逐页面完成全部业务交互。缺少实际 code 和账号的流程不计作真实业务通过。

注册检查分别读取 SDK 的 exparser 和 Glass Easel 注册表，并保存 `registrationFrameworks`。仅有 Glass Easel 定义的目标页还要核对实际路由框架（`targetFrameworkMatches`）；组件虽已注册、路由仍按 exparser 创建的白屏继续判失败。

报告还记录 `deferredRegistrations` 和组件的 `components.expected/registered/missing`。尚未导航的按需页面与真实组件分别列出；原有严格通过判定仍检查全部配置页面和运行错误。导航异常时保留已捕获的浏览器异常及服务层状态，避免只剩一条宿主报错。

通过 `WXA_APP_FILTER=appid` 限定重测应用，`WXA_PACKAGE_FILTER` 限定分包根路径（生成部分报告，不能冒充全应用检查），`WXA_CATALOG_OUTPUT` 指定输出目录；默认输出 `logs/catalog/apps/`。第二个脚本实际点击全部业务切换按钮，验证 appid/路径隔离以及开发者面板、WebSocket 和流量面板。检查脚本发现未支持、白屏或加载失败会以非零状态退出。

对保存的失败清单可用 `WXA_FAILURES_FILE=reports/catalog/failures.json` 逐项复测，并指定独立输出目录，保留完整历史检查。`node scripts/plan-catalog-repairs.mjs` 重新索引各业务真实 `define`，生成 [128 项逐分包修复方案](https://github.com/later0day/wxa-runner/blob/fix/restore-deleted-v0.11/reports/catalog/REPAIR_PLAN.md) 与机器可读的 `repair-plan.json`；方案不等于已修复或已验证。

对只有 `undefined` / `null` 的 Promise 异常，可加 `WXA_ASYNC_STACKS=1`。脚本使用 Chromium CDP 捕获原生异步调用栈，保存到每个加载单元的 `browserExceptions`，包括触发位置、行列和 Promise 父调用链；不改写 `Promise.then`，不消费或隐藏拒绝。诊断结果依然按原来的异常规则判定失败。

导航或注入完成后默认观察 3000ms，可用 `WXA_OBSERVATION_MS=6000` 延长到 6 秒（允许 250–60000ms）。每项报告保存实际观察起止时间；浏览器 pageerror 和服务层捕获的运行错误均使该项失败。有限观察窗口无法证明后续账号、数据或交易流程成功，旧报告的 250ms 结果也不能视为长期无异常。

小游戏使用独立的 `GameServer` 与官方 `WAGame.js`，保留 SDK 模块缓存和分包任务。工作台可直接切换四个小游戏，导入目录有 `wxa.game.json` 时，`wxa-runner dev <目录>` 也会自动识别。不会生成假的 App/Page 项目。小游戏诊断入口显示实际加载错误，画面内保留网络流量按钮。

```sh
node scripts/import-game-catalog.mjs
WXA_CHROME=/path/to/chrome WXA_CATALOG_URL=http://localhost:3000 node scripts/check-game-catalog.mjs
```

游戏检查分两部分：所有声明脚本通过 HTTP 读取并核对 SHA256；每个游戏在真实 Chromium 中执行主入口，观察 20 秒并保存截图、绘制次数、实际执行集合和异常。脚本可访问不代表每个分包都已执行；加载画面或大厅也不代表登录和玩法完成。`UnityBundleInfo.js` 是合法的单文件分包，不能按缺失 `game.js` 处理。

目前已接入 Canvas/WebGL、模块与分包、文件读写/复制、下载、音频、基础 WASM/Brotli WASM、code API 登录。引擎会改写浏览器 XHR/DOM，运行器的分包和文件 RPC 会保留原生浏览器方法。code API 尚未配置时不生成假 code。微信开放数据域、原生插件能力及完整 Unity 引擎兼容仍需继续验证。羊了个羊声明 Cocos 2.4.10，而缓存引擎标识为 2.4.8，报告保留该差异。

逐项实际画面、剩余阻塞和处理路径见 [小游戏记录](https://github.com/later0day/wxa-runner/blob/fix/restore-deleted-v0.11/reports/catalog/GAMES.md)；小程序的失败单元及建议见 [加载失败记录](https://github.com/later0day/wxa-runner/blob/fix/restore-deleted-v0.11/reports/catalog/FAILURES.md)。小游戏的开发者入口为加载诊断与流量面板，尚不支持小程序专用的页面树检查器、热更新和 setup 注入。

当前 50 项的完整复测、逐页执行和组件注册修复见 [最新排查报告](https://github.com/later0day/wxa-runner/blob/fix/restore-deleted-v0.11/reports/catalog/LOADING_REPAIRS_6.md)。[第 5 轮报告](https://github.com/later0day/wxa-runner/blob/fix/restore-deleted-v0.11/reports/catalog/LOADING_REPAIRS_5.md)保留源码、真实响应及民宿初始化修复；更早的 1512 单元巡检及旧 128 项方案均保留为历史快照。
