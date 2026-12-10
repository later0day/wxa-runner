import { expect, it, vi } from 'vitest';
import { generateEnvironment, resolveEnvironment, gcj02 } from '../../packages/core/src/platform/deviceEnvironment';
import { DeviceCapabilities } from '../../packages/core/src/runtime/host/api/deviceCapabilities';
it('generates stable per-device simulated state and does not claim physical data', () => {
  const input = { proxyLocation: true, randomLocalIP: true, randomRecording: true };
  const e = generateEnvironment(input);
  expect(e.source).toBe('simulation');
  expect(e.localIPAddress!.localip).toMatch(/^192\.168\.\d+\.\d+$/);
  expect(generateEnvironment(input, e)).toEqual(e);
  expect(generateEnvironment({ proxyLocation: false, randomLocalIP: false, randomRecording: false }, e)).not.toHaveProperty(
    'recordingState'
  );
  expect(() => generateEnvironment({})).toThrow();
});
it('resolves proxy-derived coordinates through only the supplied sender without mutating the template', async () => {
  const send = vi.fn(
    async (url: string) =>
      new Response(
        JSON.stringify(
          url.includes('httpbin')
            ? { origin: '203.0.113.7' }
            : { success: true, ip: '203.0.113.7', latitude: 39.9, longitude: 116.4, city: 'Beijing' }
        )
      )
  );
  const profile = { systemInfo: { model: 'Phone' } };
  const result = await resolveEnvironment(
    profile,
    generateEnvironment({ proxyLocation: true, randomLocalIP: true, randomRecording: true }),
    send as any
  );
  expect(send).toHaveBeenCalledTimes(2);
  expect(result.profile.systemInfo.locations.wgs84).toMatchObject({ type: 'wgs84', latitude: 39.9 });
  expect(result.profile.systemInfo.locations.gcj02.longitude).toBeCloseTo(116.40624, 4);
  expect(result.environment.geo.ip).toBe('203.0.113.7');
  expect(profile).toEqual({ systemInfo: { model: 'Phone' } });
  expect(gcj02(40, -74)).toEqual({ latitude: 40, longitude: -74 });
});
it('fails proxy errors and invalid geo results instead of falling back to direct or cached data', async () => {
  for (const value of [
    new Response('bad', { status: 429 }),
    new Response(JSON.stringify({ success: false })),
    new Response(JSON.stringify({ success: true, ip: 'not-ip', latitude: 0, longitude: 0 }))
  ])
    await expect(resolveEnvironment({ systemInfo: {} }, { proxyLocation: true }, vi.fn(async () => value) as any)).rejects.toThrow();
});
it('returns configured simulated recording state consistently and fails when it is absent', () => {
  const api = (state?: string) =>
    new DeviceCapabilities({ device: { fingerprint: { systemInfo: { simulatedRecordingState: state } } } as any }).apis();
  for (const state of ['on', 'off'])
    expect(api(state).getScreenRecordingState({}, { api: 'getScreenRecordingState' } as any)).toEqual({
      state,
      errMsg: 'getScreenRecordingState:ok'
    });
  expect(api().getScreenRecordingState({}, { api: 'getScreenRecordingState' } as any)).toMatchObject({
    errMsg: expect.stringContaining(':fail')
  });
});

it('rejects changing proxy exits before business execution', async () => {
  const send = vi.fn(
    async (url: string) =>
      new Response(
        JSON.stringify(
          url.includes('httpbin') ? { origin: '203.0.113.8' } : { success: true, ip: '203.0.113.7', latitude: 0, longitude: 0 }
        )
      )
  );
  await expect(resolveEnvironment({ systemInfo: {} }, { proxyLocation: true }, send as any)).rejects.toThrow('代理出口不一致');
});
it('returns the documented partial Wi-Fi shape for each platform', () => {
  for (const platform of ['ios', 'android']) {
    const apis = new DeviceCapabilities({
      device: {
        platform,
        fingerprint: {
          network: 'wifi',
          systemInfo: {
            wifi: { SSID: 'Fixture', BSSID: '02:00:00:00:00:01', secure: true, signalStrength: platform === 'ios' ? 0.65 : 65 }
          }
        }
      } as any
    }).apis();
    apis.startWifi({}, { api: 'startWifi' } as any);
    const result = apis.getConnectedWifi({ partialInfo: true }, { api: 'getConnectedWifi' } as any) as any;
    expect(result.wifi).toEqual(platform === 'ios' ? { SSID: 'Fixture', BSSID: '02:00:00:00:00:01' } : { SSID: 'Fixture' });
  }
});
