# PM2 管理平台保活与 HTTPS 隔离预览

当前入口：`https://47.242.209.41/`。旧 HTTP IP 地址只做 308 跳转。管理台通过 IP 访问，每台设备及设备 H5 仍各自使用独立 HTTPS 来源；不降级为同源 iframe。后台 Node 22、wxa-runner 0.11、基础库 3.18.2 及现有数据库不变。

`config/ecosystem.config.cjs` 管理四个单实例进程：

| PM2 名称 | 职责 |
|---|---|
| `wxa-gateway-443` | 标准 443 入口，TLS 原样转发本机 Caddy；明文只跳转固定 HTTPS IP。 |
| `wxa-gateway` | 旧 3000 端口。TLS 原样转发本机 Caddy；明文 HTTP 只跳到固定 HTTPS 管理域名，不运行任何业务。 |
| `wxa-https` | Caddy 2.11.9，8443 HTTPS、9080 ACME HTTP-01、127.0.0.1:2019 管理。证书及账号放在 `/root/wxa/platform-tls/`，按需签发并自动续期。 |
| `wxa-platform` | 仅监听 127.0.0.1:13000，所有设备生命周期、代理、文件及管理 API 的实际后端。 |

```bash
pm2 start config/ecosystem.config.cjs
pm2 save
pm2 status
pm2 restart wxa-platform
pm2 logs wxa-platform --lines 50
pm2 logs wxa-https --lines 50
pm2 logs wxa-gateway --lines 50
pm2 logs wxa-gateway-443 --lines 50
```

已有 `pm2-root.service` active/enabled，从保存列表开机恢复；旧 `wxa-miniapp-preview.service` 已停用。平台进程异常退出实测约 2.43 秒恢复（初始 PM2 部署记录见 `reports/platform/PM2_KEEPALIVE.json`）。`pm2 save` 后应将 `/root/.pm2/dump.pm2` 及 `.bak` 权限保持 0600；不要打印未过滤的 PM2 环境或数据库密钥。

## 域名、证书与端口

`config/catalog-preview.json` 的 `remotePreview.managerOrigin` 必须是完整 HTTPS 来源，`remotePreview.domain` 是设备专用子域名后缀。管理台允许使用受信任 HTTPS IP 地址；设备与 H5 为维持浏览器来源隔离，当前仍使用指向本机的公共解析后缀 `47-242-209-41.sslip.io`。设备名由 ID 和浏览器 epoch 的 SHA256 派生；H5 是另一个设备专用子域名，远程部署保持来源稳定以复用证书，会话路径仍严格校验 lease。清空设备数据后 epoch 改变，来源随之改变。

当前管理台使用 IP 证书，Caddy 显式配置 ACME shortlived profile，HTTP-01 校验及自动续期；default_sni 指向 IP，支持浏览器不发送 IP SNI。关闭未暴露的 HTTP/3 8443 广告。IP 证书约 160 小时有效，必须保留 Caddy 自动续期。证书通过 80 端口 HTTP-01 校验；不使用自签证书、不跳过浏览器校验。原文件分享 Nginx 仅增加以下精确前缀路由（网关地址按实际 Docker 网络调整），原 `/v/{token}` 和 `/upload` 保留：

```nginx
location ^~ /.well-known/acme-challenge/ {
    proxy_pass http://172.19.0.1:9080;
    proxy_set_header Host $host;
}
```

变更前的 Nginx/数据库/密钥备份：`/root/wxa/platform-data/backups/remote-https-1796999490171/`。更新 Nginx 前必须先 `nginx -t`，再 reload。若更换 Docker 网络，需更新网关地址，否则新域名及续期会失败。

Caddy 的证书 ask 接口只在后端 loopback 允许调用，只许可管理域名和数据库中现存设备派生域名；外部经 Caddy 访问 ask 路径返回 403。平台仅信任 loopback 反向代理提供的协议。HTTPS 管理凭据使用 `__Host-wxa_admin`，Secure、HttpOnly、SameSite=Strict、无 Domain，业务子域名不能写入管理 cookie。禁止业务来源调用管理 API，也不允许业务代理转发到其他设备或管理来源。

公共 DNS/ACME 属于第三方基础设施，存在解析和签发额度限制。首次新设备来源的 TLS 握手可能等待证书签发，后续复用缓存；不要在故障时取消隔离或改为直连。正式长期部署可改为自有域名和受控证书配置。

## 代理与本机维护

当前 `requireDeviceProxy: true`，创建设备、编辑设备及启动阶段均拒绝无代理设备，UI 不显示直连选项。设备 HTTP、资源、H5、允许的 WS 使用绑定代理；错误只返回失败，不切换到直连或其他代理。基础库、控制面和 code API 仍属于平台控制流量。

维护脚本 `scripts/lib/platform-operator.mjs` 默认连接 `http://127.0.0.1:13000/`，可由 `WXA_PLATFORM_URL` 覆盖为其他 loopback 地址。此端口没有对公网绑定。需要本地 SSH 预览时，将访问者本机 13000 转发到服务器 127.0.0.1:13000，打开 `http://localhost:13000/`；服务器不能替客户端建立本地隧道。

验证记录见 `reports/platform/remote-https-2026-12-11/`。传输与隔离验证独立于业务可玩性；游戏资源失败不能因为管理入口可访问而改判通过。

## 2026-12-12 公网连接故障

用户内置浏览器显示 ERR_CONNECTION_TIMED_OUT。服务器内浏览器 HTTP 200 不能据此宣布公网已修好。独立 Globalping 香港节点正确解析服务器地址，但 3000、443、8443 均 TCP 建连超时；直接以 IP 为 target 的 443 测试也超时（没有 DNS 步骤）。同一节点到 80 成功建连。服务器 INPUT 默认 ACCEPT，后端监听正常，因此需进一步检查云安全组/网络 ACL/上游访问控制，不能断言仅 DNS 故障。

当前环境无云 CLI 或云 API 配置，不能替用户改云规则。需在该实例的公网入站规则放行 TCP 443（IPv4 来源 0.0.0.0/0，或所有实际访问及公网复验来源），继续保持 13000 为 loopback；不需要开放内部 8443。未放行前，IP 与域名入口对受影响客户端都可能超时。不能用 HTTP 同源预览、关闭证书检查或业务直连掩盖。

证据见 reports/platform/access-ip-2026-12-12/。管理入口已改 IP，设备子来源仍使用公共解析域名，来源隔离与业务代理策略保留。
