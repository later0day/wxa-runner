import { afterEach, describe, expect, it, vi } from 'vitest';
import { DeviceCapabilities } from '../../packages/core/src/runtime/host/api/deviceCapabilities';
import { ApiRegistry } from '../../packages/core/src/runtime/host/api/registry';
import { createSystemApis } from '../../packages/core/src/runtime/host/api/system';
import { fingerprint } from '../../packages/core/src/platform/fingerprints';
import { createMiscApis } from '../../packages/core/src/runtime/host/api/misc';

const profile = (info: Record<string, any> = {}) => {
  const f = fingerprint({
    user_agent: 'Configured UA',
    network: 'wifi',
    memory_size: '6144',
    system_info: {
      model: 'Phone',
      system: 'Android 14',
      platform: 'android',
      screenWidth: 390,
      screenHeight: 844,
      pixelRatio: 3,
      statusBarHeight: 47,
      brightness: 0.23,
      batteryLevel: 62,
      isCharging: false,
      network: { signalStrength: 37, hasSystemProxy: true, weakNet: true },
      ...info
    }
  });
  return { ...f.systemInfo, safeAreaBottom: 34, fingerprint: f } as any;
};
const context = (api: string) => ({ api, from: 'service' as const, webviewId: 1 });
const invoke = (state: DeviceCapabilities, api: string, args = {}) => state.apis()[api](args, context(api)) as any;
afterEach(() => {
  vi.useRealTimers();
});

