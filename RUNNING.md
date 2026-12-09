# 本地运行记录

2026-12-09 当前预览已切换为用户提供的同程旅行 `wx336dcaf6a1ecf632`（发布版本 965），运行于 runner 0.11.0 + 微信基础库 3.18.2。发布包导入、重启和实际页面验证见 [COMPILED_APP_RUNNING.md](COMPILED_APP_RUNNING.md)。启动不需要开发者票据；用户指定的 `wxid + appid → code` 接口留待后续接入。

当前小程序由独立后台用户服务托管，重启：`systemctl --user restart wxa-miniapp-preview.service`。固定服务入口 `http://localhost:3000/`，模拟器 `/`，检查器 `/__wxa-inspector__/`；运行日志：`journalctl --user -u wxa-miniapp-preview.service`。桌面临时转发端口会变化，不应作为固定入口保存。前台调试时先停止后台服务，再执行 `pnpm dev:miniapp`。下方 `dev:showcase` 命令用于原来的示例项目。

## 重新启动

```bash
cd /root/wxa/wxa-runner
pnpm install --frozen-lockfile
pnpm setup:baselibs
pnpm build
pnpm dev:showcase
```

访问 http://localhost:3000 。远程机器请使用服务器地址并转发 3000 端口。
当前运行日志：`logs/showcase.log`。终端 Ctrl+C 停止服务。
重启环境后需要重新启动服务。

## 环境

- Node.js 22.23.2，pnpm 10.34.9。
- 原环境 pnpm 指向不存在的 Corepack 缓存，已通过 `npm install -g pnpm@10 --force` 修复。
- 内置微信基础库 3.7.0；编译器由 miniprogram-compiler 提供，无需安装微信开发者工具。
- showcase 编译得到 18 个页面、2 个组件。

## 验证

- `pnpm build` 通过。
- `pnpm lint` 通过。
- app-info 接口返回 HTTP 200。
- 基础库补齐后的完整 Vitest：1092 通过、0 跳过、0 失败；此前 84 项跳过已解决，详见 [SDK_E2E_VERIFICATION.md](SDK_E2E_VERIFICATION.md)。发布包适配后新增的验证见 [COMPILED_APP_RUNNING.md](COMPILED_APP_RUNNING.md)。
- Playwright fixture：35 项符合预期（含 3 项预期失败），0 意外失败。
- 文档 13 章节的场景、33 项新增 E2E、真实 uni-app 准备和待实测项目见 [DOCS_E2E_VERIFICATION.md](DOCS_E2E_VERIFICATION.md)。

```bash
export WXA_CHROME=/root/.cache/ms-playwright/chromium-1248/chrome-linux64/chrome
pnpm test:docs:prepare
pnpm test
pnpm test:playwright
```

## 项目结构与运行链路

- extractor：定位微信开发者工具、提取或选择内置基础库。
- compiler：定位并调用官方 wcc/wcsc，编译 WXML 和 WXSS。
- core：读取小程序配置、构建模板和样式，提供 Express 开发服务器、热更新与浏览器运行时。宿主负责页面栈和原生 API，逻辑层和渲染层通过 iframe 运行官方基础库。
- cli：开发服务器、基础库管理及查看器命令入口。
- playwright：小程序自动化测试 fixture。
- viewer：打包 wxapack、预览及导出静态查看器。
- examples：showcase、hello-world、自定义 tabBar、分包和 Worker 示例。
- docs、PROJECT_DESIGN.md、CONTRIBUTING.md：用户文档、详细设计和开发流程。

源码示例默认登录为 mock；手机发布包未配置 code 时明确返回登录失败，避免把假 code 发给真实业务后台。当前同程启动命令还加载专用 setup，切断未登录导致的日志反馈循环，详情和 30 秒停留检查见 [COMPILED_APP_RUNNING.md](COMPILED_APP_RUNNING.md)。开发者工具登录通道见 docs/devtools-login.md；后续按用户指定的独立 API 接入 code。
这份记录保存本次可重现的环境和操作；此前未提交到仓库的历史记录不包含在 clone 中。

## 元素检查器与网络流量面板

启动时加 `--extension @open-wxa/wxa-inspector`，访问 `/__wxa-inspector__/`。
开发模式下模拟器左下角有「网络流量」按钮，根路径和检查器内均可使用。
记录最近 500 条 wx.request（含 Mock），支持 URL/方法过滤、清空、请求和响应详情。
响应文本最多展示 256 KiB；刷新后记录清空。当前不包含 uploadFile、downloadFile、WebSocket。
源码位于 core 的 runtime/host/ui/TrafficPanel.ts，流量事件由 api/network.ts 发出。

## 恢复历史删除文件的本地分支

当前分支：`fix/restore-deleted-v0.11`，基于 v0.11.0（a386c47）。
历史中已不存在的 22 个文件均按删除前的最后内容还原到原路径，来源见 RESTORED_FILES.json。
新版登录模块、app.less 等 0.11.0 实现保留；恢复的 app.wxss 在开启 less 插件时由 app.less 覆盖，这是现有编译规则。
旧登录 E2E 用例通过 runner 的 realLogin 参数兼容转发运行。

检查器安装包已纳入 vendor/，package.json 使用相对文件依赖；从此分支复制或克隆后可重现安装。

```bash
pnpm install --frozen-lockfile
pnpm build
pnpm dev:showcase
```

模拟器：`http://localhost:3000/`；元素检查器：`http://localhost:3000/__wxa-inspector__/`。
两者都可从左下角展开网络流量面板。
恢复的旧 tabbar 示例可用 `node packages/cli/bin/wxa-runner.js dev examples/tabbar --port 3001` 单独启动。
