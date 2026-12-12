# 本地管理平台与 PM2 保活

当前服务仅监听 `127.0.0.1:3000`，通过 Codex 的本地端口转发访问。入口为 `http://localhost:3000/#devices`（若 Codex 映射为其他本机端口，以实际转发地址为准）。不需要公网域名、IP 证书或云安全组变更。

`config/ecosystem.config.cjs` 只运行 `wxa-platform`。已停止并从 PM2 保存列表移除此前配置的公网网关和 Caddy；443、13000、20000–20999 不再由本项目监听。历史 TLS 配置和证书文件保留在磁盘，未启用。独立文件分享服务不受此次变更影响。

```bash
pm2 startOrReload config/ecosystem.config.cjs --update-env
pm2 save
pm2 status
pm2 restart wxa-platform
pm2 logs wxa-platform --lines 50
curl -I http://127.0.0.1:3000/
```

已有 `pm2-root.service` active/enabled，重启后恢复保存的进程列表。`pm2 save` 后 `/root/.pm2/dump.pm2` 及 `.bak` 保持 0600；不要公开未过滤的 PM2 环境或平台密钥。

## 本地预览与隔离

管理台及设备预览均使用本机转发端口。预览使用设备专属的 `*.localhost` 回环来源；H5 再使用独立的本地来源，不查询公网解析服务，不回退为管理台同源 iframe。浏览器应保留原请求 Host，以便转发后的管理台和预览使用同一映射端口。

若使用手动 SSH 而非 Codex 自动转发，可在访问者自己的电脑运行：

```bash
ssh -N -L 3000:127.0.0.1:3000 <服务器SSH地址>
```

然后打开 `http://localhost:3000/`。该命令必须在访问者的电脑执行；服务器不能替客户端建立本机监听。

`requireDeviceProxy: true` 保留。设备业务 HTTP、上传下载、资源、H5 和已启用的 WS 使用绑定代理；代理故障返回失败，不直连或自动换代理。基础库和 code API 属于控制面。

## 保留设备数据

切回本地没有清空设备、账号、Cookie、文件或存储。此前预览生成的旧文件 URL 由服务端按本设备 ID 和 fileSession 识别为本地别名，不访问旧公网来源；其他设备、未知来源和路径穿越继续拒绝。来源别名保存在平台设置中并随平台数据备份保存。

此前未完成的纯公网 IP 多端口改造已撤出运行配置和代码，工作记录保留在忽略提交的 logs 中。当前验证见 `reports/platform/local-preview-2026-12-12/`。服务器端浏览器验证与用户 Codex 内置浏览器端口转发是否连通分别记录，不能混为通过。