describe('device capability state and data sources', () => {
  it('isolates device clipboards and restores only the selected device saved value', () => {
    let saved: string | undefined;
    const a = createMiscApis('same-app', {
      saveClipboard: value => {
        saved = value;
      }
    });
    const b = createMiscApis('same-app');
    a.setClipboardData({ data: 'device-a' }, context('setClipboardData'));
    expect(b.getClipboardData({}, context('getClipboardData'))).toMatchObject({ data: '' });
    const reopened = createMiscApis('same-app', { loadClipboard: () => saved });
    expect(reopened.getClipboardData({}, context('getClipboardData'))).toMatchObject({ data: 'device-a' });
  });
  it('does not leak mock identity through the modern operateWXData wrapper', async () => {
    const apis = createMiscApis('real-app', { mockLogin: false });
    for (const api_name of ['webapi_getuserinfo', 'webapi_getuserprofile'])
      await expect(apis.operateWXData({ data: { api_name } }, context('operateWXData'))).resolves.toMatchObject({
        errMsg: expect.stringContaining(':fail')
      });
  });
  it('preserves nested network metadata but actual configured proxy wins', () => {
    const device = profile();
    const state = new DeviceCapabilities({ device });
    expect(invoke(state, 'getNetworkType')).toMatchObject({ signalStrength: 37, hasSystemProxy: true, weakNet: true });
    const direct = new DeviceCapabilities({ device: { ...device, hasSystemProxy: false } });
    expect(invoke(direct, 'getNetworkType').hasSystemProxy).toBe(false);
    const proxied = new DeviceCapabilities({ device: { ...profile({ network: { hasSystemProxy: false } }), hasSystemProxy: true } });
    expect(invoke(proxied, 'getNetworkType').hasSystemProxy).toBe(true);
  });
  it('uses one brightness state per device, including valid zero and input rejection', () => {
    const a = new DeviceCapabilities({ device: profile() }),
      b = new DeviceCapabilities({ device: profile() });
    expect(invoke(a, 'getScreenBrightness').value).toBe(0.23);
    expect(invoke(a, 'setScreenBrightness', { value: 0 }).errMsg).toBe('setScreenBrightness:ok');
    expect(invoke(a, 'getScreenBrightness').value).toBe(0);
    expect(invoke(b, 'getScreenBrightness').value).toBe(0.23);
    expect(invoke(a, 'setScreenBrightness', { value: 2 }).errMsg).toContain(':fail');
    expect(invoke(a, 'getScreenBrightness').value).toBe(0);
  });
  it('does not silently put an unconfigured device in Beijing', () => {
    expect(invoke(new DeviceCapabilities({ device: profile() }), 'getLocation').errMsg).toContain('location not configured');
    const state = new DeviceCapabilities({ device: profile({ location: { latitude: 31.23, longitude: 121.47, type: 'gcj02' } }) });
    expect(invoke(state, 'getLocation', { type: 'gcj02' })).toMatchObject({ latitude: 31.23, longitude: 121.47 });
    expect(invoke(state, 'getLocation', { type: 'wgs84' }).errMsg).toContain(':fail');
    expect(invoke(state, 'getLocation').errMsg).toContain(':fail');
    const denied = new DeviceCapabilities({ device: profile({ location: { latitude: 0, longitude: 0 }, locationAuthorized: 'denied' }) });
    expect(invoke(denied, 'getLocation').errMsg).toContain('permission denied');
    const disabled = new DeviceCapabilities({ device: profile({ wifiEnabled: false, wifi: { SSID: 'Lab', BSSID: '02:00:00:00:00:01' } }) });
    expect(invoke(disabled, 'startWifi').errCode).toBe(12005);
  });
  it('returns complete configured local network data and rejects absence', () => {
    const missing = new DeviceCapabilities({ device: profile() });
    for (const api of ['getConnectedWifi', 'getLocalIPAddress', 'checkIsOpenAccessibility'])
      expect(invoke(missing, api).errMsg).toContain(':fail');
    const state = new DeviceCapabilities({
      device: profile({
        wifi: { SSID: 'Lab', BSSID: '02:00:00:00:00:01', secure: true, signalStrength: 37 },
        localIPAddress: { localip: '192.0.2.31', netmask: '255.255.255.0' },
        isOpenAccessibility: false
      })
    });
    expect(invoke(state, 'getConnectedWifi').errCode).toBe(12000);
    expect(invoke(state, 'startWifi').errMsg).toBe('startWifi:ok');
    expect(invoke(state, 'getConnectedWifi').wifi).toMatchObject({ SSID: 'Lab', BSSID: '02:00:00:00:00:01' });
    invoke(state, 'stopWifi');
    expect(invoke(state, 'getConnectedWifi').errCode).toBe(12000);
    expect(invoke(state, 'getLocalIPAddress')).toMatchObject({ localip: '192.0.2.31', netmask: '255.255.255.0' });
    expect(invoke(state, 'checkIsOpenAccessibility').open).toBe(false);
  });
  it('never returns empty success for unavailable native credentials or recording', () => {
    const state = new DeviceCapabilities({ device: profile() });
    for (const api of [
      'getScreenRecordingState',
      'getRiskControlFingerprint',
      'startSoterAuthentication',
      'checkIsSoterEnrolledInDevice',
      'getBackgroundFetchData',
      'setBackgroundFetchToken',
      'getBackgroundFetchToken',
      'getBeacons',
      'getHCEState',
      'startBeaconDiscovery',
      'stopBeaconDiscovery'
    ])
      expect(invoke(state, api).errMsg).toContain(':fail');
    expect(invoke(state, 'checkIsSupportSoterAuthentication').supportMode).toEqual([]);
    for (const api of ['enableAccelerometer', 'enableCompass', 'enableGyroscope', 'enableDeviceMotionChangeListening'])
      expect(invoke(state, api, { enable: true }).errMsg).toContain(':fail');
  });
  it('normalizes modern permission enums while preserving old booleans', () => {
    const apis = createSystemApis({
      device: profile({ cameraAuthorized: false, albumAuthorized: 'denied', bluetoothAuthorized: 'not determined' }),
      baseLibVersion: '3.18.2',
      windowHeight: () => 700,
      screenTop: () => 0
    });
    expect(apis.getSystemInfo({ type: 'cameraAuthorized' }, context('getSystemInfo'))).toMatchObject({ cameraAuthorized: 'denied' });
    expect(apis.getSystemInfo({ type: 'bluetoothAuthorized' }, context('getSystemInfo'))).toMatchObject({
      bluetoothAuthorized: 'not determined'
    });
    expect(apis.getSystemInfo({}, context('getSystemInfo'))).toMatchObject({ cameraAuthorized: false, albumAuthorized: false });
  });
  it.each([
    { brightness: -1 },
    { brightness: '0.5' },
    { location: { latitude: 91, longitude: 0 } },
    { isOpenAccessibility: 'true' },
    { wifi: {} },
    { localip: 'invalid' }
  ])('rejects malformed optional capability data %j', info => expect(() => profile(info)).toThrow());
});

