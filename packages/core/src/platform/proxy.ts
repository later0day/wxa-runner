import http from 'node:http';
import https from 'node:https';
import { Readable } from 'node:stream';
import { proxies } from 'proxy-agent';
import { createGunzip, createInflate, createBrotliDecompress } from 'node:zlib';
import type { CookieJar } from 'tough-cookie';
import { isIP } from 'node:net';
import { assertOutboundBody, assertOutboundMetadata } from '../server/outboundPrivacy';

/** Accept a real IP, never a successful HTML error page or an ambiguous IP chain. */
export function parseProxyExitIP(body: string): string {
  let value: unknown = body.trim();
  try {
    const parsed = JSON.parse(body);
    value = typeof parsed === 'string' ? parsed : (parsed?.ip ?? parsed?.origin);
  } catch {}
  return typeof value === 'string' && isIP(value.trim()) ? value.trim() : '';
}

export function validateProxy(value: any) {
  const url = new URL(String(value.url || ''));
  if (!['http:', 'https:', 'socks5:', 'socks5h:'].includes(url.protocol) || !url.hostname)
    throw new Error('仅支持 HTTP、HTTPS、SOCKS5 代理');
  if (value.username !== undefined) url.username = String(value.username);
  if (value.password !== undefined) url.password = String(value.password);
  return url.toString();
}
/** Resolve business domains at the SOCKS exit, using its CDN/DNS region. */
export function transportProxyUrl(value: string) {
  const url = new URL(value);
  if (url.protocol === 'socks5:') url.protocol = 'socks5h:';
  return url.href;
}
/** One agent per device; destroy it on stop. Credentials never leave the server. */
export function outboundFetch(
  proxyUrl?: string,
  userAgent?: string,
  cookies?: { jar: CookieJar; save: () => void },
  referer?: string,
  options: { compressed?: boolean; privateHosts?: string[] } = {}
) {
  const proxy = proxyUrl && transportProxyUrl(proxyUrl);
  const agents = new Map<string, Promise<http.Agent>>();
  let closed = false;
  const agentFor = async (url: URL) => {
    if (!proxy) return undefined;
    let pending = agents.get(url.protocol);
    if (!pending) {
      const protocol = new URL(proxy).protocol.slice(0, -1) as keyof typeof proxies;
      // Concrete agents apply proxy authentication and absolute request URLs
      // on every reused HTTP request. Cache their initialization as well.
      pending = proxies[protocol]
        [url.protocol === 'https:' ? 1 : 0]()
        .then(Agent => new Agent(proxy, { keepAlive: true, maxFreeSockets: 8, timeout: 15000 }));
      agents.set(url.protocol, pending);
    }
    return pending;
  };
  const send: typeof fetch = async (input, init = {}) => {
    if (closed) throw Error('设备网络已停止');
    const url = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url);
    if (!['http:', 'https:'].includes(url.protocol)) throw new Error('非 HTTP 传输已禁用');
    const agent = await agentFor(url);
    if (closed) throw Error('设备网络已停止');
    const headers = new Headers(init.headers);
    for (const key of ['proxy-authorization', 'host', 'connection']) headers.delete(key);
    headers.set('accept-encoding', options.compressed && !headers.has('range') ? 'gzip, deflate, br' : 'identity');
    if (userAgent) headers.set('user-agent', userAgent);
    // Native Mini Program requests include this header even when wx.request
    // has no explicit Referer. Bind it to the device's immutable app/version.
    if (referer) headers.set('referer', referer);
    const cookie = cookies?.jar.getCookieStringSync(url.href);
    if (cookie && !headers.has('cookie')) headers.set('cookie', cookie);
    const bytes = init.body ? Buffer.from(init.body as ArrayBuffer) : undefined;
    assertOutboundMetadata(url, headers, options.privateHosts);
    await assertOutboundBody(bytes, headers.get('content-encoding') || '', options.privateHosts);
    return await new Promise<Response>((resolve, reject) => {
      const request = (url.protocol === 'https:' ? https : http).request(
        url,
        { method: init.method || 'GET', headers: Object.fromEntries(headers), agent, signal: init.signal || undefined },
        response => {
          try {
            const h = new Headers();
            for (const [key, value] of Object.entries(response.headers))
              if (value !== undefined && !['transfer-encoding', 'connection', 'content-encoding', 'content-length'].includes(key)) {
                if (Array.isArray(value)) for (const item of value) h.append(key, item);
                else h.set(key, value);
              }
            if (cookies) {
              for (const value of response.headers['set-cookie'] || []) cookies.jar.setCookieSync(value, url.href, { ignoreError: true });
              cookies.save();
            }
            const status = response.statusCode || 502;
            let stream: Readable = response;
            const decoder = ({ gzip: createGunzip, deflate: createInflate, br: createBrotliDecompress } as any)[
              response.headers['content-encoding'] || ''
            ];
            if (decoder) {
              const transform = decoder();
              response.on('error', error => transform.destroy(error));
              stream = response.pipe(transform);
            }
            const body = init.method === 'HEAD' || [204, 205, 304].includes(status) ? null : (Readable.toWeb(stream) as any);
            if (!body) response.resume();
            resolve(new Response(body, { status, headers: h }));
          } catch (error) {
            response.resume();
            reject(error);
          }
        }
      );
      request.setTimeout(30000, () => request.destroy(new Error('代理连接超时')));
      request.on('error', reject);
      if (bytes) request.write(bytes);
      request.end();
    });
  };
  return Object.assign(send, {
    close: () => {
      closed = true;
      for (const pending of agents.values())
        void pending.then(
          agent => agent.destroy(),
          () => {}
        );
      agents.clear();
    }
  });
}
export async function decodeBody(response: Response): Promise<Buffer> {
  return Buffer.from(await response.arrayBuffer());
}
