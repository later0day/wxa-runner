import { randomInt } from 'node:crypto';
import { isIP } from 'node:net';

/** Generated once per device, never a claim about a physical LAN or recorder. */
export function generateEnvironment(input: any, old: any = {}) {
  for (const key of ['proxyLocation', 'randomLocalIP', 'randomRecording'])
    if (typeof input[key] !== 'boolean') throw new Error(key + ' 必须为 boolean');
  return {
    schemaVersion: 1,
    source: 'simulation',
    proxyLocation: input.proxyLocation,
    ...(input.randomLocalIP
      ? { localIPAddress: old.localIPAddress || { localip: `192.168.${randomInt(1, 255)}.${randomInt(2, 255)}`, netmask: '255.255.255.0' } }
      : {}),
    // Legacy randomRecording is accepted for API compatibility; recording is always off.
    recordingState: 'off'
  };
}

/** Approximate WGS84→GCJ02 conversion; outside mainland bounds use WGS84. */
export function gcj02(latitude: number, longitude: number) {
  if (longitude < 72.004 || longitude > 137.8347 || latitude < 0.8293 || latitude > 55.8271) return { latitude, longitude };
  const x = longitude - 105,
    y = latitude - 35,
    pi = Math.PI;
  const common = ((20 * Math.sin(6 * x * pi) + 20 * Math.sin(2 * x * pi)) * 2) / 3;
  let lat = -100 + 2 * x + 3 * y + 0.2 * y * y + 0.1 * x * y + 0.2 * Math.sqrt(Math.abs(x)) + common;
  lat +=
    ((20 * Math.sin(y * pi) + 40 * Math.sin((y / 3) * pi)) * 2) / 3 +
    ((160 * Math.sin((y / 12) * pi) + 320 * Math.sin((y * pi) / 30)) * 2) / 3;
  let lon = 300 + x + 2 * y + 0.1 * x * x + 0.1 * x * y + 0.1 * Math.sqrt(Math.abs(x)) + common;
  lon +=
    ((20 * Math.sin(x * pi) + 40 * Math.sin((x / 3) * pi)) * 2) / 3 +
    ((150 * Math.sin((x / 12) * pi) + 300 * Math.sin((x / 30) * pi)) * 2) / 3;
  const rad = (latitude * pi) / 180,
    magic = 1 - 0.006693421622965943 * Math.sin(rad) ** 2,
    root = Math.sqrt(magic);
  return {
    latitude: latitude + (lat * 180) / ((6335552.717000426 / (magic * root)) * pi),
    longitude: longitude + (lon * 180) / ((6378245 / root) * Math.cos(rad) * pi)
  };
}

export async function resolveEnvironment(profile: any, environment: any, send: typeof fetch) {
  if (!environment) return { profile: { ...profile, systemInfo: { ...profile.systemInfo, simulatedRecordingState: 'off' } }, environment };
  const info = { ...profile.systemInfo };
  const next = { ...environment, recordingState: 'off' };
  if (environment.proxyLocation) {
    const response = await send('https://ipwho.is/', { signal: AbortSignal.timeout(10000) });
    if (!response.ok) throw Error('代理定位查询失败：HTTP ' + response.status);
    const geo = (await response.json()) as any;
    if (
      geo.success !== true ||
      !isIP(geo.ip) ||
      !Number.isFinite(geo.latitude) ||
      Math.abs(geo.latitude) > 90 ||
      !Number.isFinite(geo.longitude) ||
      Math.abs(geo.longitude) > 180
    )
      throw Error('代理定位返回数据无效');
    const verification = await send('https://httpbin.org/ip', { signal: AbortSignal.timeout(10000) });
    const exit = verification.ok ? ((await verification.json()) as any) : undefined;
    if (exit?.origin !== geo.ip) throw Error('代理出口不一致或校验失败：需要固定出口/粘性会话，已阻止启动');
    // Coarse city-level estimate, not GPS accuracy. No cached/direct fallback.
    info.locations = {
      wgs84: { type: 'wgs84', latitude: geo.latitude, longitude: geo.longitude, accuracy: 50000 },
      gcj02: { type: 'gcj02', ...gcj02(geo.latitude, geo.longitude), accuracy: 50000 }
    };
    delete info.location;
    next.geo = {
      ip: geo.ip,
      city: String(geo.city || ''),
      country: String(geo.country || ''),
      latitude: geo.latitude,
      longitude: geo.longitude,
      checkedAt: new Date().toISOString(),
      source: 'proxy-ip-estimate',
      exitValidation: 'two-independent-observations-match',
      coordinateAssumption: 'wgs84; approximate gcj02 derived'
    };
  }
  if (environment.localIPAddress) info.localIPAddress = { ...environment.localIPAddress };
  info.simulatedRecordingState = 'off';
  return { profile: { ...profile, systemInfo: info }, environment: next };
}
