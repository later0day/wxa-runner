import { fingerprint } from './fingerprints';

export const DEVICE_CAPTURE_KIND = 'wxa-device-capture';
const object = (value: any) => value && typeof value === 'object' && !Array.isArray(value);
// Only device measurements may enter a template. Login codes, identifiers,
// cookies, native risk tokens and sensor/event recordings are never replayed.
const fields = [
  'brand',
  'model',
  'system',
  'platform',
  'abi',
  'deviceAbi',
  'cpuType',
  'version',
  'SDKVersion',
  'language',
  'theme',
  'screenWidth',
  'screenHeight',
  'windowWidth',
  'windowHeight',
  'pixelRatio',
  'statusBarHeight',
  'screenTop',
  'safeArea',
  'deviceOrientation',
  'fontSizeSetting',
  'fontSizeScaleFactor',
  'memorySize',
  'batteryLevel',
  'benchmarkLevel',
  'modelLevel',
  'enableDebug',
  'host',
  'mode',
  'appName',
  'translateLanguage',
  'locationReducedAccuracy',
  'bluetoothEnabled',
  'wifiEnabled',
  'locationEnabled',
  'microphoneEnabled',
  'albumAuthorized',
  'bluetoothAuthorized',
  'cameraAuthorized',
  'locationAuthorized',
  'microphoneAuthorized',
  'notificationAuthorized',
  'notificationAlertAuthorized',
  'notificationBadgeAuthorized',
  'notificationSoundAuthorized',
  'phoneCalendarAuthorized'
];
const select = (value: any, keys: string[]) => Object.fromEntries(keys.filter(k => value?.[k] !== undefined).map(k => [k, value[k]]));

/** Client-declared capture, not hardware attestation. Import always creates a
 * separate template; existing device snapshots are never silently rewritten. */
