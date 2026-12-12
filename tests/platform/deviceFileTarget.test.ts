import { describe, it, expect } from 'vitest';
import { deviceFileTarget } from '../../packages/core/src/platform/deviceFileTarget';

const device = { id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', fileSession: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb' };
const file = `/__devices__/${device.id}/session/cccccccc-cccc-cccc-cccc-cccccccccccc/__wxa__/tmp/${device.fileSession}/cache.png`;

describe('persisted device file targets', () => {
  it('reads explicitly remembered preview files locally after returning to loopback mode', () => {
    const scope = { ...device, legacyDomains: ['47-242-209-41.sslip.io'], legacyOrigins: ['https://47.242.209.41:20000'] };
    expect(deviceFileTarget(new URL('https://wxa-' + 'd'.repeat(32) + '.47-242-209-41.sslip.io:3000' + file), scope)).toBe(
      `/__wxa__/tmp/${device.fileSession}/cache.png`
    );
    expect(deviceFileTarget(new URL('https://47.242.209.41:20000' + file), scope)).toBe(`/__wxa__/tmp/${device.fileSession}/cache.png`);
    expect(
      deviceFileTarget(new URL('https://47.242.209.41:20000' + file.replace(device.id, 'dddddddd-dddd-dddd-dddd-dddddddddddd')), scope)
    ).toBeUndefined();
    expect(deviceFileTarget(new URL('https://external.example' + file), scope)).toBeUndefined();
  });
  it('rebases only an owned file, preserving its query without contacting the old host', () => {
    expect(deviceFileTarget(new URL('http://localhost:1' + file + '?v=2'), device)).toBe(
      `/__wxa__/tmp/${device.fileSession}/cache.png?v=2`
    );
    expect(deviceFileTarget(new URL('http://wxa-' + 'd'.repeat(32) + '.localhost:3000' + file), device)).toBe(
      `/__wxa__/tmp/${device.fileSession}/cache.png`
    );
  });
  it.each([
    'https://external.example' + file,
    'http://user:password@localhost' + file,
    'http://localhost' + file.replace(device.id, 'dddddddd-dddd-dddd-dddd-dddddddddddd'),
    'http://localhost' + file.replace(device.fileSession, 'dddddddd-dddd-dddd-dddd-dddddddddddd'),
    'http://localhost' + file.replace('cache.png', '%2e%2e%2fother-file'),
    'http://localhost' + file.replace('cache.png', '%5cother-file'),
    'http://localhost' + file.replace('cache.png', '%zz'),
    'http://localhost/api/platform/v1/settings',
    'http://localhost' + file.replace('/tmp/', '/fs/')
  ])('rejects external, foreign, malformed and control targets: %s', target => {
    expect(deviceFileTarget(new URL(target), device)).toBeUndefined();
  });
});

it('rebases remote owned files only under the configured preview domain', () => {
  const host = 'wxa-' + 'd'.repeat(32) + '.preview.example.com';
  expect(deviceFileTarget(new URL('https://' + host + file), { ...device, previewDomain: 'preview.example.com' })).toBe(
    `/__wxa__/tmp/${device.fileSession}/cache.png`
  );
  expect(
    deviceFileTarget(new URL('https://' + host + '.evil.test' + file), { ...device, previewDomain: 'preview.example.com' })
  ).toBeUndefined();
});
