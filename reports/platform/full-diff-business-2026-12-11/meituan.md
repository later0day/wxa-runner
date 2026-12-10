# meituan：逐行验证

设备 `4f787f6a-0d88-4a78-98eb-6531c20cf1c5`，appid `wxde8ac0a21135c07d`，包版本 `1599`。

源报告中的新旧差异结论与本轮运行验证分列；未完成的条件明确保留。

## 真实变更（智能点餐域） /  / meituan-table-1

| ID | 报告项目 | 本轮结论 | 依据与限制 |
|---|---|---|---|
| meituan-T01-R001 | _-488968021 / intelligent-order-home / app-service.js / appservice.app.js / page-frame.js / Altered / memberRegisterStore 新人礼模型重构：newUserGift（单礼对象）→ newUserGiftList+giftCards（多礼卡片数组）+hasNewUserGift；register() 注册流程新增位置预取调用（prefetch lat/lng）；促销标签 buildPromotionTagViewModel 族重排，样式判断新增 12===e.style 分支 【观察】 | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |
| meituan-T01-R002 | _-488968021 / intelligent-order-home / order-home-shared/modules/head/head.appservice.js + webview.js / Altered / 点菜页头部券标签显示条件放宽：couponType===2 → couponType===2\|\|couponType===3（coupon-tag-item 样式覆盖到 type 3） 【观察】 | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |
| meituan-T01-R003 | _-570043053 / intelligent-order-ext / app-service.js / appservice.app.js / Altered / 新增模块 utils/new-user-gift.js（buildNewUserGiftCards/getGiftThresholdText/scopeText 文案：部分团购适用/全部团购适用）；PikeMessageType 常量顺序调整；错误码枚举不变（100000-100005） 【观察】 | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |
| meituan-T01-R004 | _-570043053 / intelligent-order-ext / member-register-modal（.appservice/.webview/.fpcssb） / Altered / 会员注册弹窗重构：支持多新人礼卡片+可滚动礼品列表（giftListScrollable/giftScrollTop/giftScrollAtTop）；新增 _rebuildGiftBranches；弹窗滚动回到顶部逻辑；样式二进制 fpcssb 同步变更 【观察】 | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |
| meituan-T01-R005 | _-570043053 / intelligent-order-ext / dish-coupon-list.appservice.js + webview.js / Altered / 券列表新增平台券 platformCoupon分支：thresholdText（平台券直接取 couponThresholdText）、scopeText（平台券且非部分适用时置空）；新增 onCashCouponCardPress；交互 bindtap→catchtap（阻止冒泡） 【观察】 | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |
| meituan-T01-R006 | _-570043053 / intelligent-order-ext / group-buy-list.appservice.js / Altered / shelfStore 新增 shelfRebuildVersion 字段；observer 由 "loading" 扩展为 "loading, shelfRebuildVersion"（货架重建版本驱动列表重绘） 【观察】 | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |
| meituan-T01-R007 | _-570043053 / intelligent-order-ext / meal-set-selector.appservice.js / Altered / 套餐选择器重构：抽出 resetDishSelection()（清 selections/count/skuId/specDesc/attrGroupParams），clearDishSelection 与单选互斥逻辑统一改调它（等价重构，行为不变） 【观察】【推断】行为等价 | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |

## 指纹/风控面 /  / meituan-table-2

