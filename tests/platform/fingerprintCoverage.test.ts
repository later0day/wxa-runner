import { expect, it } from 'vitest';
import { fingerprintCoverage } from '../../packages/core/src/platform/fingerprintCoverage';

it('retains every source row and non-table fragment with stable IDs and all 46 slots', () => {
  const c = fingerprintCoverage([]);
  expect(c.reports.map(r => [r.name, r.rowCount])).toEqual([
    ['jd', 229],
    ['pdd', 188],
    ['meituan', 41],
    ['xiaoxiang', 83]
  ]);
  expect(c.records.filter(r => r.kind === 'table')).toHaveLength(541);
  expect(c.records.filter(r => r.kind === 'prose')).toHaveLength(338);
  expect(new Set(c.records.map(r => r.id)).size).toBe(879);
  expect(c.pddSlots.map(r => r.number)).toEqual(Array.from({ length: 46 }, (_, i) => i + 1));
  expect(c.pddSlots.filter(r => !r.condition.includes('固定'))).toHaveLength(7);
  for (const item of c.items) for (const id of item.references) expect(c.records.some(r => r.id === id)).toBe(true);
  for (const api of ['getSystemInfoSync', 'getRiskControlFingerprint', 'onAccelerometerChange'])
    expect(c.items.find(r => r.id === 'api.' + api)?.references.length).toBeGreaterThan(0);
  for (const term of ['wifiList', 'guardSample', 'wxPaySdkInfo'])
    expect(c.items.find(r => r.terms.includes(term))?.references.some(id => id.includes('-P'))).toBe(true);
});
it('counts configured zero/false and complete Wi-Fi without exposing values or inventing acceptance', () => {
  const templates = [
    {
      id: 'one',
      name: 'First',
      userAgent: 'Secret UA',
      systemInfo: { batteryLevel: 0, isCharging: false, wifi: { SSID: 'Private SSID' }, brightness: 0, SDKVersion: 'old' }
    },
    { id: 'two', name: 'Second', systemInfo: { wifi: { SSID: 'Private', BSSID: '01:02:03:04:05:06' }, simulatedRecordingState: 'on' } }
  ];
  const c = fingerprintCoverage(templates);
  expect(c.items.find(r => r.id === 'battery')?.configured).toBe(1);
  expect(c.items.find(r => r.id === 'brightness')?.configured).toBe(1);
  expect(c.items.find(r => r.id === 'wifi')?.configured).toBe(1);
  expect(c.items.find(r => r.id === 'recording')).toMatchObject({ mode: 'simulation', configured: 0 });
  expect(c.items.find(r => r.id === 'sdk')?.mode).toBe('runtime');
  expect(c.summary.businessAccepted).toBeNull();
  const text = JSON.stringify(c);
  for (const secret of ['Secret UA', 'Private SSID', '01:02:03:04:05:06']) expect(text).not.toContain(secret);
  expect(c.fields.find(r => r.path === 'systemInfo.brightness')).toMatchObject({ present: 1, populated: 1 });
  expect(fingerprintCoverage(templates, 'two').summary.selectedTemplates).toBe(1);
  expect(() => fingerprintCoverage(templates, 'unknown')).toThrow('模板不存在');
});
