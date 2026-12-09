# 手机发布包运行记录

2026-12-09：同程旅行 `wx336dcaf6a1ecf632` 发布版本 965 已在当前恢复分支运行。runner 版本 0.11.0，微信基础库 3.18.2。当前 3000 端口提供目标小程序，原 showcase 示例已停止。

## 打开和重启

固定服务入口为 `http://localhost:3000/`。从这个入口打开 Codex 预览，由桌面负责转发；不要把桌面临时生成的端口作为固定启动地址。此前记录的 49283、54474 等地址不能用于后续会话的可用性保证。

- 首页：`/?path=page%2Fhome%2Findex%2Findex`
- 检查器：`/__wxa-inspector__/`，其中可打开“网络流量”。
- 导入目录：`/root/wxa/apps/wx336dcaf6a1ecf632-full`
- 本次服务日志：`logs/wx336dcaf6a1ecf632.log`

```bash
cd /root/wxa/wxa-runner
pnpm install --frozen-lockfile
pnpm setup:baselibs 3.18.2
pnpm build
systemctl --user restart wxa-miniapp-preview.service
```

上面的重启命令适用于已经安装后台服务的当前机器；首次安装见下面的 `enable --now` 命令。前台启动命令 `pnpm dev:miniapp` 保存了当前机器的导入目录，需要先停止后台服务释放 3000 端口。换机器后先重新导入备份，或直接把新目录作为 `wxa-runner dev` 的参数。

当前预览已改为 systemd 用户服务 `wxa-miniapp-preview.service`，独立于交互终端运行、异常退出后自动重启，并已启用用户服务自启动。本机 root 的 linger 已开启；这里没有修改该设置。安装文件为 [config/wxa-miniapp-preview.service](config/wxa-miniapp-preview.service)，保存的是当前机器的 Node、仓库和导入目录路径，换机器时需要修改。

```bash
systemctl --user enable --now /root/wxa/wxa-runner/config/wxa-miniapp-preview.service
systemctl --user status wxa-miniapp-preview.service
journalctl --user -u wxa-miniapp-preview.service -n 50
# 修改配置或重建运行器后
systemctl --user restart wxa-miniapp-preview.service
# 停止后台预览后才能在同一端口运行 pnpm dev:miniapp
systemctl --user stop wxa-miniapp-preview.service
```

2026-12-09 后续排障确认：用户截图报 `ERR_CONNECTION_RESET` 时，3000 端口没有监听，前一轮前台服务进程已退出；此前仅验证过当时的服务端页面，未验证后来提供的临时转发地址。本次恢复服务后重新执行页面点击、检查器和 30 秒停留测试；可用性记录见 `reports/compiled-app/availability-2026-12-09.json`。浏览器打开工具返回 `queued` 时只表示已排队，不表示桌面页面已加载成功。

## 从备份导入

小程序备份已解压在 `/root/wxa/downloads/wx336dcaf6a1ecf632/miniprogram/`。其 manifest 列出 129 个包，含 127 个业务包、2 个插件包，共 13,963 个文件条目；配置列出 527 个页面路由、126 个分包。完整备份额外找到 5 个当前小程序声明的插件缓存，合计导入 7 个插件、14,042 个文件条目。文件数量不表示所有页面和业务均已实测。

```bash
node scripts/import-wxapkg.mjs \
  /root/wxa/downloads/wx336dcaf6a1ecf632/miniprogram/manifest.json \
  --plugins-dir /root/wxa/downloads/wx336dcaf6a1ecf632/additional-packages \
  --out /root/wxa/apps/wx336dcaf6a1ecf632-full
```

输出目录必须尚不存在，导入器不会覆盖已有目录。它隔离不同 provider 的插件文件，校验业务包入口与页面文件，阻止路径越界与冲突文件。额外插件目录中的包只按当前 app-config 的 provider 匹配；同一 provider 多个缓存版本时选数字较大者，缓存编号不等于语义版本，未向微信后台核验两者对应关系。

`additional-packages` 只从完整备份中提取 wxapkg 文件，未导入账号数据库、票据或其他小程序的业务代码。需要重新生成该缓存目录时：