| ID | 报告项目 | 本轮结论 | 依据与限制 |
|---|---|---|---|
| meituan-T02-R001 | jsguard 自研指纹 / getFingerPrint() / 主包 app-service.js（4 处） / 2428 处 jsguard 引用 / 两版一致 【观察】 | 局部验证 | 原 jsguard 模块 部分函数有执行，真实请求 fingerPrintData 非空；没有逐字段解密私有 payload 或证明服务端接受。 |
| meituan-T02-R002 | DFP 设备指纹 / jsdfpVersion="2.5.0" / 主包 app-service.js / 34 处 jsdfp；dfp_finger_length/getFingerSensor/hasSystemProxy(×9) 均在 / 版本号与代码两版一致 【观察】 | 局部验证 | DFP/jsguard 原模块有执行且指纹请求非空；模板字段/代理标志与 API 返回已核对，传感器真实输入缺失，不能判完整 DFP 真机通过。 |
| meituan-T02-R003 | 微信官方风控指纹 / wx.getRiskControlFingerprint / 主包 app-service.js（success/fail 回调上报） / 142 处引用 / 两版一致 【观察】 | 阻塞 | SDK getRiskControlFingerprint 明确 not supported in browser runtime；没有微信签发的原生风控 fingerprint，不能随机生成替代。 |
| meituan-T02-R004 | yoda 滑块/验证 / @mtfe/yoda-static-weapp + components/anti-req-component + index/pages/antiReq / 主包 + 分包 _711864606（yoda_modules） / 11107 处 yoda 引用 / 两版一致；yoda_modules 分包仅编译噪声 【观察】 | 未触发 | 打开原 antiReq 页、yoda 原模块部分执行；没有后端下发真实滑块任务/挑战票据，未验证挑战完成。 |
| meituan-T02-R005 | 行为采集 / touchmove/陀螺仪/罗盘/加速度/DeviceMotion / 主包 / touchmove 14 / gyroscope 22 / compass 12 / accelerometer 22 / deviceMotion 22 / 两版一致 【观察】 | 阻塞 | 触控导航已执行；原 wx 调用栈观察到 startGyroscope/startCompass/startDeviceMotionListening，但缺真实样本，启动失败，不能冒充采集成功。 |
| meituan-T02-R006 | 设备信息 / getSystemInfo/getDeviceInfo/getAppBaseInfo/getWindowInfo/getRendererUserAgent / 全树 / getSystemInfo 6850 / getDeviceInfo 546 / getWindowInfo 326 / getAppBaseInfo 76 / getRendererUserAgent 120 / 两版一致 【观察】 | 分项结果 | getSystemInfo: success；原业务 public 调用样本 3 / getDeviceInfo: returned；原业务 public 调用样本 3 / getAppBaseInfo: returned；原业务 public 调用样本 0 / getWindowInfo: returned；原业务 public 调用样本 3 / getRendererUserAgent: success；原业务 public 调用样本 0。定位为代理城市近似，LAN/录屏为标记模拟；事件注册不等于真实事件。详见 wx-api-checks.json。 |
| meituan-T02-R007 | 电量/网络 / getBatteryInfo/getNetworkType/getConnectedWifi/getLocalIPAddress / 全树 / 54 / 1156 / 100 / 36 / 两版一致 【观察】 | 分项结果 | getBatteryInfo: success；原业务 public 调用样本 0 / getNetworkType: success；原业务 public 调用样本 3 / getConnectedWifi: fail (getConnectedWifi:fail Wi-Fi not initialized; call startWifi first)；原业务 public 调用样本 3 / getLocalIPAddress: success；原业务 public 调用样本 0。定位为代理城市近似，LAN/录屏为标记模拟；事件注册不等于真实事件。详见 wx-api-checks.json。 |
| meituan-T02-R008 | 截屏/录屏监听 / onUserCaptureScreen/onScreenRecordingStateChanged / 全树 / 152 / 2 / 两版一致 【观察】 | 分项结果 | onUserCaptureScreen: registered-only；原业务 public 调用样本 0 / onScreenRecordingStateChanged: registered-only；原业务 public 调用样本 0。定位为代理城市近似，LAN/录屏为标记模拟；事件注册不等于真实事件。详见 wx-api-checks.json。 |
| meituan-T02-R009 | 剪贴板 / clipboard/setClipboardData / 全树 / 460 / 236 / 两版一致 【观察】 | 分项结果 | setClipboardData: success；原业务 public 调用样本 3。定位为代理城市近似，LAN/录屏为标记模拟；事件注册不等于真实事件。详见 wx-api-checks.json。 |
| meituan-T02-R010 | 生物认证 / Soter / 全树 / 30 / 两版一致 【观察】 | 阻塞 | checkIsSupportSoterAuthentication 的真实业务调用已观察；enrolled/start 无微信硬件认证服务及签名结果，不把空支持列表当生物识别成功。 |
| meituan-T02-R011 | 验证码 / captcha / 全树 / 212 / 两版一致 【观察】 | 未触发 | 没有有效手机号/验证码服务上下文，未发送短信或执行真实验证码流程。 |

## 登录/金融 openIdToken 面 /  / meituan-table-3

| ID | 报告项目 | 本轮结论 | 依据与限制 |
|---|---|---|---|
| meituan-T03-R001 | 静默登录 / weappsilentlogin / 46 处 / 两版一致 【观察】 / 主包+分包各登录入口 | 阻塞 | 游客态访问登录/我的/金融入口；没有统一 code API 的有效 wxid/code，会话无效，出现 openId 读取异常。 |
| meituan-T03-R002 | 风控检查 / riskcheck / 46 处 / 两版一致 【观察】 / 登录态校验链路 | 未触发 | 缺少有效身份及真实 riskcheck 服务响应，不伪造风险校验通过。 |
| meituan-T03-R003 | 请求签名 / mtgsig / 10 处 / 两版一致 【观察】 / 美团请求签名 | 局部验证 | 深层原请求含 多处非空 mtgsig；只证明原签名链产生字段，不等于服务器验签已通过。 |
| meituan-T03-R004 | 金融 openIdToken 认证头 / x-auth-token / 86 处 / 两版一致 【观察】 / finance / finance-ext / finance-member 三包（1598 上线的金融三包认证层） | 阻塞 | 会员注册入口重定向 account-entry；balance/recharge 原页可加载但出现 openId 异常，没有真实 openIdToken，不能核验 x-auth-token 的有效认证消费。 |
| meituan-T03-R005 | openIdToken 失效码 / 40101 / 26 处 / 两版一致 【观察】 / 主包 app-service.js + finance* 包 | 未触发 | 没有可到期的真实 openIdToken 和后端 40101 业务响应；不凭常量存在宣称失效处理已验证。 |
| meituan-T03-R006 | openIdToken 字段 / openIdToken / 162 处 / 两版一致 【观察】 / finance-member 注册/充值页、finance-ext 结果页、finance 支付页 | 阻塞 | 没有真实登录与金融授权票据，不能生成或填入可用 openIdToken。 |
| meituan-T03-R007 | 底导第二 tab「袋鼠饱饱」 / tabBar / kangaroo-chat 分包 / — / tabBar 配置逐字节一致；kangaroo-chat 分包仅编译噪声 【观察】 / 1598 上线的 AI 对话 tab 未动 | 未触发 | 已导航 kangaroo-chat 原页面，实际转入 account-entry；没有对话身份上下文；tab 配置一致是静态参照，不是对话 E2E 通过。 |

