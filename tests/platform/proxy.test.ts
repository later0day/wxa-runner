import { beforeAll, afterAll, describe, it, expect } from 'vitest';
import { outboundFetch, parseProxyExitIP } from '../../packages/core/src/platform/proxy';
import { proxyFetch } from '../../packages/core/src/server/proxyFetch';
import { createProxyMatrix } from './proxyFixtures';
import { createRequire } from 'node:module';
const { CookieJar } = createRequire(new URL('../../packages/core/package.json', import.meta.url))('tough-cookie');
let fixture: Awaited<ReturnType<typeof createProxyMatrix>>, ports: any, hits: any[];
beforeAll(async () => {
  fixture = await createProxyMatrix();
  ports = fixture.ports;
  hits = fixture.hits;
});
afterAll(async () => fixture?.close());

describe('proxy exit inspection response formats', () => {
  it.each([
    ['{"ip":"192.0.2.1"}', '192.0.2.1'],
    ['{"origin":"192.0.2.2"}', '192.0.2.2'],
    [' 2001:db8::1\n', '2001:db8::1'],
    ['"192.0.2.3"', '192.0.2.3'],
    ['{"origin":"192.0.2.1, 192.0.2.2"}', ''],
    ['<html>200 OK</html>', ''],
    ['{"ip":null}', ''],
    ['null', '']
  ])('validates %s', (body, expected) => expect(parseProxyExitIP(body)).toBe(expected));
});

describe('controlled authenticated proxy matrix', () => {
  it('refuses private HTTP diagnostics before proxy/target receives any request', async () => {
    const send = outboundFetch('socks5://test:password@127.0.0.1:' + ports.socks5);
    const before = hits.length;
    try {
      await expect(
        send('http://127.0.0.1:' + ports.target + '/log', {
          method: 'POST',
          body: Buffer.from('{"stack":"app-runtime:///runtime/game.js:1:1"}')
        })
      ).rejects.toThrow('withheld');
      expect(hits.length).toBe(before);
    } finally {
      send.close();
    }
  });
  it.each(['gzip', 'deflate', 'br'])('decodes %s H5 upstream compression without changing Mini Program defaults', async encoding => {
    const compressed = outboundFetch('socks5://test:password@127.0.0.1:' + ports.socks5, undefined, undefined, undefined, {
      compressed: true
    });
    const normal = outboundFetch();
    try {
      const url = 'http://127.0.0.1:' + ports.target + '/compressed/' + encoding;
      const result = await compressed(url);
      expect(result.headers.has('content-encoding')).toBe(false);
      expect(result.headers.has('content-length')).toBe(false);
      expect(await result.json()).toEqual({ text: '真实压缩资源'.repeat(1000), accepted: 'gzip, deflate, br' });
      expect((await (await compressed(url, { headers: { range: 'bytes=0-9' } })).json()).accepted).toBe('identity');
      expect((await (await normal(url)).json()).accepted).toBe('identity');
    } finally {
      compressed.close();
      normal.close();
    }
  });
  it('resolves SOCKS5 domains at the proxy instead of the runner DNS', async () => {
    const send = outboundFetch('socks5://test:password@127.0.0.1:' + ports.socks5);
    try {
      const response = await send('http://proxy-only.invalid:' + ports.target + '/remote-dns');
      expect(response.status).toBe(200);
      expect((await response.json()).ip).toBe('127.0.0.4');
      expect(fixture.socksTargets).toContain('proxy-only.invalid');
    } finally {
      send.close();
    }
  });
  it.each(['http', 'https', 'socks5'])('reuses %s proxy TLS tunnels without crossing device pools', async protocol => {
    const url = protocol + '://test:password@127.0.0.1:' + ports[protocol];
    const first = outboundFetch(url),
      second = outboundFetch(url);
    const path = '/reuse-' + protocol;
    try {
      const target = 'https://127.0.0.1:' + ports.tlsTarget + path;
      for (let i = 0; i < 2; i++) await (await first(target)).text();
      await (await second(target)).text();
      const portsUsed = hits.filter(hit => hit.path === path).map(hit => hit.port);
      expect(portsUsed).toHaveLength(3);
      expect(portsUsed[0]).toBe(portsUsed[1]);
      expect(portsUsed[2]).not.toBe(portsUsed[0]);
    } finally {
      first.close();
      second.close();
    }
  });
  it('rejects a response when cookie persistence fails without throwing out of the request callback', async () => {
    const send = outboundFetch(undefined, undefined, {
      jar: new CookieJar(),
      save() {
        throw new Error('cookie persistence unavailable');
      }
    });
    try {
      await expect(send('http://127.0.0.1:' + ports.target + '/echo')).rejects.toThrow('cookie persistence unavailable');
    } finally {
      send.close();
    }
  });
  for (const protocol of ['http', 'https', 'socks5'])
    it(protocol + ' proxies HTTP, HTTPS, redirects, uploads and media Range without leaking auth', async () => {
      const send = outboundFetch(
        protocol + '://test:password@127.0.0.1:' + ports[protocol],
        'Template-UA',
        undefined,
        'https://servicewechat.com/wx0123456789abcdef/900/page-frame.html'
      );
      try {
        for (const secure of [false, true]) {
          const scheme = secure ? 'https' : 'http',
            port = secure ? ports.tlsTarget : ports.target;
          const response = await proxyFetch(
            new Request('http://runner/__wxa__/proxy/' + scheme + '/127.0.0.1:' + port + '/redirect', {
              method: 'POST',
              headers: { 'x-wxa-headers': JSON.stringify({ 'content-type': 'text/plain', referer: 'https://wrong.example/' }) },
              body: 'upload-body'
            }),
            { fetch: send, isAllowed: () => true }
          );
          expect(response.status).toBe(200);
          expect(await response.json()).toMatchObject({
            ip: protocol === 'http' ? '127.0.0.2' : protocol === 'https' ? '127.0.0.3' : '127.0.0.4',
            ua: 'Template-UA',
            referer: 'https://servicewechat.com/wx0123456789abcdef/900/page-frame.html',
            body: 'upload-body'
          });
          const media = await send(scheme + '://127.0.0.1:' + port + '/range', { headers: { range: 'bytes=1-3' } });
          expect(media.status).toBe(206);
          expect(media.headers.get('content-range')).toBe('bytes 1-3/6');
          expect(await media.text()).toBe('bcd');
        }
      } finally {
        send.close();
      }
    });
  it('never retries directly after a proxy disconnect or authentication failure', async () => {
    const count = hits.length;
    for (const url of [
      'http://test:wrong@127.0.0.1:' + ports.http,
      'http://127.0.0.1:1',
      'socks5://test:wrong@127.0.0.1:' + ports.socks5
    ]) {
      const send = outboundFetch(url);
      try {
        const r = await proxyFetch(new Request('http://runner/__wxa__/proxy/http/127.0.0.1:' + ports.target + '/echo'), {
          fetch: send,
          isAllowed: () => true
        });
        expect(r.status).toBeGreaterThanOrEqual(400);
      } finally {
        send.close();
      }
    }
    expect(hits.length).toBe(count);
  });
});
