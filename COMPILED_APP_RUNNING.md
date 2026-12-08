# 手机发布包运行记录

2026-12-09：同程旅行 `wx336dcaf6a1ecf632` 发布版本 965 已在当前恢复分支运行。runner 版本 0.11.0，微信基础库 3.18.2。当前 3000 端口提供目标小程序，原 showcase 示例已停止。

## 打开和重启

当前桌面预览转发地址为 `http://localhost:54474/`；服务实际监听 `http://localhost:3000/`。新建环境时应转发 3000 端口，桌面生成的预览端口可能变化。

- 首页：`/?path=page%2Fhome%2Findex%2Findex`
- 检查器：`/__wxa-inspector__/`，其中可打开“网络流量”。
- 导入目录：`/root/wxa/apps/wx336dcaf6a1ecf632-full`
- 本次服务日志：`logs/wx336dcaf6a1ecf632.log`

```bash
cd /root/wxa/wxa-runner
pnpm install --frozen-lockfile
pnpm setup:baselibs 3.18.2
pnpm build
pnpm dev:miniapp
```

`dev:miniapp` 保存了当前机器的导入目录。换机器后先重新导入备份，或直接把新目录作为 `wxa-runner dev` 的参数。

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

包内使用 Skyline 的页面切换为 WebView 预览，继续使用随包提供的模板。这不等同于微信原生 Skyline 的行为；动画、原生组件和所有 527 个页面尚未逐页验证。当前发布包入口用于 `dev` 预览，未验证编译包 Worker、热更新或 wxapack 导出。

- 完整 Vitest：87 个文件、1103 项通过，0 失败、0 跳过。日志 `logs/compiled-regression.log`。
- 新增发布包浏览器 E2E：4 项通过，覆盖无源码启动、缓存零值/布尔值、分包异步注入和导航、分包直达、本地插件及真实 Brotli 解压。
- 新增导入边界：6 项通过，覆盖输出目录保护、包内及 manifest 越界、失败清理、缺失页面。
- 新增批量缓存单元验证：1 项通过。
- 目标小程序真实浏览器点击：8 步通过，首页 → 机票 → 酒店 → 火车票 → 我的 → 首页 → 订单 → 首页。检查器 HTTP 200，网络流量按钮可见。截图与日志在 `logs/miniapp/`，机器可读记录见 `reports/compiled-app/2026-12-09.json`。

重新执行实际小程序检查：

```bash
pnpm test:miniapp
# 默认访问 3000，也可指定其他服务地址
WXA_TARGET_URL=http://localhost:3000 pnpm test:miniapp
```

## 登录和剩余限制

“缺少开发者票据”来自原有 `--devtools-login` 通道，它借微信开发者工具的登录凭证向微信取 code、下载插件。当前启动命令没有开启该通道，票据不再是启动前提。默认 `wx.login` 仍返回 runner 的 mock code。

用户指定后续由独立 API 接收 `wxid + appid` 返回 code；本次未连接该接口，也未把 mock code 当作真实登录通过。运行中观察到的业务报错 `get unionid fail` 留待真实登录集成解决。真实手机号、服务市场、账号授权及购买流程尚未验证。

备份仍缺少 3 个声明插件的缓存：WechatSI、contactPlugin、wx-invoice。已导入 7 个插件的代码可加载，不代表它们的在线授权、全部组件或服务调用已验证。当前点击检查还记录到 getScreenRecordingState、getBackgroundFetchData、getConnectedWifi、getLocalIPAddress 四个未实现的原生接口提示；这些不是基础库缺失。