## 接口面 /  / meituan-table-4

| ID | 报告项目 | 本轮结论 | 依据与限制 |
|---|---|---|---|
| meituan-T04-R001 | 主包 / 126 / 126 / 0 / 0 / 0 | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |
| meituan-T04-R002 | 全部分包 / 4226 / 4226 / 0 / 0 / 0 | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |

## 噪声分类与覆盖范围 / 四类编译器噪声（162 个分包的全部差异可归入） / meituan-table-5

| ID | 报告项目 | 本轮结论 | 依据与限制 |
|---|---|---|---|
| meituan-T05-R001 | 编译器版本戳 / v0.5vv_20211229_syb_scopedata → v0.5vv_20261130 / 164 个 hash 变化分包的 app-service/page-frame/webview 框架文件 / 归一化后逐字节一致 | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |
| meituan-T05-R002 | WXML 运行时函数重编号 / $gwx25→$gwx27、$gwx35_XC_→$gwx37_XC_、gz$gwx11_→gz$gwx13_ / 全部重编译分包的模板函数 / 归一化后一致 | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |
| meituan-T05-R003 | 编译产物 key 重排 / {"zIndex":..,"boardMarginTop":..} 等对象 key 顺序变化 / webview/appservice 编译模板 / token 多重集相等 | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |
| meituan-T05-R004 | 字符串转义变化 / '+'→\x27+\x27、&&→\x26\x26 / page-frame.js 等 / 归一化后一致 | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |

## 噪声分类与覆盖范围 / 覆盖范围声明 / meituan-table-6

| ID | 报告项目 | 本轮结论 | 依据与限制 |
|---|---|---|---|
| meituan-T06-R001 | 主包 _172675010（8.3MB，266 文件） / ✅ 全文件 hash + 归一化 diff + REA AST 指纹（4 个顶层 JS：app-service/appservice.app/common.app/webview.app） / 21 个文件 hash 变化，全部判为编译噪声；AST 293/294 一致 | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |
| meituan-T06-R002 | 171 个美团分包 / ✅ 同前缀配对 + hash + 变更包全量解包逐文件归一化 diff / 7 完全一致 / 162 纯噪声 / 2 真实变更 | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |
| meituan-T06-R003 | 真实变更 2 分包 / ✅ word 级 diff 逐文件人工核对 / intelligent-order-home(5 文件) / intelligent-order-ext(10 文件) | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |
| meituan-T06-R004 | 合包内其他 appid 包 / ⚠️ 未纳入 / 版本戳 6 / 56 / 7.zstd / 887.zstd 共 19 个文件，非美团主端 | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |
| meituan-T06-R005 | wxml/wxss 源文件 / ⚠️ 间接覆盖 / 包内为编译产物（.html/appservice.js/webview.js/fpcssb），通过编译产物 diff 覆盖 | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |
| meituan-T06-R006 | REA 分包级 AST / ⚠️ 未逐包执行 / 2 个真实变更包已用 word 级 diff 人工确认；其余 162 包归一化后逐字节/多重集相等，AST 必然等价 | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |

## 噪声分类与覆盖范围 / Limitations（本分析不证明什么） / meituan-table-7

| ID | 报告项目 | 本轮结论 | 依据与限制 |
|---|---|---|---|
| meituan-T07-R001 | 1 / 静态分析看不到灰度开关、服务端下发配置与运行时行为差异 | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |
| meituan-T07-R002 | 2 / 「归一化后一致」证明的是剔除已知编译器噪声后的等价，不排除编译器自身行为升级带来的运行时差异（v0.5vv_20211229→v0.5vv_20261130 为微信开发者工具编译器升级） | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |
| meituan-T07-R003 | 3 / 插件包（requirePlugin 下发）不在 wxapkg 内，未覆盖 | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |
| meituan-T07-R004 | 4 / 智能点餐变更的业务效果（多礼卡片展示策略、平台券发放规则）由服务端数据驱动，静态 diff 只能确认前端承载逻辑变化 | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |
