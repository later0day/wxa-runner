import { describe, it, expect } from 'vitest';
import { h5CacheControl } from '../../packages/core/src/platform/h5Cache';
const response = (headers: Record<string, string>, status = 200) => new Response('', { headers, status });
describe('H5 private static cache boundary', () => {
  it('honors upstream freshness with a one-day private lease limit', () => {
    const asset = response({ 'cache-control': 'public, max-age=2592000', vary: 'Accept-Encoding' });
    expect(h5CacheControl('GET', 'script', asset, new Headers())).toBe('private, max-age=86400');
    expect(h5CacheControl('GET', 'image', response({ 'cache-control': 'max-age=120', age: '30' }), new Headers())).toBe(
      'private, max-age=90'
    );
  });
  it('does not cache documents, API bodies, partial or failed responses and uploads', () => {
    const asset = response({ 'cache-control': 'public, max-age=3600' });
    for (const destination of ['document', 'iframe', '', 'empty'])
      expect(h5CacheControl('GET', destination, asset, new Headers())).toBe('no-store');
    expect(h5CacheControl('POST', 'script', asset, new Headers())).toBe('no-store');
    for (const status of [206, 403, 502])
      expect(h5CacheControl('GET', 'script', response({ 'cache-control': 'max-age=3600' }, status), new Headers())).toBe('no-store');
    expect(h5CacheControl('GET', 'image', asset, new Headers({ range: 'bytes=1-3' }))).toBe('no-store');
  });
  it('rejects identity-dependent responses and cookies retained in relay metadata', () => {
    const base = { 'cache-control': 'public, max-age=3600' };
    for (const headers of [
      { 'set-cookie': 'account=secret' },
      { 'x-wxa-set-cookie': encodeURIComponent('["account=secret"]') },
      { vary: '*' },
      { vary: 'Cookie' },
      { vary: 'User-Agent' }
    ])
      expect(h5CacheControl('GET', 'script', response({ ...base, ...headers }), new Headers())).toBe('no-store');
    expect(h5CacheControl('GET', 'script', response(base), new Headers({ authorization: 'Bearer fixture' }))).toBe('no-store');
    expect(h5CacheControl('GET', 'script', response({ ...base, 'x-wxa-set-cookie': encodeURIComponent('[]') }), new Headers())).toBe(
      'private, max-age=3600'
    );
  });
  it('does not extend expired objects or override upstream cache restrictions', () => {
    for (const policy of ['', 'public', 'max-age=0', 'max-age=3600, no-store', 'private, max-age=3600', 'max-age=3600, no-cache'])
      expect(h5CacheControl('GET', 'script', response({ 'cache-control': policy }), new Headers())).toBe('no-store');
    expect(h5CacheControl('GET', 'script', response({ 'cache-control': 'max-age=60', age: '61' }), new Headers())).toBe('no-store');
    expect(
      h5CacheControl(
        'GET',
        'script',
        response({ 'cache-control': 'max-age=60', date: new Date(Date.now() - 120000).toUTCString() }),
        new Headers()
      )
    ).toBe('no-store');
  });
});
