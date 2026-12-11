# 小游戏 localStorage 只读错误修复

2026-12-11，基础库 3.18.2，寻道大千 `wx09a75a3a7bb79b59` / 270。

**用户提供的同一原包、同一行号异常已复现并修复。** 当前平台原设备复验：主入口与脚本分包执行，观察 8 秒绘制 2,351 次，无该只读异常、无未捕获异常、无页面跳转或崩溃。画面仍处于游戏加载场景；没有把绘制计数当作完成登录或玩法验证。

## 原因及处理

设备隔离存储通过 `Object.defineProperty` 安装时未设置 `writable`，默认变成 false。寻道大千 Cocos 适配器在严格模式下将自己的 wx 存储包装器复制到 `GameGlobal`，在 `app:///game.js:8149:31` 中断，入口未执行、绘制为 0。

仅补充 writable 后，原包继续暴露浏览器与小游戏全局对象混用的问题：适配器写入 `document`、`location`、`window` 等字段时，触发只读错误或把宿主导航到非业务地址。最终修改包括：

- 设备 DOM 存储槽允许适配器赋值。wx 原生存储继续使用启动时捕获的设备存储，保持持久化。
- 小游戏使用独立的 GameGlobal 兼容对象。适配器可替换 document、location、navigator、存储及事件方法，原浏览器 DOM 和导航保持可用。
- 业务入口、插件和分包在相同 GameGlobal 上下文执行；window 等绑定允许适配器重赋值。脚本级 var 仍共享给后续分包，官方 WAGame、模块缓存和插件 customEnv 保留。
- console.error / 原生日志作为诊断保留并显示“小游戏运行日志”，不会单凭日志调用将已运行入口误标为失败。脚本抛错、未处理拒绝和 SDK onError 仍记录为真实失败，错误详情和虚拟源码地址保留。

原业务包、网络身份、代理绑定和请求签名均未修改。

## 原包及原设备证据

| 检查 | 修复前原包隔离复现 | 修复后原包隔离复验 | 当前平台原设备 |
| --- | --- | --- | --- |
| 入口执行 | false | true | true |
| 绘制次数 | 0 | 2,334 | 2,351 |
| localStorage 只读失败 | 同截图堆栈 | 无 | 无 |
| 执行错误 / 浏览器崩溃 | 只读异常 / 0 | 0 / 0 | 0 / 0 |
| 已执行包 | 主入口中断 | 插件、game.js、脚本分包 | 插件、game.js、脚本分包 |

- [修复前证据](before.json) / [截图](before.png)
- [修复后隔离证据](isolated.json) / [截图](isolated.png)
- [部署后原设备证据](deployed.json) / [截图](deployed.png)

仍保留插件诊断 `[minigamefe KeyValueReporter]: 未传入上报函数。`，不是已经补齐微信原生上报能力。`showShareTimelineMenu`、`listenDownloadTaskStateChange` 仍被记为缺少 API；该游戏的登录、资源下载全部完成、进入具体玩法均未通过本次检查。

## 回归与其余游戏

[26 项相关浏览器回归全部通过](regression-tests.json)：小游戏 12 项、设备游戏存储 3 项、平台浏览器回归 11 项。包括真实绘制、指针、分包与插件、WASM、上传下载、code API、异常包真实失败及地址隐私；新增覆盖严格模式接管 DOM 全局、跨包 var、两台同 appid 设备的适配器存储读写和清理隔离、关闭重开、服务重启及新浏览器上下文恢复。

另外复验库中 4 个原始小游戏，结果为 **2 个启动绘制检查通过、2 个未通过**，完整结果见 [game-catalog.json](game-catalog.json)。每个观察 8 秒；全部都未再出现该存储赋值错误，不代表其他兼容性问题全部解决。

| 游戏 | 入口 | 绘制次数 | 结果及限制 |
| --- | --- | --- | --- |
| 寻道大千 270 | 执行 | 2,376 | 启动画面出现；保留插件上报配置诊断 |
| 羊了个羊 519 | 执行 | 928 | 启动画面出现；未验证玩法 |
| 王者荣耀小游戏 51 | 执行 | 0 | 未通过：观察期无绘制；记录缺少的 API |
| 欢乐斗地主 479 | 执行 | 3,114 | 未通过：sharedCanvas 未定义触发 width 错误，另有读取 uh 的错误 |

core 构建和类型声明、修改文件 oxlint、`git diff --check` 均通过。历史 diff 报告结构仍为 541 / 184 / 46 / 72，未重新判定既有未通过项。

## 部署和复验

更新同一服务提供的浏览器运行时代码，**没有重启服务器或更换公共端口**。当前平台真实小游戏设备复验后已保存并停止预览，重新打开即可加载更新。管理首页 HTTP 200，5 台现有设备的 appid、包绑定、代理、指纹、wxid 和传输配置与备份一致。[部署核验](deployment.json)

SQLite 和密钥的备份位于服务器私有目录 `/root/wxa/platform-data/backups/game-storage-2026-12-11/`，未提交到仓库。

```sh
# 当前原游戏包，独立临时设备和数据；默认复用现有设备的指纹和代理选择
WXA_GAME_DEVICE_APPID=wx09a75a3a7bb79b59 node scripts/check-game-device-storage.mjs
# 当前平台原设备，要求设备停止；不接管正在运行的预览
WXA_GAME_DEVICE_DEPLOYED=1 WXA_GAME_DEVICE_APPID=wx09a75a3a7bb79b59 node scripts/check-game-device-storage.mjs
# 不指定 appid 时复验所有已导入小游戏；有未通过项则退出 2
node scripts/check-game-device-storage.mjs
```
