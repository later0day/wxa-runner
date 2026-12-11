/** Device-scoped WebSocket egress. Tickets carry no proxy credentials to the browser. */
import { randomUUID } from 'node:crypto';
import type http from 'node:http';
import type { Duplex } from 'node:stream';
import { ProxyAgent } from 'proxy-agent';
import { WebSocket, WebSocketServer } from 'ws';
import type { CookieJar } from 'tough-cookie';
import { transportProxyUrl } from './proxy';
import { assertOutboundBody, assertOutboundMetadata, assertPrivateDiagnosticAbsent, hasPrivateDiagnostic } from '../server/outboundPrivacy';

export interface DeviceSocketOptions {
  proxyUrl?: string;
  privateHosts?: string[];
  userAgent: string;
  referer: string;
  jar: CookieJar;
  saveCookies(): void;
  active(): boolean;
  isAllowed?(url: URL): boolean;
  record(value: Record<string, unknown>): void;
}
interface Ticket {
  url: string;
  protocols: string[];
  headers: Record<string, string>;
  expires: number;
}
export class DeviceSockets {
  private tickets = new Map<string, Ticket>();
  private connections = new Set<() => void>();
  private agent: ProxyAgent;
  private stopped = false;
  constructor(private options: DeviceSocketOptions) {
    // Explicit callback prevents environment proxies or direct fallback on proxy failure.
    const proxy = options.proxyUrl ? transportProxyUrl(options.proxyUrl) : '';
    this.agent = new ProxyAgent({ getProxyForUrl: () => proxy, timeout: 10000 });
  }
  prepare(input: any) {
    if (this.stopped || !this.options.active()) throw Error('Preview ended');
    for (const [id, t] of this.tickets) if (t.expires < Date.now()) this.tickets.delete(id);
    if (this.tickets.size >= 32 || this.connections.size >= 16) throw Error('Device WebSocket connection limit reached');
    const url = new URL(input.url);
    if (!['ws:', 'wss:'].includes(url.protocol) || url.username || url.password || url.hash) throw Error('Invalid WebSocket URL');
    if (this.options.isAllowed && !this.options.isAllowed(url)) throw Error('Control-plane WebSocket target denied');
    const protocols = input.protocols ?? [];
    if (
      !Array.isArray(protocols) ||
      protocols.length > 16 ||
      new Set(protocols).size !== protocols.length ||
      protocols.some(p => typeof p !== 'string' || !/^[-!#$%&'*+.0-9A-Z^_`a-z|~]+$/.test(p))
    )
      throw Error('Invalid WebSocket protocols');
    const headers: Record<string, string> = {};
    if (input.header && (typeof input.header !== 'object' || Array.isArray(input.header))) throw Error('Invalid headers');
    for (const [k, v] of Object.entries(input.header || {})) {
      const key = k.toLowerCase();
      if (/^(?:host|connection|upgrade|proxy-authorization|proxy-connection|sec-websocket-.*|x-wxa-.*)$/.test(key)) continue;
      if (typeof v !== 'string' || /[\r\n]/.test(v) || v.length > 8192 || !/^[-!#$%&'*+.0-9A-Z^_`a-z|~]+$/.test(key))
        throw Error('Invalid header');
      if (key === 'cookie' && /(?:^|;\s*)wxa_admin=/.test(v)) throw Error('Control cookies cannot be forwarded');
      headers[key] = v;
    }
    headers['user-agent'] = this.options.userAgent;
    headers.referer = this.options.referer;
    const httpUrl = url.href.replace(/^ws/, 'http');
    const cookie = this.options.jar.getCookieStringSync(httpUrl);
    if (cookie && !headers.cookie) headers.cookie = cookie;
    assertOutboundMetadata(url, new Headers(headers), this.options.privateHosts);
    assertPrivateDiagnosticAbsent(protocols.join(','), this.options.privateHosts);
    const id = randomUUID();
    this.tickets.set(id, { url: url.href, protocols, headers, expires: Date.now() + 15000 });
    return id;
  }
  upgrade(id: string, req: http.IncomingMessage, socket: Duplex, head: Buffer) {
    const ticket = this.tickets.get(id);
    this.tickets.delete(id);
    const denied = () => {
      socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\nContent-Length: 0\r\n\r\n');
    };
    if (!ticket || ticket.expires < Date.now() || this.stopped || !this.options.active() || this.connections.size >= 16) {
      denied();
      return;
    }
    const protocols = String(req.headers['sec-websocket-protocol'] || '')
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);
    if (JSON.stringify(protocols) !== JSON.stringify(ticket.protocols)) {
      denied();
      return;
    }
    const started = Date.now(),
      record: Record<string, unknown> = {
        id: randomUUID(),
        createdAt: new Date().toISOString(),
        method: 'WEBSOCKET',
        url: ticket.url,
        state: 'connecting',
        sentBytes: 0,
        receivedBytes: 0,
        sentMessages: 0,
        receivedMessages: 0
      };
    const report = (patch: Record<string, unknown>) => {
      Object.assign(record, patch);
      this.options.record({ ...record });
    };
    report({});
    let dirty = false;
    const statistics = setInterval(() => {
      if (dirty) {
        dirty = false;
        report({});
      }
    }, 1000);
    statistics.unref();
    let client: WebSocket | undefined,
      remote: WebSocket | undefined,
      finished = false;
    const stop = (patch: Record<string, unknown> = {}) => {
      if (finished) return;
      finished = true;
      clearInterval(statistics);
      this.connections.delete(shutdown);
      report({ state: 'closed', durationMs: Date.now() - started, ...patch });
      client?.terminate();
      remote?.terminate();
      if (!socket.destroyed) socket.destroy();
    };
    const shutdown = () => stop({ closeCode: 1001, reason: 'Preview ended' });
    this.connections.add(shutdown);
    socket.once('close', () => {
      if (!client) stop();
    });
    socket.on('error', () => stop({ state: 'failed', error: 'Client connection failed' }));
    try {
      remote = new WebSocket(ticket.url, ticket.protocols, {
        agent: this.agent,
        headers: ticket.headers,
        handshakeTimeout: 10000,
        maxPayload: 16 * 1024 * 1024,
        perMessageDeflate: false,
        followRedirects: false
      });
    } catch {
      stop({ state: 'failed', error: 'WebSocket connection failed' });
      return;
    }
    const failed = (error: unknown) => {
      if (finished) return;
      const code = (error as any)?.code;
      const status = /Unexpected server response: (\d{3})/.exec(String((error as any)?.message || ''))?.[1];
      if (!socket.destroyed && !client) socket.end('HTTP/1.1 502 Bad Gateway\r\nConnection: close\r\nContent-Length: 0\r\n\r\n');
      stop({
        state: 'failed',
        error: status
          ? 'Upstream handshake HTTP ' + status
          : typeof code === 'string' && /^[A-Z_0-9]+$/.test(code)
            ? code
            : 'WebSocket connection failed',
        ...(status ? { status: Number(status) } : {})
      });
    };
    remote.on('error', failed);
    remote.once('upgrade', response => {
      for (const cookie of response.headers['set-cookie'] || [])
        try {
          this.options.jar.setCookieSync(cookie, ticket.url.replace(/^ws/, 'http'));
        } catch {}
      try {
        this.options.saveCookies();
      } catch {
        failed(new Error('Cookie persistence failed'));
      }
    });
    remote.once('open', () => {
      if (finished || !this.options.active()) {
        shutdown();
        return;
      }
      const upstream = remote!;
      const server = new WebSocketServer({
        noServer: true,
        clientTracking: false,
        maxPayload: 16 * 1024 * 1024,
        perMessageDeflate: false,
        handleProtocols: () => upstream.protocol || false
      });
      try {
        server.handleUpgrade(req, socket as any, head, ws => {
          client = ws;
          report({ state: 'open', status: 101, latencyMs: Date.now() - started });
          const forward = (from: WebSocket, to: WebSocket, direction: 'sentBytes' | 'receivedBytes') => {
            let queue = Promise.resolve();
            from.on('message', (data, binary) => {
              if (finished || to.readyState !== WebSocket.OPEN) return;
              from.pause();
              queue = queue
                .then(async () => {
                  if (finished || to.readyState !== WebSocket.OPEN) return;
                  if (direction === 'sentBytes') {
                    try {
                      const bytes = Array.isArray(data) ? Buffer.concat(data) : Buffer.from(data as ArrayBuffer);
                      await assertOutboundBody(bytes, '', this.options.privateHosts);
                    } catch {
                      stop({ state: 'blocked', error: 'Outbound diagnostic withheld by privacy policy' });
                      return;
                    }
                  }
                  record[direction] =
                    Number(record[direction]) + (Array.isArray(data) ? data.reduce((n, b) => n + b.length, 0) : data.byteLength);
                  const messages = direction === 'sentBytes' ? 'sentMessages' : 'receivedMessages';
                  record[messages] = Number(record[messages]) + 1;
                  dirty = true;
                  await new Promise<void>(resolve =>
                    to.send(data, { binary }, error => {
                      if (error) stop({ state: 'failed', error: 'WebSocket send failed' });
                      else if (!finished) from.resume();
                      resolve();
                    })
                  );
                })
                .catch(() => stop({ state: 'failed', error: 'WebSocket send failed' }));
            });
            from.once('close', (code, reason) => {
              if (finished) return;
              // Let the peer receive a valid original close code/reason before cleanup.
              const valid =
                code === 1000 || (code >= 1001 && code <= 1014 && ![1004, 1005, 1006].includes(code)) || (code >= 3000 && code <= 4999);
              const privateReason = direction === 'sentBytes' && hasPrivateDiagnostic(reason.toString(), 0, this.options.privateHosts);
              if (to.readyState === WebSocket.OPEN)
                to.close(valid ? code : 1011, privateReason ? 'Diagnostic withheld' : valid ? reason.toString() : 'Upstream closed');
              record[direction === 'sentBytes' ? 'clientCloseCode' : 'upstreamCloseCode'] = code;
              if (record.closeCode === undefined) {
                record.closeCode = code;
                record.reason = reason.toString();
              }
              const timer = setTimeout(() => stop(), 1000);
              timer.unref();
              report({ state: 'closed', durationMs: Date.now() - started });
            });
          };
          ws.on('error', () => stop({ state: 'failed', error: 'Client WebSocket failed' }));
          forward(ws, upstream, 'sentBytes');
          forward(upstream, ws, 'receivedBytes');
        });
      } catch {
        failed(new Error('Invalid upgrade'));
      } finally {
        server.close();
      }
    });
    remote.once('close', () => {
      if (!client) stop({ state: 'failed', error: 'Upstream closed before handshake' });
    });
  }
  close() {
    this.stopped = true;
    this.tickets.clear();
    for (const stop of [...this.connections]) stop();
    this.agent.destroy();
  }
}
