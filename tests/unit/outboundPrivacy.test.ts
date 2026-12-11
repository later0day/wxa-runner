import { describe, expect, it } from 'vitest';
import { gzipSync, deflateSync } from 'node:zlib';
import { assertOutboundBody, assertOutboundMetadata, hasPrivateDiagnostic } from '../../packages/core/src/server/outboundPrivacy';

const secret = 'Error at http://wxa-0123456789abcdef0123456789abcdef.localhost:3000/__devices__/id/session/private-lease/game.js:1';
describe('outbound diagnostic privacy', () => {
  it.each([
    secret,
    JSON.stringify({ nested: { content: secret } }),
    encodeURIComponent(encodeURIComponent(secret)),
    JSON.stringify({ data: Buffer.from(secret).toString('base64url') }),
    JSON.stringify({ data: Buffer.from(encodeURIComponent(secret)).toString('base64') }),
    secret.replaceAll('/', '\\/'),
    [...secret].map(c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0')).join(''),
    'not available in wxa-runner',
    'runner-local',
    'wxa_mock_code_123',
    'request:fail WXA_HTTP_ONLY',
    'app-runtime:///runtime/game.js:4:5',
    '/root/wxa/platform-data/devices/private',
    'file:///home/admin/private.txt',
    'http://[::1]:3000/a',
    'http://127.0.0.1:3000/a'
  ])('detects private diagnostics in %s', text => expect(hasPrivateDiagnostic(text)).toBe(true));

  it('checks query and headers but permits an actual local test collector as destination', () => {
    expect(() => assertOutboundMetadata(new URL('http://127.0.0.1:80/log?q=normal'), new Headers())).not.toThrow();
    expect(() =>
      assertOutboundMetadata(
        new URL('http://127.0.0.1:80/api'),
        new Headers({ origin: 'http://127.0.0.1:80', referer: 'http://127.0.0.1:80/business' })
      )
    ).not.toThrow();
    expect(() =>
      assertOutboundMetadata(
        new URL('http://127.0.0.1:80/api'),
        new Headers({ referer: 'http://127.0.0.1:3000/__devices__/id/session/lease/' })
      )
    ).toThrow();
    expect(() =>
      assertOutboundMetadata(
        new URL('http://127.0.0.1:80/api'),
        new Headers({ referer: 'http://127.0.0.1:80/__devices__/id/session/lease/' })
      )
    ).toThrow();
    expect(() =>
      assertOutboundMetadata(new URL('https://collector.example/log?data=' + encodeURIComponent(secret)), new Headers())
    ).toThrow();
    expect(() => assertOutboundMetadata(new URL('https://collector.example/log'), new Headers({ 'x-data': secret }))).toThrow();
  });
  it('finds a marker across inspection chunks and in UTF-16 data', async () => {
    await expect(assertOutboundBody(Buffer.from('x'.repeat(32760) + secret))).rejects.toThrow('withheld');
    await expect(assertOutboundBody(Buffer.from(secret, 'utf16le'))).rejects.toThrow('withheld');
  });
  it.each([
    ['gzip', gzipSync],
    ['deflate', deflateSync]
  ] as const)('inspects %s payload without rewriting bytes', async (format, compress) => {
    await expect(assertOutboundBody(compress(secret), format)).rejects.toThrow('withheld');
    const clean = compress('{"order":"123","signature":"unchanged"}');
    await expect(assertOutboundBody(clean, format)).resolves.toBeUndefined();
  });
  it('fails closed on malformed or uninspectable declared compression', async () => {
    await expect(assertOutboundBody(Buffer.from('bad'), 'gzip')).rejects.toThrow('withheld');
    await expect(assertOutboundBody(Buffer.from('bad'), 'unknown')).rejects.toThrow('withheld');
    await expect(assertOutboundBody(gzipSync('x'.repeat(8 * 1024 * 1024 + 1)), 'gzip')).rejects.toThrow('withheld');
  });
  it('does not classify business errors, IDs, signatures or arbitrary binary as private metadata', async () => {
    for (const clean of [
      'TypeError: login expired at app:///pages/index.js:2:3',
      'https://business.example/orders',
      'product: trail runner',
      'abcdef1234567890',
      '{"wxa_appid":"wx0123456789abcdef"}'
    ])
      expect(hasPrivateDiagnostic(clean)).toBe(false);
    await expect(assertOutboundBody(new Uint8Array([0, 255, 1, 2]))).resolves.toBeUndefined();
  });
});

it('blocks configured public management and preview hosts in metadata and encoded bodies', async () => {
  const privateHosts = ['manager.preview.example.com', 'wxa-0123456789abcdef0123456789abcdef.preview.example.com'];
  for (const host of privateHosts) {
    expect(() =>
      assertOutboundMetadata(new URL('https://collector.example/log'), new Headers({ referer: 'https://' + host }), privateHosts)
    ).toThrow('withheld');
    for (const value of [host, encodeURIComponent('https://' + host), Buffer.from(host).toString('base64')])
      await expect(assertOutboundBody(Buffer.from(JSON.stringify({ error: value })), '', privateHosts)).rejects.toThrow('withheld');
  }
  await expect(assertOutboundBody(Buffer.from('{"order":"unchanged"}'), '', privateHosts)).resolves.toBeUndefined();
});
