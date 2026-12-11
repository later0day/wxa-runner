# PM2 管理平台保活

部署配置位于 `config/ecosystem.config.cjs`，进程名 `wxa-platform`，单实例 fork 模式，绑定 `0.0.0.0:3000`。沿用现有平台数据库、账号、设备、包、基础库和配置。敏感设置继续存储在平台数据库，不写入 ecosystem 文件。

```bash
pm2 start config/ecosystem.config.cjs --only wxa-platform
pm2 save
pm2 status
pm2 restart wxa-platform
pm2 logs wxa-platform --lines 50
```

退出后自动重启，延迟 2 秒；连续启动失败 20 次进入错误状态，避免循环占用资源。正常停止最多等待 20 秒完成清理；不启用文件监视、不启动多个平台实例。

服务器现有 `pm2-root.service` 处于 active/enabled，开机从 `/root/.pm2/dump.pm2` 恢复进程；应用使用保存的 Node 22 解释器。旧 `wxa-miniapp-preview.service` 独立入口已停用，后续通过 PM2 操作，避免双重拉起。备份见 `reports/platform/PM2_KEEPALIVE.json`。若迁移到其他主机，先安装兼容 Node/PM2，构建项目、配置数据目录，再按该主机环境配置 PM2 startup 和 save。

2026-12-11 验证：主动 SIGKILL 应用，PID 更换、PM2 自动恢复，约 2.43 秒后 HTTP 200；保存列表中包含进程。管理端与覆盖页的实际浏览器检查通过。另修复 HTTP IP 来源缺少 crypto.randomUUID 导致的登录页白屏，回退使用 crypto.getRandomValues，不降低随机强度。公网管理登录页 `http://47.242.209.41:3000/#coverage` 实际浏览器返回 200、表单可见、无页面异常；不把单独 curl 成功当作页面验证。

公网 HTTP 管理登录页能打开，不代表 HTTP IP 提供安全上下文。业务预览的 Service Worker 等能力仍要求 HTTPS 或 localhost；不关闭业务代理接管校验来绕过限制。已有浏览器随机映射 52774 没有经客户端确认，不能继续作为可用地址发布。可使用已连接的远程开发工具转发 3000，或在本机执行 `ssh -N -L 3000:127.0.0.1:3000 root@47.242.209.41` 后打开 `http://localhost:3000/`。这条命令需在访问者本机执行；服务器自身无法代替客户端建立本地监听。