function browser() {
  const win = new EventTarget() as any;
  win.navigator = { onLine: true, connection: new EventTarget() };
  win.document = new EventTarget();
  win.document.hidden = false;
  win.DeviceMotionEvent = class {};
  win.DeviceOrientationEvent = class {};
  return win;
}
function sample(win: any, name: string, fields: any) {
  const event = new Event(name);
  Object.assign(event, fields);
  win.dispatchEvent(event);
}
describe('device event lifecycle', () => {
  it('restores saved brightness without sharing it with another device', () => {
    let saved: number | undefined;
    const a = new DeviceCapabilities({
      device: profile(),
      saveBrightness: value => {
        saved = value;
      }
    });
    invoke(a, 'setScreenBrightness', { value: 0.51 });
    a.dispose();
    const reopened = new DeviceCapabilities({ device: profile(), loadBrightness: () => saved });
    expect(invoke(reopened, 'getScreenBrightness').value).toBe(0.51);
    expect(invoke(new DeviceCapabilities({ device: profile() }), 'getScreenBrightness').value).toBe(0.23);
  });
  it('removes a pending permission request without attaching late sensor listeners', async () => {
    const win = browser(),
      emit = vi.fn();
    let allow: (value: string) => void;
    win.DeviceMotionEvent.requestPermission = () =>
      new Promise(resolve => {
        allow = resolve;
      });
    const state = new DeviceCapabilities({ device: profile(), window: win, emit });
    const pending = invoke(state, 'enableAccelerometer', { enable: true });
    state.dispose();
    allow!('granted');
    await expect(pending).resolves.toMatchObject({ errMsg: expect.stringContaining(':fail') });
    sample(win, 'devicemotion', { accelerationIncludingGravity: { x: 1, y: 2, z: 3 } });
    expect(emit).not.toHaveBeenCalled();
  });
  it('measures keyboard and viewport events only for the active page and releases detached windows', () => {
    const host = browser(),
      page = browser(),
      emit = vi.fn();
    page.innerHeight = 800;
    page.visualViewport = new EventTarget();
    page.visualViewport.height = 550;
    page.visualViewport.offsetTop = 0;
    page.document.activeElement = { matches: () => true };
    const state = new DeviceCapabilities({ device: profile(), window: host, emit });
    let active = true;
    state.attachViewport(
      page,
      () => ({ windowWidth: 390, windowHeight: 700, deviceOrientation: 'portrait' }),
      () => active
    );
    page.document.dispatchEvent(new Event('focusin'));
    expect(emit).toHaveBeenLastCalledWith('onKeyboardHeightChange', { height: 250 });
    page.dispatchEvent(new Event('resize'));
    expect(emit).toHaveBeenCalledWith('onViewDidResize', expect.objectContaining({ size: expect.objectContaining({ windowHeight: 700 }) }));
    active = false;
    emit.mockClear();
    page.dispatchEvent(new Event('resize'));
    expect(emit).not.toHaveBeenCalled();
    active = true;
    page.dispatchEvent(new Event('pagehide'));
    page.dispatchEvent(new Event('resize'));
    expect(emit).not.toHaveBeenCalled();
    state.dispose();
  });
  it('bridges actual online/offline changes and removes listeners on disposal', () => {
    const win = browser(),
      emit = vi.fn(),
      state = new DeviceCapabilities({ device: profile(), window: win, emit });
    win.navigator.onLine = false;
    win.dispatchEvent(new Event('offline'));
    expect(emit).toHaveBeenLastCalledWith('onNetworkStatusChange', expect.objectContaining({ networkType: 'none', isConnected: false }));
    win.navigator.onLine = true;
    win.dispatchEvent(new Event('online'));
    expect(emit).toHaveBeenLastCalledWith('onNetworkStatusChange', expect.objectContaining({ networkType: 'wifi', isConnected: true }));
    state.dispose();
    emit.mockClear();
    win.dispatchEvent(new Event('online'));
    expect(emit).not.toHaveBeenCalled();
  });
  it('starts only after samples, converts units, throttles and stops without leaking to another device', async () => {
    vi.useFakeTimers();
    const win = browser(),
      emit = vi.fn(),
      other = vi.fn();
    const state = new DeviceCapabilities({ device: profile(), window: win, emit });
    const b = new DeviceCapabilities({ device: profile(), window: browser(), emit: other });
    const registry = new ApiRegistry();
    registry.register(state.apis());
    const start = registry.invoke('enableAccelerometer', { enable: true, interval: 200 }, context('enableAccelerometer'));
    sample(win, 'devicemotion', { accelerationIncludingGravity: { x: 9.80665, y: 0, z: -9.80665 } });
    await expect(start).resolves.toMatchObject({ errMsg: 'enableAccelerometer:ok' });
    expect(emit).toHaveBeenCalledWith('onAccelerometerChange', { x: 1, y: 0, z: -1 });
    sample(win, 'devicemotion', { accelerationIncludingGravity: { x: 9.80665, y: 0, z: 0 } });
    expect(emit).toHaveBeenCalledTimes(1);
    invoke(state, 'enableAccelerometer', { enable: false });
    emit.mockClear();
    sample(win, 'devicemotion', { accelerationIncludingGravity: { x: 9.80665, y: 0, z: 0 } });
    expect(emit).not.toHaveBeenCalled();
    expect(other).not.toHaveBeenCalled();
    state.dispose();
    b.dispose();
    expect(vi.getTimerCount()).toBe(0);
  });
  it.each([
    [
      'enableGyroscope',
      'devicemotion',
      { rotationRate: { alpha: 90, beta: 180, gamma: 0 } },
      'onGyroscopeChange',
      { x: Math.PI, y: 0, z: Math.PI / 2 }
    ],
    ['enableCompass', 'deviceorientation', { alpha: 90, absolute: true }, 'onCompassChange', { direction: 270, accuracy: 0 }],
    [
      'enableDeviceMotionChangeListening',
      'deviceorientation',
      { alpha: 90, beta: 2, gamma: 3 },
      'onDeviceMotionChange',
      { alpha: 90, beta: 2, gamma: 3 }
    ]
  ])('bridges %s with correct payload', async (api, event, value, emitted, payload) => {
    const win = browser(),
      emit = vi.fn(),
      state = new DeviceCapabilities({ device: profile(), window: win, emit });
    const start = invoke(state, api as string, { enable: true });
    sample(win, event as string, value);
    await expect(start).resolves.toMatchObject({ errMsg: api + ':ok' });
    expect(emit).toHaveBeenCalledWith(emitted, payload);
    state.dispose();
  });
  it('fails missing samples, null samples and permission denial instead of reporting started', async () => {
    vi.useFakeTimers();
    const win = browser(),
      emit = vi.fn();
    const state = new DeviceCapabilities({ device: profile(), window: win, emit });
    const start = invoke(state, 'enableAccelerometer', { enable: true });
    sample(win, 'devicemotion', { accelerationIncludingGravity: { x: null, y: null, z: null } });
    await vi.advanceTimersByTimeAsync(751);
    await expect(start).resolves.toMatchObject({ errMsg: expect.stringContaining(':fail') });
    expect(emit).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
    win.DeviceMotionEvent.requestPermission = async () => 'denied';
    await expect(invoke(state, 'enableGyroscope', { enable: true })).resolves.toMatchObject({
      errMsg: expect.stringContaining('permission denied')
    });
    state.dispose();
  });
  it('supports wake-lock release and reports missing browser capability', async () => {
    const win = browser(),
      release = vi.fn(async () => undefined);
    win.navigator.wakeLock = { request: vi.fn(async () => ({ release })) };
    const state = new DeviceCapabilities({ device: profile(), window: win });
    await invoke(state, 'setKeepScreenOn', { keepScreenOn: true });
    await invoke(state, 'setKeepScreenOn', { keepScreenOn: false });
    expect(release).toHaveBeenCalledTimes(1);
    const registry = new ApiRegistry();
    registry.register(new DeviceCapabilities({ device: profile() }).apis());
    await expect(registry.invoke('setKeepScreenOn', { keepScreenOn: true }, context('setKeepScreenOn'))).resolves.toMatchObject({
      errMsg: expect.stringContaining(':fail')
    });
    state.dispose();
  });
});
