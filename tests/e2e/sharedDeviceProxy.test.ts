import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { createHash } from 'node:crypto';
import { WebSocketServer } from 'ws';
import { AddressInfo } from 'node:net';
import { chromium, Browser, BrowserContext } from 'playwright';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PlatformServer } from '../../packages/core/src/platform/PlatformServer';
import { createProject, REPO_ROOT } from '../helpers';
import { createProxyMatrix } from '../platform/proxyFixtures';
import { captureFixture } from '../platform/deviceCapture.fixture';
import { chromeLaunchOptions, e2eReady } from './runner';

describe.skipIf(!e2eReady)('different apps sharing one proxy retain independent device sessions', () => {
  let server: PlatformServer, browser: Browser, context: BrowserContext, base: string, root: string, upstream: http.Server;
  let matrix: Awaited<ReturnType<typeof createProxyMatrix>>;
  let target: string, sockets: WebSocketServer;
  const externalSource =
    'window.externalDiagnostic=function(){try{throw new Error("external callback failure")}catch(error){return error.stack}};';
  const projects: string[] = [],
    appids = ['wx0000000000000001', 'wx0000000000000002'];
  const api = async (route: string, method = 'GET', data?: unknown) => {
    const response = await context.request.fetch(base + '/api/platform/v1/' + route, { method, data });
    const value = await response.json();
    expect(response.ok(), JSON.stringify(value)).toBe(true);
    return value;
  };
  beforeAll(async () => {
    matrix = await createProxyMatrix();
    upstream = http.createServer((req, res) => {
      if (req.url === '/sdk.js') {
        res.setHeader('content-type', 'application/javascript');
        res.setHeader('access-control-allow-origin', '*');
        res.end(externalSource);
        return;
      }
      let body = '';
      req.on('data', c => (body += c));
      req.on('end', () => {
        if (req.url === '/set') res.setHeader('set-cookie', 'business=' + body + '; Path=/; HttpOnly');
        res.setHeader('content-type', 'application/json');
        res.end(
          JSON.stringify({
            body,
            cookie: req.headers.cookie || '',
            ua: req.headers['user-agent'],
            referer: req.headers.referer,
            auth: req.headers['proxy-authorization'],
            ip: req.socket.remoteAddress
          })
        );
      });
    });
    sockets = new WebSocketServer({ server: upstream });
    sockets.on('connection', (socket, request) =>
      socket.on('message', data => socket.send(JSON.stringify({ value: data.toString(), cookie: request.headers.cookie || '' })))
    );
    await new Promise<void>(resolve => upstream.listen(0, '127.0.0.1', resolve));
    target = 'http://127.0.0.1:' + (upstream.address() as AddressInfo).port;
    for (const appid of appids)
      projects.push(
        createProject({
          'project.config.json': { appid },
          'app.json': { pages: ['pages/index/index'] },
          'app.js': 'App({});',
          'pages/index/index.wxml': '<view>Shared proxy regression</view>',
          'pages/index/index.js': `Page({openSocket(){return new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(new Error('open socket timeout')),5000);this.socket=wx.connectSocket({url:'${target.replace(/^http/, 'ws')}/ws'});this.socket.onMessage(r=>this._onEcho&&this._onEcho(r));this.socket.onOpen(()=>{clearTimeout(timer);resolve('open')});this.socket.onError(e=>{clearTimeout(timer);reject(new Error(JSON.stringify(e)))})})},echo(value){return new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(new Error('socket echo timeout')),5000);const fn=result=>{clearTimeout(timer);try{this._onEcho=null;resolve(JSON.parse(result.data))}catch(e){reject(e)}};this._onEcho=fn;this.socket.send({data:value,fail:e=>{clearTimeout(timer);reject(new Error(JSON.stringify(e)))}})})},request(route,value){return new Promise(resolve=>wx.request({url:'${target}'+route,method:'POST',data:value||'',success:r=>resolve(r.data),fail:resolve}))},write(value){wx.setStorageSync('identity',value)},read(){return wx.getStorageSync('identity')}});`
        })
      );
    root = fs.mkdtempSync(path.join(os.tmpdir(), 'wxa-shared-proxy-'));
    server = new PlatformServer({
      dataDirectory: root,
      importerRoot: REPO_ROOT,
      catalog: {
        format: 1,
        apps: appids.map((appid, i) => ({ appid, name: 'Shared app ' + i, version: '1', state: 'ready', projectPath: projects[i] }))
      },
      host: '127.0.0.1',
      port: 0,
      baseLibVersion: '3.18.2',
      runtimeDir: process.env.WXA_RUNTIME_DIR,
      logger: { log() {}, warn() {}, error() {} }
    });
    base = await server.start();
    browser = await chromium.launch({ ...chromeLaunchOptions, args: ['--no-sandbox'] });
    context = await browser.newContext();
    await api('auth/setup', 'POST', { username: 'admin', password: 'shared-proxy-test-password' });
  });
  afterAll(async () => {
    await browser?.close();
    await server?.close();
    await matrix?.close();
    sockets?.close();
    upstream?.closeAllConnections();
    await new Promise<void>(resolve => upstream?.close(() => resolve()));
    if (root) fs.rmSync(root, { recursive: true, force: true });
    projects.forEach(p => fs.rmSync(p, { recursive: true, force: true }));
  });
  for (const protocol of ['http', 'https', 'socks5'])
    it(
      protocol + ': concurrent apps, cookies, attribution and stop independence',
      async () => {
        const proxy = await api('proxies', 'POST', {
          name: 'Shared ' + protocol,
          url: protocol + '://test:password@127.0.0.1:' + matrix.ports[protocol]
        });
        const fp = await api('fingerprints/capture/import', 'POST', { capture: captureFixture(), name: 'Shared test profile' });
        const packages = await api('packages');
        const devices = await Promise.all(
          appids.map((appid, i) =>
            api('devices', 'POST', {
              name: 'Shared ' + protocol + ' ' + i,
              packageId: packages.find((p: any) => p.appid === appid).id,
              fingerprintId: fp.id,
              proxyId: proxy.id,
              wxid: 'test-account-' + i,
              networkTransport: 'http-ws-proxy'
            })
          )
        );
        const previews = await Promise.all(devices.map(d => api('devices/' + d.id + '/start', 'POST', { owner: 'shared-proxy-' + d.id })));
        const pages = await Promise.all(
          previews.map(async preview => {
            const page = await context.newPage();
            await page.goto(base + preview.url, { waitUntil: 'domcontentloaded' });
            await page.waitForFunction(() => !!window.__wxa_test_api__, undefined, { timeout: 30000 });
            await page.evaluate(() => window.__wxa_test_api__.ready);
            return page;
          })
        );
        const call = (i: number, name: string, ...args: unknown[]) =>
          pages[i].evaluate(([name, args]) => window.__wxa_test_api__.callPageMethod(name, ...args), [name, args] as const);
        try {
          await Promise.all([call(0, 'request', '/set', 'A'), call(1, 'request', '/set', 'B')]);
          await Promise.all([call(0, 'write', 'account-A'), call(1, 'write', 'account-B')]);
          const responses = await Promise.all([call(0, 'request', '/echo'), call(1, 'request', '/echo')]);
          for (let i = 0; i < 2; i++) {
            expect(responses[i]).toMatchObject({
              cookie: 'business=' + ['A', 'B'][i],
              ip: { http: '127.0.0.2', https: '127.0.0.3', socks5: '127.0.0.4' }[protocol]
            });
            expect(responses[i].referer).toBe('https://servicewechat.com/' + appids[i] + '/1/page-frame.html');
            expect(responses[i].auth).toBeUndefined();
            expect(await call(i, 'read')).toBe(['account-A', 'account-B'][i]);
            const traffic = server.store.list('traffic').filter(t => t.deviceId === devices[i].id && t.url?.endsWith('/echo'));
            expect(traffic.length).toBeGreaterThan(0);
            expect(traffic.every(t => t.proxyId === proxy.id)).toBe(true);
          }
          expect(await Promise.all([call(0, 'openSocket'), call(1, 'openSocket')])).toEqual(['open', 'open']);
          expect(await Promise.all([call(0, 'echo', 'A'), call(1, 'echo', 'B')])).toEqual([
            { value: 'A', cookie: 'business=A' },
            { value: 'B', cookie: 'business=B' }
          ]);
          await api('devices/' + devices[0].id + '/stop', 'POST', {});
          expect(await call(1, 'request', '/echo')).toMatchObject({ cookie: 'business=B' });
          await pages[1].addScriptTag({ url: target + '/sdk.js' });
          const externalStack = await pages[1].evaluate(() => (window as any).externalDiagnostic());
          expect(externalStack).toContain(target + '/sdk.js:1:');
          expect(externalStack).not.toContain(new URL(base).host);
          expect(externalStack).not.toContain('/__devices__/');
          const integrity = 'sha256-' + createHash('sha256').update(externalSource).digest('base64');
          await pages[1].evaluate(
            async ({ url, integrity }) => {
              const script = document.createElement('script');
              script.src = url;
              script.integrity = integrity;
              script.crossOrigin = 'anonymous';
              await new Promise<void>((resolve, reject) => {
                script.onload = () => resolve();
                script.onerror = () => reject(new Error('SRI script failed'));
                document.head.append(script);
              });
            },
            { url: target + '/sdk.js', integrity }
          );
          expect(await call(1, 'echo', 'still-connected')).toEqual({ value: 'still-connected', cookie: 'business=B' });
          // The already-bound proxy remains selectable for another device in the actual UI.
          const management = await context.newPage();
          await management.goto(base + '/#devices');
          await management.getByRole('button', { name: '创建设备', exact: true }).click();
          const option = management.locator('dialog select[name=connection] option[value="' + proxy.id + '"]');
          expect(await option.innerText()).toContain('已绑定 2 台（可复用）');
          await management.locator('dialog select[name=connection]').selectOption(proxy.id);
          await management.close();
        } finally {
          await Promise.all(pages.map(p => p.close()));
          await Promise.all(devices.map(d => api('devices/' + d.id + '/stop', 'POST', {})));
        }
      },
      90000
    );
});
