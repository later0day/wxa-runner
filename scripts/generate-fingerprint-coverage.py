"""Build a traceable inventory from all four HTML reports, including non-table prose.
Refresh with scripts/extract-diff-report-tables.py first. No runtime-pass claims here.
"""
import hashlib,json,re
from html.parser import HTMLParser
from pathlib import Path
root=Path(__file__).resolve().parent.parent
src=root/'logs/full-diff-business-2026-12-11'
out=root/'packages/core/src/platform/fingerprintCoverageCatalog.json'
tables=json.loads((src/'report-tables.json').read_text())
sources=json.loads((src/'sources.json').read_text())
class Text(HTMLParser):
 def __init__(self): super().__init__();self.skip=0;self.table=0;self.outside=[];self.visible=[]
 def handle_starttag(self,t,a):
  if t in ['script','style']:self.skip+=1
  if t=='table':self.table+=1
 def handle_endtag(self,t):
  if t in ['script','style']:self.skip-=1
  if t=='table':self.table-=1
 def handle_data(self,s):
  if not self.skip and s.strip():
   v=re.sub(r'\s+',' ',s).strip();self.visible.append(v)
   if not self.table:self.outside.append(v)
reports=[];records=[]
names={'jd':('京东','899 → 900'),'pdd':('拼多多','1877 → 1878'),'meituan':('美团','1598 → 1599'),'xiaoxiang':('小象超市','703 → 704')}
for source in sources:
 app=source['name'];raw=(src/'sources'/f'{app}.html').read_bytes()
 assert hashlib.sha256(raw).hexdigest()==source['sha256']
 p=Text();p.feed(raw.decode('utf8'))
 reports.append({**source,'label':names[app][0],'versions':names[app][1],'visibleText':'\n'.join(p.visible),'tableCount':len(tables[app]),'rowCount':sum(len(t['rows']) for t in tables[app]),'proseCount':len(p.outside)})
 for t in tables[app]:
  for r in t['rows']:records.append({'id':r['id'],'app':app,'kind':'table','section':t['section'],'subsection':t['subsection'],'headers':t['headers'],'cells':r['cells']})
 for i,text in enumerate(p.outside,1):records.append({'id':f'{app}-P{i:03}','app':app,'kind':'prose','section':'表格外正文','subsection':'','headers':['原文'],'cells':[text]})
items=[]
def add(key,category,mode,terms,paths=(),note='',apis=()):
 items.append({'id':key,'category':category,'mode':mode,'terms':list(terms),'paths':list(paths),'apis':list(apis),'note':note})
def group(category,mode,fields,note,api):
 for field in fields.split():add('template.'+field,category,mode,[field],['systemInfo.'+field],note,api.split())
