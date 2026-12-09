# 异常数据与页面注册的继续修复

本轮修复原 54 项中的 **4 项**，仍保留 **50 项未解决问题**，其中 3 项本次通过但历史上有间歇异常。运行配置已部署到正式服务 `http://localhost:3000/`；本次桌面转发地址为 `http://localhost:51125/`。

## 修复内容

- **美团 gnc：13/13 页面注册完整。** `createorder-hub` 通过 require 导入 `submitorder-hub`，真实 Page 首次注册到了别名路径，后续模块缓存让提供方自己的注册被跳过。现在导出并共享原始注册函数，两个入口分别在自己的 SDK 路由作用域调用它。没有构造替代 Page、清除模块缓存或修改登录流程。单用 requireOnce 仍会保留首次路由，因此未采用该实验。
- **淘宝拼团、拼团订单：2 个分包通过。** 原来的平台判断直接读取隐私初始化前的 `systemInfo.app`。现在优先使用已初始化的信息，否则调用同包真实 `sys.getDataSync()`，保留 SDK 返回的 `app` 和平台值，不补造 `wx`、`ios` 等常量。
- **淘宝主包：Baxia 页面注册恢复。** `getApp().baxiaMiniprogram` 尚未被 onLaunch 赋值时，原代码就读取了 params。真实 MTop SDK 实例已有这组处理函数，改为直接读取同一实例的 params。隐私状态仍为 FAIL，没有提前调用安全 SDK init，也没有写入隐私同意状态。首页仍观察为空白，不能称整应用业务已跑通。

配置限定美团版本 1599、淘宝版本 841，同时校验完整入口 SHA256 和唯一文本匹配。128 个历史来源入口 **128/128 哈希未变**；原业务包没有被覆盖。

## 本轮验证范围

- **264 个唯一加载单元，217 通过、47 失败。** 包含原 54 项、美团全 171 项、淘宝闪购全 57 项、王者荣耀全 4 项，重叠单元去重。其余 1248 个历史单元没有在本轮重跑，不将旧的 1512 项巡检写成本轮全量结果。
- 美团复测 **154/171**，淘宝闪购 **56/57**，王者荣耀 **4/4**。美团 expenses 首次启动超时，独立单并发重测通过；快团团主包首次超时后成功启动，但原常量错误仍失败。首次记录保留于 [超时复测](loading-repairs-4/timeout-rechecks.json)。
- 候选端与正式端分别 **12/12 代码加载通过，8/12 停留目标页**。gnc 两次导航及两个淘宝分包的直接冷开被业务重定向，严格结果仍为 false。[逐次记录](loading-repairs-4/cold-repeats.json)。
- 真实基础库回归 **5 个文件、33 项通过、0 跳过**。新增共享页面注册用例覆盖两个入口导航和分别冷开；原发布包、Glass Easel、哈希修补和 require 顺序用例同时通过。[测试输出](loading-repairs-4/regression.txt)。构建、lint、格式检查通过。
- 正式工作台实际点击切换王者荣耀、美团、淘宝闪购 **3/3**，核对 iframe appid、路径和当前页面。正式服务响应的 host.js、frame.js、game.js 哈希与部署目录一致。运行时实现沿用上一轮；本轮修改的是版本限定修补配置和回归用例。[部署与源码完整性证据](loading-repairs-4/validation.json)。

[264 项原始结果](loading-repairs-4/rechecked-units.json)、[原 54 项逐条对照](loading-repairs-4/previous-54-comparison.json)、[50 项未解决清单](loading-repairs-4/remaining-failures.json)。工作台中的完整应用报告已合入本轮观察，并标明重测路径；没有用局部结果覆盖完整历史。

## 数据错误的实际来源

- **当前王者荣耀页面**有真实内容、无捕获到的 pageerror。微信游戏登录接口返回 HTTP 400 / errcode 47001：`missing required fields: code`；后续数据接口返回 HTTP 401 / errcode 40001：`invalid credential`。code API 仍按既定安排待接入，没有用假 code 消除错误。
- **王者荣耀还有缺失插件代码**：声明的 `wgfe_plugin`，provider `wx52ee71ed810744ed`、版本 1.3.0；当前缓存 3/4。该应用备份 manifest 和 firstParty 缓存扫描均未找到这份插件。4/4 加载单元通过不代表这个插件的功能可用，仍需找回真实插件包。
- **当当安全中心**已经抓到真实 HTTP 200 响应中的 `errorCode: 96`、`请先登录`。页面同时出现 undefined 拒绝，结合上一轮原生 CDP 栈进入 minaLogin 链。不能用 HTTP 200 判业务数据成功。
- **绿泡泡短剧**调用的是 `wx.operateWXData` 的 `webapi_wxahotdrama` 内部管道，普通 HTTP 请求数为 0，界面仍显示“获取列表异常 / 重试”。目前没有该管道的 HTTP 网关映射；不能仅靠 URL 改写完成降级。
- **唯品会结算**本次被业务带到真实登录页；原 getAmount 拒绝没有稳定复现，继续保留为未解决的间歇问题。朴朴直播、苏宁 packageSuxiaotuan 同样本次通过但未宣称修复。

[脱敏的数据诊断](loading-repairs-4/data-diagnostics.json) 只保存接口路径、查询字段名、状态和错误码，没有保存 code、token 等值。完整业务、真实账号、支付和内部微信能力均不在本轮加载通过的含义内。

![正式服务当前王者荣耀页面](loading-repairs-4/king.png)

上一轮 1512 项全量巡检见 [历史报告](LOADING_REPAIRS_3.md)。
