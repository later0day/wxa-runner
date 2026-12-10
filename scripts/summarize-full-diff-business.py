"""Join report rows with fresh, business-specific evidence; never turn metadata into acceptance."""
import collections
import hashlib
import json
import os
from pathlib import Path

source = Path(os.environ.get('WXA_CHAIN_OUTPUT', 'logs/full-diff-business-2026-12-11'))
out = Path('reports/platform/full-diff-business-2026-12-11')
out.mkdir(parents=True, exist_ok=True)
def read(name):
    return json.loads((source / (name + '.json')).read_text())
def write(name, data):
    (out / (name + '.json')).write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n')
tables, plan, reset = read('report-tables'), read('plan'), read('reset')
main = {r['report']: r for r in read('devices')}
paths = {r['report']: r for r in read('business-paths')}
callers = {r['report']: r for r in read('public-wx-callers')}
wire, coverage, events = read('pdd-wire'), read('coverage'), read('events')
matrix = json.loads((source / 'baseline/matrix.json').read_text())
api_matrix = {r['report']: r for r in matrix['apps']}
relevant = {'jd': [6, 7], 'pdd': [5, 6, 7, 8, 9, 10], 'meituan': [2, 3], 'xiaoxiang': [10, 11, 12, 13]}
# Each non-API criterion receives its own business conclusion, not a keyword-based pass.
notes = {}
def rows(app, table, values):
    for i, (status, note) in enumerate(values, 1):
        notes[f'{app}-T{table:02}-R{i:03}'] = (status, note)
