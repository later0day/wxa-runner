import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';
import { deviceCapture } from '../../packages/core/src/platform/deviceCapture';
import { DeviceCapabilities } from '../../packages/core/src/runtime/host/api/deviceCapabilities';
const { collectDevice } = createRequire(import.meta.url)('../../examples/device-capture/collect.js');
import { captureFixture } from './deviceCapture.fixture';
const ok = (value: any) => ({ status: 'success', value });
describe('declared physical device snapshot import', () => {
  it('maps actual successful measurements including zeros and keeps coordinate systems separate at runtime', () => {
    const profile = deviceCapture(captureFixture(), 'Imported phone');
    expect(profile.memorySize).toBe(6144);
    expect(profile.systemInfo.cpuType).toBe('fixture-cpu');
    expect(profile.capture.attestation).toBe('client-declared');
    expect(profile.capture.warnings).toHaveLength(1);
    const state = new DeviceCapabilities({ device: { ...profile.systemInfo, fingerprint: profile } as any });
    const invoke = (api: string, args = {}) => state.apis()[api](args, { api } as any) as any;
    expect(invoke('getLocation')).toMatchObject({ latitude: 31.23, longitude: 121.47 });
    expect(invoke('getLocation', { type: 'gcj02' })).toMatchObject({ latitude: 31.24, longitude: 121.48 });
    expect(invoke('getBatteryInfo')).toMatchObject({ level: 0, isCharging: false, isLowPowerModeEnabled: true });
    expect(invoke('getScreenBrightness').value).toBe(0);
    expect(invoke('checkIsOpenAccessibility').open).toBe(false);
    expect(invoke('startWifi').errMsg).toContain(':ok');
    expect(invoke('getConnectedWifi').wifi.SSID).toBe('Controlled fixture');
    expect(invoke('getLocalIPAddress').localip).toBe('192.0.2.2');
    expect(invoke('getRiskControlFingerprint').errMsg).toContain(':fail');
    state.dispose();
  });
  it('retains missing/failed measurements without making up data; drops identity, errors and event recordings', () => {
    const input = captureFixture();
    for (const api of ['getConnectedWifi', 'getLocalIPAddress', 'checkIsOpenAccessibility', 'getLocation:wgs84', 'getLocation:gcj02'])
      input.results[api] = { status: 'failed', error: 'private error payload' };
    input.results.login = ok({ code: 'sensitive-code' });
    input.results.sensors = ok({ x: 123 });
    input.results.getDeviceInfo.value.uid = 'private-id';
    const profile = deviceCapture(input);
    expect(profile.systemInfo.locations).toBeUndefined();
    expect(profile.systemInfo.wifi).toBeUndefined();
    expect(profile.systemInfo.localIPAddress).toBeUndefined();
    expect(profile.capture.warnings.length).toBe(5);
    expect(JSON.stringify(profile)).not.toMatch(/private error payload|sensitive-code|private-id|"sensors"/);
    expect(profile.capture.results.getLocalIPAddress.status).toBe('failed');
  });
  it.each([
    [
      'future timestamp',
      (r: any) => {
        r.capturedAt = new Date(Date.now() + 3600000).toISOString();
      }
    ],
    [
      'UA absent',
      (r: any) => {
        delete r.results.getRendererUserAgent;
      }
    ],
    [
      'devtools mislabel',
      (r: any) => {
        r.results.getDeviceInfo.value.platform = 'devtools';
      }
    ],
    [
      'coordinate mismatch',
      (r: any) => {
        r.results['getLocation:wgs84'].value.type = 'gcj02';
      }
    ],
    [
      'coordinate range',
      (r: any) => {
        r.results['getLocation:wgs84'].value.latitude = 100;
      }
    ],
    [
      'invalid netmask',
      (r: any) => {
        r.results.getLocalIPAddress.value.netmask = '255.0.255.0';
      }
    ],
    [
      'invalid battery',
      (r: any) => {
        r.results.getBatteryInfo.value.level = 101;
      }
    ],
    [
      'Wi-Fi mismatch',
      (r: any) => {
        r.results.getNetworkType.value.networkType = '4g';
      }
    ],
    [
      'location denied',
      (r: any) => {
        r.results.getAppAuthorizeSetting = ok({ locationAuthorized: 'denied' });
      }
    ]
  ])('rejects %s', (_label, mutate) => {
    const r = captureFixture();
    mutate(r);
    expect(() => deviceCapture(r)).toThrow();
  });
  it('flags stale and devtools data, never attests it as current hardware', () => {
    const r = captureFixture();
    r.environment = 'devtools';
    r.capturedAt = '2020-01-01T00:00:00Z';
    expect(deviceCapture(r).capture.warnings.join(' ')).toMatch(/开发者工具.*24 小时/);
  });
});
describe('collector lifecycle using controlled wx fixture (not physical-phone acceptance)', () => {
  function source() {
    const r = captureFixture();
    return Object.fromEntries(
      Object.entries(r.results)
        .filter(([api]) => !api.includes(':'))
        .map(([api, row]) => [
          api,
          api === 'getSystemInfoSync' || ['getDeviceInfo', 'getAppBaseInfo'].includes(api)
            ? () => row.value
            : (args: any) => args.success(row.value)
        ])
    );
  }
  it('does not request location/network identifiers without selection, nor read credentials', async () => {
    const r = await collectDevice(source(), { timeoutMs: 50 });
    expect(r.environment).toBe('wechat-device');
    for (const api of ['getConnectedWifi', 'getLocation:wgs84', 'getLocalIPAddress', 'login']) expect(r.results[api]).toBeUndefined();
    expect(deviceCapture(r).systemInfo.model).toBe('Fixture phone');
  });
  it('starts Wi-Fi before reading it, captures both coordinate systems and preserves failures/timeouts', async () => {
    let initialized = false;
    const wx = {
      ...source(),
      startWifi: (args: any) => {
        initialized = true;
        args.success({});
      },
      getConnectedWifi: (args: any) => {
        expect(initialized).toBe(true);
        args.fail({ errMsg: 'permission denied' });
      },
      getLocation: (args: any) => args.success({ latitude: 31, longitude: 121, type: args.type }),
      getLocalIPAddress: () => {} // Deadline must not turn missing callback into success.
    };
    const r = await collectDevice(wx, { location: true, networkDetails: true, timeoutMs: 20 });
    expect(r.results.getConnectedWifi).toMatchObject({ status: 'failed', error: 'permission denied' });
    expect(r.results.getLocalIPAddress).toMatchObject({ status: 'failed', error: 'timeout' });
    expect(deviceCapture(r).systemInfo.locations.gcj02.type).toBe('gcj02');
  });
});
