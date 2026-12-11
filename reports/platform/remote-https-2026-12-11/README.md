# 公网 HTTPS、隔离及代理验证（2026-12-11）

入口：`https://manager.47-242-209-41.sslip.io:3000/#devices`。公网 IP 的 HTTP 3000 只跳转到这个固定 HTTPS 管理台。

## 实现

- 公共解析域名指向当前服务器；Caddy 按已存在设备的派生域名签发受信任证书，采用 HTTP-01 校验并自动续期，不忽略 TLS 错误。
- 443 的首次 ACME TLS-ALPN 校验从公网超时，未把失败部署当作成功；最终复用已开放的 3000 做 TLS，80 仅增加 ACME 路由，原 `/v/{token}` 仍 HTTP 200。
- PM2：wxa-gateway（公共 3000）→ wxa-https（TLS 8443）→ wxa-platform（仅 127.0.0.1:13000）。HTTP 明文不能运行或代理业务。
- 管理台、设备、H5 分别是不同来源。HTTPS 管理凭据为 __Host- 前缀 Secure/HttpOnly Cookie；禁止业务子域名共享管理权限。
- requireDeviceProxy=true。无代理、无效/空代理凭据均在业务启动前拒绝；失败无直连重试。
- 每条设备 HTTP/H5/WS 的上报检查还接收当前管理/设备/H5 主机名，编码、base64、压缩正文同样检查，防止新公网域名泄漏。

## 验证证据

`deployed.json` 是真实公网 HTTPS 浏览器测试，未设置 ignoreHTTPSErrors，也没有使用 insecure-origin 或 web-security 绕过开关：

- 管理页 HTTP 200，设备 isSecureContext=true。
- navigator.serviceWorker.controller 指向设备当前 lease 下的 sw.js，在业务执行前接管。
- 业务访问 parent.document 被浏览器拒绝，document.cookie 不含管理凭据。
- 四个原始游戏逻辑入口已执行，canvas 显示启动画面及隐私协议弹窗（见 game.png），未代替用户接受协议，不能据此判定可玩。
- 在设备中发起 httpbin IP 查询，经服务器的绑定代理返回出口地址；对比服务器 47.242.209.41。
- 独立 H5 子域名使用同一设备代理。部署复验发现 Caddy 的 X-Forwarded-Host 被误转发，触发隐私拦截 403；已剔除 Forwarded、X-Forwarded-*、X-Real-IP 并加入真实浏览器回归。修复前证据保留在 deployed-example-com.json；修复后 httpbin HTML 已成功显示（deployed.json、h5.png），出口为 39.144.181.159。此项验证 H5 传输，不代表该游戏含 H5 业务流程。
- 实测中也出现过代理 TLS 失败，502 被保留，未用直连掩盖。

7 个单元/接口测试文件共 86 项通过，涵盖远程来源配置、Host/secure cookie、证书许可、禁止无代理、空代理拒绝、HTTP/HTTPS/SOCKS5 故障不直连、资源/Range/重定向/WS、文件隔离、编码及压缩上报检查。另做平台完整 14 项浏览器回归，包含断代理后的普通请求、H5、设备隔离和存储恢复。最终结果记录见 regression.json。

TLS 配置来源：[Caddy tls 指令](https://caddyserver.com/docs/caddyfile/directives/tls)、[按需 TLS 许可](https://caddyserver.com/docs/automatic-https)。证书目录、备份、部署及回滚信息见 docs/pm2.md。公共 DNS 和 ACME 仍有外部可用性及签发额度限制；已有证书缓存与 PM2 保活不消除这些外部限制。