rows('jd', 6, [
 ('局部验证','原始 js-security 模块有执行，深层导航实际产生 多处非空 h5st 字段；签名非空不等于服务端验签通过。899/900 MD5 对比未重算。'),
 ('阻塞','登录主模块、loginv1 及登录页有执行；没有 wxid/code API 的有效微信身份，不能验证登录成功。'),
 ('局部验证','gateway 原模块函数有执行；未覆盖灰度开关全部取值，也没有登录成功凭据。'),
 ('局部验证','两份 params-sign 模块均有执行，请求中观察到 h5st；没有对每个签名验证服务端接受结果。'),
 ('局部验证','fm 与 index 原模块均执行，eid/x-api-eid-token 非空进入请求；eid 亦用于埋点，不能仅凭字段名称断言指纹服务接受。'),
 ('阻塞','JcapPlugin 为外部插件。已打开原 jcapWebview 宿主页，但游客态没有真实验证码挑战或原生插件执行证据；声明版本不等于插件功能可用。'),
 ('未触发','走访首页、搜索、地址、我的、登录；已打开原 jcapWebview 宿主页，但未获得真实挑战上下文；my_pages 挑战分支未完成，编译噪声结论也不属于本次 E2E。'),
 ('未触发','已打开 uap/miniProgram/face 和 uap/eidFace 原页面；未提供有效人脸任务/真实用户授权，不提交人脸识别，不把文件存在判为功能通过。'),
 ('局部验证','原 JDReport/JDReport.js、weixinAppReport 等模块执行且有埋点请求；不表示所有上报被后台接受。'),
 ('静态参照','保留报告 cokeSwith__ 开关结论；没有对开关正反两个业务分支分别设置和验证，不能计为完整 E2E。'),
])
rows('jd', 7, [
 ('API组合','getSystemInfo getSystemInfoSync getSystemInfoAsync'),
 ('API组合','getDeviceInfo getWindowInfo getAppBaseInfo'),
 ('API组合','getRendererUserAgent'),
 ('API组合','getNetworkType onNetworkStatusChange getConnectedWifi'),
 ('API组合','getLocation'),
 ('API组合','getStorageSync setStorageSync getStorageInfoSync'),
 ('API组合','setClipboardData'),
 ('API组合','getUserProfile'),
 ('API组合','getScreenBrightness onMemoryWarning'),
 ('API组合','createOffscreenCanvas'),
 ('局部验证','对原业务页面执行触控/滚动/输入和窗口变化；未解码 JD 加密行为包证明轨迹进入指纹上报，不能把 touchmove 静态词频当运行覆盖。'),
 ('未触发','没有后端发出的验证码/风险挑战和验证票据；登录页可打开不等于 captcha/risk/Risk 所有分支执行。'),
 ('阻塞','SDK checkIsOpenAccessibility 缺少来源状态；原生辅助功能未采集。rfp 关键词本身不是已验证的指纹结果。'),
 ('局部验证','安全/指纹原模块有执行、h5st/eid 字段已观察；罗盘没有真机样本，getFinger 全部分支未达到服务端接受。'),
 ('静态参照','本次使用独立新设备做 Storage 读写回环；没有拿到旧版完整缓存快照来证明 41→40 的所有 key 差异。'),
 ('静态参照','业务 HTTP 经绑定代理且回显成功；未宣称逐个访问全部 189 域名，报告的域名计数对比未重算。'),
])
rows('pdd', 5, [
 ('局部验证','多份真实 pfb POST 在内存解码，KV 顺序与 46 项报告相符；每包 40～41 槽，空值/default/expired 另列，不是 46 项全部有效。'),
 ('局部验证','43 模板字段映射、UA、设备/电量/网络/LAN 返回已核对；原始报文含系统/设备/网络等槽位；动态几何与旧探针的差异另列，不能隐藏。'),
 ('阻塞','hookFuncs=[]，serialNum={}，keysWmpf=[]；没有 WMPF 真环境。isOpenAccessibility 条件槽未发送，SDK 也无真实状态；空数组不表示完整性检测通过。'),
 ('局部验证','执行搜索输入、触控、滚动与导航；多份原始 To 入参已取证。实际编码包 move/modelMove 为空，inputEvents 仅有结构，不能证明有非零行为采样或 CRC32 有效。'),
 ('阻塞','原包 accelerometerData/deviceMotionData/gyroscopeData/cpsSequence/grsSequence 均空；无真实传感器样本，各 start* 明确失败。'),
 ('仅注册/局部事件','截图/录屏真实事件未发生；录屏状态为已标记模拟值。窗口/键盘/路由桥事件有记录，不能替代原生截图或录屏事件。'),
 ('局部验证','lightMiniApp 原模块 部分函数执行；pfb 编码解码和上报已观察。未直接取得 storage key e488cb9fe650282 对应 3ak 值与服务端校时闭环，不把 pfb 当 3ak。'),
 ('局部验证','真实业务请求头观察到 多处非空 rfp；未证明服务器对该指纹逐字段验收通过。'),
 ('局部验证','实际请求 anti_content 和 anti-content 均有多处非空值；没有有效订单上下文，未提交订单来验证 risk_request。'),
 ('局部验证','多份真实 pfb 周期 POST 和 多份 To 入参已观察；未验证所有即时触发条件及 rfp_is_empty 告警分支。'),
 ('未触发','已打开原 package_d/risk_control 页面；没有真实 error_code+verify_auth_token 风险响应；不伪造风控放行票据，RISK_CONTROL_ROUTE/VerifyAuthToken 往返未验证。'),
])
rows('pdd', 10, [
 ('局部验证','真实请求体 anti_content 非空；未证明服务器接受其完整行为/身份数据。'),
 ('局部验证','真实请求头 anti-content 非空；与请求体分开取证。'),
 ('局部验证','真实请求头 rfp 非空；不能等同于所有采集项真实有效。'),
 ('未触发','没有真实 captcha 挑战上下文或挑战完成票据。'),
 ('未触发','没有真实 verify_auth_token 风险响应，无法验证取出/路由分支。'),
 ('未触发','没有挑战成功生成的 verifyAuthToken，无法验证其请求头后续消费。'),
 ('局部验证','走访首页/搜索/个人/商品/订单模块；没有完整登录/订单上下文，risk 全分支未验证。'),
 ('局部验证','Risk 关键词属于静态检测面；真实风险挑战与恢复流程未触发。'),
 ('空值','pfb 原始 hookFuncs 为 []；不能把空列表判为完整性检测通过。'),
 ('未证明','searchLies 不是 46 项独立输出槽；没有采集器对每个搜索检测分支的执行证据。'),
 ('阻塞','isOpenAccessibility 条件槽未发送；SDK 缺真实辅助功能状态。'),
 ('空值','WMPF 相关 serialNum={}、keysWmpf=[]；浏览器环境不等于 WMPF。'),
 ('模拟已核对','pfb localip 槽实际发送 LAN 地址与掩码，和设备保存的随机模拟值一致，不是实采局域网。'),
 ('模拟已核对','与 localip 同一条真实编码字段核对；保留报告 localIp 关键词，非另一份真实 IP 采集。'),
 ('未证明','已对业务页面执行触控/滚动；实际 pfb move/modelMove 仍空，不能判轨迹采样有效。'),
 ('仅结构','实际 pfb inputEvents 含 count/val/interval；结构非空不保证非零输入事件或 CRC32 样本。'),
 ('阻塞','gyroscopeData/grsSequence 为空，无陀螺仪样本。'),
 ('阻塞','cpsSequence 为空，无罗盘样本。'),
 ('阻塞','accelerometerData 为空，无加速度样本。'),
 ('阻塞','deviceMotionData 为空，无姿态样本。'),
 ('局部验证','原 fingerSdk 序列化器/编码请求和业务 rfp 已观察；不表示登录、行为及硬件槽全部有效。'),
 ('局部验证','同一原始 SDK 取证；报告 fingerprint 词频变化不转化为测试通过数。'),
 ('局部验证','同一原始 SDK 取证；Fingerprint 大小写词频不是独立 API 验证。'),
])
rows('meituan', 2, [
 ('局部验证','原 jsguard 模块 部分函数有执行，真实请求 fingerPrintData 非空；没有逐字段解密私有 payload 或证明服务端接受。'),
 ('局部验证','DFP/jsguard 原模块有执行且指纹请求非空；模板字段/代理标志与 API 返回已核对，传感器真实输入缺失，不能判完整 DFP 真机通过。'),
 ('阻塞','SDK getRiskControlFingerprint 明确 not supported in browser runtime；没有微信签发的原生风控 fingerprint，不能随机生成替代。'),
 ('未触发','打开原 antiReq 页、yoda 原模块部分执行；没有后端下发真实滑块任务/挑战票据，未验证挑战完成。'),
 ('阻塞','触控导航已执行；原 wx 调用栈观察到 startGyroscope/startCompass/startDeviceMotionListening，但缺真实样本，启动失败，不能冒充采集成功。'),
 ('API组合','getSystemInfo getDeviceInfo getAppBaseInfo getWindowInfo getRendererUserAgent'),
 ('API组合','getBatteryInfo getNetworkType getConnectedWifi getLocalIPAddress'),
 ('API组合','onUserCaptureScreen onScreenRecordingStateChanged'),
 ('API组合','setClipboardData'),
 ('阻塞','checkIsSupportSoterAuthentication 的真实业务调用已观察；enrolled/start 无微信硬件认证服务及签名结果，不把空支持列表当生物识别成功。'),
 ('未触发','没有有效手机号/验证码服务上下文，未发送短信或执行真实验证码流程。'),
])
rows('meituan', 3, [
 ('阻塞','游客态访问登录/我的/金融入口；没有统一 code API 的有效 wxid/code，会话无效，出现 openId 读取异常。'),
 ('未触发','缺少有效身份及真实 riskcheck 服务响应，不伪造风险校验通过。'),
 ('局部验证','深层原请求含 多处非空 mtgsig；只证明原签名链产生字段，不等于服务器验签已通过。'),
 ('阻塞','会员注册入口重定向 account-entry；balance/recharge 原页可加载但出现 openId 异常，没有真实 openIdToken，不能核验 x-auth-token 的有效认证消费。'),
 ('未触发','没有可到期的真实 openIdToken 和后端 40101 业务响应；不凭常量存在宣称失效处理已验证。'),
 ('阻塞','没有真实登录与金融授权票据，不能生成或填入可用 openIdToken。'),
 ('未触发','已导航 kangaroo-chat 原页面，实际转入 account-entry；没有对话身份上下文；tab 配置一致是静态参照，不是对话 E2E 通过。'),
])
rows('xiaoxiang', 10, [
 ('API组合','getSystemInfoSync getSystemInfo getDeviceInfo getWindowInfo getAppBaseInfo'),
 ('API组合','onAccelerometerChange startAccelerometer'),
 ('API组合','getNetworkType onNetworkStatusChange'),
 ('API组合','onUserCaptureScreen onScreenRecordingStateChanged'),
 ('API组合','getLocation'),
 ('API组合','getStorageSync setStorageSync'),
 ('API组合','getScreenBrightness'),
 ('阻塞','checkIsOpenAccessibility 无真实状态；WMPF 无真环境；触控只做实际操作取证，罗盘/陀螺仪/加速度/姿态没有真机样本。LAN 为显式模拟值。'),
 ('阻塞','增量消费者已执行：contract/deductSign 缺 getApp().finger；会员参数构造有 fingerprint 但 poiId 缺失，不能把词频增加当成功。'),
 ('未触发','新签约分支有代码执行和受控参数构造，但无实际签约/订单；risk 新分支未获服务端验证。'),
])
rows('xiaoxiang', 11, [
 ('失败已定位','原 contract/deductSign 均 onLoad 执行，nb_fingerprint 仍 undefined。只读诊断：$jsGuardPromise 已存在、jsguard 实例已初始化，但 getApp().finger undefined；原 7042.js getter 报 Cannot read properties of undefined (reading then)。该别名由 initFinancePay 建立，与 LOGIN_SUCCESS 监听有关；未伪造登录成功事件。'),
 ('受控构造/未通过','商详与评论两份原 getMemberSign 均执行到 purchase-process 参数构造：fingerprint 非空、signPlatform=iphone、经纬度有值，但 poiId 缺失；cardId 为明确审计标记。请求 HTTP599 阻断，未做真实扣款签约或假成功。'),
])
rows('xiaoxiang', 12, [
 ('静态参照','保留原报告 requirePlugin 未使用的静态结论；本轮没观察到外部风控插件调用，但运行窗口内未调用不能证明全树不存在。'),
 ('静态参照','保留报告 Sentry 消歧结论；本轮执行的是原 b07c DFP 与签约消费者，不用 fingerprint 词频证明服务端接受。'),
 ('不适用','报告明确本小程序未使用 wx.getRiskControlFingerprint；不把美团的原生风控 API 缺口错误套成小象失败。'),
])
rows('xiaoxiang', 13, [
 ('阻塞','访问 userCenter/locationEdit 等原路由，后者转入 account-ext 登录页；没有真实 wxid/code/账号凭据，登录成功未验证。'),
 ('局部验证','原 DFP 与 jsguard 执行、mtgsig/fingerprint/fingerPrintData 真实请求非空；不表示私有加密字段全部与真机一致。'),
 ('未触发','支付/代扣属于有副作用路径；仅观察原页面与明确审计参数构造，wallet/nopass/directpay/purchase-process 返回审计阻断599，未真实支付/签约，不算通过。'),
 ('阻塞','两个新增点分别验证：nb_fingerprint 缺别名而失败；会员 fingerprint/经纬度/signPlatform 有值但门店/有效卡上下文缺失。详见 T11 两行。'),
 ('未触发','没有支付成功上下文、24h 频控状态及微信实时活动原生服务；未执行该弹窗/订阅闭环。'),
 ('局部验证','访问 skuDetail/locationEdit 并调整窗口，原页面/分包加载取证；未模拟双屏折叠硬件及展开/折叠事件，不能判折叠适配完整通过。'),
])

