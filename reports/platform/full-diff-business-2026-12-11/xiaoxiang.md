# xiaoxiang：逐行验证

设备 `f0412d08-77a2-4bce-b6be-45dae6ad176b`，appid `wx92916b3adca84096`，包版本 `704`。

源报告中的新旧差异结论与本轮运行验证分列；未完成的条件明确保留。

## 结论总览 / 版本与构建信息 / xiaoxiang-table-1

| ID | 报告项目 | 本轮结论 | 依据与限制 |
|---|---|---|---|
| xiaoxiang-T01-R001 | 应用版本 app.js $version / 7.40.0 / 7.40.10 / Altered | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |
| xiaoxiang-T01-R002 | 构建时间 801e.js / Wed Dec 02 2026 10:55:11 / Thu Dec 03 2026 21:56:26 / 构建戳噪声 | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |
| xiaoxiang-T01-R003 | 构建机 MHost / MTraceId / 10.172.227.94 / 3630422887877849509 / 10.14.215.3 / 7449641929299975978 / 构建环境噪声 | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |
| xiaoxiang-T01-R004 | 分包总数 / 75（_703 簇） / 76（75 配对 + 1 新增 feature-payment） / Altered | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |
| xiaoxiang-T01-R005 | 主包模块数（define 计数） / 517 / 517（0 新增 0 删除，7 个内容变更） / Altered | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |
| xiaoxiang-T01-R006 | REA AST 函数指纹 / 2884 / 2900（净 +16，集中在代扣签约新函数） / Altered | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |

## 结论总览 / 六大核心结论 / xiaoxiang-table-2

| ID | 报告项目 | 本轮结论 | 依据与限制 |
|---|---|---|---|
| xiaoxiang-T02-R001 | 1 / 新增 feature-payment 分包：微信签约(contract)/代扣签约(deductSign)两页，含 16 个模块，挂载 submitOrder 预加载 / 【观察】 | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |
| xiaoxiang-T02-R002 | 2 / 支付模块 624b.js 新增 payByDeductSign / genWxDeductSignParams 出口：订单带 paySignInfo 或 withOrderMemberCardSignAndPay=true 时走微信代扣签约支付 / 【观察】 | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |
| xiaoxiang-T02-R003 | 3 / 新增 5 个签约/收银台接口（multiWxDeductLaunchSign 等），0 接口移除；host 面 40+ 域名引用计数完全一致 / 【观察】 | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |
| xiaoxiang-T02-R004 | 4 / 会员卡自动续费签约接口 /mallmember/member/autopay/purchase-process 参数实测新增 fingerprint(wxFingerprintToken)+signPlatform+经纬度+buyScene=3 / 【实测确认】 | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |
| xiaoxiang-T02-R005 | 5 / 指纹 SDK 栈（b07c/d3d9/8328/5095/508f/b851/d9d2/c0f2）两版逐字节一致；open.meituan.com 账号 SDK 配置与版本（0.0.19/4.9.3/1.3.2）未变 / 【观察】 | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |
| xiaoxiang-T02-R006 | 6 / 提单页 c614.js 新增微信实时活动(createLiveActivity/isSupportLiveActivity)与服务号成交推送订阅(groupProgress 等 24h 频控) / 【观察】 | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |

## 主包模块级 Diff / 7 个变更模块逐项判定 / xiaoxiang-table-3