group('系统与设备','template','brand model system platform benchmarkLevel abi deviceAbi cpuType mode','设备信息接口按模板映射；缺值会使用运行器默认值。','getDeviceInfo getSystemInfoSync')
group('系统与设备','template','version language theme fontSizeSetting fontSizeScaleFactor appName translateLanguage host enableDebug','微信版本/语言等来自模板；enableDebug 可在设备会话中修改。','getAppBaseInfo getSystemInfoSync')
group('权限与开关','template','albumAuthorized bluetoothAuthorized cameraAuthorized locationAuthorized locationReducedAccuracy microphoneAuthorized notificationAuthorized notificationAlertAuthorized notificationBadgeAuthorized notificationSoundAuthorized phoneCalendarAuthorized bluetoothEnabled locationEnabled wifiEnabled microphoneEnabled deviceOrientation','按 API 契约映射；旧接口布尔与新接口枚举转换。配置值不是操作系统实采证明。','getAppAuthorizeSetting getSystemSetting getSystemInfoSync')
group('屏幕与几何','geometry','pixelRatio screenWidth screenHeight statusBarHeight safeArea windowWidth windowHeight screenTop safeAreaInsets windowTop windowBottom','屏幕/状态栏/安全区参与外壳计算，窗口高度随导航栏和 tabBar 变化；不直接照抄旧采集窗口。','getWindowInfo getSystemInfoSync')
add('ua','系统与设备','template',['userAgent','user_agent','RendererUA','rendererUserAgent'],['userAgent'],'用于 wx Renderer UA、逻辑层 UA 和业务 HTTP UA；不等于浏览器底层指纹伪装。',['getRendererUserAgent'])
add('memory','系统与设备','template',['memorySize','memory_size'],['memorySize'],'独立内存列优先于 systemInfo.memorySize。',['getDeviceInfo'])
add('sdk','系统与设备','runtime',['SDKVersion','mpLibVer'],['systemInfo.SDKVersion'],'始终为实际基础库版本；模板中的旧版本只作来源信息。',['getAppBaseInfo'])
add('network','网络与代理','template',['networkType','network','hasSystemProxy','signalStrength','weakNet'],['network','systemInfo.network','systemInfo.networkType'],'独立网络列优先；离线状态与实际代理绑定覆盖相应模板值。',['getNetworkType'])
add('battery','电量与亮度','template',['batteryInfo','batteryinfo','batteryLevel','isCharging','isLowPowerModeEnabled'],['systemInfo.batteryLevel','systemInfo.isCharging','systemInfo.battery'],'支持模板或嵌套 battery；无数据默认 100/true，不算实采。',['getBatteryInfo'])
add('brightness','电量与亮度','template',['brightness','screenBrightness'],['systemInfo.brightness','systemInfo.screenBrightness'],'模板初始值，设备独立保存修改；无数据默认 0.8。',['getScreenBrightness'])
add('location','位置与 Wi-Fi','conditional',['location','locations','longitude','latitude','getLocation'],['systemInfo.location','systemInfo.locations'],'可配置坐标；设备可启用代理出口城市估算，精度 50km；模板覆盖数不包含设备派生配置。',['getLocation'])
add('wifi','位置与 Wi-Fi','conditional',['wifi','wifiList','SSID','BSSID','getConnectedWifi'],['systemInfo.wifi'],'需完整 SSID/BSSID 并先 startWifi；仅 network=wifi 不算 Wi-Fi 详情有值。',['startWifi','getConnectedWifi'])
add('localip','网络与代理','conditional',['localip','localIp','localIPAddress','netmask'],['systemInfo.localIPAddress','systemInfo.localip'],'支持显式模板配置或设备持久化随机 LAN；不是代理出口 IP。',['getLocalIPAddress'])
add('accessibility','原生能力','conditional',['isOpenAccessibility','checkIsOpenAccessibility'],['systemInfo.isOpenAccessibility'],'配置布尔状态可返回；没有配置明确失败。',['checkIsOpenAccessibility'])
add('recording','录屏与事件','simulation',['sRecord','getScreenRecordingState','simulatedRecordingState'],[],'统一 off；固定模拟策略，不由模板覆盖，不代表真实录屏检测。',['getScreenRecordingState'])
for key,terms,note,apis in [
 ('sensor',['accelerometer','accelerometerData','deviceMotion','deviceMotionData','gyroscope','gyroscopeData','compass','compassSequence','gyroScopeSequence','cpsSequence','grsSequence','getFingerSensor'],'浏览器事件桥和单位转换；无实际样本明确失败，不能用静态模板替代。',['startAccelerometer','onAccelerometerChange','startGyroscope','startCompass','startDeviceMotionListening']),
 ('capture',['sCapture','record','onUserCaptureScreen','onScreenRecordingStateChanged'],'监听注册不等于真实截图/录屏事件发生；不伪造事件。',['onUserCaptureScreen','onScreenRecordingStateChanged']),
 ('behavior',['touch','touchmove','move','modelMove','inputEvents','CRC32','kbHeight','WINDOW_RESIZE','appLifeCL','mmWar','onMemoryWarning'],'来自业务采集器及真实浏览器交互/生命周期；空数组、注册成功与默认 0 不能算有效采样。',['onMemoryWarning','onWindowResize','onKeyboardHeightChange']),
 ('storage',['storage','storageinfo','cookie','getStorageSync','setStorageSync','getStorageInfoSync','getClipboardData','setClipboardData'],'设备隔离存储、Cookie 和虚拟剪贴板；由业务运行产生，不是模板字段。',['getStorageSync','setStorageSync','getStorageInfoSync','getClipboardData','setClipboardData']),
 ('canvas',['createOffscreenCanvas'],'浏览器实际画布；不承诺微信真机 GPU/WebGL 指纹一致。',['createOffscreenCanvas']),
 ('wake',['setKeepScreenOn'],'使用浏览器 Wake Lock；不支持或无权限明确失败。',['setKeepScreenOn']),
 ('identity',['jsCode','uid','ogid','loginFlag','apiLoginFlag','wxSessionState','shareTicket','openId','unionId','openIdToken','x-auth-token','weappsilentlogin','riskcheck','getUserProfile'],'真实 code API/身份和业务会话来源；code API 已配置不等于账号、会话、用户资料或金融身份全部有效。',['login','checkSession','getUserProfile']),
 ('launch',['scene','qUrl','sLink','enterOptions','pages','app','appVersion','reportVersion','reportTimestamp','wxenv'],'原程序常量、时钟、页面栈及启动上下文；模板不覆盖，不伪造分享票据。',[]),
 ('integrity',['hooks','hookFuncs','searchLies','wmpf','serialNum','keysWmpf','FKGJ'],'原业务完整性/WMPF 检查结果；空对象和空列表不代表有效或检测通过。',[]),
 ('native',['getRiskControlFingerprint','Soter'],'微信原生风险凭据/生物认证不可用；不生成替代凭据，支持能力列表可为空。',['getRiskControlFingerprint','startSoterAuthentication']),
 ('signature',['h5st','params-sign','mtgsig','wxMtgsigToken','anti_content','anti-content','risk_request','xcx_version'],'原业务签名算法与上下文计算；有值不代表服务端验签/风控接受。',[]),
 ('dfp',['rfp','getFinger','getFingerAsync','getFingerPrint','getFingerExt','getSiua','getWxFingerprintToken','fingerprint','Fingerprint','fingerSdk','jsguard','jsdfp','dfp','dfpcc','shuzilm','fdevid','dfp_finger','dfp_finger_length','dfp_finger_type','eid','x-api-eid-token','fm.min-1.1.2.6','js-security-jdxcx','wxFingerprintToken','fingerPrintData','3ak','_stm','pfb','getAntiContent'],'原业务指纹 SDK 生成/上报；不将服务器 token、原生凭据或 SDK 运行结果写成静态模板。',[]),
 ('challenge',['captcha','risk','Risk','JcapPlugin','jcapWebview','my_pages','uap','getFingerPrint','verify_auth_token','verifyAuthToken','RISK_CONTROL_ROUTE','yoda','VerifyAuthToken'],'真实挑战、插件、任务和恢复流程依赖业务上下文；静态声明与进入页面不等于验收。',[]),
 ('consume',['nb_fingerprint','fingerprint','signPlatform','getMemberSign','setCommonParams','contract/deductSign','purchase-process','payByDeductSign','requestDeductSign','paySignInfo','withOrderMemberCardSignAndPay','buyScene','poiId','cardId'],'小象新增签约/会员卡/支付消费点，需真实 DFP、位置、平台与业务上下文；不能靠静态模板判通过。',[]),
 ('telemetry',['JDReport','cokeSwith__','guardSample','rfp_is_empty','_pack','reportKeyValue','wxPaySdkInfo','h5Fingerprint','getFingerPrint','guardSample'],'原 SDK 埋点、采样和周期策略；mock 原生报告只保留本地。',[]),
]:
 mode={'sensor':'event','capture':'event','behavior':'event','storage':'runtime','canvas':'runtime','wake':'conditional','identity':'identity','launch':'business','integrity':'business','native':'unsupported','signature':'business','dfp':'business','challenge':'business','consume':'business','telemetry':'business'}[key]
 for term in terms:add(key+'.'+term,{'sensor':'传感器','capture':'录屏与事件','behavior':'行为与生命周期','storage':'存储与剪贴板','identity':'身份与会话','native':'原生能力','consume':'业务消费链'}.get(key,'业务 SDK 与风控'),mode,[term],[],note,apis)
