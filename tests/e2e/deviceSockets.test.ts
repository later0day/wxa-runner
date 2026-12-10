import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromium, type Browser, type Page } from 'playwright';
import { WebSocket, WebSocketServer } from 'ws';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PlatformServer } from '../../packages/core/src/platform/PlatformServer';
import { createProject, REPO_ROOT } from '../helpers';
import { createProxyMatrix } from '../platform/proxyFixtures';
import { chromeLaunchOptions, e2eReady } from './runner';

async function probe(input: { url: string; native?: boolean }) {
  const scope = globalThis as any;
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(Error('Business socket timeout')), 10000);
    const messages: any[] = [];
    const socket = input.native
      ? new scope.WebSocket(input.url, ['business-v1'])
      : scope.wx.connectSocket({ url: input.url, protocols: ['business-v1'], header: { 'x-business': 'sdk' } });
    const send = (data: any) => (input.native ? socket.send(data) : socket.send({ data }));
    const open = () => {
      send('hello');
      send(new Uint8Array([0, 255, 1]).buffer);
    };
    const message = (e: any) => {
      messages.push(typeof e.data === 'string' ? e.data : [...new Uint8Array(e.data)]);
      if (messages.length === 2) {
        if (input.native) socket.close(3001, 'business-done');
        else socket.close({ code: 3001, reason: 'business-done' });
      }
    };
    const close = (e: any) => {
      clearTimeout(timer);
      resolve({ messages, code: e.code, reason: e.reason });
    };
    const error = (e: any) => {
      clearTimeout(timer);
      reject(Error(JSON.stringify(e)));
    };
    if (input.native) {
      socket.binaryType = 'arraybuffer';
      socket.onopen = open;
      socket.onmessage = message;
      socket.onclose = close;
      socket.onerror = error;
    } else {
      socket.onOpen(open);
      socket.onMessage(message);
      socket.onClose(close);
      socket.onError(error);
    }
  });
}