| ID | 报告项目 | 本轮结论 | 依据与限制 |
|---|---|---|---|
| xiaoxiang-T03-R001 | 624b.js / 4381B→6788B / Altered 真实变更 / 支付核心模块：exports 由 [submitPay, invitePay] 扩为 [payByDeductSign, genWxDeductSignParams, submitPay, invitePay]。新增微信代扣签约支付：解析 wxPayProductInfo 取 tradeno/pay_token，组 {entry:'xiaoxiang', tradeno, pay_token, mtPlanId(meituanTemplateId), planId(wxTemplateId), iphPayMerchantNo(signMerchantNo)}，require.async('./asyncMPE/5b47') 调 mtpay.requestDeductSign（SIGN_TYPE.WECHAT_WITHHOLD_SIGN）；submitPay 在 paySignInfo 存在或 withOrderMemberCardSignAndPay='true' 时改走代扣签约分支；要素不全时报 CAT PAY_API_ERROR('代扣签约要素不完整') 并 fail(code INVALID_PARAMS) | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |
| xiaoxiang-T03-R002 | 2eee.js / 7771B→7851B / Altered 真实变更 / 路由表注册新增 feature-payment/pages/contract/index 与 feature-payment/pages/deductSign/index 两条路由 | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |
| xiaoxiang-T03-R003 | 3eb7.js / 11881B→12056B / Altered 真实变更 / CAT 埋点事件常量表新增 payByDeductSign / payByDeductSignSuccess / payByDeductSignFail / payByDeductSignCancel 4 个事件 | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |
| xiaoxiang-T03-R004 | app.js / 33807B→33806B / Equivalent 等价 / 仅构建环境常量（MHost 构建机 IP、MTraceId）+ $version 7.40.0→7.40.10，无逻辑变化 | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |
| xiaoxiang-T03-R005 | 3ff2.js / 4041B→4041B / Renamed 纯改名 / 仅依赖模块编号 9639→6110 重排（2 处）。该模块内含 reportCustomMetrics 上报 wxFingerprintToken/wxMtgsigToken/wxPaySdkInfo——逻辑两版一致 | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |
| xiaoxiang-T03-R006 | da99.js / 10340B→10340B / Renamed 纯改名 / 仅依赖模块编号 9639→6110 重排（4 处） | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |
| xiaoxiang-T03-R007 | 801e.js / 1835B→1835B / Renamed 纯改名 / 仅构建时间戳 Wed Dec 02 → Thu Dec 03 | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |

## 主包模块级 Diff / app-config.json 语义级变化（页面/分包列表位移已归一化） / xiaoxiang-table-4

| ID | 报告项目 | 本轮结论 | 依据与限制 |
|---|---|---|---|
| xiaoxiang-T04-R001 | 新增分包声明 / subPackages 插入 {root:'feature-payment/'}，其后的分包数组索引整体 +1（位移噪声，非业务变更） | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |
| xiaoxiang-T04-R002 | 新增页面登记 / feature-payment/pages/contract/index（微信签约，skyline 渲染）、feature-payment/pages/deductSign/index（微信签约，skyline 渲染） | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |
| xiaoxiang-T04-R003 | 预加载规则 / pages/submitOrder/index 预加载包列表插入 feature-payment（submitOrderSub 顺移一位）——提单页打开时预载签约分包 | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |
| xiaoxiang-T04-R004 | 页面列表位移 / pages[] 数组同样因两页插入整体位移；除上述外无页面增删 | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |

## 分包 Diff 明细 / 19 个真实差异分包（按业务重要性排序） / xiaoxiang-table-5

