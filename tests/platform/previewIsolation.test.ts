import { describe, it, expect } from 'vitest';
import { previewIsolation, isPreviewHost, isH5PreviewHost, validateRemotePreview } from '../../packages/core/src/platform/previewIsolation';
import { h5Origin } from '../../packages/core/src/platform/h5';
const remote = { managerOrigin: 'https://manager.preview.example.com', domain: 'preview.example.com' };
describe('remote device origins', () => {
  it('requires an explicitly configured HTTPS manager and never shares an origin', () => {
    expect(() => previewIsolation('a', 'epoch', 'http://47.242.209.41:3000')).toThrow('独立预览');
    for (const manager of ['http://manager.preview.example.com', 'https://evil.example.com'])
      expect(() => previewIsolation('a', 'epoch', manager, remote)).toThrow();
    const a = previewIsolation('a', 'epoch', remote.managerOrigin, remote);
    const b = previewIsolation('b', 'epoch', remote.managerOrigin, remote);
    const h5 = h5Origin(a.previewOrigin, '/__devices__/a/session/1111-2222/');
    expect(new Set([a.managerOrigin, a.previewOrigin, b.previewOrigin, h5]).size).toBe(4);
    expect(isPreviewHost(new URL(a.previewOrigin).host, remote.domain)).toBe(true);
    expect(isH5PreviewHost(new URL(h5).host, remote.domain)).toBe(true);
    expect(isPreviewHost(new URL(a.previewOrigin).host + '.evil.test', remote.domain)).toBe(false);
    expect(isPreviewHost(new URL(a.previewOrigin).host)).toBe(false);
    expect(isH5PreviewHost(new URL(h5).host + '.evil.test', remote.domain)).toBe(false);
    expect(previewIsolation('a', 'new-epoch', remote.managerOrigin, remote).previewOrigin).not.toBe(a.previewOrigin);
  });
  it('retains localhost separation and rejects malformed deployment configuration', () => {
    const local = previewIsolation('a', 'epoch', 'http://localhost:3000');
    expect(isPreviewHost(new URL(local.previewOrigin).host)).toBe(true);
    expect(
      isH5PreviewHost(new URL(h5Origin(local.previewOrigin, '/__devices__/a/session/11111111-2222-3333-4444-555555555555/')).host)
    ).toBe(true);
    for (const config of [
      { ...remote, managerOrigin: 'http://manager.preview.example.com' },
      { ...remote, domain: 'example.com; *' },
      { ...remote, managerOrigin: remote.managerOrigin + '/path' }
    ])
      expect(() => validateRemotePreview(config)).toThrow();
  });
  it('supports a trusted HTTPS IP manager while retaining separate device and H5 origins', () => {
    const deployment = { ...remote, managerOrigin: 'https://47.242.209.41' };
    expect(validateRemotePreview(deployment)).toEqual(deployment);
    const isolation = previewIsolation('a', 'epoch', deployment.managerOrigin, deployment);
    const h5 = h5Origin(isolation.previewOrigin, '/__devices__/a/session/1111-2222/');
    expect(isolation.managerOrigin).toBe('https://47.242.209.41');
    expect(new URL(isolation.previewOrigin).hostname).toMatch(/^wxa-[a-f0-9]{32}\.preview\.example\.com$/);
    expect(new Set([isolation.managerOrigin, isolation.previewOrigin, h5]).size).toBe(3);
    expect(() => validateRemotePreview({ ...deployment, managerOrigin: 'http://47.242.209.41' })).toThrow();
  });
});
