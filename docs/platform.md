# 六板块设备管理平台

平台使用 wxa-runner 0.11、默认基础库 3.18.2，提供设备、指纹、小程序包、代理、MCP 目录和设置。需要 Node.js 22.13+，当前部署和验收使用 22.23.2。现有 `dev`、`catalog`、查看器及 Playwright API 保持原入口。

## 启动与首次登录

```bash
pnpm install --frozen-lockfile
pnpm --filter @open-wxa/wxa-runner-core build
node packages/cli/bin/wxa-runner.js platform config/app-catalog.json \
  --host 0.0.0.0 --port 3000 --baselib 3.18.2 \
  --data-dir /root/wxa/platform-data \
  --config config/catalog-preview.json --reports logs/catalog/apps \
  --extension @open-wxa/wxa-inspector
```

第一次打开首页，设置管理员账号和至少 12 位密码；没有预设密码。完成后默认进入空设备列表。迁移的应用不会自动创建、运行设备。管理员登录会话有效期 8 小时；修改密码会使已有管理会话失效。

指纹 CSV 可以在页面导入，或给启动命令添加 `--fingerprints /path/to/模版.csv`。重复执行按哈希复用已有模板，保留导入批次和来源。完整源文件和规范化字段保存在数据库，单条详情 API 可查看来源。

## 设备及数据

创建设备时依次选包版本、指纹、名称/可选 wxid、代理或明确选择直连。创建后保持停止；打开详情的“打开预览”才运行代码。关闭预览或切换管理板块会先等待存储保存，再移除业务 iframe、停止 runner。预览关闭后配置和数据仍保留。

appid 固定不可改；停止后可以升级同 appid 的包版本，系统先备份。修改指纹、账号和代理也须停止。设备保存完整指纹快照，改名时默认沿用快照，不会自动跟随模板变更。删除模板也不影响已有快照。

`/__devices__/<deviceId>/` 是设备管理入口，运行时使用服务端分配的预览会话路径。appid、版本、wxid、指纹和代理均读取服务器设备记录，URL 参数不能覆盖。第二个控制端须明确接管，旧会话失效。控制端心跳每 5 秒一次，异常断开 15 秒后由清理任务回收（任务每 5 秒执行）。

wx Storage、SDK global storage、业务 DOM Storage/Cookie、服务端 HTTP Cookie jar、文件和 Worker 均按设备隔离。修改按序确认到 SQLite；高频修改合并待保存快照，避免慢网无限积压。正常关闭等待最终确认；崩溃只承诺恢复最后确认保存的数据。会话存储和 Worker 随预览会话重新创建。设备文件使用单独目录，正常停止及文件操作后落盘。

指纹覆盖系统、设备、屏幕、安全区、微信版本、语言、权限、网络、电量、内存 API 和业务 HTTP UA。`SDKVersion` 返回正在运行的基础库版本。此功能不修改浏览器底层指纹。部分没有来源值的 API 使用运行器既有默认值。

## 包版本与导入

支持服务器已有项目目录、已有包备份归档，以及主/分包 `.wxapkg` 和配套 pagesidx。底层复用现有导入脚本。原始上传文件保存在数据目录的 `archives`；解包文件放在独立包目录。大归档建议使用服务器路径导入；页面上传采用 base64 JSON，请求上限 256 MiB，文件需考虑编码膨胀。

后台任务展示接收、解析、校验、完成/失败。失败保留原因，临时目录清理，校验通过后才发布版本；哈希相同复用记录，同 appid/版本不同内容保留冲突记录。被设备或设备备份引用的版本禁止删除。

包完整性、历史运行器报告、画面和业务功能是不同结论。迁移 39 个应用和 39 份原报告，历史导入时间显示“未知”，迁移时间另记。当前 37 个包结构完整；同程旅行和王者荣耀缺少插件而阻止设备绑定，具体 ID 见验收报告。补齐合法插件包后重新导入，不能将缺失插件视作已通过。37 个结构完整不表示业务功能全部正常。

## 业务代理与登录

支持带账号密码的 HTTP、HTTPS、SOCKS5 代理。每台设备独立 agent 和 Cookie jar，业务请求按固定 appid/包版本补齐原生微信 Referer，并使用模板 UA；业务 HTTP/HTTPS 请求、上传下载和浏览器外部图片/CSS/字体/音视频走设备代理，重定向继续使用同一个代理，保留流与 Range。

业务代码启动前必须由设备范围 Service Worker 接管。不能接管会明确启动失败；外部网页导航被阻止。需要 localhost 或 HTTPS 安全上下文。代理断开明确失败，不直连、不切换代理。TCP/UDP/QUIC/业务 WebSocket 继续明确失败，触发业务已有 HTTP 回退；没有通用协议转换网关。

平台资源、基础库和统一 code API 属于控制面。设置中配置 code API 的 URL、方法、code 字段路径和可选请求头；设备 wx.login 使用固定 appid 和设备 wxid 请求该接口。密钥和代理凭据只留在服务端。没有配置可用 code 服务时，真实登录、手机号授权及依赖账号的交易仍不能验收。测试里的可控 code 接口仅验证路由和隔离。

代理巡检默认 5 分钟/10 秒超时/并发 5，连续三次失败异常，成功恢复；手动检查返回任务 ID。巡检 IP 地址可在设置更改。检查历史和业务流量按保留天数清理，业务流量与错误各保留最近 5,000 条上限。

## 管理 API 与 MCP

管理 API 前缀 `/api/platform/v1`，需要管理员 Cookie，同站写入校验。预览/代理还须具有有效设备会话。设备操作包括 `start`、`stop`、`restart`、`upgrade`、`reset-storage`、`restore`。包导入与代理检查返回任务 ID，用 `/jobs/<id>` 查询。

`/tools` 返回同一能力注册表中的名称、方法、参数、示例及读写属性。MCP 页面只展示目录，`mcpAvailable: false`；当前没有 MCP 传输服务、连接地址或调用接口。

## 备份、恢复与部署回滚

平台数据目录包含 `platform.sqlite`、`secret.key`、设备文件、导入包、归档和备份。密钥必须与数据库一起保存。启动有目录进程锁，避免两个服务同时操作同一数据目录；中断的任务重启后标记失败。

页面“平台备份”要求停止所有预览且没有后台任务/巡检，保存配置、设备、模板、包记录和托管文件；恢复前再备份当前状态。设备升级/清空也会备份，可从设备详情恢复。平台内快照用于同一安装的状态恢复；账号凭据及密钥仍由当前安装管理。

完整灾备请停止服务后复制整个数据目录，并同时保存只读原包目录 `/root/wxa/apps/catalog`，因为历史包迁移使用原目录引用。不要仅复制 SQLite 单文件或把 `secret.key` 提交到 Git。复制完成后启动，在另一目录演练恢复时同步修正只读原包路径。

当前部署使用用户级 `wxa-miniapp-preview.service`，公共端口仍为 3000。部署前把旧 service 文件和 `packages/core/dist` 保存到 `logs/platform/deploy-backup-<时间>/`。代码回滚：停止服务、恢复该目录中的 service 与 dist、执行 `systemctl --user daemon-reload` 并启动服务。旧 catalog 模式使用原包目录，不读取新的平台数据；回滚不会删除平台数据库。

## 验收与限制

[本次验收记录](https://github.com/later0day/wxa-runner/blob/fix/restore-deleted-v0.11/reports/platform/ACCEPTANCE.md)列出测试、真实业务计时、迁移、回滚和未解决问题。原有 50 项严格业务页面失败、256 MiB 低内存 OOM 记录继续保留，不能用平台功能通过替代业务兼容结论。