| ID | 报告项目 | 本轮结论 | 依据与限制 |
|---|---|---|---|
| xiaoxiang-T05-R001 | _-1578151482 feature-payment / 新增整包 / 16 模块 / 14 文件 / 新增 / 微信签约(contract)+代扣签约(deductSign)页面。页面 onLoad 调 getFingerPrint()（胶水层，复用主包 getApp().finger DFP 栈）注入公共参数 nb_fingerprint；调 /paycustomer/sign/deduct/multiWxDeductLaunchSign 发起签约、multiWxDeductQuerySignStatus 轮询签约结果、/api/wallet/nopass/wxconfig 取签约参数、/cashier/queryorder 查单；文案含'唤起微信签约/用户取消签约/签约结果查询超时/获取签约指纹失败' | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |
| xiaoxiang-T05-R002 | 1224837827 asyncMPE / +1 模块 ~1 / 22→23 模块 / Altered / 新增 5b47.js：mtpay.requestDeductSign 实现（WECHAT_WITHHOLD_SIGN 签约类型、打开签约页面、失败回调、'不支持的签约类型/打开签约页面失败'），即主包 624b.js 的异步依赖；60e8.js 仅 $gwx73→$gwx74 模板重编号 | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |
| xiaoxiang-T05-R003 | _-2136758478 pages/skuDetail 商详 / ~2 模块 / 90→90 模块 / Altered / 4717.js：getMemberSign() 调用 /mallmember/member/autopay/purchase-process 参数从 {cardId,poiId,app} 扩为 +buyScene=3、signPlatform(iphone/harmony/android)、longitude、latitude、fingerprint=getWxFingerprintToken()。index.js：新增 createMemberCardSignAndPayOrderForWX / buildWXSignAndPayParams / submitMemberCardOrder / $mtpaySdkInfo——会员卡'签约+支付'一体化下单（confirmJoinVip processType=3 走微信签约支付）；并接入折叠屏 duo 适配 | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |
| xiaoxiang-T05-R004 | 1085591832 comment 评论 / ~1 模块 / 35→35 模块 / Altered / 4717.js 与商详分包内同一共享模块同步变更（getMemberSign 指纹/位置参数） | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |
| xiaoxiang-T05-R005 | _-703495766 pages/submitOrder 提单 / ~1 模块 / 84→84 模块 / Altered / c614.js 提单结果处理重构：新增 createLiveActivity/isSupportLiveActivity（提单成功创建微信实时活动）；支付成功后按 groupShowSubscribe 弹'微信服务号成交后推送订单/物流消息'订阅确认（getLastUserPopupTime type=2，24h 频控），订阅 groupProgress/joinGroupstatus/couponExpired；支付失败提示与跳转逻辑微调（移除部分 .order/.loading 旧引用） | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |
| xiaoxiang-T05-R006 | _-1122651724 pages/orderList 订单列表 / ~2 模块 / 49→49 模块 / Altered / 折叠屏双屏(duo)适配：index.js/5331.js 接入主包既有 1d8b.js 的 getNavigationLayout/getDuoTopExtra/getDuoAvoidRight/onDuoWindowInfoChange，新增 duoTopExtraPx/duoAvoidRightPx 数据与 updateDuoLayout 监听 | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |
| xiaoxiang-T05-R007 | _-408563534 location 地址 / ~2 模块 / 33→33 模块 / Renamed+微改 / locationEdit/setLocation 主要为 $gwx33→$gwx34 wxml 重编号；locationEdit 另接入 getDuoTopExtra（duo 适配扩散） | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |
| xiaoxiang-T05-R008 | 1861542308 debug 调试包 / ~4 模块 / 44→44 模块 / Renamed+登记 / dependencies 页登记新依赖 @fdfe/feature-payment 1.0.5；root/appmock/individual 页仅 $gwx 重编号与依赖号重排 | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |
| xiaoxiang-T05-R009 | 其余 10 包（messageCenter/cookbook/coupon×2/refund/orderEvaluation/componentDemos/locker/demo/tuan/login-account-ext×2 等） / ~1-2 模块/包 / 模块数不变 / Renamed 纯改名 / 全部为 $gwxNN→$gwxNN+1 wxml 模板函数重编号及 minify 级联换名，token 序列一致，无业务逻辑变化。login/account-ext（登录包）两版仅 wxml 重编号，登录逻辑零变化 | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |

## 分包 Diff 明细 / 10 个完全一致分包（hash 相同） / xiaoxiang-table-6

| ID | 报告项目 | 本轮结论 | 依据与限制 |
|---|---|---|---|
| xiaoxiang-T06-R001 | _-1436933176 | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |
| xiaoxiang-T06-R002 | _-1637466184 | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |
| xiaoxiang-T06-R003 | _-446780636 | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |
| xiaoxiang-T06-R004 | _-545287305 | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |
| xiaoxiang-T06-R005 | _-858299490 | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |
| xiaoxiang-T06-R006 | _1047738240 (finance-pay 支付核心) | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |
| xiaoxiang-T06-R007 | _1539618983 | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |
| xiaoxiang-T06-R008 | _2018236879 | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |
| xiaoxiang-T06-R009 | _25802060 | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |
| xiaoxiang-T06-R010 | _452518287 | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |

## 接口面 Diff / 新增接口/路径（7） / xiaoxiang-table-7

