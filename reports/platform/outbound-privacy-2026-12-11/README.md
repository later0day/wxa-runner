# Mock 与出站诊断隐私验证（2026-12-11）

## 行为

- 默认原生报告 API（reportKeyValue、reportIDKey、reportRealtimeAction、reportPerformance、reportAnalytics、reportEvent、reportMonitor、reportUserBehaviorBranchAnalytics、reportSubmitForm、updatePerfData、noticePerformanceMetrics、systemLog、traceEvent）只进入各自 ApiRegistry 的本地记录，最多 100 条，每条数据最多 4096 字符。返回值表示本地接收，不代表微信服务器收到了数据。
- 小游戏插件 reportKeyValue 沿用各游戏实例的本地记录，最多 100 条，不向外发送。
- HTTP 代理、设备业务发送器、H5 转发和 WS 出站统一检查私有诊断。包含平台标识、mock 凭据标记、运行器脚本来源、localhost 预览地址、设备会话路径或文件系统路径的请求在发送前被拒绝。WS 检查握手元数据、出站帧和关闭原因；保留帧顺序。
- 原始异常仍保存在本地。拒绝消息不含平台名，也不伪造上游成功。保留正常业务内容、签名、Cookie、上传文件和 WS 帧的原始字节。
- 已校验归属的设备本地文件读取走内部文件路径，不当作外部业务请求；外部重定向不得切换到该内部路径。绑定代理故障后仍不直连。

## 已验证

[回归结果](regression.json)：11 个测试文件，140 项通过，0 失败，0 跳过。包括：

1. 普通、嵌套 JSON、表单、multipart、URL、头部、Unicode 转义、URL 编码、base64/base64url、UTF-16、跨检查块边界的私有诊断。
2. gzip/deflate 检查，声明了但无法解析的压缩内容拒绝发送；解压最大 8 MiB。
3. 真实可控 HTTP/HTTPS/SOCKS5 接收端确认测试私有内容未收到，同时正常业务请求、上传下载、图片、字体、重定向、Range、Cookie 能继续工作。
4. 真实浏览器 wx.request、H5 fetch/XHR/Beacon、图片查询和 multipart 上传的隐私拦截；接收端没有收到对应测试请求。
5. WS 文本、二进制、gzip 帧、握手和关闭原因；正常 WS 数据与原有设备代理回归。
6. 设备存储、文件、预览接管、心跳、崩溃恢复、重启和小游戏隔离回归。

[应用启动观察](catalog-startup.json)：39/39 完成，每个观察 5 秒；767 个 HTTP 发送候选，617 个完成 HTTP 响应（并不等于业务成功），记录了 3500 条保留的默认原生本地报告和 3 条小游戏插件本地报告，无浏览器崩溃。使用临时数据库和新建存储，未复制用户身份或 code 配置，未改用户设备。这是启动窗口观察，不代表所有页面或业务功能通过，亦不等同于对 767 条内容逐条进行独立抓包。

[部署复验](deployed-probe.json)：现有 systemd 服务已重启，管理页面 HTTP 200。原游戏 wx09a75a3a7bb79b59 v270 主包、插件和分包执行，画布持续绘制，errors / diagnostics / pageErrors 均为空；插件 3 条报告均为本地记录。通过真实 wx.request 提交含合成平台堆栈标记的测试请求，收到隐私策略拒绝，确认部署进程使用了新策略；真实接收端不发送验证由上述回归测试负责。

[实际画面](deployed-game.png)。复验结束后设备已正常停止。部署前备份在服务器 `/root/wxa/platform-data/backups/outbound-privacy-2026-12-11T12-53-56-902Z`，数据库与密钥权限为 0600。

## 边界

这是默认 mock/插件上报的本地处理及受控出站路径的防泄漏措施，不是浏览器环境不可识别的承诺。编码检查递归最多 4 层；未声明的自定义压缩、加密载荷和任意第三方自定义 mock 不能由关键词检查证明绝无平台信息。默认 mock 原生上报不依赖关键词判断，始终只在本地；原业务自己的正常遥测保留，已知私有诊断整体拒绝而不改写已签名数据。业务原有身份、原生能力或兼容问题没有因此改判通过。