for n in ['jd', 'pdd', 'meituan', 'xiaoxiang']:
    assert main[n]['id'] == paths[n]['id'] == callers[n]['id']

# Probe outcomes and native/public attribution remain separate dimensions.
api_details = {}
for app, device in main.items():
    public = callers[app]['apis']
    details = []
    names = list(device['observed']['records'])
    for name in names:
        r = device['observed']['records'][name]
        if not isinstance(r, dict):
            continue
        p = next((r['probe'] for r in api_matrix[app]['apiMatrix'] if r['api'] == name), None)
        if p is None:
            p = {k: r[k] for k in ['outcome', 'error'] if k in r}
            if r.get('outcome') == 'fail': p['error'] = r.get('value', {}).get('errMsg', 'missing failure detail')
        attribution = public.get(name, {})
        details.append({'api': name, 'reportListed': any(a['api'] == name for a in api_matrix[app]['apiMatrix']), 'probe': p, 'nativeBusinessEvidence': next((a['businessNativeEvidence'] for a in api_matrix[app]['apiMatrix'] if a['api'] == name), {}), 'publicBusinessSamples': attribution.get('samples', []), 'attach': attribution.get('attach', 'not requested'), 'attributionLimit': '初始执行后才附加；SDK 缓存函数引用、条件分支及采样上限可能导致未观察。共享 native 入口不区分 public API 变体。'})
    # Event probes may live outside the result records.
    for a in api_matrix[app]['apiMatrix']:
        if not any(d['api'] == a['api'] for d in details):
            attribution = public.get(a['api'], {})
            details.append({'api': a['api'], 'reportListed': True, 'probe': a['probe'], 'nativeBusinessEvidence': a['businessNativeEvidence'], 'publicBusinessSamples': attribution.get('samples', []), 'attach': attribution.get('attach', 'not requested')})
    api_details[app] = details