| ID | 报告项目 | 本轮结论 | 依据与限制 |
|---|---|---|---|
| xiaoxiang-T07-R001 | /paycustomer/sign/deduct/multiWxDeductLaunchSign / 发起微信代扣签约（多渠道） / feature-payment 分包 / 【观察】两版全树 grep 确认 703 无 | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |
| xiaoxiang-T07-R002 | /paycustomer/sign/deduct/multiWxDeductQuerySignStatus / 代扣签约结果轮询查询 / feature-payment 分包 / 【观察】 | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |
| xiaoxiang-T07-R003 | /api/wallet/nopass/wxconfig / 微信免密签约参数配置获取 / feature-payment 分包 / 【观察】 | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |
| xiaoxiang-T07-R004 | /api/wallet/nopass/wxstatus / 免密签约状态查询 / feature-payment 分包 / 【观察】 | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |
| xiaoxiang-T07-R005 | /cashier/queryorder / 收银台订单结果查询 / feature-payment 分包 / 【观察】 | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |
| xiaoxiang-T07-R006 | /feature-payment/pages/* / 两个新页面路由注册 / 主包 2eee.js + asyncMPE / 【观察】 | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |

## 接口面 Diff / 参数级变更（两版源码实测） / xiaoxiang-table-8

| ID | 报告项目 | 本轮结论 | 依据与限制 |
|---|---|---|---|
| xiaoxiang-T08-R001 | /mallmember/member/autopay/purchase-process会员卡自动续费签约（商详/评论页 getMemberSign） / {cardId, poiId, app:'group'} / {cardId, poiId, app:'group', buyScene:3, signPlatform:'iphone\|harmony\|android', longitude, latitude, fingerprint:getWxFingerprintToken()} / 【实测确认】新增指纹+位置+平台参数 | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |
| xiaoxiang-T08-R002 | submitPay（主包 624b.js，非 HTTP 接口） / 直接收银台支付 / invitePay H5 / 新增分支：paySignInfo 存在或 withOrderMemberCardSignAndPay='true' → payByDeductSign（微信代扣签约支付，mtpay.requestDeductSign 原生桥） / 【实测确认】 | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |

## 接口面 Diff / 易误报项澄清 / xiaoxiang-table-9

| ID | 报告项目 | 本轮结论 | 依据与限制 |
|---|---|---|---|
| xiaoxiang-T09-R001 | submitOrder/c614.js 中消失的 4 个路径 / /activity/group/getSkuRule、/mallorder/grouppreview、/mallorder/stapleFoodPopup、/malluser/suggestion/feedback/question/get 在 704 全树 grep 仍存在（文件数不变），仅是引用移出该模块——非接口下线 | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |
| xiaoxiang-T09-R002 | /cashier/directpay / 703 已存在于 finance-pay 包，704 仍存在——非本次新增 | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |
| xiaoxiang-T09-R003 | token 关键词 +38 处 / 全部来自 feature-payment 新包 pay_token 参数与主包 624b.js 代扣参数，登录态 token 逻辑无变化 | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |

## 指纹/风控面 / 敏感 wx API + 风控关键词面扫描（全树 744→753 js） / xiaoxiang-table-10

| ID | 报告项目 | 本轮结论 | 依据与限制 |
|---|---|---|---|
| xiaoxiang-T10-R001 | 设备信息 / getSystemInfoSync 10 / getSystemInfo 14 / getDeviceInfo 2 / getWindowInfo 2 / getAppBaseInfo 4 / 同左，逐类计数一致 / 两版一致 | 分项结果 | getSystemInfoSync: returned；原业务 public 调用样本 3 / getSystemInfo: success；原业务 public 调用样本 1 / getDeviceInfo: returned；原业务 public 调用样本 0 / getWindowInfo: returned；原业务 public 调用样本 3 / getAppBaseInfo: returned；原业务 public 调用样本 0。定位为代理城市近似，LAN/录屏为标记模拟；事件注册不等于真实事件。详见 wx-api-checks.json。 |
| xiaoxiang-T10-R002 | 传感器 / onAccelerometerChange 4 / startAccelerometer 4 / 同左 / 两版一致 | 分项结果 | onAccelerometerChange: registered-only；原业务 public 调用样本 0 / startAccelerometer: fail (startAccelerometer:fail not supported in browser runtime: no sensor samples)；原业务 public 调用样本 0。定位为代理城市近似，LAN/录屏为标记模拟；事件注册不等于真实事件。详见 wx-api-checks.json。 |
| xiaoxiang-T10-R003 | 电量/网络 / getNetworkType 12 / onNetworkStatusChange 18 / 同左 / 两版一致 | 分项结果 | getNetworkType: success；原业务 public 调用样本 2 / onNetworkStatusChange: delivered-offline-and-online；原业务 public 调用样本 0。定位为代理城市近似，LAN/录屏为标记模拟；事件注册不等于真实事件。详见 wx-api-checks.json。 |
| xiaoxiang-T10-R004 | 截屏/录屏监听 / onUserCaptureScreen 2 / onScreenRecordingStateChanged 2 / 同左 / 两版一致 | 分项结果 | onUserCaptureScreen: registered-only；原业务 public 调用样本 0 / onScreenRecordingStateChanged: registered-only；原业务 public 调用样本 0。定位为代理城市近似，LAN/录屏为标记模拟；事件注册不等于真实事件。详见 wx-api-checks.json。 |
| xiaoxiang-T10-R005 | 位置 / getLocation 2 / 同左 / 两版一致 | 分项结果 | getLocation: success；原业务 public 调用样本 0。定位为代理城市近似，LAN/录屏为标记模拟；事件注册不等于真实事件。详见 wx-api-checks.json。 |
| xiaoxiang-T10-R006 | 存储 / getStorageSync 24 / setStorageSync 12 / 同左 / 两版一致 | 分项结果 | getStorageSync: roundtrip-matched；原业务 public 调用样本 3 / setStorageSync: roundtrip-matched；原业务 public 调用样本 0。定位为代理城市近似，LAN/录屏为标记模拟；事件注册不等于真实事件。详见 wx-api-checks.json。 |
| xiaoxiang-T10-R007 | 其他硬件 / getScreenBrightness 2 / 同左 / 两版一致 | 分项结果 | getScreenBrightness: success；原业务 public 调用样本 0。定位为代理城市近似，LAN/录屏为标记模拟；事件注册不等于真实事件。详见 wx-api-checks.json。 |
| xiaoxiang-T10-R008 | 风控关键词 / captcha 48 / isOpenAccessibility 8 / wmpf 2 / localip 14 / touchmove 814 / gyroscope 44 / compass 24 / accelerometer 44 / deviceMotion 44 / captcha 48 / isOpenAccessibility 8 / wmpf 2 / localip 14 / touchmove 814 / 传感器三项 44——逐项一致 / 两版一致 | 阻塞 | checkIsOpenAccessibility 无真实状态；WMPF 无真环境；触控只做实际操作取证，罗盘/陀螺仪/加速度/姿态没有真机样本。LAN 为显式模拟值。 |
| xiaoxiang-T10-R009 | fingerprint 词频 / fingerprint 120 / Fingerprint 174 / getFinger 26 / fingerprint 128 / Fingerprint 178 / getFinger 32 / +8/+4/+6，增量全部定位到新 feature-payment 包与代扣签约代码（已逐处核对） | 阻塞 | 增量消费者已执行：contract/deductSign 缺 getApp().finger；会员参数构造有 fingerprint 但 poiId 缺失，不能把词频增加当成功。 |
| xiaoxiang-T10-R010 | risk 词频 / risk 198 / Risk 148 / risk 206 / Risk 148 / risk +8 同上新包引入，无新风控类别 | 未触发 | 新签约分支有代码执行和受控参数构造，但无实际签约/订单；risk 新分支未获服务端验证。 |

## 指纹/风控面 / 本次指纹面变化（2 处新消费点） / xiaoxiang-table-11

| ID | 报告项目 | 本轮结论 | 依据与限制 |
|---|---|---|---|
| xiaoxiang-T11-R001 | feature-payment 分包 contract/deductSign 页 onLoad / getFingerPrint()（胶水层调主包 getApp().finger DFP 栈）→ setCommonParams({nb_fingerprint})，注入签约族 API 公共参数；失败报'获取签约指纹失败' / 签约接口强制携带指纹；模拟端若无有效 DFP 指纹将直接落入失败分支 | 失败已定位 | 原 contract/deductSign 均 onLoad 执行，nb_fingerprint 仍 undefined。只读诊断：$jsGuardPromise 已存在、jsguard 实例已初始化，但 getApp().finger undefined；原 7042.js getter 报 Cannot read properties of undefined (reading then)。该别名由 initFinancePay 建立，与 LOGIN_SUCCESS 监听有关；未伪造登录成功事件。 |
| xiaoxiang-T11-R002 | skuDetail/comment 4717.js getMemberSign / /mallmember/member/autopay/purchase-process 新增 fingerprint=getWxFingerprintToken()+经纬度+signPlatform / 会员卡签约接口新增指纹与位置校验参数；采集该接口需保证指纹栈与定位可用 | 受控构造/未通过 | 商详与评论两份原 getMemberSign 均执行到 purchase-process 参数构造：fingerprint 非空、signPlatform=iphone、经纬度有值，但 poiId 缺失；cardId 为明确审计标记。请求 HTTP599 阻断，未做真实扣款签约或假成功。 |

## 指纹/风控面 / 插件/盲区声明 / xiaoxiang-table-12

| ID | 报告项目 | 本轮结论 | 依据与限制 |
|---|---|---|---|
| xiaoxiang-T12-R001 | requirePlugin 插件 / 全树 grep 无 requirePlugin 形式的外部风控插件（数盟/同盾/Jcap 均未集成）；指纹能力全部在主包自研栈内，无插件盲区 | 静态参照 | 保留原报告 requirePlugin 未使用的静态结论；本轮没观察到外部风控插件调用，但运行窗口内未调用不能证明全树不存在。 |
| xiaoxiang-T12-R002 | Sentry 消歧 / fingerprint 命中已逐处核对：拍机堂式 Sentry isSameFingerprint/applyFingerprint 分组标记在本小程序不存在，命中均为美团 DFP 真指纹 | 静态参照 | 保留报告 Sentry 消歧结论；本轮执行的是原 b07c DFP 与签约消费者，不用 fingerprint 词频证明服务端接受。 |
| xiaoxiang-T12-R003 | 微信官方风控指纹 / wx.getRiskControlFingerprint 两版均未使用（0 命中） | 不适用 | 报告明确本小程序未使用 wx.getRiskControlFingerprint；不把美团的原生风控 API 缺口错误套成小象失败。 |

## 采集影响评估 / 采集侧逐项核对 / xiaoxiang-table-13

| ID | 报告项目 | 本轮结论 | 依据与限制 |
|---|---|---|---|
| xiaoxiang-T13-R001 | 登录链路 / 无变化 / login/account-ext 包仅 wxml 重编号；/api/v3/account/*、mobilelogin、loginapply、logout、bindphone 接口两版一致；open.meituan.com 账号 SDK 未动 | 阻塞 | 访问 userCenter/locationEdit 等原路由，后者转入 account-ext 登录页；没有真实 wxid/code/账号凭据，登录成功未验证。 |
| xiaoxiang-T13-R002 | 签名/风控参数 / 无变化 / DFP w1.6 + jsguard 1.2.2 栈逐字节一致；指纹上报端点、采集字段、采样逻辑均未动；无新增风控信号类别 | 局部验证 | 原 DFP 与 jsguard 执行、mtgsig/fingerprint/fingerPrintData 真实请求非空；不表示私有加密字段全部与真机一致。 |
| xiaoxiang-T13-R003 | 下单/支付链路 / 有新增分支 / submitPay 新增代扣签约分支（paySignInfo/withOrderMemberCardSignAndPay 触发 mtpay.requestDeductSign 原生桥）；新增 /paycustomer/sign/deduct/*、/api/wallet/nopass/*、/cashier/queryorder 5 个签约接口；采集覆盖支付成功率/支付链路时需感知该新分支 | 未触发 | 支付/代扣属于有副作用路径；仅观察原页面与明确审计参数构造，wallet/nopass/directpay/purchase-process 返回审计阻断599，未真实支付/签约，不算通过。 |
| xiaoxiang-T13-R004 | 指纹参数新增点 / 跟踪 / ① 签约族 API 公共参数 nb_fingerprint（feature-payment）② 会员卡签约 purchase-process 的 fingerprint+经纬度+signPlatform。若设备 DFP 指纹栈失效，这两类请求会暴露 | 阻塞 | 两个新增点分别验证：nb_fingerprint 缺别名而失败；会员 fingerprint/经纬度/signPlatform 有值但门店/有效卡上下文缺失。详见 T11 两行。 |
| xiaoxiang-T13-R005 | 提单页行为 / 跟踪 / 支付成功后新增服务号订阅弹窗（24h 频控）与微信实时活动创建——UI 自动化脚本需处理新弹窗 | 未触发 | 没有支付成功上下文、24h 频控状态及微信实时活动原生服务；未执行该弹窗/订阅闭环。 |
| xiaoxiang-T13-R006 | 折叠屏适配 / 信息项 / orderList/locationEdit/skuDetail 接入 duo 双屏布局（主包 1d8b.js 两版均存在，本次为调用方扩散），对采集无影响 | 局部验证 | 访问 skuDetail/locationEdit 并调整窗口，原页面/分包加载取证；未模拟双屏折叠硬件及展开/折叠事件，不能判折叠适配完整通过。 |

## 采集影响评估 / 覆盖范围声明 / xiaoxiang-table-14

| ID | 报告项目 | 本轮结论 | 依据与限制 |
|---|---|---|---|
| xiaoxiang-T14-R001 | 目标包 / 旧包内 _703 簇 75 个 wxapkg（经 app-config.json appid=wx92916b3adca84096 确认归属小象超市）+ 新版切片全部 76 个 _704 包；主包 _-1044227528（180 文件）全量解包 diff | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |
| xiaoxiang-T14-R002 | 旧完整包内其他簇 / 旧 193MB 完整包另含 firstParty/commLib 下 17 个其他 appid/微信一方包（_4913/_4330/_1674/_245/_246/_10/_8），非小象超市代码，已排除 | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |
| xiaoxiang-T14-R003 | 覆盖维度 / 分包级 hash、主包全文件 hash、define 模块级 hash（双 js 运行时）、REA AST 归一化指纹 diff、字符串级接口面、host 面、指纹/风控关键词面、重点模块字符串级人工复核 | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |
| xiaoxiang-T14-R004 | 未覆盖 / wxml 模板渲染层仅抽样验证（930 个 html 变更抽样为 $gwx 编号噪声）；skyline 渲染产物 .fpiib/.fpcssb 未做语义解析 | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |

## 采集影响评估 / Limitations / xiaoxiang-table-15

| ID | 报告项目 | 本轮结论 | 依据与限制 |
|---|---|---|---|
| xiaoxiang-T15-R001 | 1 / 模块 hash 一致 ≠ 运行时行为等价：灰度开关、服务端配置下发（horn/portal-portm）、AB 实验不可见 | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |
| xiaoxiang-T15-R002 | 2 / REA AST 指纹在等价模块上存在少量分析波动（b7e4/ef82 区域 ±26 个 hash 级差异，经字节级复核两版一致，判定为分析噪声）；字节级模块 hash 为本文最终判定依据 | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |
| xiaoxiang-T15-R003 | 3 / chunk_8.appservice.js REA 旧版解析出 0 函数（文件两版 md5 相同），为 REA 解析波动，非真实变更 | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |
| xiaoxiang-T15-R004 | 4 / 代扣签约/会员卡签约的服务端强制参数校验范围（fingerprint 是否必传、是否校验有效性）无法静态确认，需实机流量验证 | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |
| xiaoxiang-T15-R005 | 5 / 新增接口的业务用途标注基于路径语义+调用上下文推断，已标注【观察】级别 | 静态参照/不作E2E判定 | 保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。 |