```python
import json, pathlib, tarfile
root = pathlib.Path('/root/wxa/downloads/wx336dcaf6a1ecf632')
known = {pathlib.PurePosixPath(p['name']).name
         for p in json.loads((root / 'miniprogram/manifest.json').read_text())['packages']}
out = root / 'additional-packages'
out.mkdir(exist_ok=True)
with tarfile.open(root / 'full.tar.gz', 'r:gz') as archive:
    for member in archive:
        name = pathlib.PurePosixPath(member.name).name
        if member.isfile() and name.endswith('.wxapkg') and name not in known:
            (out / name).write_bytes(archive.extractfile(member).read())
```

下载的备份和解包代码保存在仓库外；Git 保存运行器适配、导入脚本、验证和重启记录。新 clone 仍需要这份备份或已有导入目录。

## 适配和验证

发布包没有原始 WXML，新增 `CompiledAppBuilder` 直接加载包内的 `app-service.js`、模板、样式及 HTML 片段。分包在使用时注入，直达分包页面时加载相应入口。修复新版基础库批量缓存接口，并支持读取 Brotli 压缩文件供插件 WASM 使用。本地插件直接读取缓存，不走开发者工具下载接口。

包内使用 Skyline 的页面切换为 WebView 预览，继续使用随包提供的模板。这不等同于微信原生 Skyline 的行为；动画、原生组件和所有 527 个页面尚未逐页验证。当前发布包入口用于 `dev` 预览，未验证热更新或 wxapack 导出。发布包 Worker 已补齐加载，并验证包内酒店压缩 Worker 的实际返回。

- 首次导入后完整 Vitest：87 个文件、1103 项通过，0 失败、0 跳过。日志 `logs/compiled-regression.log`。
- 发布包浏览器 E2E 扩展为 6 项，另覆盖未配置 code 时明确失败、自定义登录覆盖、缺少 workers 配置时的编译 Worker 加载与模块通信。
- 新增导入边界：6 项通过，覆盖输出目录保护、包内及 manifest 越界、失败清理、缺失页面。
- 新增批量缓存单元验证：1 项通过。
- 目标小程序真实浏览器点击：8 步通过，首页 → 机票 → 酒店 → 火车票 → 我的 → 首页 → 订单 → 首页。检查器 HTTP 200，网络流量按钮可见。截图与日志在 `logs/miniapp/`，机器可读记录见 `reports/compiled-app/2026-12-09.json`。

重新执行实际小程序检查：

```bash
pnpm test:miniapp
# 默认访问 3000，也可指定其他服务地址
WXA_TARGET_URL=http://localhost:3000 pnpm test:miniapp
# 酒店城市页停留 30 秒，断言请求稳定、无假 code 请求、包内 Worker 实际压缩可用
pnpm test:miniapp:stability
# 必须通过首页真实点击进入城市页，并验证选城返回、再次进入
pnpm test:miniapp:navigation
```

## 登录和剩余限制

“缺少开发者票据”来自原有 `--devtools-login` 通道，它借微信开发者工具的登录凭证向微信取 code、下载插件。当前启动命令没有开启该通道，票据不再是启动前提。发布包预览的 `wx.login`、`wx.checkSession` 在未配置 code 来源时明确失败，不再生成 mock code。源码示例的默认 mock 行为保留。新版 SDK 的原生 `refreshSession` 也经过同一套 checkSession 覆盖，避免错误地返回会话有效。

用户指定后续由独立 API 接收 `wxid + appid` 返回 code；本次未连接该接口，也未把 mock code 当作真实登录通过。真实手机号、服务市场、账号授权及购买流程尚未验证。

备份仍缺少 3 个声明插件的缓存：WechatSI、contactPlugin、wx-invoice。已导入 7 个插件的代码可加载，不代表它们的在线授权、全部组件或服务调用已验证。当前点击检查还记录到 getScreenRecordingState、getBackgroundFetchData、getConnectedWifi、getLocalIPAddress 四个未实现的原生接口提示；这些不是基础库缺失。

## 请求循环修复

2026-12-09 复现酒店城市页：30 秒内 501 次请求，其中真实业务登录 330 次、unionid 查询 80 次。登录接口的 HTTP 200 内实际为 `retCode=-1`、`retMsg=登录失败，请稍后重试`。原运行器给出的假 code 导致重复登录。改为明确失败后，还发现酒店日志为补充身份再次登录，失败又上报 `init_openid_unionid_fail`，形成日志反馈循环。

