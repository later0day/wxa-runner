---
description: 用 --devtools-login 借本机微信开发者工具的登录态访问微信后台：真实的 wx.login code 和手机号、服务市场 wx.serviceMarket、插件页面，以及新版开发者工具需要打开的安全设置。
---

# 借用开发者工具登录态

有些能力要以开发者身份访问微信后台，浏览器里做不到。启动时加上 `--devtools-login`，wxa-runner 借本机微信开发者工具的登录态（开发者 ticket）代为请求，拿到真实结果：

- `wx.login` 的 code 和手机号：不加时也会成功，但 code 是假的，真实后端不认（见 setup 的[默认返回](./setup.md#mock)）
- [服务市场](#服务市场) `wx.serviceMarket`：不加时调用失败
- [插件](#插件)页面：不加时不下载插件代码，打不开插件页面

```bash
wxa-runner dev ./dist/dev/mp-weixin --devtools-login
```

以前叫 `--real-login`（Playwright 的 `wxaServerOptions` 里是 `realLogin`），旧名暂时仍可用，启动时提示改用新名。

## 开启前的准备

1. 开发者工具里登录的微信账号，要是 `project.config.json` 里这个 appid 的开发者
2. 新版开发者工具（Electron 版，如 2.02.2609231）：在「设置 → 安全设置」里打开 **服务端口** 和 **允许获取工具登录票据**。
   建议也打开「自动化接口打开工具时默认信任项目」，否则开发者工具会弹窗问是否信任项目，点信任后才能继续。
   设置了「CLI 访问令牌」时，把它设成环境变量 `WECHAT_DEVTOOLS_CLI_TOKEN`。旧版开发者工具不需要这一步

<details class="details custom-block">
<summary>为什么新版要这些设置</summary>

新版不再把登录态明文存在磁盘上，要向正在运行的开发者工具要：启动时 wxa-runner 用开发者工具的命令行为项目开启自动化接口，
开发者工具没在运行时会启动它，项目窗口没开时会打开。旧版照旧读磁盘上保存的登录态。

</details>

- 登录态过期时，在开发者工具里重新登录即可，不用重启。也可以用环境变量 `WECHAT_DEV_TICKET` 直接指定 ticket
- 请求失败时调用返回失败并说明原因，不会退回模拟数据
- 开发者 ticket 很快过期，不适合 CI。CI 里请用 setup 的 [`mock`](./setup.md#mock) 和 [`network.routes`](./setup.md#network)

## 检查联调环境

```bash
wxa-runner doctor ./你的项目 --probe-login
# 只有 appid、尚未导入源码时也可以检查身份前提
wxa-runner doctor --appid wx336dcaf6a1ecf632 --baselib 3.18.2 --probe-login
```

诊断报告区分缺少票据、票据过期、微信拒绝 appid 权限和成功签发真实 code；不输出票据或 code。
缺少票据时不会发送认证请求。`authentication.state=available` 只说明本机找到票据，只有 `login.state=passed` 才说明微信实际签发了 code。
手机号、服务市场和插件的业务权限仍需各自实测。

手机端导出的 `wxapkg` / `pagesidx` 是应用的编译缓存，不能替代开发者工具的登录票据，也不能直接当作源码项目或查看器的 `.wxapack` 使用。
Linux 上可以通过服务器环境变量 `WECHAT_DEV_TICKET` 使用已有的有效票据；请在本机环境配置，避免把票据提交到仓库或发到聊天里。

## 服务市场

`wx.serviceMarket.invokeService` 也要借开发者工具的登录态：加了 `--devtools-login` 时，请求经开发服务器发给微信服务市场，拿到真实结果；没加时直接失败，提示加上它。

- 项目的 appid 要在服务市场开通了这项服务，否则 `invokeService` 失败，错误里带着微信返回的错误码（如 `9301010 consumption failure`）和 requestId
- 只转发服务市场的请求，基础库发出的其他 `operateWXData` 不会带上开发者的登录态发给微信
- 需要 3.7.1 及以上的基础库（用 `--baselib` 指定）。3.7.0 及以前的版本在浏览器里加载不了它所在的 SDK，调用时报 `Fatal: unexpected loadSdkSubPackage case`

## 插件

插件代码不在项目里，要用开发者的登录态向微信下载。加了 `--devtools-login` 时，开发服务器下载 `app.json` 里声明的插件，
用 `wx.navigateTo` 或 `navigator` 打开的 `plugin://别名/页面` 和真机一样显示，插件里的网络请求照常发出。

- 项目的 appid 要在小程序管理后台「设置 → 第三方设置 → 插件管理」里添加了插件，并经插件开发者通过，否则终端提示微信返回的原因
- 没加 `--devtools-login` 时不下载插件，终端提示加上它；跳转插件页面时报 `page "…" is not found`，小程序自己的页面照常可用
- 插件代码只放在内存里，同一个插件版本只下载一次，重启开发服务器后重新下载
- 支持主包及分包声明的插件页面；暂不支持插件的自定义组件（`usingComponents` 里的 `plugin://`）和业务代码里的 `requirePlugin`（[#56](https://github.com/open-wxa/wxa-runner/issues/56)）
- 测试 API 的 `navigateTo` 等路由方法不认 `plugin://` 地址，要从页面里点击或调用 `wx.navigateTo` 打开插件页面
