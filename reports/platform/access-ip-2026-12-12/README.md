# IP HTTPS 入口与公网超时排查（2026-12-12）

管理台已改为 https://47.242.209.41/ ，旧域名及 3000 根入口跳转到 IP；Caddy 获取了 Let's Encrypt 的 IP shortlived 证书并自动续期。没有跳过证书校验、取消隔离或允许业务直连。设备及 H5 仍使用各自独立的 HTTPS 子来源。

## 公网仍受阻

external-connectivity.json 包含独立香港探针证据：域名准确解析，3000/443/8443 TCP 建连超时；直接 IP 的 443 同样超时，无 DNS 阶段；80 可以建立 TCP。服务器防火墙 INPUT ACCEPT，443 网关正常监听，服务端受信任浏览器可以加载。因此当前还需要云安全组/ACL/上游访问控制排查，**不能标记客户端访问已修复**。

需要实例管理者放行公网入站 TCP 443。当前环境没有云 CLI/API 配置，不具备修改该规则的条件。

## 服务端验证

核心构建通过，三个测试文件 20 项通过，覆盖可信 HTTPS IP 管理来源、独立设备及 H5 来源、Host-only Secure Cookie、拒绝无代理、旧入口跳转与网关 TLS 失败不降级。真实浏览器证据见 deployed.json（仅证明服务器所在网络可以访问，不证明用户网络可访问）。

参考：[Let's Encrypt IP 证书](https://letsencrypt.org/2026/01/15/6day-and-ip-general-availability)、[Caddy ACME profile](https://caddyserver.com/docs/caddyfile/directives/tls)、[default_sni](https://caddyserver.com/docs/caddyfile/options#default-sni)。
