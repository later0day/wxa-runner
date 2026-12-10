import { createRequire } from 'node:module';
import { describe, expect, it, vi } from 'vitest';
const { CASES, createVerification } = createRequire(import.meta.url)('../../examples/device-capture/verify.js');
import { verifyReport, markdown } from '../../scripts/verify-device-capabilities.mjs';

function fixture(platform = 'ios') {
  const listeners: Record<string, Set<Function>> = {};
  const wx: any = {};
  const ok = (name: string, value = {}) => (wx[name] = vi.fn((o: any) => o.success(value)));
  for (const api of ['getSystemInfoSync', 'getDeviceInfo', 'getWindowInfo', 'getAppBaseInfo', 'getSystemSetting', 'getAppAuthorizeSetting'])
    wx[api] = () => ({ platform });
  for (const api of [
    'getNetworkType',
    'getBatteryInfo',
    'getScreenBrightness',
    'getRendererUserAgent',
    'checkIsOpenAccessibility',
    'startWifi',
    'checkSession',
    'startAccelerometer',
    'stopAccelerometer'
  ])
    ok(api);
  ok('getLocation', { latitude: 0, longitude: 0 });
  ok('getConnectedWifi', {
    wifi: { SSID: 'PRIVATE-SSID', BSSID: 'aa:bb:cc:dd:ee:ff', secure: true, signalStrength: platform === 'ios' ? 0.51 : 51 }
  });
  ok('getLocalIPAddress', { localip: '192.0.2.2', netmask: '255.255.255.0' });
  ok('getScreenRecordingState', { state: 'off' });
  ok('getUserProfile', { userInfo: { nickName: 'PRIVATE-NAME', avatarUrl: 'PRIVATE-AVATAR' } });
  ok('getRiskControlFingerprint', { token: 'PRIVATE-TOKEN' });
  for (const event of ['UserCaptureScreen', 'ScreenRecordingStateChanged', 'MemoryWarning', 'AccelerometerChange']) {
    listeners[event] = new Set();
    wx['on' + event] = vi.fn((fn: Function) => listeners[event].add(fn));
    wx['off' + event] = vi.fn((fn: Function) => listeners[event].delete(fn));
  }
  return { wx, listeners, emit: (event: string, value: any = {}) => listeners[event].forEach(fn => fn(value)) };
}
const options = { environment: 'controlled-fixture', location: true, networkDetails: true, accelerometer: true, observeMs: 0 };
const check = (r: any, id: string) => r.checks.find((c: any) => c.id === id);

