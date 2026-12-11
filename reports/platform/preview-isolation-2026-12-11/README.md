# 设备预览与管理台的浏览器隔离

日期：2026-12-11。基于 wxa-runner 0.11、基础库 3.18.2。

## 根因与修复

原平台只按 URL 路径和存储键区分设备，设备预览、其他设备与管理台仍然同源。`allow-scripts allow-same-origin` iframe、小游戏 `GameGlobal` Proxy 都不能建立跨设备安全边界。游戏适配器替换 DOM 全局字段是兼容问题；同源业务可以访问父页面则是独立的隔离缺口。

设备模式现统一从 `PlatformServer.startDevice` 分配独立浏览器源：

```
管理台：http://localhost:<公共端口>/
设备 A：http://wxa-<设备ID与浏览器代次的哈希>.localhost:<相同公共端口>/__devices__/<id>/session/<lease>/
设备 B：http://wxa-<另一哈希>.localhost:<相同公共端口>/__devices__/<id>/session/<lease>/
```

- 浏览器同源策略隔离管理台和其他设备的 Window、DOM、原生 Storage、IndexedDB、CacheStorage、BroadcastChannel 与 Worker。`Origin-Agent-Cluster: ?1` 禁止通过 `document.domain` 合并上下文。
- 同一设备内部的官方 SDK 逻辑层、渲染层和子上下文保留同源同步调用；它们属于同一 runner，不作为不同设备。
- 设备域只接受该设备当前 lease 的请求，管理 API、其他设备路径和错误的域/会话组合返回 403；设备域不需要也不会获得管理员 Cookie。
- 管理台与预览用准确的源、父窗口、可信事件与 MessageChannel 核对控制请求。只开放停止和页面导航，不开放执行任意代码。伪造来源的 `postMessage`、脚本构造的 `MessageEvent`、未知命令均拒绝。
- 所有平台私有 Catalog/Dev/Game 服务增加仅服务端持有的随机凭据；猜到内部端口也不能直接访问。管理 Cookie 和 Authorization 不转发给私有 runner，凭据不进入 app-info、页面或设备配置。
- HTTP 转发逐次检查目标和重定向，业务 WS 的票据也检查目标，禁止经平台出口访问管理台、其他设备和私有 Catalog 端口。原有业务 SOCKS5/HTTP/HTTPS 代理保持可用。
- 管理台 CSP 限制预览来源；设备 CSP 限制子框架、祖先页面、表单与对象嵌入。平台模式旧 `/legacy`、`/__apps__/` 不再同源执行业务，返回 410 并指向设备模式；独立 catalog CLI 回归保持可用。
- 浏览器访问旧的设备相对地址会重定向到设备独立源。已认证的本地维护 HTTP 调用保留兼容性。`start` API 保留相对 `url`，新增 `isolatedUrl`；Web UI 使用后者。

## 生命周期与数据

已有设备迁移时补充稳定的 `browserEpoch`，配置、包版本、指纹、账号、代理和已保存的 wx/SDK 存储、Cookie、文件保留。正常停止等待保存确认；页面关闭使用控制端与 lease 匹配的管理员释放接口，旧标签页不能停止接管后的新预览。异常断线继续由心跳超时回收。

停止、重开和服务重启保持浏览器代次；清空设备数据、恢复设备备份、恢复平台备份会切换代次，阻止旧浏览器原生缓存和数据库混入恢复后的设备。原生 IndexedDB/CacheStorage 按源隔离，但没有新增把这些原生数据库序列化进服务端备份的功能。跨新浏览器恢复使用现有服务端已确认的 wx/SDK 存储、Cookie 和文件。

## 回归证据

`regression.json` 汇总 12 个文件的 **111 个唯一用例，全部通过、无跳过**，采用各文件最近一次执行结果。初次大回归中 catalog 的一个旧断言仍期待 `service-bootstrap.js`；更新为正确的虚拟名 `app:///app-service.js`，同时断言不泄露管理源地址，已复验。此后还补测拒绝脚本构造的 MessageEvent。

新增 `tests/e2e/previewIsolation.test.ts` 的 9 项使用真实 Chromium 和官方基础库，直接调用浏览器原生 API，主动绕过 wx/小游戏兼容封装：

