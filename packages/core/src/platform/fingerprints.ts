import { createHash } from 'node:crypto';
import { parse } from 'csv-parse/sync';
import { isIP } from 'node:net';
import { fingerprintReference } from './fingerprintReference';

function canonical(value: any): string {
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
  if (value && typeof value === 'object')
    return (
      '{' +
      Object.keys(value)
        .sort()
        .map(k => JSON.stringify(k) + ':' + canonical(value[k]))
        .join(',') +
      '}'
    );
  return JSON.stringify(value);
}
export function fingerprint(input: any) {
  let info = input.systemInfo ?? input.system_info ?? {};
  if (typeof info === 'string') {
    let text = info;
    for (let depth = 0; depth < 4; depth++) {
      try {
        info = JSON.parse(text);
        if (typeof info === 'string') {
          text = info;
          continue;
        }
        break;
      } catch {
        text = text.replace(/\\\\"/g, '"').replace(/\\"/g, '"');
      }
    }
  }
  if (!info || typeof info !== 'object' || Array.isArray(info)) throw new Error('system_info 不是有效 JSON 对象');
  const ua = String(input.userAgent ?? input.user_agent ?? '').trim();
  if (!ua || /[\r\n]/.test(ua)) throw new Error('user_agent 必填且不能换行');
  for (const key of ['screenWidth', 'screenHeight', 'pixelRatio']) if (!(Number(info[key]) > 0)) throw new Error(key + ' 必须为正数');
  const rawNetwork = input.network && input.network !== 'null' ? input.network : (info.networkType ?? info.network?.networkType);
  const network = rawNetwork == null || rawNetwork === 'null' ? 'unknown' : String(rawNetwork).toLowerCase();
  if (!['wifi', '2g', '3g', '4g', '5g', 'none', 'unknown'].includes(network)) throw new Error('无效网络类型');
  const memory = Number(
    (input.memorySize !== '' ? input.memorySize : undefined) ??
      (input.memory_size !== '' ? input.memory_size : undefined) ??
      info.memorySize ??
      0
  );
  if (!Number.isFinite(memory) || memory < 0) throw new Error('无效内存');
  for (const key of ['brightness', 'screenBrightness']) {
    if (info[key] !== undefined && (!Number.isFinite(info[key]) || info[key] < 0 || info[key] > 1))
      throw new Error(key + ' 必须为 0–1 的数字');
  }
  const validateLocation = (location: any, label: string) => {
    if (
      !location ||
      !Number.isFinite(location.latitude) ||
      Math.abs(location.latitude) > 90 ||
      !Number.isFinite(location.longitude) ||
      Math.abs(location.longitude) > 180
    )
      throw new Error(label + ' 经纬度无效');
    if (location.type !== undefined && !['wgs84', 'gcj02'].includes(location.type)) throw new Error(label + '.type 必须为 wgs84 或 gcj02');
    for (const key of ['speed', 'accuracy', 'altitude', 'verticalAccuracy', 'horizontalAccuracy'])
      if (
        location[key] !== undefined &&
        (!Number.isFinite(location[key]) || (['accuracy', 'verticalAccuracy', 'horizontalAccuracy'].includes(key) && location[key] < 0))
      )
        throw new Error(label + '.' + key + ' 无效');
  };
  if (info.location !== undefined) validateLocation(info.location, 'location');
  if (info.locations !== undefined) {
    if (!info.locations || typeof info.locations !== 'object' || Array.isArray(info.locations) || !Object.keys(info.locations).length)
      throw new Error('locations 必须为按坐标系区分的定位对象');
    for (const [type, location] of Object.entries(info.locations) as Array<[string, any]>) {
      if (!['wgs84', 'gcj02'].includes(type) || location?.type !== type) throw new Error('locations 坐标系不一致');
      validateLocation(location, 'locations.' + type);
    }
  }
  if (info.batteryLevel !== undefined && (!Number.isFinite(info.batteryLevel) || info.batteryLevel < 0 || info.batteryLevel > 100))
    throw new Error('batteryLevel 必须为 0–100 的数字');
  if (info.isCharging !== undefined && typeof info.isCharging !== 'boolean') throw new Error('isCharging 必须为 boolean');
  if (info.isLowPowerModeEnabled !== undefined && typeof info.isLowPowerModeEnabled !== 'boolean')
    throw new Error('isLowPowerModeEnabled 必须为 boolean');
  if (info.isOpenAccessibility !== undefined && typeof info.isOpenAccessibility !== 'boolean')
    throw new Error('isOpenAccessibility 必须为 boolean');
  if (info.wifi !== undefined) {
    const wifi = info.wifi?.wifi || info.wifi;
    if (!wifi || typeof wifi.SSID !== 'string' || !wifi.SSID || typeof wifi.BSSID !== 'string' || !wifi.BSSID)
      throw new Error('wifi 必须包含 SSID 和 BSSID');
  }
  const local = info.localIPAddress ?? info.localip;
  if (local !== undefined && (!local || !isIP(typeof local === 'string' ? local : local.localip || '')))
    throw new Error('本地 IP 格式无效');
  const netmask = typeof local === 'object' ? local?.netmask : info.netmask;
  if (netmask !== undefined && netmask !== '') {
    if (typeof netmask !== 'string' || isIP(netmask) !== 4) throw new Error('netmask 必须为 IPv4 子网掩码');
    const bits = netmask
      .split('.')
      .map((n: string) => Number(n).toString(2).padStart(8, '0'))
      .join('');
    if (!/^1*0*$/.test(bits)) throw new Error('netmask 必须为连续子网掩码');
  }
  const reference = input.reference
    ? fingerprintReference(typeof input.reference === 'string' ? JSON.parse(input.reference) : input.reference)
    : undefined;
  const normalized = { userAgent: ua, systemInfo: info, network, memorySize: memory };
  return {
    ...normalized,
    ...(reference ? { reference } : {}),
    name: String(input.name || [info.model, info.system, info.version].filter(Boolean).join(' · ')),
    hash: createHash('sha256')
      .update(canonical({ ...normalized, ...(reference ? { referenceKind: reference.kind } : {}) }))
      .digest('hex'),
    raw: input.raw ?? input
  };
}
/** Some captured profiles report a zero status bar alongside a positive safe
 * area. Keep the source snapshot, but reserve that inset in runtime geometry. */
export function fingerprintWindowInsets(info: Record<string, any>) {
  const height = Number(info.screenHeight);
  const inset = (value: unknown) => {
    const n = Number(value);
    return Number.isFinite(n) && n >= 0 && n < height ? n : 0;
  };
  const statusBarHeight = inset(info.statusBarHeight) || inset(info.safeArea?.top);
  const bottom = Number(info.safeArea?.bottom);
  return {
    statusBarHeight,
    safeAreaBottom: Number.isFinite(bottom) && bottom > statusBarHeight && bottom <= height ? height - bottom : 0
  };
}

export function fingerprintCsv(text: string) {
  const valid: any[] = [],
    errors: any[] = [];
  const rows = parse(text, {
    columns: true,
    bom: true,
    skip_empty_lines: true,
    info: true,
    relax_column_count: true,
    skip_records_with_error: true,
    on_skip: (error: any) => {
      errors.push({ line: error.lines, error: error.message });
      return undefined;
    }
  });
  rows.forEach(({ record: row, info }: any) => {
    try {
      if (info.error) throw info.error;
      valid.push({ line: info.lines, ...fingerprint(row) });
    } catch (error) {
      errors.push({ line: info.lines, error: (error as Error).message });
    }
  });
  const unique = new Map<string, any>();
  for (const row of valid) if (!unique.has(row.hash)) unique.set(row.hash, row);
  return {
    total: valid.length + errors.length,
    valid: valid.length,
    duplicates: valid.length - unique.size,
    errors,
    templates: [...unique.values()]
  };
}