# Explicit wx API inventory; absent SDK mentions remain in references (e.g. zero counts).
wx_names='createOffscreenCanvas getAppBaseInfo getBatteryInfo getClipboardData getConnectedWifi getDeviceInfo getLocalIPAddress getLocation getNetworkType getRendererUserAgent getRiskControlFingerprint getScreenBrightness getScreenRecordingState getStorageInfoSync getStorageSync getSystemInfo getSystemInfoAsync getSystemInfoSync getUserProfile getWindowInfo onAccelerometerChange onMemoryWarning onNetworkStatusChange onScreenRecordingStateChanged onUserCaptureScreen setClipboardData setKeepScreenOn setStorageSync startAccelerometer'.split()
for api in wx_names:
 providers=[i for i in items if api in i['apis']]
 provider=next((i for i in providers if i['mode'] not in ['unsupported','business']), providers[0] if providers else None)
 if api in ['getSystemInfo','getSystemInfoAsync','getSystemInfoSync','getDeviceInfo','getWindowInfo','getAppBaseInfo']:
  provider={'mode':'template','paths':['systemInfo'],'note':'聚合/分组系统接口：含模板值、默认值和运行时派生值；非空不能证明完整。'}
 if api=='onNetworkStatusChange':provider={'mode':'event','paths':[],'note':'真实浏览器 online/offline/change 事件；不是模板的静态网络值。'}
 assert provider,api
 add('api.'+api,'wx API',provider['mode'],[api],provider['paths'],provider['note'],[api])