write('wx-api-checks', api_details)

field_notes = {
 'jsCode': '缺微信登录 code；实际 {}，不是有效 code。',
 'uid': '没有真实拼多多账号 ID；编码值 undefined。',
 'loginFlag': '没有有效登录状态；编码值 undefined。',
 'apiLoginFlag': '没有有效 API 登录态；编码值 undefined。',
 'shareTicket': '本次非真实分享群场景；undefined，不人为生成票据。',
 'sCapture': '没有真机截图事件；undefined。',
 'sRecord': '没有真实录屏变化事件；状态查询模拟成功不能替代此事件字段。',
 'qUrl': '当前入口无此上下文；undefined。',
 'ogid': '无账号/该业务上下文；undefined。',
 'location': 'getLocation 探针成功但真实业务报文仍 {}；采集器未在本轮业务窗口完成位置写入，不能用探针覆盖业务缺口。',
 'accelerometerData': '无真实加速度样本。', 'deviceMotionData': '无真实姿态样本。', 'gyroscopeData': '无真实陀螺仪样本。',
 'cpsSequence': '无真实罗盘序列。', 'grsSequence': '无真实陀螺仪序列。',
 'move': '触控/滚动已执行，但线上包仍为空；未证明轨迹捕获。', 'modelMove': '实际线上字段为空，未证明行为轨迹。',
 'inputEvents': '仅结构 count/val/interval 存在；没有导出明文输入，也未证实非零采样与 CRC32 结果正确。',
 'hooks': '空数组不能证明完整性检测各分支完成。', 'hookFuncs': '空数组不能证明无 hook 或检测完成。',
 'serialNum': '无 WMPF 真环境；实际空对象。', 'keysWmpf': '无 WMPF 真环境；实际空数组。',
 'record': '条件字段未进入本轮原始报文。', 'appLifeCL': '路由桥事件发生，但条件序列未进入本轮原始报文；不等同 App hide/show 真生命周期。',
 'mmWar': '未施加 OOM 伪造内存告警；条件字段未出现。', 'sLink': '没有此真实外部入口上下文；条件字段未出现。',
 'isOpenAccessibility': '缺真实辅助功能状态；条件字段未发送，API 探针明确失败。',
 'wxSessionState': '实际 expired，无有效登录会话；非空字符串不是有效会话。',
 'localip': '与设备持久化随机 LAN 模拟值一致，不是实际局域网采集。',
 'sys': '原业务实际编码系统字段；windowHeight 随页面/壳几何变化，与先前探针的差异单独列出，不能按 CSV 常量认定。',
 'deviceInfo': '原业务实际编码设备字段，与探针/模板映射逐项比较。',
 'networkType': '与 API 网络结果对照，hasSystemProxy=true；不是 Wi-Fi SSID/BSSID 采集。',
 'batteryInfo': '与模板电量及 API 结果比较；参考数据不是电池实采。',
 'rendererUserAgent': '与模板/API/业务 UA 对照。',
 'kbHeight': '0 是有效数值但不证明真实手机键盘高度变化采集。',
 'cookie': '原程序生成的本地标识，未导出值；不代表真实微信身份。',
 'FKGJ': '原程序当前数值非空，仅结构观察，未验证私有语义。',
 'reportVersion': '原程序协议版本字段存在；不等于账号/传感器有效。',
 'reportTimestamp': '原程序上报时间非空，未验证全部时钟偏差策略。',
 'scene': '当前浏览器入口的运行器场景，非真实扫码/分享入口认证。',
 'app': '原程序应用字段存在，不等于已登录身份。',
 'appVersion': '当前包业务版本字段存在；绑定版本 1878。',
 'pages': '当前真实页面栈有值；只代表本轮已走访页面。',
 'enterOptions': '当前运行器启动参数有值；不伪造加密分享票据。',
 'brightness': '当前模板/运行器亮度返回，不是真机屏幕测量。',
 'wxenv': '浏览器运行器提供的环境标识，不能当真实微信原生执行证明。',
}
assert len(field_notes) == 46
pdd_fields = []
for f in wire['samples'][-1]['fields']:
    samples = [next(x for x in s['fields'] if x['field'] == f['field']) for s in wire['samples']]
    if not any(x['present'] for x in samples): status = '条件未发送'
    elif any(x.get('sessionState') == 'expired' for x in samples): status = '无效会话'
    elif any(x.get('encodedDefault') for x in samples): status = '编码默认值'
    elif not any(x.get('structurallyNonEmpty') for x in samples): status = '空值'
    else: status = '有值/不等于有效'
    pdd_fields.append({'number': f['number'], 'field': f['field'], 'status': status, 'presentSamples': sum(x['present'] for x in samples), 'samples': samples, 'conclusion': field_notes[f['field']]})