describe('portable device verification contract', () => {
  it('covers the exact 13 failures and 9 registered-only cases without counting registration as execution', async () => {
    const f = fixture();
    const verifier = createVerification(f.wx, options);
    const result = await verifier.run();
    expect(CASES).toHaveLength(11);
    expect(CASES.slice(0, 7).reduce((n: number, c: any) => n + c[2].length, 0)).toBe(13);
    expect(CASES.slice(7).reduce((n: number, c: any) => n + c[2].length, 0)).toBe(9);
    expect(result.applicationChecks).toHaveLength(22);
    expect(result.summary).toMatchObject({ PASS: 5, BLOCKED: 2, NOT_TRIGGERED: 4 });
    expect(result.apiContractsComplete).toBe(false);
    expect(result.business.identity).toBe('BLOCKED');
    expect(f.wx.stopAccelerometer).toHaveBeenCalledOnce();
    expect(check(result, 'location').status).toBe('PASS'); // zero is a real measurement
    expect(JSON.stringify(result)).not.toMatch(/PRIVATE|192\.0\.2\.2|aa:bb/);
    for (const handlers of Object.values(f.listeners)) expect(handlers.size).toBe(0);
  });

  it('observes actual callbacks, both recording transitions, and removes only its own listeners', async () => {
    const f = fixture();
    const other = vi.fn();
    f.listeners.UserCaptureScreen.add(other);
    const verifier = createVerification(f.wx, { ...options, observeMs: 5000 });
    const pending = verifier.run();
    f.emit('UserCaptureScreen');
    f.emit('MemoryWarning', { level: 10 });
    f.emit('AccelerometerChange', { x: 0, y: -1, z: 1 });
    f.emit('ScreenRecordingStateChanged', { state: 'start' });
    expect(check(verifier.report(), 'recordingEvent').status).toBe('NOT_TRIGGERED');
    f.emit('ScreenRecordingStateChanged', { state: 'stop' });
    expect(check(verifier.report(), 'recordingEvent').status).toBe('PASS');
    await verifier.close();
    await pending;
    expect(f.listeners.UserCaptureScreen).toEqual(new Set([other]));
    expect(f.wx.offUserCaptureScreen.mock.calls[0][0]).toBe(f.wx.onUserCaptureScreen.mock.calls[0][0]);
    const previous = verifier.report();
    f.emit('AccelerometerChange', { x: NaN });
    expect(verifier.report().checks).toEqual(previous.checks);
  });

  it('rejects event on/off and query start/stop, invalid motion, and iOS Wi-Fi percentages', async () => {
    const f = fixture();
    f.wx.getScreenRecordingState = (o: any) => o.success({ state: 'start' });
    f.wx.getConnectedWifi = (o: any) => o.success({ wifi: { SSID: 'x', BSSID: 'aa:bb:cc:dd:ee:ff', secure: true, signalStrength: 51 } });
    const v = createVerification(f.wx, options);
    const pending = v.run();
    f.emit('ScreenRecordingStateChanged', { state: 'on' });
    f.emit('AccelerometerChange', { x: 0, y: Infinity, z: 1 });
    const r = await pending;
    for (const id of ['recording', 'recordingEvent', 'accelerometerEvent', 'wifi']) expect(check(r, id).status).toBe('FAIL');
    expect(check(await createVerification(fixture('android').wx, options).run(), 'wifi').status).toBe('PASS');
  });

  it('respects Wi-Fi initialization failure and permission failures, with no fabricated fallbacks', async () => {
    const f = fixture();
    f.wx.startWifi = (o: any) => o.fail({ errMsg: 'permission denied PRIVATE' });
    f.wx.getLocation = (o: any) => o.fail({ errMsg: 'scope denied PRIVATE' });
    delete f.wx.getLocalIPAddress;
    const r = await createVerification(f.wx, options).run();
    expect(check(r, 'wifi').status).toBe('BLOCKED');
    expect(check(r, 'location').status).toBe('BLOCKED');
    expect(check(r, 'localip').status).toBe('UNSUPPORTED');
    expect(f.wx.getConnectedWifi).not.toHaveBeenCalled();
    expect(JSON.stringify(r)).not.toContain('PRIVATE');
  });

  it('calls profile synchronously from the tap and requires an explicit verified native-risk contract', async () => {
    const f = fixture();
    const v = createVerification(f.wx, options);
    const profile = v.profileFromTap();
    expect(f.wx.getUserProfile).toHaveBeenCalledOnce();
    expect(check(await profile, 'profile').evidence.identityVerified).toBe(false);
    expect(check(await v.nativeRisk(), 'risk').status).toBe('BLOCKED');
    expect(f.wx.getRiskControlFingerprint).not.toHaveBeenCalled();
    const risk = await v.nativeRisk({ business: 'test' }, (r: any) => typeof r.token === 'string');
    expect(check(risk, 'risk')).toMatchObject({ status: 'PASS', evidence: { serverAccepted: false } });
    expect(JSON.stringify(risk)).not.toContain('PRIVATE');
    await v.close();
  });

  it('does not accept an empty userInfo object as a valid profile response', async () => {
    const f = fixture();
    f.wx.getUserProfile = (o: any) => o.success({ userInfo: {} });
    const v = createVerification(f.wx, options);
    expect(check(await v.profileFromTap(), 'profile').status).toBe('FAIL');
    await v.close();
  });

  it('stops a sensor whose start acknowledgement timed out', async () => {
    const f = fixture();
    f.wx.startAccelerometer = () => {};
    const r = await createVerification(f.wx, { ...options, timeoutMs: 5 }).run();
    expect(check(r, 'accelerometer').status).toBe('FAIL');
    expect(f.wx.stopAccelerometer).toHaveBeenCalledOnce();
  });

  it('accepts one callback/Promise completion only and treats timeout as failure', async () => {
    const f = fixture();
    f.wx.getScreenRecordingState = (o: any) => {
      o.success({ state: 'off' });
      return Promise.resolve({ state: 'bad' });
    };
    expect(check(await createVerification(f.wx, options).run(), 'recording').status).toBe('PASS');
    f.wx.getScreenRecordingState = () => {};
    expect(check(await createVerification(f.wx, { ...options, timeoutMs: 5 }).run(), 'recording').status).toBe('FAIL');
  });

  it.each(['999.1.1.1', '01.2.3.4', 'gg::1', '1:::2', '1:2:3:4:5:6:7:8:9', '1:2:3:4:5:6:7:8:'])(
    'rejects malformed local IP %s',
    async address => {
      const f = fixture();
      f.wx.getLocalIPAddress = (o: any) => o.success({ localip: address, netmask: '255.255.255.0' });
      expect(check(await createVerification(f.wx, options).run(), 'localip').status).toBe('FAIL');
    }
  );

  it('keeps start acknowledgement separate from motion sampling and closes a cancelled observer', async () => {
    const f = fixture();
    const v = createVerification(f.wx, { ...options, observeMs: 60000 });
    const run = v.run();
    await vi.waitFor(() => expect(f.wx.startAccelerometer).toHaveBeenCalled());
    await v.close();
    const r = await run;
    expect(check(r, 'accelerometer').status).toBe('PASS');
    expect(check(r, 'accelerometerEvent').status).toBe('NOT_TRIGGERED');
    expect(f.wx.stopAccelerometer).toHaveBeenCalledOnce();
    await v.close();
    expect(f.wx.stopAccelerometer).toHaveBeenCalledOnce();
  });

  it('can pass all contracts in a declared fixture while keeping business identity unverified', async () => {
    const f = fixture();
    const v = createVerification(f.wx, { ...options, observeMs: 60000 });
    await v.profileFromTap();
    await v.nativeRisk({ business: 'fixture' }, (r: any) => typeof r.token === 'string');
    const run = v.run();
    await vi.waitFor(() => expect(f.wx.startAccelerometer).toHaveBeenCalled());
    f.emit('UserCaptureScreen');
    f.emit('MemoryWarning', { level: 10 });
    f.emit('AccelerometerChange', { x: 0, y: 0, z: 1 });
    f.emit('ScreenRecordingStateChanged', { state: 'start' });
    f.emit('ScreenRecordingStateChanged', { state: 'stop' });
    await v.close();
    const report = await run;
    expect(report.apiContractsComplete).toBe(true);
    expect(verifyReport(report)).toMatchObject({ apiContractsComplete: true, businessVerified: false, environment: 'controlled-fixture' });
  });

  it('offline summary rejects missing/duplicate APIs and strips arbitrary payloads and forged completion', async () => {
    const input = await createVerification(fixture().wx, options).run();
    const summary = verifyReport({ ...input, apiContractsComplete: true, businessVerified: true, secret: 'PRIVATE' });
    expect(summary.businessVerified).toBe(false);
    expect(summary.apiContractsComplete).toBe(false);
    expect(summary.applicationChecks).toHaveLength(22);
    expect(markdown(summary)).toContain('NOT_TRIGGERED');
    expect(JSON.stringify(summary)).not.toContain('PRIVATE');
    expect(() => verifyReport({ ...input, checks: input.checks.slice(1) })).toThrow();
    expect(() => verifyReport({ ...input, checks: input.checks.map(() => input.checks[0]) })).toThrow();
    expect(() => verifyReport({ ...input, checks: input.checks.map((c: any) => ({ ...c, status: 'SKIPPED' })) })).toThrow();
  });
});
