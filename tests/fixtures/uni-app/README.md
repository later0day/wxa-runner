# 文档 E2E 的真实 uni-app 项目

这是 Vue 3 / Pinia 源码项目，由锁定版本的 DCloud 编译器输出真正的 mp-weixin 产物。测试不使用手写的 Component 代替框架产物。

在仓库根目录执行：

```bash
pnpm install --frozen-lockfile
pnpm build
pnpm test:docs:prepare
pnpm test:docs:e2e
pnpm test:playwright
```

需要 Node.js 22.12 或更高版本和 Chrome；Chrome 在其他位置时设置 WXA_CHROME。准备脚本用本目录 package-lock.json 执行 npm ci，再构建生产产物，不依赖 HBuilderX 或微信开发者工具。

- `uniAppDocs.test.ts` 在独立临时副本里重新构建源码，验证 UI、setup、下单请求、详情 query、Pinia 和返回状态；随后开启历史 Vite 插件，修改 Vue 模板和函数验证热更新。
- `tests/playwright/uni-app.spec.ts` 按用户文档的 miniProgram fixture 接法运行生产产物，断言页面和 Node 端请求体。
- 本目录的统计上报已关闭，订单请求由 setup 或用例拦截。
- 不覆盖真实微信登录、手机号、服务市场、插件下载或其他平台构建。