write('pdd-wire', wire)
write('geometry-regression', {'before': json.loads((source/'before-startup-geometry-fix/pdd-wire.json').read_text()), 'after': wire, 'rootCause': 'Host.start created appservice iframe before setting initial navigation/tabbar chrome; original SDK cached 753 before page activation changed windowHeight to 760.', 'fix': 'Set target navigation/tabbar before creating appservice iframe.', 'scope': 'No original business modules or wx function identity changed.'})
write('pdd-fields-verification', pdd_fields)
write('sources', read('sources'))
write('request-responses', read('requests'))
write('template-checks', coverage)
write('public-wx-callers', list(callers.values()))
write('finance-context', read('xiaoxiang-finance-context'))
write('devices', read('devices-ui'))
(out/'devices-ui.png').write_bytes((source/'devices-ui.png').read_bytes())
challenges={r['report']:r for r in read('challenge-paths')}
write('challenge-paths', [{k:r[k] for k in ['id','report','checkedAt','steps','errors','moduleExecution']} for r in challenges.values()])

all_rows = []
for app, ts in tables.items():
    for ti, table in enumerate(ts, 1):
        for r in table['rows']:
            item = {'id': r['id'], 'app': app, 'section': table['section'], 'subsection': table['subsection'], 'headers': table['headers'], 'sourceCells': r['cells'], 'runtimeScope': ti in relevant[app], 'evidence': []}
            if item['id'] in notes:
                status, note = notes[item['id']]
                if status == 'API组合':
                    checks = []
                    for name in note.split():
                        d = next((a for a in api_details[app] if a['api'] == name), None)
                        assert d, (app, name)
                        p = d['probe']; checks.append(f"{name}: {p.get('outcome', '未捕获')}" + (f" ({p['error']})" if p.get('error') else '') + f"；原业务 public 调用样本 {len(d['publicBusinessSamples'])}")
                    status, note = '分项结果', ' / '.join(checks) + '。定位为代理城市近似，LAN/录屏为标记模拟；事件注册不等于真实事件。详见 wx-api-checks.json。'
                item.update(status=status, conclusion=note)
                item['evidence'] = [f'{app}-evidence.json', 'wx-api-checks.json']
            elif app == 'pdd' and ti == 6:
                f = pdd_fields[int(item['id'][-3:]) - 1]
                item.update(status=f['status'], conclusion=f['field'] + '：' + f['conclusion'])
                item['evidence'] = ['pdd-fields-verification.json', 'pdd-wire.json']
            elif app == 'pdd' and ti == 9:
                name = r['cells'][1].removeprefix('wx.')
                d = next(a for a in api_details[app] if a['api'] == name)
                p = d['probe']
                item.update(status='分项结果', conclusion=f"{name} SDK探针={p.get('outcome', '未捕获')}" + (f"；{p['error']}" if p.get('error') else '') + f"；原业务 public 样本={len(d['publicBusinessSamples'])}。PDD 在附加调试器前缓存的函数引用可能不命中；未观察不能判未调用。共享 native 实际调用另存证，真实线上字段见46项表。")
                item['evidence'] = ['wx-api-checks.json', 'pdd-evidence.json', 'pdd-fields-verification.json']
            elif app == 'pdd' and ti == 7:
                module = r['cells'][0]
                seen = [m for m in paths[app]['moduleExecution'] if m['module'] in module or module in m['module']]
                item.update(status='局部验证' if seen else '静态参照', conclusion=f"{module}：" + ('原模块有函数执行证据。' if seen else '该模块没有单独 V8 函数执行证据；可能为闭包内聚合，不能靠文件存在判通过。') + ' 新包源码定位/哈希与原模块覆盖另存；报告的新旧字节一致/原始SHA前缀不以重编译define文本哈希代替，未重算旧包对比。')
                item['evidence'] = ['pdd-evidence.json']
            elif app == 'pdd' and ti == 8:
                item.update(status='静态参照', conclusion=f"报告负项：{r['cells'][0]}。当前运行窗口没有该新增集成证据；不把‘未观察’当全树缺失证明，也不将未引入能力列为应补的运行时函数。")
            else:
                assert not item['runtimeScope'], item['id']
                item.update(status='静态参照/不作E2E判定', conclusion='保留原报告该行描述供逐项追溯。此行为版本/文件/编译噪声/接口清单或范围说明，非本次指纹运行判定；没有旧包重算及该业务完整上下文，不声称新旧比较或该功能已E2E通过。')
            all_rows.append(item)
