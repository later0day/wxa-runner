import fs from 'node:fs';
import { describe, it, expect } from 'vitest';
import { fingerprint, fingerprintCsv } from '../../packages/core/src/platform/fingerprints';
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