1. 管理台、两个同 appid 设备、小游戏分别处于不同源；逃逸到真实 Window 仍不能访问管理台 DOM；游戏 document/location 替换保留在游戏全局；禁止 document.domain 放宽。
2. 原生 localStorage/sessionStorage、IndexedDB、缓存、Cookie、BroadcastChannel 和专用 Worker 分离。Chromium 对跨站 iframe 的原生 Cookie 可能直接拒绝；测试同时确认拒绝或仅限自身，不能污染管理台 Cookie。
3. 管理 API、其他设备路径、错误域/会话、HTTP 转发绕行均拒绝。
4. 私有 Catalog/Dev/Game 端口与私有 WS 不接受管理员 Cookie 或伪造后台凭据；浏览器 app-info 不包含后台凭据。
5. 错误消息来源、脚本构造事件与未知命令拒绝；合法跨源页面导航和停止保存成功。
6. 重开保留设备源与确认数据；清空/恢复更换源，旧会话不可用。
7. 接管后旧控制端不能释放新会话。
8. 使用不同公共转发端口实际打开 UI，独立预览、心跳和停止保存成功。
9. 不支持的远程入口明确失败；旧管理源 HTML 入口重定向到设备源。

其余既有回归覆盖完整六板块 UI、同 appid 的 wx/SDK/文件/账号/Cookie/Worker 隔离、渲染器崩溃与服务重启恢复、同步脚本阻塞与 HTTP 连接占满时的心跳、HTTP/HTTPS/SOCKS5、重定向、图片/CSS/字体/上传/Range、业务 WS/WSS 与插件/分包/游戏 WASM。

`live/results.json` 和 `live/*.png` 由 `scripts/check-preview-isolation.mjs` 在更新后的 3000 服务上检查已有五台对应设备，逐项记录隔离、网络接管、观察时间、运行状态和正常停止；它不把业务登录、商品数据、游戏加载画面或真实风控响应判定为已通过。

## 支持范围

当前开放 localhost/回环管理入口生成的 `.localhost` 设备域，同一公共端口必须原样转发这些 Host 以及 WebSocket。不同公共端口的转发已通过真实浏览器回归。未配置独立预览站点的远程管理域直接拒绝启动，禁止同源降级。

这里验证的是浏览器源隔离与平台请求权限。多个设备仍使用同一浏览器程序，平台后端也仍是同一 Node 进程；没有实现独立浏览器进程、容器或虚拟机。不能将这些测试解释为抵御浏览器漏洞、主机入侵、恶意业务绕过自身 SW 后的所有公网出站行为，或保证 OOM 永不影响整个浏览器。独立开发 CLI 不启用平台管理权限与后台凭据，也不属于平台设备模式的安全承诺。

参考：[HTML iframe 沙箱规范](https://html.spec.whatwg.org/multipage/iframe-embed-object.html)、[HTML 浏览器源隔离规范](https://html.spec.whatwg.org/multipage/browsers.html)、[Origin-Agent-Cluster](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Origin-Agent-Cluster)。

## 已部署原设备复验结果

| 业务 | 版本 | 观察到运行器状态 | 独立源 / 管理台 DOM 拦截 / 管理 API 403 / 正常停止 | 页面导航请求携带管理员 Cookie |
|---|---|---|---|---|
| 寻道大千（设备 342424） | 270 | 入口执行、有绘制；仍为游戏加载画面 | 通过 | 否 |
| 京东 | 900 | 运行器创建 | 通过 | 否 |
| 拼多多 | 1878 | 运行器创建 | 通过 | 否 |
| 美团 | 1599 | 运行器创建 | 通过 | 否 |
| 小象超市 | 704 | 运行器创建 | 通过 | 否 |

Cookie 证据使用实际已完成的设备页面导航请求头，只记录是否出现 `wxa_admin` 的布尔值，不保存 Cookie 内容。浏览器 Cookie API 按 URL 列举返回记录不能直接证明该 Cookie 已实际发送，因此未将其作为发送证据。

部署前已完成 SQLite 一致性备份及密钥备份，备份仅保留在服务器私有数据目录。更新后健康检查 HTTP 200，原有 5 台设备的固定配置、39 个应用包、10 条代理核对无变更；五台复验结束后均停止。设备指纹、账号、代理、绑定包及文件会话没有被测试脚本重建或替换。见 `deployment.json`。