assert len(all_rows) == 541 and len({r['id'] for r in all_rows}) == 541
assert sum(r['runtimeScope'] for r in all_rows) == 184
write('report-items', all_rows)

for app in main:
    a, p, m = main[app], paths[app], api_matrix[app]
    # Export metadata only, never cookies, raw encoded payloads, credentials or identity tokens.
    request_fields = collections.Counter(f['name'] for q in p['observation']['requestFields'] for f in q['fields'] if f.get('nonEmpty'))
    evidence = {'id': a['id'], 'appid': a['appid'], 'version': a['version'], 'checkedAt': a['checkedAt'], 'sdkAvailableMs': a['sdkAvailableMs'], 'templateFields': m['sourceFieldChecks'], 'templateMismatches': m['sourceMismatches'], 'nativeReadChecks': m['nativeReadChecks'], 'nativeReadMismatches': m['nativeReadMismatches'], 'uaMatches': m['uaMatches'], 'wxEcho': m['wxEcho'], 'rendererEcho': m['rendererEcho'], 'snapshotUnchanged': m['snapshotUnchanged'], 'businessErrors': a['business']['errors'], 'moduleExecution': p['moduleExecution'], 'sourceModules': m['sourceModules'], 'eventRegistrations': a['observed']['registrations'], 'diagnostics': a['observed']['diagnostics'], 'steps': p['steps'], 'events': p['observation']['events'], 'nonEmptyRequestFieldOccurrences': dict(request_fields), 'countsAreBoundedObservation': True, 'nativeCallSampleCount': len(p['observation']['calls']), 'nativeCallSampleCap': 10000, 'nativeCountsTruncated': len(p['observation']['calls']) >= 10000, 'consumerBreakpoints': p['consumerBreakpoints'], 'memberConsumerDryRuns': p.get('memberConsumerDryRuns', []), 'guardedRequests': p['observation']['guarded'], 'serializerInputs': p['serializer'], 'observerErrors': p['errors'], 'applicationResponseStatusCounts': [dict(status=k[0], application=json.loads(k[1]), count=v) for k,v in collections.Counter((r.get('status'), json.dumps(r.get('application',{}),sort_keys=True)) for r in p['observation']['responses'] if 'trafficId' in r).items()]}
    write(app + '-evidence', evidence)
    for suffix in ['business.png']:
        f = source / (a['id'] + '.png')
        if f.exists(): (out / f'{app}-{suffix}').write_bytes(f.read_bytes())
    report = [f'# {app}：逐行验证', '', f"设备 `{a['id']}`，appid `{a['appid']}`，包版本 `{a['version']}`。", '', '源报告中的新旧差异结论与本轮运行验证分列；未完成的条件明确保留。', '']
    for t in tables[app]:
        report.extend([f"## {t['section']} / {t['subsection']} / {t['id']}", '', '| ID | 报告项目 | 本轮结论 | 依据与限制 |', '|---|---|---|---|'])
        for r in [r for r in all_rows if r['app'] == app and r['id'].split('-T')[1].split('-')[0] == t['id'].rsplit('-', 1)[1].zfill(2)]:
            esc = lambda s: str(s).replace('|', '\\|').replace('\n', ' ')
            report.append('| ' + ' | '.join(map(esc, [r['id'], ' / '.join(r['sourceCells']), r['status'], r['conclusion']])) + ' |')
        report.append('')
    (out / (app + '.md')).write_text('\n'.join(report))

