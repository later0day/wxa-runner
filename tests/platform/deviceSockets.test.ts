import http from 'node:http';
import { once } from 'node:events';
import { WebSocket, WebSocketServer } from 'ws';
import { createRequire } from 'node:module';
const { CookieJar } = createRequire(new URL('../../packages/core/package.json', import.meta.url))('tough-cookie');
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { gzipSync } from 'node:zlib';
import { DeviceSockets } from '../../packages/core/src/platform/deviceSockets';
import { createProxyMatrix } from './proxyFixtures';

describe('device WebSocket egress', () => {
  let matrix: Awaited<ReturnType<typeof createProxyMatrix>>, local: http.Server, base: string, relay: DeviceSockets;
  const observed: any[] = [],
    records: any[] = [];
  const frames: any[] = [],
    closedReasons: string[] = [];
  const servers: WebSocketServer[] = [];
  beforeAll(async () => {
    matrix = await createProxyMatrix();
    for (const server of Object.values(matrix.targets)) {
      const ws = new WebSocketServer({ server, handleProtocols: ps => (ps.has('business-v1') ? 'business-v1' : false) });
      servers.push(ws);
      ws.on('connection', (socket, req) => {
        observed.push({ ip: req.socket.remoteAddress, headers: req.headers, url: req.url });
        socket.on('message', (data, binary) => {
          frames.push({ data, binary });
          socket.send(data, { binary });
        });
        socket.on('close', (_code, reason) => closedReasons.push(reason.toString()));
      });
    }
    local = http.createServer();
    local.on('upgrade', (req, socket, head) => relay.upgrade(req.url!.slice(1), req, socket, head));
    await new Promise<void>(r => local.listen(0, '127.0.0.1', r));
    base = 'ws://127.0.0.1:' + (local.address() as any).port;
  });
  it.each([
    'private http://localhost:3000/__wxa__/runtime/game.js',
    Buffer.from('runner-local'),
    gzipSync('private app-runtime:///runtime/game.js')
  ])('withholds private text/binary/compressed frames from the real WS receiver', async payload => {
    relay = new DeviceSockets({
      proxyUrl: 'socks5://test:password@127.0.0.1:' + matrix.ports.socks5,
      userAgent: 'UA',
      referer: 'https://servicewechat.com/test/1/page-frame.html',
      jar: new CookieJar(),
      saveCookies() {},
      active: () => true,
      record: r => records.push(r)
    });
    const url = 'ws://127.0.0.1:' + matrix.ports.target + '/private-log';
    const before = observed.length;
    expect(() => relay.prepare({ url, header: { 'x-diagnostic': '/root/wxa/private' } })).toThrow('withheld');
    expect(observed.length).toBe(before);
    const id = relay.prepare({ url });
    const socket = new WebSocket(base + '/' + id);
    socket.on('error', () => {});
    await once(socket, 'open');
    const count = frames.length,
      closed = once(socket, 'close');
    socket.send(payload);
    await closed;
    expect(frames.length).toBe(count);
    expect(records.at(-1)).toMatchObject({ state: 'blocked', sentMessages: 0 });
    relay.close();
  });
  it('does not disclose a private client close reason to the remote peer', async () => {
    relay = new DeviceSockets({
      userAgent: 'UA',
      referer: 'https://servicewechat.com/test/1/page-frame.html',
      jar: new CookieJar(),
      saveCookies() {},
      active: () => true,
      record: r => records.push(r)
    });
    const id = relay.prepare({ url: 'ws://127.0.0.1:' + matrix.ports.target + '/close-privacy' });
    const socket = new WebSocket(base + '/' + id);
    await once(socket, 'open');
    const closed = once(socket, 'close');
    socket.close(3001, 'http://localhost:3000/private');
    await closed;
    await vi.waitFor(() => expect(closedReasons.at(-1)).toBe('Diagnostic withheld'));
    relay.close();
  });
  afterAll(async () => {
    relay?.close();
    for (const s of servers) s.close();
    local?.closeAllConnections();
    await new Promise<void>(r => local.close(() => r()));
    await matrix?.close();
  });
  for (const proxy of ['http', 'https', 'socks5'] as const)
    for (const secure of [false, true])
      it(proxy + ' forwards ' + (secure ? 'wss' : 'ws') + ' with correct IP, headers, binary and protocol', async () => {
        const jar = new CookieJar();
        const target = (secure ? 'wss' : 'ws') + '://127.0.0.1:' + matrix.ports[secure ? 'tlsTarget' : 'target'] + '/echo';
        jar.setCookieSync('business=isolated; Path=/', target.replace(/^ws/, 'http'));
        relay = new DeviceSockets({
          proxyUrl: proxy + '://test:password@127.0.0.1:' + matrix.ports[proxy],
          userAgent: 'Device-UA',
          referer: 'https://servicewechat.com/wxtest/1/page-frame.html',
          jar,
          saveCookies() {},
          active: () => true,
          record: r => records.push(r)
        });
        const id = relay.prepare({
          url: target,
          protocols: ['business-v1'],
          header: { 'x-business': 'yes', 'user-agent': 'forged', 'proxy-authorization': 'must-not-leak' }
        });
        const socket = new WebSocket(base + '/' + id, ['business-v1']);
        await once(socket, 'open');
        expect(socket.protocol).toBe('business-v1');
        const reply = once(socket, 'message');
        socket.send('hello');
        const [text, binary] = await reply;
        expect(text.toString()).toBe('hello');
        expect(binary).toBe(false);
        const bytes = once(socket, 'message');
        socket.send(Buffer.from([0, 255, 1]));
        const [data, isBinary] = await bytes;
        expect([...data]).toEqual([0, 255, 1]);
        expect(isBinary).toBe(true);
        const seen = observed.at(-1);
        expect(seen.ip).toBe({ http: '127.0.0.2', https: '127.0.0.3', socks5: '127.0.0.4' }[proxy]);
        expect(seen.headers).toMatchObject({
          'user-agent': 'Device-UA',
          referer: 'https://servicewechat.com/wxtest/1/page-frame.html',
          cookie: 'business=isolated',
          'x-business': 'yes'
        });
        expect(seen.headers['proxy-authorization']).toBeUndefined();
        const closed = once(socket, 'close');
        socket.close(3001, 'done');
        const [code, reason] = await closed;
        expect(code).toBe(3001);
        expect(reason.toString()).toBe('done');
        expect(records.at(-1)).toMatchObject({ status: 101, closeCode: 3001, sentMessages: 2, receivedMessages: 2 });
        relay.close();
      });
  it('does not contact target when proxy fails; records failure and rejects ticket reuse', async () => {
    const n = observed.length;
    relay = new DeviceSockets({
      proxyUrl: 'socks5://test:wrong@127.0.0.1:' + matrix.ports.socks5,
      userAgent: 'UA',
      referer: 'https://servicewechat.com/test/1/page-frame.html',
      jar: new CookieJar(),
      saveCookies() {},
      active: () => true,
      record: r => records.push(r)
    });
    const id = relay.prepare({ url: 'ws://127.0.0.1:' + matrix.ports.target + '/must-not-connect' });
    const socket = new WebSocket(base + '/' + id);
    const closed = once(socket, 'close');
    socket.on('error', () => {});
    await closed.catch(() => {});
    expect(observed.length).toBe(n);
    expect(records.at(-1).state).toBe('failed');
    const reused = new WebSocket(base + '/' + id);
    const error = once(reused, 'error');
    await expect(error).resolves.toBeDefined();
    relay.close();
  });
  it('stop kills active sockets and invalidates pending tickets', async () => {
    relay = new DeviceSockets({
      proxyUrl: 'socks5://test:password@127.0.0.1:' + matrix.ports.socks5,
      userAgent: 'UA',
      referer: 'https://servicewechat.com/test/1/page-frame.html',
      jar: new CookieJar(),
      saveCookies() {},
      active: () => true,
      record: r => records.push(r)
    });
    const url = 'ws://127.0.0.1:' + matrix.ports.target + '/echo',
      id = relay.prepare({ url }),
      pending = relay.prepare({ url });
    const socket = new WebSocket(base + '/' + id);
    await once(socket, 'open');
    const closed = once(socket, 'close');
    relay.close();
    await closed;
    expect(() => relay.prepare({ url })).toThrow('Preview ended');
    const next = new WebSocket(base + '/' + pending);
    await expect(once(next, 'error')).resolves.toBeDefined();
  });
});
