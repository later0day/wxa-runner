import { describe, expect, it } from 'vitest';
import { privateProxyScript } from '../../packages/core/src/server/privateProxyScript';

describe('proxied executable diagnostics', () => {
  it('keeps source bytes and maps and adds the upstream name without its credentials or query', async () => {
    const original = 'throw new Error("upstream error");\n//# sourceMappingURL=vendor.js.map';
    const response = await privateProxyScript(
      new Response(original, { headers: { 'content-type': 'application/javascript', etag: 'upstream', 'content-length': '12' } }),
      'https://user:password@cdn.example/sdk.js?token=secret',
      'script',
      false
    );
    expect(await response.text()).toBe(original + '\n//# sourceURL=https://cdn.example/sdk.js\n');
    expect(response.headers.has('etag')).toBe(false);
    expect(response.headers.has('content-length')).toBe(false);
  });
  it.each([
    ['empty', false, 'application/javascript', 200],
    ['script', true, 'application/javascript', 200],
    ['script', false, 'application/json', 200],
    ['script', false, 'application/javascript;charset=gbk', 200],
    ['script', false, 'application/javascript', 206],
    ['video', false, 'video/mp4', 200]
  ] as const)('preserves %s integrity=%s MIME=%s status=%s', async (destination, integrity, mime, status) => {
    const response = new Response('untouched body', { status, headers: { 'content-type': mime } });
    expect(await privateProxyScript(response, 'https://cdn.example/file', destination, integrity)).toBe(response);
    expect(await response.text()).toBe('untouched body');
  });
});
