# 王者荣耀 242 / 同程旅行 965 内嵌插件修复

2026-12-10，wxa-runner 0.11，基础库 3.18.2。

## 原因与修复

四个插件的原始代码、plugin.json 和渲染资源均已随归档导入。旧完整性检查只查询 `wxa.compiled.json.plugins` 对应的独立 `__plugin_cache__`，遗漏了编译在主包或所属分包中的插件，因此将两个完整应用标记为 blocked。

新增所属包检查：解析真正的顶层 definePlugin 调用，核对 provider、index.js 模块与 module.exports，并要求插件清单和声明所属包的视图入口存在。注释、字符串、空工厂、错误 provider、错误所属目录、缺失或损坏的资源不能据此判为完整。运行时继续执行原始主包/分包注册代码，不重复注册，不生成占位插件，也不替换插件版本。

启动时执行一次版本化迁移，仅重检错误完全来自“缺少插件”的旧 blocked 记录。独立导入错误与历史业务报告、兼容性结论均保留。

| 应用 | 插件 | 原始代码所属包 | 浏览器实测导出 |
| --- | --- | --- | --- |
| 王者荣耀 242 | wx52ee71ed810744ed | 主包 app-service.js / app-wxss.js | ready、report、regist、send、help、initRequest、request |
| 同程旅行 965 | wx069ba97219f66d99 | page/AC | getRecordRecognitionManager、translate、textToSpeech |
| 同程旅行 965 | wx104a1a20c3f81ec2 | page/home/miniTransit | getData、setData |
| 同程旅行 965 | wx9db2c16d0633c2e7 | page/home/subPackages/wxinvoice | 空公开 API 对象；通过组件提供功能 |

## 验证与边界

- 23 项平台结构、迁移与服务测试通过；16 项现有插件集成/E2E 测试通过，共 39 项。
- 真实 Chrome 在独立测试数据目录加载生产包和设备指纹副本，使用已部署构建；两个首页均出现业务内容，浏览器 pageerror 为 0。
- 王者主包的 WGFE_MODAL 组件已实例化。依次进入同程的福利中心、客服活动、电子发票授权所属分包，原始逻辑入口随导航加载，四个插件均能 require 并取得真实导出。
- 创建设备 UI 的 39 个版本均可选择；这表示包结构允许创建，**不表示 39 个应用全部业务通过**。
- 客服活动页未提供 ActivityId，仍显示等待业务数据；电子发票授权没有 out_user_id 等真实参数，显示“缺少 out_user_id 参数”。未验证客服会话、真实开票授权和语音线上服务。
- 同程仍记录 getScreenRecordingState、getBackgroundFetchData 两个已有的未实现 API 警告。未改写此前业务失败和 OOM 记录。
- 部署前已备份数据库和旧构建。当前公共服务端口仍为 3000，HTTP 200；两条包记录由 blocked 变为 ready，原包 ID、设备 ID、指纹、设置与管理员记录保留。

截图：[王者荣耀首页](embedded-king-home.png)、[同程旅行首页](embedded-tongcheng-home.png)。

证据：[浏览器验证](embedded-plugins-check.json)、[部署迁移核对](embedded-plugins-migration.json)。

复跑（需本地平台数据与原始业务包，使用临时独立平台，不修改现有设备）：

```sh
node scripts/check-embedded-plugins.mjs
pnpm exec vitest run tests/platform/integrity.test.ts tests/platform/migration.test.ts tests/platform/server.test.ts tests/integration/plugins.test.ts tests/e2e/plugin.test.ts --maxWorkers 1 --minWorkers 1
```

可设置 WXA_PLATFORM_DATABASE、WXA_CHECK_CORE_DIR、WXA_CHROME 选择平台数据库、已构建 core 与浏览器。E2E 另按项目既有配置设置 WXA_RUNTIME_DIR、WXA_CHROME。输出写入 logs/platform/embedded-*。