add('jd.login-modules','身份与会话','identity',['login.js','loginv1.js','gateway.js'],[],'京东真实登录及灰度链，模板不生成身份。')
add('pdd.modules','业务 SDK 与风控','business',['26.js','39.js','40.js','44.js','67.js'],[],'原 SDK 采集/请求/登录/事件模块；记录模块证据，不当作独立设备属性。')
add('plugin-scope','业务 SDK 与风控','business',['requirePlugin','Jcap','数盟','同盾'],[],'插件声明和未集成声明是审计范围信息，不据关键词出现宣称原生能力已实现。')
# 46 slots remain independent even when sharing a provider.
slot_groups={
 'sys':'template','batteryInfo':'battery','networkType':'network','deviceInfo':'template','rendererUserAgent':'ua','brightness':'brightness',
 'location':'location','localip':'localip','sRecord':'recording','sCapture':'capture','record':'capture','isOpenAccessibility':'accessibility',
 **{k:'identity' for k in 'jsCode uid ogid loginFlag apiLoginFlag wxSessionState shareTicket'.split()},
 **{k:'sensor' for k in 'accelerometerData deviceMotionData gyroscopeData cpsSequence grsSequence'.split()},
 **{k:'behavior' for k in 'move modelMove inputEvents appLifeCL kbHeight mmWar'.split()},
 **{k:'integrity' for k in 'FKGJ hooks serialNum keysWmpf hookFuncs'.split()},
 **{k:'launch' for k in 'reportVersion reportTimestamp scene app appVersion pages enterOptions qUrl sLink wxenv'.split()},'cookie':'storage'}
pdd=[]
for r in tables['pdd'][5]['rows']:
 num,field,condition,_=r['cells'];provider=slot_groups[field]
 related=next((x for x in items if x['id']==provider or x['id'].startswith(provider+'.')),None)
 if provider=='template':related={'mode':'template','paths':['systemInfo'],'note':'聚合多个模板字段和运行时派生值，不按一个非空对象判定完整。','apis':['getSystemInfoSync','getDeviceInfo']}
 pdd.append({'number':int(num),'field':field,'condition':condition,'sourceId':r['id'],'provider':provider,'mode':related['mode'],'paths':related['paths'],'note':related['note']})
assert len(pdd)==46 and set(slot_groups)=={p['field'] for p in pdd}
def matches(term,text):return re.search(r'(?<![A-Za-z0-9_])'+re.escape(term)+r'(?![A-Za-z0-9_])',text) is not None
for item in items:
 item['references']=[r['id'] for r in records if any(matches(t,' '.join(r['cells'])) for t in item['terms']+item['apis'])]
 item['apps']=sorted({r.split('-')[0] for r in item['references']})
# All rows retained; unlinked source records are visible for manual review, never silently dropped.
for r in records:
 r['itemIds']=[i['id'] for i in items if r['id'] in i['references']]
 if r['app']=='pdd' and r['id'].startswith('pdd-T06-'):
  r['slot']=int(r['cells'][0])
 r['scope']='linked' if r['itemIds'] or r.get('slot') else 'context'
 r['scopeNote']='已关联清单；出现/计数不等于实际使用或运行通过' if r['scope']=='linked' else '原文保留：版本、文件、编译、业务上下文或范围说明；不单独计为设备指纹属性'
result={'schemaVersion':1,'generatedAt':'2026-12-11','reports':reports,'records':records,'items':items,'pddSlots':pdd,'counts':{'tableRows':sum(r['kind']=='table' for r in records),'proseFragments':sum(r['kind']=='prose' for r in records)}}
assert result['counts']['tableRows']==541
out.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({'items':len(items),'pddSlots':len(pdd),'counts':result['counts'],'unlinkedRows':sum(r['kind']=='table' and not r['itemIds'] for r in records)},ensure_ascii=False))
