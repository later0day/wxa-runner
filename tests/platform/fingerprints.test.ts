import fs from 'node:fs';
import { describe, it, expect } from 'vitest';
import { fingerprint, fingerprintCsv, fingerprintWindowInsets } from '../../packages/core/src/platform/fingerprints';
import { createSystemApis } from '../../packages/core/src/runtime/host/api/system';
const sample = {
  user_agent: 'test UA',
  system_info: JSON.stringify({
    brand: 'iPhone',
    model: 'iPhone 13',
    screenWidth: 390,
    screenHeight: 844,
    pixelRatio: 3,
    statusBarHeight: 47,
    system: 'iOS 15',
    platform: 'ios',
    version: '8.0.40',
    SDKVersion: '2.10.0',
    language: 'en',
    memorySize: 9,
    batteryLevel: 62,
    cameraAuthorized: 'denied'
  }),
  network: '5g',
  memory_size: '6144'
};
describe('fingerprints', () => {
  it('keeps raw zero status bar data but uses a valid safe area for shell and wx geometry', () => {
    const info = { ...JSON.parse(sample.system_info), screenHeight: 932, statusBarHeight: 0, safeArea: { top: 61, bottom: 898 } };
    const f = fingerprint({ ...sample, system_info: JSON.stringify(info) });
    const insets = fingerprintWindowInsets(f.systemInfo);
    expect(insets).toEqual({ statusBarHeight: 61, safeAreaBottom: 34 });
    expect(f.systemInfo.statusBarHeight).toBe(0);
    const apis = createSystemApis({
      device: { ...info, ...insets, fingerprint: f },
      baseLibVersion: '3.18.2',
      windowHeight: () => 800,
      screenTop: () => 0
    });
    expect(apis.getWindowInfo({}, { api: 'getWindowInfo' } as any)).toMatchObject({
      statusBarHeight: 61,
      safeArea: { top: 61, bottom: 898 }
    });
    expect(fingerprintWindowInsets({ screenHeight: 932, statusBarHeight: 0 })).toEqual({ statusBarHeight: 0, safeAreaBottom: 0 });
    expect(fingerprintWindowInsets({ screenHeight: 932, statusBarHeight: 47, safeArea: { top: 61, bottom: 898 } }).statusBarHeight).toBe(
      47
    );
    expect(fingerprintWindowInsets({ screenHeight: 932, statusBarHeight: -1, safeArea: { top: 999, bottom: -5 } })).toEqual({
      statusBarHeight: 0,
      safeAreaBottom: 0
    });
  });
  it('maps authoritative CSV network/memory while keeping actual SDK', () => {
    const f = fingerprint(sample),
      apis = createSystemApis({
        device: { ...f.systemInfo, safeAreaBottom: 34, fingerprint: f },
        baseLibVersion: '3.18.2',
        windowHeight: () => 700,
        screenTop: () => 0
      });
    const get = (name: string, args = {}) => apis[name](args, { api: name } as any);
    expect(get('getDeviceInfo')).toMatchObject({ brand: 'iPhone', memorySize: 6144 });
    expect(get('getAppBaseInfo')).toMatchObject({ SDKVersion: '3.18.2', version: '8.0.40', language: 'en' });
    expect(get('getNetworkType')).toMatchObject({ networkType: '5g' });
    expect(get('getBatteryInfo')).toMatchObject({ level: 62 });
    expect(get('getAppAuthorizeSetting')).toMatchObject({ cameraAuthorized: 'denied' });
  });
  it('rejects malformed JSON and empty UA with line numbers', () => {
    const csv = 'user_agent,system_info,network,memory_size\n,broken,wifi,10\ntest,{},wifi,10\n';
    expect(fingerprintCsv(csv).errors.map(x => x.line)).toEqual([2, 3]);
  });
  it.skipIf(!fs.existsSync(process.env.WXA_FINGERPRINT_CSV || '/root/.codex/attachments/f1d5cae7-9fd3-47f8-b851-281a12f46a55/模版.csv'))(
    'parses the supplied full CSV and de-duplicates 2,252 rows to 519 templates',
    () => {
      const file = process.env.WXA_FINGERPRINT_CSV || '/root/.codex/attachments/f1d5cae7-9fd3-47f8-b851-281a12f46a55/模版.csv';
      const result = fingerprintCsv(fs.readFileSync(file, 'utf8'));
      expect(result.errors).toEqual([]);
      expect(result.total).toBe(2252);
      expect(result.templates.length).toBe(519);
      expect(result.duplicates).toBe(1733);
    }
  );
});

describe('public reference fingerprint provenance', () => {
  const input = JSON.parse(fs.readFileSync('config/fingerprints/iphone12-reference/fingerprint.json', 'utf8'));
  it('round trips generated CSV, verifies geometry, and keeps source snapshot distinct from actual SDK', () => {
    const profile = fingerprint(input);
    const imported = fingerprintCsv(fs.readFileSync('config/fingerprints/iphone12-reference/fingerprint.csv', 'utf8'));
    expect(imported.errors).toEqual([]);
    expect(imported.templates[0].hash).toBe(profile.hash);
    expect(imported.templates[0].reference.attestation).toBe('not-device-capture');
    expect(profile.systemInfo.screenWidth * profile.systemInfo.pixelRatio).toBe(1170);
    expect(profile.systemInfo.screenHeight * profile.systemInfo.pixelRatio).toBe(2532);
    expect(profile.hash).not.toBe(profile.reference!.sourceRowHash);
    expect(profile).not.toHaveProperty('capture');
    const copy = structuredClone(input);
    copy.reference.generatedAt = new Date().toISOString();
    expect(fingerprint(copy).hash).toBe(profile.hash);
    const apis = createSystemApis({
      device: { ...profile.systemInfo, safeAreaBottom: 34, fingerprint: profile },
      baseLibVersion: '3.18.2',
      windowHeight: () => 700,
      screenTop: () => 0
    });
    expect(apis.getAppBaseInfo({}, { api: 'getAppBaseInfo' } as any)).toMatchObject({ version: '8.0.63', SDKVersion: '3.18.2' });
  });
  it('rejects credential-bearing source URLs and never accepts a real-capture attestation', () => {
    const bad = structuredClone(input);
    bad.reference.sources = ['https://user:password@example.com/'];
    expect(() => fingerprint(bad)).toThrow();
    const forged = structuredClone(input);
    forged.reference.attestation = 'physical';
    expect(fingerprint(forged).reference!.attestation).toBe('not-device-capture');
  });
});