summary = {'checkedAt': read('devices-ui')['checkedAt'], 'deletedDevices': len(reset['deleted']), 'createdDevices': len(plan['devices']), 'reportRows': len(all_rows), 'runtimeRelevantRows': sum(r['runtimeScope'] for r in all_rows), 'byApp': {a: {'rows': sum(r['app'] == a for r in all_rows), 'runtimeRelevantRows': sum(r['app'] == a and r['runtimeScope'] for r in all_rows)} for a in main}, 'sourceFieldChecks': matrix['sourceFieldChecks'], 'sourceMismatches': matrix['sourceMismatches'], 'nativeReadChecks': matrix['nativeReadChecks'], 'nativeReadMismatches': matrix['nativeReadMismatches'], 'pddFields': len(pdd_fields), 'pddActualPackets': len(wire['samples']), 'pddEmptyClassification': dict(collections.Counter(f['status'] for f in pdd_fields)), 'pddWireMappingChecks': sum(len(s.get('mappingChecks', [])) for s in wire['samples']), 'pddLiveGeometry': wire.get('liveGeometry'), 'pddWireMappingMismatches': [c for s in wire['samples'] for c in s.get('mappingChecks', []) if not c['matched']], 'allBusinessPassed': False}
write('summary', summary)
# Keep the older 72-entry matrix as supplemental evidence, remove its stale PDD source labels.
# The exhaustive report-items/pdd-fields-verification documents take precedence.
(out / 'matrix.json').unlink(missing_ok=True)
(out / 'pdd-serializer.json').unlink(missing_ok=True)
print(json.dumps(summary, ensure_ascii=False))