export function deviceCapture(input: any, name?: string) {
  if (input?.kind !== DEVICE_CAPTURE_KIND || input.schemaVersion !== 1) throw new Error('不支持的真机采集格式');
  const timestamp = Date.parse(input.capturedAt);
  if (!Number.isFinite(timestamp) || timestamp > Date.now() + 300000) throw new Error('capturedAt 无效或晚于当前时间');
  if (!['wechat-device', 'devtools'].includes(input.environment)) throw new Error('必须声明采集环境 wechat-device 或 devtools');
  if (!object(input.results)) throw new Error('缺少采集结果 results');
  const results = input.results;
  const get = (api: string) => {
    const row = results[api];
    return row?.status === 'success' && object(row.value) ? row.value : undefined;
  };
  const info: Record<string, any> = {};
  for (const api of ['getSystemInfoSync', 'getDeviceInfo', 'getWindowInfo', 'getAppBaseInfo', 'getSystemSetting', 'getAppAuthorizeSetting'])
    Object.assign(info, select(get(api), fields));
  if (info.safeArea !== undefined) info.safeArea = select(info.safeArea, ['left', 'right', 'top', 'bottom', 'width', 'height']);
  if (object(info.host)) info.host = select(info.host, ['appId', 'version', 'env']);
  for (const [key, value] of Object.entries(info)) {
    if (['safeArea', 'host'].includes(key)) {
      if (object(value) && Object.values(value).some(v => v !== null && typeof v === 'object')) throw new Error(key + ' 不能包含嵌套对象');
    } else if (value !== null && typeof value === 'object') throw new Error(key + ' 必须为标量');
  }
  if (!['ios', 'android'].includes(info.platform) && input.environment === 'wechat-device')
    throw new Error('采集结果不是 iOS/Android 真机；开发者工具采集须声明 devtools');
  if (typeof info.model !== 'string' || !info.model.trim()) throw new Error('缺少采集机型');
  const network = get('getNetworkType');
  if (network) info.network = select(network, ['networkType', 'signalStrength', 'weakNet', 'hasSystemProxy']);
  const battery = get('getBatteryInfo');
  if (battery) {
    if (battery.level !== undefined) info.batteryLevel = battery.level;
    if (battery.isCharging !== undefined) info.isCharging = battery.isCharging;
    if (battery.isLowPowerModeEnabled !== undefined) info.isLowPowerModeEnabled = battery.isLowPowerModeEnabled;
  }
  const brightness = get('getScreenBrightness');
  if (brightness) info.brightness = brightness.value;
  const accessibility = get('checkIsOpenAccessibility');
  if (accessibility) info.isOpenAccessibility = accessibility.open;
  const wifi = get('getConnectedWifi');
  if (wifi) {
    if (!object(wifi.wifi)) throw new Error('Wi-Fi 采集结果缺少 wifi 对象');
    if (network?.networkType !== 'wifi') throw new Error('Wi-Fi 数据与采集网络类型不一致');
    if (info.wifiEnabled === false) throw new Error('Wi-Fi 已禁用，但采集结果包含已连接 Wi-Fi');
    info.wifi = select(wifi.wifi, ['SSID', 'BSSID', 'secure', 'signalStrength', 'frequency']);
  }
  const local = get('getLocalIPAddress');
  if (local) info.localIPAddress = select(local, ['localip', 'netmask']);
  for (const type of ['wgs84', 'gcj02']) {
    const location = get('getLocation:' + type);
    if (location) {
      if (location.type !== undefined && location.type !== type) throw new Error('定位结果与坐标系不一致');
      (info.locations ||= {})[type] = {
        ...select(location, ['latitude', 'longitude', 'speed', 'accuracy', 'altitude', 'verticalAccuracy', 'horizontalAccuracy']),
        type
      };
    }
  }
  if (info.locations && (info.locationEnabled === false || info.locationAuthorized === false || info.locationAuthorized === 'denied'))
    throw new Error('定位采集结果与权限或系统开关不一致');
  const warnings: string[] = [];
  if (input.environment === 'devtools') warnings.push('开发者工具采样，不是真机数据');
  if (Date.now() - timestamp > 86400000) warnings.push('采集已超过 24 小时；位置、Wi-Fi、IP、电量可能已变化');
  for (const [key, message] of Object.entries({ locations: '缺少定位采样', wifi: '缺少 Wi-Fi 详情', localIPAddress: '缺少本地 IP' }))
    if (!info[key]) warnings.push(message);
  if (info.isOpenAccessibility === undefined) warnings.push('缺少辅助功能状态');
  warnings.push('静态快照不提供实时传感器、截屏/录屏事件、微信身份或原生认证凭据');
  const profile = fingerprint({
    name,
    userAgent: get('getRendererUserAgent')?.userAgent,
    systemInfo: info,
    network: network?.networkType || 'unknown',
    memorySize: info.memorySize,
    raw: { kind: DEVICE_CAPTURE_KIND, capturedAt: input.capturedAt, environment: input.environment }
  });
  const capture = {
    capturedAt: new Date(timestamp).toISOString(),
    importedAt: new Date().toISOString(),
    environment: input.environment,
    attestation: 'client-declared',
    warnings,
    // No unknown values/errors/identity payloads are persisted in provenance.
    results: Object.fromEntries(
      Object.entries(results)
        .filter(([api]) =>
          [
            'getSystemInfoSync',
            'getDeviceInfo',
            'getWindowInfo',
            'getAppBaseInfo',
            'getSystemSetting',
            'getAppAuthorizeSetting',
            'getNetworkType',
            'getBatteryInfo',
            'getScreenBrightness',
            'getRendererUserAgent',
            'checkIsOpenAccessibility',
            'startWifi',
            'getConnectedWifi',
            'getLocalIPAddress',
            'getLocation:wgs84',
            'getLocation:gcj02'
          ].includes(api)
        )
        .map(([api, row]: [string, any]) => [api, { status: row?.status === 'success' ? 'success' : 'failed' }])
    )
  };
  return { ...profile, capture };
}