`pnpm dev:miniapp` 现在加载仓库内的 [专用 setup](config/wx336dcaf6a1ecf632.setup.mjs)，向真实 hotconfig 响应中的 `XLOG_BLACK_CONFIG` 合并这一条日志的过滤项（lib / g_lib）。只在当前小程序的未登录预览中启用；保留原配置、其他请求、登录失败回调及首次加载时已经发出的错误日志，不修改备份业务代码，不伪造账号或后台登录成功。接入真实 code 后可移除此 setup 或删除这条过滤规则。

修复后同一 URL 观察 30 秒：请求累计 26、27、27、27、27、27，最后 15 秒新增 0，登录和 unionid 查询均为 0。城市列表正常渲染，包内压缩 Worker 实际返回 20 字符数据的 36 字符压缩结果。191 项相关回归通过（含七版基础库的 98 项 Worker 测试），日志 `logs/request-loop/regression.log`；可重复检查脚本及机器可读结果见 `scripts/check-miniapp-stability.mjs`、`reports/compiled-app/request-loop-2026-12-09.json`。

此前 8 步点击冒烟只检查页面切换和检查器，未覆盖停留时的请求增长，不能据此断言真实业务登录或后台调用均通过。新增长时间停留检查用于防止这次问题回归。当前仍有云开发登录兜底的 `cloud init error ... stat` 控制台错误，以及 SDK 获取 `saaa_config.json` 时的一次 404；本次没有将这些能力标记为通过，均已保留在停留检查报告中。

修复后的 8 步点击复测仍可切换全部展示页、打开检查器和流量按钮；进入账号/订单相关页面会记录 `get unionid fail`，真实账号业务仍待 code 接入。该错误也保留在报告的 `navigationSmoke.runtimeErrors` 中。

## 酒店城市页点击进入时白屏

2026-12-09 后续复现用户实际操作：首页 → 酒店 → 北京城市入口。页面 URL 的 `__routeIndex__=3`，渲染层正文为空，控制台出现 `vdSyncBatch … Cannot read properties of undefined (reading 'setChanges')`。相同 URL 在新会话直接打开可以正常显示；此前的直达停留检查没有覆盖这个入口路径。

发布包构建只给首次启动页面预加载分包逻辑。后续从主包跳转到尚未加载的分包时，渲染层已经加载，但逻辑层缺少该页面的注册。现在 `Host.openPage` 在创建页面前按目标路径注入对应分包逻辑，使用已加载集合去重。该入口同时用于 navigateTo、redirectTo、reLaunch 和 switchTab；源码项目的构建方式无需此注入。

新增未预先调用 require.async 的分包导航 E2E：修复前超时失败，修复后通过。同时修复桥接消息异常只打印到控制台的问题，渲染消息处理异常现在会记录到 `errors()` 并转发到终端，新增对应 E2E。

真实点击脚本 `pnpm test:miniapp:navigation` 已验证：首页进入城市页 → 可见的热门城市列表 → 选择上海返回酒店面板 → 再次进入 → 选择深圳返回。断言包含可见布局、页面路由、选中城市更新和渲染错误记录；不能只检查地址或 DOM 中存在“北京”文字。修复后直达检查也改成检查可见城市列表。复现及复测记录见 `reports/compiled-app/city-navigation-2026-12-09.json`，截图位于 `logs/miniapp/city-navigation-北京.png`、`logs/miniapp/city-navigation-上海.png`。

本次修复后的全量回归：87 个测试文件、1107 项全部通过，0 失败、0 跳过；包含 7 项发布包 E2E 和 10 项测试 API E2E。构建、lint 通过。日志见 `logs/white-screen/regression.log`；1107 项是运行器回归，不能据此把全部业务页或真实账号业务标为已验证。

## 全局分包与板块加载审计

2026-12-09 完成 127 个加载单元的隔离执行、527 个页面资源检查和 35 个真实 UI 入口巡检。补齐同步跨包 require、分包别名注入，以及执行失败误报成功/无法重试的问题。逐包完整通过由 110 个提升到 118 个；保留 9 个未通过项。运行器全量 87 文件、1112 项测试通过，不代表所有业务功能通过。

每个包、每个入口的实际结果、剩余路径错误、空页面、登录/H5 错误与独立包限制见 [完整加载审计](reports/compiled-app/LOADING_AUDIT_2026-12-09.md)。复跑：`pnpm test:miniapp:loading`、`pnpm test:miniapp:sections`；这两个命令在仍有未通过项时返回非零退出码。