describe.skipIf(!e2eReady)('device WS proxy: real SDK and browser integration', () => {
  let server: PlatformServer, browser: Browser, page: Page, root: string, project: string, base: string;
  let matrix: Awaited<ReturnType<typeof createProxyMatrix>>, ws: WebSocketServer, device: any, preview: any, cookie: string;
  const observed: any[] = [];
  async function api(route: string, method = 'GET', body?: any) {
    const response = await page.request.fetch(base + '/api/platform/v1/' + route, { method, data: body });
    const value = await response.json();
    expect(response.ok(), JSON.stringify(value)).toBe(true);
    return value;
  }
  beforeAll(async () => {
    matrix = await createProxyMatrix();
    ws = new WebSocketServer({ server: matrix.targets.plain, handleProtocols: () => 'business-v1' });
    ws.on('connection', (socket, req) => {
      observed.push({ ip: req.socket.remoteAddress, headers: req.headers });
      socket.on('message', (data, binary) => socket.send(data, { binary }));
    });
    project = createProject({
      'project.config.json': { appid: 'wx0123456789abcdef' },
      'app.json': { pages: ['pages/index/index'], workers: 'workers' },
      'app.js': 'App({});',
      'pages/index/index.wxml': '<view>Real SDK device socket test</view>',
      'pages/index/index.js': `Page({probe:${probe.toString()}, worker(url){return new Promise((resolve,reject)=>{const w=wx.createWorker('workers/index.js');w.onMessage(resolve);w.postMessage(url)})}});`,
      'workers/index.js': `worker.onMessage(value=>worker.postMessage({ready:true}));`
    });
    root = fs.mkdtempSync(path.join(os.tmpdir(), 'wxa-device-socket-'));
    server = new PlatformServer({
      dataDirectory: root,
      importerRoot: REPO_ROOT,
      port: 0,
      host: '127.0.0.1',
      baseLibVersion: '3.18.2',
      catalog: {
        format: 1,
        apps: [{ appid: 'wx0123456789abcdef', name: 'Socket fixture', version: '1', state: 'ready', projectPath: project }]
      },
      logger: { log() {}, warn() {}, error() {} }
    });
    base = await server.start();
    browser = await chromium.launch({ ...chromeLaunchOptions, args: ['--no-sandbox'] });
    page = await browser.newPage();
    page.on('pageerror', e => console.error('SOCKET PAGEERROR', e.message));
    page.on('console', m => {
      if (m.type() === 'error') console.error('SOCKET CONSOLE', m.text());
    });
    await api('auth/setup', 'POST', { username: 'admin', password: 'test-socket-strong-password' });
    cookie = 'wxa_admin=' + (await page.context().cookies()).find(c => c.name === 'wxa_admin')!.value;
    const fp = await api('fingerprints', 'POST', {
      name: 'Socket profile',
      userAgent: 'Socket-Device-UA',
      systemInfo: {
        model: 'iPhone 12',
        platform: 'ios',
        system: 'iOS 18',
        screenWidth: 390,
        screenHeight: 844,
        pixelRatio: 3,
        statusBarHeight: 47
      },
      network: 'wifi',
      memorySize: 4096
    });
    const proxy = await api('proxies', 'POST', {
      name: 'Controlled SOCKS5',
      url: 'socks5://test:password@127.0.0.1:' + matrix.ports.socks5
    });
    device = await api('devices', 'POST', {
      name: 'Socket device',
      packageId: (await api('packages'))[0].id,
      fingerprintId: fp.id,
      proxyId: proxy.id
    });
  });
  afterAll(async () => {
    await browser?.close();
    await server?.close();
    ws?.close();
    await matrix?.close();
    if (root) fs.rmSync(root, { recursive: true, force: true });
    if (project) fs.rmSync(project, { recursive: true, force: true });
  });
  const target = () => 'ws://127.0.0.1:' + matrix.ports.target + '/echo';
  const denied = (url: string, headers: Record<string, string>) =>
    new Promise<boolean>(resolve => {
      const socket = new WebSocket(base.replace('http:', 'ws:') + url, ['business-v1'], { headers });
      socket.once('error', () => resolve(true));
      socket.once('open', () => {
        socket.close();
        resolve(false);
      });
    });
  it('defaults to blocking WS, requires stopped edit, and rejects unauthorized, cross-origin, cross-device and expired sockets', async () => {
    expect(device.networkTransport).toBe('http-only');
    const d2 = await api('devices', 'POST', {
      name: 'Other',
      packageId: device.packageId,
      fingerprintId: device.fingerprintId,
      direct: true
    });
    preview = await api('devices/' + device.id + '/start', 'POST', { owner: 'socket-owner' });
    const endpoint = () => base + preview.url + '__platform__/socket';
    expect((await page.request.post(endpoint(), { data: { url: target() } })).ok()).toBe(false);
    expect(
      (await page.request.put(base + '/api/platform/v1/devices/' + device.id, { data: { networkTransport: 'http-ws-proxy' } })).ok()
    ).toBe(false);
    await api('devices/' + device.id + '/stop', 'POST', {});
    await api('devices/' + device.id, 'PUT', { networkTransport: 'http-ws-proxy' });
    preview = await api('devices/' + device.id + '/start', 'POST', { owner: 'socket-owner' });
    expect(
      (
        await fetch(endpoint(), {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ url: target() })
        })
      ).ok
    ).toBe(false);
    expect((await page.request.post(endpoint(), { headers: { origin: 'https://attacker.invalid' }, data: { url: target() } })).ok()).toBe(
      false
    );
    const ticket = await (await page.request.post(endpoint(), { data: { url: target(), protocols: ['business-v1'] } })).json();
    expect(await denied(ticket.url, { origin: base })).toBe(true);
    expect(await denied(ticket.url, { cookie, origin: 'https://attacker.invalid' })).toBe(true);
    expect(await denied(ticket.url.replace(device.id, d2.id), { cookie, origin: base })).toBe(true);
    await api('devices/' + device.id + '/stop', 'POST', {});
    expect(await denied(ticket.url, { cookie, origin: base })).toBe(true);
    expect(observed).toHaveLength(0);
  });
  it('real wx.connectSocket and global WebSocket preserve binary, text, protocol and close through SOCKS5', async () => {
    preview = await api('devices/' + device.id + '/start', 'POST', { owner: 'socket-browser' });
    await page.goto(base + preview.url);
    await page.waitForFunction(() => !!(window as any).__wxa_test_api__);
    await page.evaluate(() => (window as any).__wxa_test_api__.ready);
    for (const native of [false, true]) {
      const result = await page.evaluate(input => (window as any).__wxa_test_api__.callPageMethod('probe', input), {
        url: target(),
        native
      });
      expect(result).toEqual({ messages: ['hello', [0, 255, 1]], code: 3001, reason: 'business-done' });
    }
    expect(observed).toHaveLength(2);
    for (const item of observed) {
      expect(item.ip).toBe('127.0.0.4');
      expect(item.headers['user-agent']).toBe('Socket-Device-UA');
      expect(item.headers['proxy-authorization']).toBeUndefined();
      expect(item.headers.cookie || '').not.toContain('wxa_admin');
      expect(item.headers.referer).toBe('https://servicewechat.com/wx0123456789abcdef/1/page-frame.html');
    }
    expect(observed[0].headers['x-business']).toBe('sdk');
    await page.locator('.wxa-traffic-toggle').click();
    expect(await page.locator('.wxa-traffic').innerText()).toContain('已关闭');
    const traffic = await api('devices/' + device.id + '/traffic');
    expect(traffic.filter((r: any) => r.method === 'WEBSOCKET')).toHaveLength(2);
    expect(traffic.filter((r: any) => r.method === 'WEBSOCKET').every((r: any) => r.status === 101 && r.proxyId === device.proxyId)).toBe(
      true
    );
    await api('devices/' + device.id + '/stop', 'POST', {});
  });
  it('management UI persists the stopped device transport policy without changing proxy or fingerprint', async () => {
    await page.goto(base + '/?device=' + device.id);
    await page.getByRole('button', { name: '编辑', exact: true }).click();
    const choice = page.locator('select[name=networkTransport]');
    expect(await choice.inputValue()).toBe('http-ws-proxy');
    await choice.selectOption('http-only');
    const saved = page.waitForResponse(r => r.url().endsWith('/devices/' + device.id) && r.request().method() === 'PUT');
    await page.getByRole('button', { name: '保存', exact: true }).click();
    expect((await saved).ok()).toBe(true);
    const d = await api('devices/' + device.id);
    expect(d.networkTransport).toBe('http-only');
    expect(d.proxyId).toBe(device.proxyId);
    expect(d.fingerprintId).toBe(device.fingerprintId);
  });
});
