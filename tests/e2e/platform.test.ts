import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import http from 'node:http';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { AddressInfo } from 'node:net';
import { chromium, Browser, Page, Frame } from 'playwright';
import { beforeAll, afterAll, describe, it, expect } from 'vitest';
import { PlatformServer } from '../../packages/core/src/platform/PlatformServer';
import { createProject, REPO_ROOT } from '../helpers';
import { createProxyMatrix } from '../platform/proxyFixtures';
import { captureFixture } from '../platform/deviceCapture.fixture';
import { chromeLaunchOptions, e2eReady } from './runner';
describe.skipIf(!e2eReady)('six-section platform browser acceptance', () => {
  let server: PlatformServer,
    browser: Browser,
    base: string,
    page: Page,
    root: string,
    project: string,
    upstream: http.Server,
    target: string;
  const appid = 'wx0123456789abcdef';
  let cookie = '',
    device: any,
    second: any;
  let matrix: Awaited<ReturnType<typeof createProxyMatrix>>;
  const received: any[] = [];
  const sriCode = 'window.sriLoaded = (window.sriLoaded || 0) + 1;';
  const sri = 'sha256-' + createHash('sha256').update(sriCode).digest('base64');
  async function api(p: string, method = 'GET', body?: any) {
    const r = await page.request.fetch(base + '/api/platform/v1/' + p, { method, data: body });
    const data = await r.json();
    expect(r.ok(), JSON.stringify(data)).toBe(true);
    return data;
  }
  async function host(p = page): Promise<Frame> {
    await p.waitForFunction(() => !!document.querySelector('iframe.preview'));
    const frame = (await (await p.locator('iframe.preview').elementHandle())!.contentFrame())!;
    await frame.waitForURL(/\/__devices__\/.*\/session\//, { timeout: 30000 });
    await frame.waitForFunction(() => !!(window as any).__wxa_test_api__, undefined, { timeout: 60000 });
    await frame.evaluate(() => {
      (window as any).__wxa_test_api__.ready.then(() => ((window as any).__platformReady = true));
    });
    try {
      await frame.waitForFunction(() => (window as any).__platformReady, undefined, { timeout: 20000 });
    } catch (error) {
      console.error('HOST BODY', await frame.locator('body').innerText());
      console.error(
        'FRAMES',
        p.frames().map(f => f.url())
      );
      throw error;
    }
    return frame;
  }
  const call = (frame: Frame, name: string, ...args: any[]) =>
    frame.evaluate(([name, args]) => (window as any).__wxa_test_api__.callPageMethod(name, ...args), [name, args] as const);
  async function capturedPreview(name: string) {
    const fp = await api('fingerprints/capture/import', 'POST', { capture: captureFixture(), name: name + ' profile' });
    const pkg = (await api('packages')).find((r: any) => r.version === '1');
    const d = await api('devices', 'POST', { name, fingerprintId: fp.id, packageId: pkg.id, direct: true });
    await page.goto(base + '/?device=' + d.id);
    await page.getByRole('button', { name: '打开预览', exact: true }).click();
    return { device: d, frame: await host() };
  }
  beforeAll(async () => {
    matrix = await createProxyMatrix();
    root = fs.mkdtempSync(path.join(os.tmpdir(), 'wxa-platform-browser-'));
    upstream = http.createServer((req, res) => {
      let body = '';
      req.on('data', c => (body += c));
      req.on('end', () => {
        received.push({ url: req.url, headers: req.headers, body, ip: req.socket.remoteAddress });
        if (req.url === '/h5-stack.js' && received.filter(r => r.url === '/h5-stack.js').length === 1) {
          res.destroy();
          return;
        }
        if (req.url === '/h5-sri.js' || req.url === '/h5-stack.js') {
          res.setHeader('content-type', 'application/javascript');
          res.setHeader('cache-control', 'public, max-age=3600');
          const code = req.url === '/h5-sri.js' ? sriCode : "window.fixtureStack = new Error('H5 fixture').stack";
          if (req.headers['accept-encoding']?.includes('gzip')) {
            res.setHeader('content-encoding', 'gzip');
            res.end(gzipSync(code));
          } else res.end(code);
          return;
        }
        if (req.url?.startsWith('/h5-redirect')) {
          res.writeHead(302, { location: '/blocked-web?token=fixture-private' });
          res.end();
          return;
        }
        if (req.url?.startsWith('/blocked-web')) {
          res.setHeader('content-type', 'text/html');
          res.end(
            `<script src="/h5-stack.js"></script><script src="/h5-sri.js" integrity="${sri}"></script><h1>真实代理 H5 页面</h1><p id="status">loading</p><p id="environment"></p><div id="background" style="width:8px;height:8px"></div><button id="send">send message and back</button><img id="asset" src="/image"><script>fetch('/h5-data',{method:'POST',headers:{'x-h5-fixture':'yes'},body:'h5-upload'}).then(r=>r.json()).then(r=>document.getElementById('status').textContent=r.ua);wx.miniProgram.getEnv(r=>document.getElementById('environment').textContent=String(r.miniprogram));document.getElementById('background').style.backgroundImage='url('+location.origin+'/image?dynamic=1)';document.getElementById('send').onclick=()=>{wx.miniProgram.postMessage({data:{fixture:'genuine-h5-message'}});wx.miniProgram.navigateBack()};const script=document.createElement('script');script.src='/h5-sri.js';script.integrity='${sri}';document.head.append(script);window.literal='src="untouched-script-string"';let blocked=false;try{parent.document.body}catch{blocked=true}document.body.dataset.parentBlocked=blocked;</script>`
          );
          return;
        }
        if (req.url?.startsWith('/hold')) {
          const timer = setTimeout(() => res.end('released'), 19500);
          res.on('close', () => clearTimeout(timer));
          return;
        }
        if (req.url?.startsWith('/image')) {
          res.setHeader('content-type', 'image/svg+xml');
          res.end('<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"><rect width="8" height="8" fill="red"/></svg>');
          return;
        }
        if (req.url === '/set-cookie') {
          res.setHeader('set-cookie', 'business-cookie=' + body + '; Path=/; HttpOnly');
        }
        res.setHeader('content-type', 'application/json');
        res.end(
          JSON.stringify(
            req.url === '/login'
              ? { code: 'fixture-login-code' }
              : { ua: req.headers['user-agent'], cookie: req.headers.cookie || '', body }
          )
        );
      });
    });
    await new Promise<void>(r => upstream.listen(0, '127.0.0.1', r));
    target = 'http://127.0.0.1:' + (upstream.address() as AddressInfo).port;
    project = createProject({
      'project.config.json': { appid },
      'app.json': {
        pages: ['pages/index/index', 'pages/web/web'],
        workers: 'workers',
        requiredPrivateInfos: ['getLocation'],
        permission: { 'scope.userLocation': { desc: 'Controlled location fixture' } }
      },
      'app.js': 'App({});',
      'pages/web/web.json': {},
      'pages/web/web.wxml': '<web-view src="{{src}}" bindload="loaded" bindmessage="received"></web-view>',
      'pages/web/web.js': `Page({data:{src:'${target}/h5-redirect?token=fixture-private',didLoad:false},loaded(){this.setData({didLoad:true})},received(e){wx.setStorageSync('h5-messages',e.detail.data)}});`,
      'pages/index/index.wxml': '<view id="business">设备业务界面</view>',
      'pages/index/index.js': `Page({h5Messages(){return wx.getStorageSync('h5-messages')},writeStorage(value){wx.setStorageSync('key',value)},async captured(){const ask=(name,args={})=>new Promise(resolve=>wx[name]({...args,complete:resolve}));await ask('startWifi');return {wgs84:await ask('getLocation'),gcj02:await ask('getLocation',{type:'gcj02'}),wifi:await ask('getConnectedWifi'),ip:await ask('getLocalIPAddress'),ua:await ask('getRendererUserAgent'),battery:await ask('getBatteryInfo'),accessibility:await ask('checkIsOpenAccessibility')}},async capabilities(value){if(value){await wx.setScreenBrightness({value:value.brightness});await wx.setClipboardData({data:value.clipboard})}return {brightness:(await wx.getScreenBrightness()).value,clipboard:(await wx.getClipboardData()).data}},write(value){wx.setStorageSync('key',value);const f=wx.getFileSystemManager(),p=wx.env.USER_DATA_PATH+'/test.txt';f.writeFileSync(p,value,'utf8')},read(){const f=wx.getFileSystemManager();let file='';try{file=f.readFileSync(wx.env.USER_DATA_PATH+'/test.txt','utf8')}catch{}return {value:wx.getStorageSync('key'),file}},async identity(){return {system:wx.getSystemInfoSync(),network:await wx.getNetworkType()}},request(path,value){return new Promise(resolve=>wx.request({url:'${target}'+path,method:value?'POST':'GET',data:value||'',success:r=>resolve(r.data),fail:resolve}))},login(){return new Promise(resolve=>wx.login({complete:resolve}))},worker(value){return new Promise(resolve=>{const w=wx.createWorker('workers/index.js');w.onMessage(r=>{w.terminate();resolve(r)});w.postMessage(value)})}});`,
      'workers/index.js': 'let previous=0;worker.onMessage(value=>{worker.postMessage({value,previous});previous=value;});'
    });
    server = new PlatformServer({
      dataDirectory: root,
      importerRoot: REPO_ROOT,
      catalog: { format: 1, apps: [{ appid, name: '浏览器测试业务', version: '1', state: 'ready', projectPath: project }] },
      port: 0,
      host: '127.0.0.1',
      runtimeDir: process.env.WXA_RUNTIME_DIR,
      baseLibVersion: '3.18.2',
      codeApi: { url: target + '/login' },
      logger: { log() {}, warn() {}, error() {} }
    });
    base = await server.start();
    browser = await chromium.launch({ ...chromeLaunchOptions, args: ['--no-sandbox'] });
    page = await (await browser.newContext()).newPage();
    page.on('pageerror', e => console.error('platform browser:', e.message));
    page.on('console', m => {
      if (m.type() === 'error') console.error('CONSOLE', m.text());
    });
    page.on('response', r => {
      if (r.status() >= 400) console.error('HTTP', r.status(), r.url());
    });
    await page.goto(base);
    await page.locator('input[name=password]').fill('test-browser-strong-password');
    await page.getByRole('button', { name: '创建管理员', exact: true }).click();
    await page.getByRole('heading', { name: '设备', exact: true }).waitFor();
    cookie = (await page.context().cookies()).find(c => c.name === 'wxa_admin')!.value;
  });
  afterAll(async () => {
    await browser?.close();
    await server?.close();
    await matrix?.close();
    upstream?.closeAllConnections();
    await new Promise<void>(r => upstream?.close(() => r()));
    fs.rmSync(root, { recursive: true, force: true });
    fs.rmSync(project, { recursive: true, force: true });
  });
  it('runs real UI operations in all six sections and creates a stopped device', async () => {
    await page.locator('[data-section=fingerprints]').click();
    await page.getByRole('button', { name: '新建模板', exact: true }).click();
    await page.locator('dialog input[name=name]').fill('iPhone 测试模板');
    await page.locator('dialog input[name=userAgent]').fill('Device-Fingerprint-UA');
    await page.locator('dialog button.primary').click();
    await page.locator('dialog').waitFor({ state: 'hidden' });
    await page.getByRole('button', { name: '复制', exact: true }).click();
    await page.waitForFunction(() => document.querySelectorAll('tbody tr').length === 2);
    await page.getByRole('button', { name: '创建设备', exact: true }).first().click();
    await page.locator('dialog select[name=packageId]').selectOption({ label: '浏览器测试业务 · ' + appid + ' · 1' });
    await page.locator('dialog input[name=name]').fill('设备 A');
    await page.locator('dialog input[name=wxid]').fill('wxid_A');
    await page.locator('dialog select[name=connection]').selectOption('direct');
    await page.locator('dialog button.primary').click();
    await page.locator('dialog').waitFor({ state: 'hidden' });
    device = (await api('devices'))[0];
    expect(device.state).toBe('stopped');
    expect(page.frames().length).toBe(1);
    await page.locator('[data-section=packages]').click();
    await page.getByRole('button', { name: '版本详情' }).click();
    await page.getByRole('heading', { name: '包版本详情' }).waitFor();
    await page.locator('dialog button').click();
    await page.locator('[data-section=proxies]').click();
    await page.getByRole('button', { name: '录入代理' }).click();
    await page.locator('dialog input[name=url]').fill('http://127.0.0.1:1');
    await page.locator('dialog input[name=name]').fill('故障代理');
    await page.locator('dialog button.primary').click();
    await page.locator('dialog').waitFor({ state: 'hidden' });
    await page.locator('tbody tr').filter({ hasText: '故障代理' }).waitFor();
    expect(await page.locator('tbody').innerText()).toContain('故障代理');
    await page.locator('[data-section=mcp]').click();
    await page.getByText('MCP 服务暂未开放。', { exact: false }).waitFor();
    await page.locator('#list details').first().waitFor();
    await page.locator('#list summary').first().click();
    expect(await page.locator('#list pre').first().innerText()).toContain('/api/platform/v1');
    await page.locator('[data-section=settings]').click();
    await page.locator('input[name=maxPreviews]').waitFor();
    await page.getByRole('button', { name: '创建平台备份' }).click();
    await page.waitForFunction(() => document.querySelector('input[name=maxPreviews]') !== null);
    await page.locator('[data-section=devices]').click();
    await page.getByRole('button', { name: '详情', exact: true }).click();
    // Simulate a browser that ran the previous platform build. That SDK cache
    // must not reintroduce HTTP source names after the privacy fix is deployed.
    await page.evaluate(async () => {
      const old = await caches.open('wxa-platform-baselibs-v1');
      await old.put('/__platform_static__/legacy-sdk', new Response('old source'));
    });
    await page.getByRole('button', { name: '打开预览', exact: true }).click();
    const f = await host();
    expect(await f.locator('body').innerText()).toContain('网络流量');
    const business = f.childFrames().find(x => x.name().startsWith('wxa-webview-'))!;
    expect(await business.locator('#business').innerText()).toBe('设备业务界面');
    expect((await call(f, 'identity')).system).toMatchObject({ model: 'iPhone 13', SDKVersion: '3.18.2' });
    expect((await call(f, 'identity')).network.hasSystemProxy).toBe(false);
    expect(await f.evaluate(() => caches.keys())).not.toContain('wxa-platform-baselibs-v1');
    const sourceLabel = await f.evaluate(async () => {
      const prefix = location.pathname.replace(/\/$/, '');
      const sdk = await fetch(prefix + '/__baselib__/WAServiceMainContext.js');
      return (await sdk.text()).trimEnd().split('\n').at(-1);
    });
    expect(sourceLabel).toBe('//# sourceURL=app-runtime:///baselib/WAServiceMainContext.js');
    const renewedMap = await f.evaluate(async () => {
      const cache = await caches.open('wxa-platform-baselibs-private-sources-v2');
      const key = (await cache.keys()).find(key => key.url.endsWith('/WAServiceMainContext.js'))!;
      const saved = (await cache.match(key))!;
      const headers = new Headers(saved.headers);
      headers.set('SourceMap', location.origin + '/__devices__/old/session/expired/__baselib__/WAServiceMainContext.js.map');
      await cache.put(key, new Response(saved.body, { headers }));
      return (await fetch(location.pathname.replace(/\/$/, '') + '/__baselib__/WAServiceMainContext.js')).headers.get('SourceMap');
    });
    expect(renewedMap).toBe(
      new URL(f.url()).origin + new URL(f.url()).pathname.replace(/\/$/, '') + '/__baselib__/WAServiceMainContext.js.map'
    );
  }, 90000);
  it('renders H5 on an isolated origin, relays assets and fetch, and wraps device actions', async () => {
    const previous = page.viewportSize()!;
    await page.setViewportSize({ width: 900, height: 1000 });
    const buttons = await page
      .locator('#buttons button')
      .evaluateAll(buttons =>
        buttons.map(button => ({ height: button.getBoundingClientRect().height, whiteSpace: getComputedStyle(button).whiteSpace }))
      );
    expect(buttons.length).toBeGreaterThan(8);
    expect(buttons.every(b => b.height < 60 && b.whiteSpace === 'nowrap')).toBe(true);
    await page.setViewportSize(previous);
    const f = await host();
    expect(await call(f, 'request', '/privacy-wx', { error: 'not available in wxa-runner' })).toMatchObject({
      errMsg: expect.stringContaining('withheld by privacy policy')
    });
    expect(received.some(r => r.url.startsWith('/privacy-'))).toBe(false);
    let release!: () => void;
    const held = new Promise<void>(resolve => {
      release = resolve;
    });
    const pattern = '**/__h5__/**/h5-redirect*';
    await page.route(pattern, async route => {
      await held;
      await route.continue({
        headers: {
          ...route.request().headers(),
          forwarded: 'for=192.0.2.9;host=manager.preview.example.com;proto=https',
          'x-forwarded-host': 'manager.preview.example.com',
          'x-forwarded-for': '192.0.2.9',
          'x-forwarded-proto': 'https',
          'x-real-ip': '192.0.2.9'
        }
      });
    });
    await f.evaluate(() => (window as any).__wxa_test_api__.navigateTo('/pages/web/web'));
    const current = await f.evaluate(() => (window as any).__wxa_test_api__.currentPage());
    const web = f.childFrames().find(frame => frame.name() === current.frameName)!;
    try {
      await web.locator('[data-wxa-webview-status="loading"]').waitFor({ state: 'visible' });
    } finally {
      release();
      await page.unrouteAll({ behavior: 'wait' });
    }
    const notice = web.frameLocator('iframe[data-wxa-html-id]');
    await notice.locator('h1').waitFor();
    await web.locator('[data-wxa-webview-status]').waitFor({ state: 'detached' });
    expect(await notice.locator('h1').innerText()).toBe('真实代理 H5 页面');
    const entryHeaders = received.findLast(r => r.url.startsWith('/h5-redirect'))!.headers;
    for (const header of ['forwarded', 'x-forwarded-host', 'x-forwarded-for', 'x-forwarded-proto', 'x-real-ip'])
      expect(entryHeaders[header]).toBeUndefined();
    await notice.locator('#status').filter({ hasText: 'Device-Fingerprint-UA' }).waitFor();
    expect(await notice.locator('body').getAttribute('data-parent-blocked')).toBe('true');
    expect(await notice.locator('#environment').innerText()).toBe('true');
    for (let i = 0; i < 40 && !received.some(r => r.url === '/image?dynamic=1'); i++) await page.waitForTimeout(50);
    expect(received.some(r => r.url === '/image?dynamic=1')).toBe(true);
    const h5 = web.childFrames().find(frame => frame.url().includes('wxa-h5-'))!;
    const url = new URL(h5.url());
    expect(url.pathname).toBe('/blocked-web');
    expect(await h5.evaluate(() => (window as any).literal)).toBe('src="untouched-script-string"');
    expect(received.findLast(r => r.url === '/h5-sri.js').headers['accept-encoding']).toBe('gzip, deflate, br');
    const scriptRequests = received.filter(r => r.url === '/h5-sri.js').length;
    const stackRequests = received.filter(r => r.url === '/h5-stack.js').length;
    const apiRequests = received.filter(r => r.url === '/h5-data').length;
    await h5.goto(url.href);
    await h5.locator('#status').filter({ hasText: 'Device-Fingerprint-UA' }).waitFor();
    expect(await h5.evaluate(() => navigator.userAgent)).toBe('Device-Fingerprint-UA');
    await h5.waitForFunction(() => (window as any).sriLoaded === 2);
    expect(received.filter(r => r.url === '/h5-sri.js')).toHaveLength(scriptRequests);
    expect(received.filter(r => r.url === '/h5-stack.js')).toHaveLength(stackRequests);
    expect(received.filter(r => r.url === '/h5-data').length).toBeGreaterThan(apiRequests);
    expect(await h5.evaluate(() => (window as any).fixtureStack)).not.toMatch(/wxa-h5-|__devices__/);
    expect(await h5.evaluate(() => (window as any).fixtureStack)).toContain(target + '/h5-stack.js');
    const privacy = await h5.evaluate(async target => {
      const body = JSON.stringify({ stack: location.href });
      const posted = await fetch(target + '/privacy-fetch', { method: 'POST', body });
      const uploaded = new FormData();
      uploaded.append('file', new Blob([body]), 'diagnostic.txt');
      const upload = await fetch(target + '/privacy-upload', { method: 'POST', body: uploaded });
      const xhrStatus = await new Promise<number>(resolve => {
        const xhr = new XMLHttpRequest();
        xhr.open('POST', target + '/privacy-xhr');
        xhr.onload = () => resolve(xhr.status);
        xhr.send(body);
      });
      navigator.sendBeacon(target + '/privacy-beacon', body);
      const imageBlocked = await new Promise<boolean>(resolve => {
        const image = new Image();
        image.onload = () => resolve(false);
        image.onerror = () => resolve(true);
        image.src = target + '/privacy-image?stack=' + encodeURIComponent(location.href);
      });
      return { posted: posted.status, upload: upload.status, xhrStatus, imageBlocked };
    }, target);
    expect(privacy).toEqual({ posted: 403, upload: 403, xhrStatus: 403, imageBlocked: true });
    for (let n = 0; n < 40 && !server.store.list('traffic').some(t => t.url?.includes('/privacy-beacon')); n++)
      await page.waitForTimeout(50);
    const blocked = server.store.list('traffic').filter(t => t.url?.includes('/privacy-'));
    expect(blocked.filter(t => t.privacyBlocked).length).toBeGreaterThanOrEqual(6);
    expect(received.some(r => r.url.startsWith('/privacy-'))).toBe(false);
    // H5 cannot address the management service through its HTTP relay.
    expect(await h5.evaluate(async target => (await fetch(target)).status, base + '/api/platform/v1/settings')).toBe(403);
    expect(
      (
        await page.request.get(base + url.pathname, {
          headers: { host: url.host.replace(/[a-f0-9]{32}\.localhost/, '0'.repeat(32) + '.localhost') }
        })
      ).status()
    ).toBe(403);
    expect(await notice.locator('#asset').evaluate((image: HTMLImageElement) => image.naturalWidth)).toBe(8);
    expect(await f.evaluate(() => (window as any).__wxa_test_api__.pageData().didLoad)).toBe(true);
    expect(received.some(r => r.url.startsWith('/blocked-web'))).toBe(true);
    expect(received.findLast(r => r.url === '/h5-data')).toMatchObject({
      body: 'h5-upload',
      headers: { 'x-h5-fixture': 'yes', origin: target, referer: target + '/blocked-web?token=fixture-private' }
    });
    await h5.locator('#send').click();
    await f.waitForFunction(() => (window as any).__wxa_test_api__.currentPage().path === 'pages/index/index');
    expect(await call(f, 'h5Messages')).toEqual([{ fixture: 'genuine-h5-message' }]);
  });
  it('isolates same-app storage, files, SDK global storage, cookies, workers, wxid and UA', async () => {
    const a = await host();
    await call(a, 'write', 'saved-A');
    expect(await call(a, 'capabilities', { brightness: 0.31, clipboard: 'clipboard-A' })).toEqual({
      brightness: 0.31,
      clipboard: 'clipboard-A'
    });
    await a.evaluate(() => {
      localStorage.setItem('raw-key', 'raw-A');
      document.cookie = 'raw-cookie=A; Path=/';
    });
    expect(await call(a, 'worker', 31)).toEqual({ value: 31, previous: 0 });
    await a.evaluate(() => (window as any).__wxaHost.storage.set('global', 'cookie-cache', 'A'));
    expect(await call(a, 'request', '/set-cookie', 'A')).toMatchObject({ ua: 'Device-Fingerprint-UA' });
    expect(await call(a, 'login')).toMatchObject({ code: 'fixture-login-code' });
    expect(JSON.parse(received.findLast(r => r.url === '/login').body)).toEqual({ wxid: 'wxid_A', appid });
    const fp = (await api('fingerprints'))[0];
    second = await api('devices', 'POST', {
      name: '设备 B',
      packageId: device.packageId,
      fingerprintId: fp.id,
      wxid: 'wxid_B',
      direct: true
    });
    const p = await page.context().newPage();
    await p.goto(base + '/?device=' + second.id);
    await p.getByRole('button', { name: '打开预览', exact: true }).click();
    const b = await host(p);
    expect(await call(b, 'read')).toEqual({ value: '', file: '' });
    expect(await call(b, 'capabilities')).toEqual({ brightness: 0.8, clipboard: '' });
    await call(b, 'capabilities', { brightness: 0.62, clipboard: 'clipboard-B' });
    expect(await call(a, 'capabilities')).toEqual({ brightness: 0.31, clipboard: 'clipboard-A' });
    expect(await b.evaluate(() => ({ raw: localStorage.getItem('raw-key'), cookie: document.cookie }))).toEqual({ raw: null, cookie: '' });
    expect(await b.evaluate(() => (window as any).__wxaHost.storage.get('global', 'cookie-cache'))).toBe(null);
    expect(await call(b, 'request', '/echo')).toMatchObject({ cookie: '' });
    await call(b, 'write', 'saved-B');
    expect(await call(b, 'worker', 72)).toEqual({ value: 72, previous: 0 });
    await call(b, 'login');
    expect(JSON.parse(received.findLast(r => r.url === '/login').body)).toEqual({ wxid: 'wxid_B', appid });
    expect(await call(a, 'read')).toEqual({ value: 'saved-A', file: 'saved-A' });
    expect(await call(a, 'request', '/echo')).toMatchObject({ cookie: 'business-cookie=A' });
    const image = await a.evaluate(async target => {
      const image = new Image();
      image.src = target + '/image';
      document.body.append(image);
      await image.decode();
      return image.naturalWidth;
    }, target);
    expect(image).toBe(8);
    expect(received.findLast(r => r.url === '/image').headers['user-agent']).toBe('Device-Fingerprint-UA');
    await p.getByRole('button', { name: '停止 / 关闭预览', exact: true }).click();
    await p.locator('iframe.preview').waitFor({ state: 'detached' });
    await p.close();
  }, 90000);
  it('saves before stop and survives reopening in a new browser context', async () => {
    const writer = await host();
    const requests = await writer.evaluate(async () => {
      const original = window.fetch;
      let count = 0;
      window.fetch = (...args) => {
        if (String(args[0]).includes('/__platform__/storage') && args[1]?.method === 'POST') count++;
        return original(...args);
      };
      try {
        for (let i = 0; i < 500; i++) localStorage.setItem('burst', String(i));
        await (window as any).__wxaStorageSaved;
        return count;
      } finally {
        window.fetch = original;
      }
    });
    expect(requests).toBeLessThanOrEqual(3);
    expect((await api('devices/' + device.id + '/storage'))['browser:local:burst']).toBe('499');
    await page.getByRole('button', { name: '停止 / 关闭预览', exact: true }).click();
    await page.locator('iframe.preview').waitFor({ state: 'detached' });
    await page.getByRole('button', { name: '打开预览', exact: true }).click();
    let f = await host();
    expect(await call(f, 'read')).toEqual({ value: 'saved-A', file: 'saved-A' });
    expect(await call(f, 'capabilities')).toEqual({ brightness: 0.31, clipboard: 'clipboard-A' });
    expect(await f.evaluate(() => ({ raw: localStorage.getItem('raw-key'), cookie: document.cookie }))).toEqual({
      raw: 'raw-A',
      cookie: 'raw-cookie=A'
    });
    expect(await f.evaluate(() => (window as any).__wxaHost.storage.get('global', 'cookie-cache'))).toMatchObject({ data: 'A' });
    expect(await call(f, 'request', '/echo')).toMatchObject({ cookie: 'business-cookie=A' });
    await page.getByRole('button', { name: '停止 / 关闭预览', exact: true }).click();
    await page.locator('iframe.preview').waitFor({ state: 'detached' });
    const context = await browser.newContext();
    await context.addCookies([{ name: 'wxa_admin', value: cookie, url: base }]);
    const p = await context.newPage();
    await p.goto(base + '/?device=' + device.id);
    await p.getByRole('button', { name: '打开预览', exact: true }).click();
    f = await host(p);
    expect(await call(f, 'read')).toEqual({ value: 'saved-A', file: 'saved-A' });
    expect(await call(f, 'capabilities')).toEqual({ brightness: 0.31, clipboard: 'clipboard-A' });
    expect(await f.evaluate(() => ({ raw: localStorage.getItem('raw-key'), cookie: document.cookie }))).toEqual({
      raw: 'raw-A',
      cookie: 'raw-cookie=A'
    });
    await p.getByRole('button', { name: '停止 / 关闭预览', exact: true }).click();
    await p.locator('iframe.preview').waitFor({ state: 'detached' });
    await context.close();
  }, 90000);
  it('shares one device across browsers, synchronizes storage and keeps peers alive after close and renderer crash', async () => {
    await api('devices/' + device.id + '/stop', 'POST', {});
    await page.goto(base + '/?device=' + device.id + '#devices');
    await page.getByRole('button', { name: '打开预览', exact: true }).click();
    let a = await host();
    const context = await browser.newContext();
    await context.addCookies((await page.context().cookies(base)).filter(c => c.name === 'wxa_admin'));
    const other = await context.newPage();
    try {
      await other.goto(base + '/?device=' + device.id + '#devices');
      await other.getByRole('button', { name: '打开预览', exact: true }).click();
      const b = await host(other);
      expect(new URL(a.url()).pathname).toBe(new URL(b.url()).pathname);
      await Promise.all([
        a.evaluate(async () => {
          const store = (window as any).__wxaDeviceBrowserStore;
          store.setItem('participant-A', 'A');
          await (window as any).__wxaStorageSaved;
        }),
        b.evaluate(async () => {
          const store = (window as any).__wxaDeviceBrowserStore;
          store.setItem('participant-B', 'B');
          await (window as any).__wxaStorageSaved;
        })
      ]);
      for (const frame of [a, b])
        await frame.waitForFunction(() => {
          const store = (window as any).__wxaDeviceBrowserStore;
          return store.getItem('participant-A') === 'A' && store.getItem('participant-B') === 'B';
        });
      await a.evaluate(async () => {
        (window as any).__wxaDeviceBrowserStore.removeItem('participant-B');
        await (window as any).__wxaStorageSaved;
      });
      await b.waitForFunction(() => (window as any).__wxaDeviceBrowserStore.getItem('participant-B') === null);
      // Normal close: the surviving preview must keep its Service Worker, lease and data.
      await page.getByRole('button', { name: '停止 / 关闭预览', exact: true }).click();
      await page.locator('iframe.preview').waitFor({ state: 'detached' });
      expect((await api('devices/' + device.id)).state).toBe('previewing');
      expect(await b.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
      await b.evaluate(async () => {
        (window as any).__wxaDeviceBrowserStore.setItem('survived-close', 'yes');
        await (window as any).__wxaStorageSaved;
      });
      await page.getByRole('button', { name: '打开预览', exact: true }).click();
      a = await host();
      expect(await a.evaluate(() => (window as any).__wxaDeviceBrowserStore.getItem('survived-close'))).toBe('yes');
      // Actual renderer crash bypasses pagehide/release, so the server must expire
      // only this participant while the other browser's protocol pong keeps it alive.
      const cdp = await page.context().newCDPSession(page);
      const crashed = new Promise<void>(resolve => page.once('crash', () => resolve()));
      void cdp.send('Page.crash').catch(() => {});
      await Promise.race([crashed, new Promise((_, reject) => setTimeout(() => reject(new Error('renderer did not crash')), 10000))]);
      await other.waitForTimeout(55000);
      expect((await api('devices/' + device.id)).state).toBe('previewing');
      expect(await b.locator('body').innerText()).not.toContain('设备预览已停止');
      await b.evaluate(async () => {
        (window as any).__wxaDeviceBrowserStore.setItem('survived-crash', 'yes');
        await (window as any).__wxaStorageSaved;
      });
      await other.getByRole('button', { name: '停止 / 关闭预览', exact: true }).click();
      await other.locator('iframe.preview').waitFor({ state: 'detached' });
      for (let i = 0; i < 30 && (await api('devices/' + device.id)).state !== 'stopped'; i++) await other.waitForTimeout(100);
      const remaining = (server as any).runners.get(device.id);
      expect(
        (await api('devices/' + device.id)).state,
        JSON.stringify(
          remaining && {
            owners: [...remaining.owners].map(([id, row]: any) => ({ id, age: Date.now() - row.seen })),
            clients: [...remaining.clients].map(([id, row]: any) => ({ id, owner: row.owner, age: Date.now() - row.seen }))
          }
        )
      ).toBe('stopped');
    } finally {
      await api('devices/' + device.id + '/stop', 'POST', {});
      await context.close();
      await page.close();
      page = await browser.newPage();
      await page.context().addCookies([{ name: 'wxa_admin', value: cookie, url: base, httpOnly: true, sameSite: 'Strict' }]);
      await page.goto(base + '/?device=' + device.id + '#devices');
    }
  }, 120000);
  it('routes browser images, CSS, fonts, HTTP/HTTPS, upload bodies and media Range through each device proxy', async () => {
    for (const protocol of ['http', 'https', 'socks5']) {
      const p = await api('proxies', 'POST', { name: protocol, url: protocol + '://test:password@127.0.0.1:' + matrix.ports[protocol] });
      await api('devices/' + device.id, 'PUT', { proxyId: p.id });
      await page.getByRole('button', { name: '打开预览', exact: true }).click();
      const f = await host();
      expect((await call(f, 'identity')).network.hasSystemProxy).toBe(true);
      for (const secure of [false, true]) {
        const origin = (secure ? 'https' : 'http') + '://127.0.0.1:' + matrix.ports[secure ? 'tlsTarget' : 'target'];
        const result = await f.evaluate(async origin => {
          const response = await fetch(origin + '/echo', { method: 'POST', body: 'browser-upload' });
          const echo = await response.json();
          const image = new Image();
          image.src = origin + '/image';
          document.body.append(image);
          await image.decode();
          const css = document.createElement('link');
          css.rel = 'stylesheet';
          css.href = origin + '/style';
          const loaded = new Promise<void>((r, j) => {
            css.onload = () => r();
            css.onerror = () => j(new Error('CSS load failed'));
          });
          document.head.append(css);
          await loaded;
          const font = new FontFace('ProxyFont', 'url(' + origin + '/font)');
          await font.load();
          document.fonts.add(font);
          const media = await fetch(origin + '/range', { headers: { range: 'bytes=1-3' } });
          return {
            echo,
            image: image.naturalWidth,
            font: font.status,
            css: getComputedStyle(document.body).getPropertyValue('--proxy-test').trim(),
            range: media.status,
            contentRange: media.headers.get('content-range'),
            bytes: await media.text()
          };
        }, origin);
        expect(result).toMatchObject({
          echo: {
            ip: protocol === 'http' ? '127.0.0.2' : protocol === 'https' ? '127.0.0.3' : '127.0.0.4',
            ua: 'Device-Fingerprint-UA',
            body: 'browser-upload'
          },
          image: 8,
          font: 'loaded',
          css: 'accepted',
          range: 206,
          contentRange: 'bytes 1-3/6',
          bytes: 'bcd'
        });
      }
      const hf = await host();
      await hf.evaluate(() => (window as any).__wxa_test_api__.navigateTo('/pages/web/web'));
      const original = await hf.evaluate(() => (window as any).__wxa_test_api__.currentPage());
      const rendered = hf
        .childFrames()
        .find(frame => frame.name() === original.frameName)!
        .frameLocator('iframe[data-wxa-html-id]');
      await rendered.locator('#status').filter({ hasText: 'Device-Fingerprint-UA' }).waitFor();
      expect(received.findLast(r => r.url === '/h5-data').ip).toBe(
        protocol === 'http' ? '127.0.0.2' : protocol === 'https' ? '127.0.0.3' : '127.0.0.4'
      );
      const stale = new URL(
        hf
          .childFrames()
          .find(frame => frame.name() === original.frameName)!
          .childFrames()[0]
          .url()
      );
      await page.getByRole('button', { name: '停止 / 关闭预览', exact: true }).click();
      await page.locator('iframe.preview').waitFor({ state: 'detached' });
      expect((await page.request.get(base + stale.pathname + stale.search, { headers: { host: stale.host } })).status()).toBe(403);
    }
    const bad = await api('proxies', 'POST', { name: 'disconnected', url: 'http://127.0.0.1:1' });
    await api('devices/' + device.id, 'PUT', { proxyId: bad.id });
    await page.getByRole('button', { name: '打开预览', exact: true }).click();
    const f = await host();
    const count = matrix.hits.length;
    const status = await f.evaluate(async url => (await fetch(url)).status, 'http://127.0.0.1:' + matrix.ports.target + '/echo');
    expect(status).toBe(502);
    expect(matrix.hits.length).toBe(count);
    const businessCount = received.length;
    await f.evaluate(() => (window as any).__wxa_test_api__.navigateTo('/pages/web/web'));
    const webPage = await f.evaluate(() => (window as any).__wxa_test_api__.currentPage());
    const failedH5 = f
      .childFrames()
      .find(frame => frame.name() === webPage.frameName)!
      .frameLocator('iframe[data-wxa-html-id]');
    await failedH5.locator('body').filter({ hasText: 'H5 请求失败：HTTP 502' }).waitFor();
    expect(received.length).toBe(businessCount);
    expect(await f.evaluate(() => (window as any).__wxa_test_api__.pageData().didLoad)).toBe(false);
    await f.evaluate(() => (window as any).__wxa_test_api__.navigateBack());
    expect(await call(f, 'login')).toMatchObject({ code: 'fixture-login-code' });
    await page.getByRole('button', { name: '停止 / 关闭预览', exact: true }).click();
    await page.locator('iframe.preview').waitFor({ state: 'detached' });
  }, 90000);
  it('recovers confirmed state after a renderer crash and heartbeat expiry, then a server restart', async () => {
    await api('devices/' + device.id, 'PUT', { proxyId: null, direct: true });
    const context = await browser.newContext();
    await context.addCookies(await page.context().cookies());
    const p = await context.newPage();
    await p.goto(base + '/?device=' + device.id);
    await p.getByRole('button', { name: '打开预览', exact: true }).click();
    const f = await host(p);
    await call(f, 'write', 'confirmed-before-crash');
    await f.evaluate(() => (window as any).__wxaStorageSaved);
    const cdp = await context.newCDPSession(p);
    const crashed = new Promise<void>(resolve => p.once('crash', () => resolve()));
    void cdp.send('Page.crash').catch(() => {});
    await Promise.race([crashed, new Promise((_, reject) => setTimeout(() => reject(new Error('renderer did not crash')), 10000))]);
    let stopped = false;
    for (let i = 0; i < 110; i++) {
      if ((await api('devices/' + device.id)).state === 'stopped') {
        stopped = true;
        break;
      }
      await new Promise(r => setTimeout(r, 500));
    }
    expect(stopped).toBe(true);
    await context.close();
    const options = server.options;
    await server.close();
    server = new PlatformServer(options);
    base = await server.start();
    await page.goto(base + '/?device=' + device.id);
    await page.getByRole('button', { name: '打开预览', exact: true }).click();
    const restored = await host();
    expect(await call(restored, 'read')).toEqual({ value: 'confirmed-before-crash', file: 'confirmed-before-crash' });
    await page.getByRole('button', { name: '停止 / 关闭预览', exact: true }).click();
    await page.locator('iframe.preview').waitFor({ state: 'detached' });
  }, 90000);
  it('finishes CSV, package, proxy, settings and device maintenance using the UI', async () => {
    page.on('dialog', d => void d.accept());
    await page.locator('[data-section=fingerprints]').click();
    await page.getByRole('button', { name: '导入 CSV', exact: true }).click();
    const csv =
      'user_agent,system_info,network,memory_size\nUI-UA,"{""screenWidth"":390,""screenHeight"":844,""pixelRatio"":3}",wifi,4096\n';
    await page.locator('dialog input[type=file]').setInputFiles({ name: 'ui.csv', mimeType: 'text/csv', buffer: Buffer.from(csv) });
    await page.locator('#preflight').filter({ hasText: '"valid": 1' }).waitFor();
    await page.locator('dialog button.primary').click();
    await page.getByRole('heading', { name: '导入结果', exact: true }).waitFor();
    await page.waitForFunction(() => document.querySelectorAll('dialog').length === 1);
    await page.locator('dialog button').click();
    // Minimal CSV has no model: search using the API identity, then exercise edit/delete.
    const imported = (await api('fingerprints')).find((x: any) => x.userAgent === 'UI-UA');
    expect(imported).toBeTruthy();
    await page.locator('tbody tr').first().getByRole('button', { name: '编辑', exact: true }).click();
    await page.locator('dialog input[name=name]').fill('UI CSV template');
    await page.locator('dialog button.primary').click();
    await page.locator('dialog').waitFor({ state: 'hidden' });
    await page.locator('tbody tr').filter({ hasText: 'UI CSV template' }).getByRole('button', { name: '删除', exact: true }).click();
    await page.waitForFunction(() => !document.querySelector('tbody')?.textContent?.includes('UI CSV template'));
    await page.locator('[data-section=packages]').click();
    await page.getByRole('button', { name: '导入小程序包', exact: true }).click();
    await page.locator('dialog input[name=appid]').fill(appid);
    await page.locator('dialog input[name=version]').fill('2');
    await page.locator('dialog input[name=projectPath]').fill(project);
    await page.locator('dialog input[name=name]').fill('UI imported version');
    await page.locator('dialog button.primary').click();
    await page.locator('dialog').waitFor({ state: 'hidden', timeout: 30000 });
    const version2 = (await api('packages')).find((x: any) => x.version === '2');
    expect(version2.state).toBe('ready');
    await page.locator('[data-section=proxies]').click();
    await page.getByRole('button', { name: '录入代理', exact: true }).click();
    await page.locator('dialog input[name=url]').fill('http://127.0.0.1:1');
    await page.locator('dialog input[name=name]').fill('UI maintenance proxy');
    await page.locator('dialog button.primary').click();
    await page.locator('dialog').waitFor({ state: 'hidden' });
    const proxyRow = page.locator('tbody tr').filter({ hasText: 'UI maintenance proxy' });
    await proxyRow.getByRole('button', { name: '立即检查', exact: true }).click();
    await proxyRow.filter({ hasText: 'degraded' }).waitFor();
    await proxyRow.getByRole('button', { name: '历史', exact: true }).click();
    expect(await page.locator('dialog pre').innerText()).toContain('"ok": false');
    await page.locator('dialog button').click();
    await proxyRow.getByRole('button', { name: '编辑', exact: true }).click();
    await page.locator('dialog input[name=name]').fill('UI edited proxy');
    await page.locator('dialog button.primary').click();
    await page.locator('dialog').waitFor({ state: 'hidden' });
    await page.locator('tbody tr').filter({ hasText: 'UI edited proxy' }).getByRole('button', { name: '删除', exact: true }).click();
    await page.waitForFunction(() => !document.querySelector('tbody')?.textContent?.includes('UI edited proxy'));
    await page.locator('[data-section=settings]').click();
    await page.locator('input[name=maxPreviews]').fill('3');
    await page.getByRole('button', { name: '保存设置', exact: true }).click();
    await page.getByText('设置已保存', { exact: true }).waitFor();
    expect((await api('settings')).maxPreviews).toBe(3);
    await page.locator('[data-section=devices]').click();
    await page.locator('tbody tr').filter({ hasText: '设备 A' }).getByRole('button', { name: '详情', exact: true }).click();
    await page.getByRole('button', { name: '升级版本', exact: true }).click();
    await page.locator('dialog select[name=packageId]').selectOption(version2.id);
    await page.locator('dialog button.primary').click();
    await page.locator('dialog').waitFor({ state: 'hidden' });
    const upgraded = await api('devices/' + device.id);
    expect(upgraded.version).toBe('2');
    await page.getByRole('button', { name: '恢复备份', exact: true }).click();
    await page.locator('dialog select[name=backupId]').selectOption(upgraded.backupId);
    await page.locator('dialog button.primary').click();
    await page.locator('dialog').waitFor({ state: 'hidden' });
    expect((await api('devices/' + device.id)).version).toBe('1');
    await page.getByRole('button', { name: '清空数据', exact: true }).click();
    await page.waitForFunction(() => document.getElementById('toast')?.textContent !== '');
    expect(await api('devices/' + device.id + '/storage')).toEqual({});
    await page.getByRole('button', { name: '返回列表', exact: true }).click();
    await page.locator('tbody tr').filter({ hasText: '设备 B' }).getByRole('button', { name: '编辑', exact: true }).click();
    await page.locator('dialog input[name=name]').fill('UI edited device');
    await page.locator('dialog button.primary').click();
    await page.locator('dialog').waitFor({ state: 'hidden' });
    await page.locator('tbody tr').filter({ hasText: 'UI edited device' }).getByRole('button', { name: '删除', exact: true }).click();
    await page.waitForFunction(() => !document.querySelector('tbody')?.textContent?.includes('UI edited device'));
  }, 90000);
  it('keeps a preview alive while its initial claim and saved storage load slowly', async () => {
    const delays: string[] = [];
    const handler = async (route: import('playwright').Route) => {
      const url = route.request().url();
      if (url.endsWith('/__platform__/claim') || (url.endsWith('/__platform__/storage') && route.request().method() === 'GET')) {
        delays.push(url.endsWith('/claim') ? 'claim' : 'storage');
        await new Promise(resolve => setTimeout(resolve, 18000));
      }
      await route.continue();
    };
    await page.context().route('**/__platform__/{claim,storage}', handler);
    try {
      const { device, frame } = await capturedPreview('Slow preparation acceptance');
      expect(delays).toEqual(['claim', 'storage']);
      expect((await api('devices/' + device.id)).state).toBe('previewing');
      expect(await call(frame, 'read')).toBeTruthy();
    } finally {
      await page.context().unroute('**/__platform__/{claim,storage}', handler);
      await page.getByRole('button', { name: '停止 / 关闭预览', exact: true }).click();
      await page.locator('iframe.preview').waitFor({ state: 'detached' });
    }
  }, 90000);
  it('keeps a live preview lease during a 19-second synchronous business workload', async () => {
    const { device, frame } = await capturedPreview('CPU blocking acceptance');
    try {
      await frame.evaluate(() => {
        const until = performance.now() + 19000;
        while (performance.now() < until) {
          /* Simulate the JD synchronous workload. */
        }
      });
      expect((await api('devices/' + device.id)).state).toBe('previewing');
      expect(await call(frame, 'read')).toBeTruthy();
    } finally {
      await page.getByRole('button', { name: '停止 / 关闭预览', exact: true }).click();
      await page.locator('iframe.preview').waitFor({ state: 'detached' });
    }
  }, 45000);
  it('keeps the control lease when all six browser HTTP connections are occupied by long business requests', async () => {
    const { device, frame } = await capturedPreview('HTTP queue acceptance');
    try {
      for (let i = 0; i < 30 && !(server as any).runners.get(device.id).heartbeats.size; i++)
        await new Promise(resolve => setTimeout(resolve, 100));
      expect((server as any).runners.get(device.id).heartbeats.size).toBe(1);
      const before = received.filter(r => r.url?.startsWith('/hold')).length;
      await frame.evaluate(url => {
        (window as any).__holds = Promise.all(Array.from({ length: 6 }, (_, i) => fetch(url + '?n=' + i).then(r => r.text())));
      }, target + '/hold');
      for (let i = 0; i < 50 && received.filter(r => r.url?.startsWith('/hold')).length < before + 6; i++)
        await new Promise(resolve => setTimeout(resolve, 100));
      expect(received.filter(r => r.url?.startsWith('/hold')).length).toBe(before + 6);
      await new Promise(resolve => setTimeout(resolve, 17000));
      expect((await api('devices/' + device.id)).state).toBe('previewing');
      expect(await frame.evaluate(() => (window as any).__holds)).toEqual(Array(6).fill('released'));
      expect(await call(frame, 'read')).toBeTruthy();
    } finally {
      await page.getByRole('button', { name: '停止 / 关闭预览', exact: true }).click();
      await page.locator('iframe.preview').waitFor({ state: 'detached' });
    }
  }, 45000);
  it('confirms storage and closes preview while all business HTTP slots are still occupied', async () => {
    const { device: d, frame } = await capturedPreview('Storage queue acceptance');
    try {
      const before = received.filter(r => r.url?.startsWith('/hold')).length;
      await frame.evaluate(url => {
        (window as any).__holds = Promise.all(Array.from({ length: 6 }, (_, i) => fetch(url + '?n=' + i).then(r => r.text())));
      }, target + '/hold');
      for (let i = 0; i < 50 && received.filter(r => r.url?.startsWith('/hold')).length < before + 6; i++)
        await new Promise(r => setTimeout(r, 100));
      expect(received.filter(r => r.url?.startsWith('/hold')).length).toBe(before + 6);
      await frame.evaluate(() => {
        const unregister = ServiceWorkerRegistration.prototype.unregister;
        ServiceWorkerRegistration.prototype.unregister = function () {
          void unregister.call(this).catch(() => {});
          return new Promise<boolean>(() => {}); // Cleanup completion must not block a confirmed stop.
        };
      });
      await call(frame, 'writeStorage', 'confirmed-before-business-release');
      await frame.evaluate(() => (window as any).__wxaStorageSaved);
      expect(JSON.stringify(server.store.get('storage', d.id)?.values)).toContain('confirmed-before-business-release');
      await page.getByRole('button', { name: '停止 / 关闭预览', exact: true }).click();
      await page.locator('iframe.preview').waitFor({ state: 'detached', timeout: 5000 });
      expect((await api('devices/' + d.id)).state).toBe('stopped');
    } finally {
      await api('devices/' + d.id + '/stop', 'POST', {});
    }
  }, 15000);
  it('imports captured JSON through the UI, explicitly binds it, and reads it through the actual SDK', async () => {
    await page.locator('[data-section=fingerprints]').click();
    await page.getByRole('button', { name: '导入真机采集', exact: true }).click();
    await page.locator('dialog input[name=name]').fill('Controlled capture UI');
    await page
      .locator('dialog input[type=file]')
      .setInputFiles({ name: 'capture.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(captureFixture())) });
    await page.locator('#capture-check').click();
    await page.locator('#capture-result').filter({ hasText: 'client-declared' }).waitFor();
    await page.locator('dialog button.primary').click();
    await page.locator('dialog').waitFor({ state: 'hidden' });
    const importedRow = page.locator('tbody tr').filter({ hasText: 'Controlled capture UI' });
    await importedRow.getByRole('button', { name: '采集详情', exact: true }).click();
    expect(await page.locator('dialog pre').innerText()).toContain('静态快照');
    await page.locator('dialog button').click();
    const fp = (await api('fingerprints')).find((r: any) => r.name === 'Controlled capture UI');
    await importedRow.getByRole('button', { name: '创建设备', exact: true }).click();
    const pkg = (await api('packages')).find((r: any) => r.version === '1');
    await page.locator('dialog select[name=packageId]').selectOption(pkg.id);
    expect(await page.locator('dialog select[name=fingerprintId]').inputValue()).toBe(fp.id);
    await page.locator('dialog input[name=name]').fill('Captured device');
    await page.locator('dialog select[name=connection]').selectOption('direct');
    await page.locator('dialog button.primary').click();
    await page.locator('dialog').waitFor({ state: 'hidden' });
    const captured = (await api('devices')).find((r: any) => r.name === 'Captured device');
    expect(captured.state).toBe('stopped');
    await page.locator('[data-section=devices]').click();
    await page.locator('tbody tr').filter({ hasText: 'Captured device' }).getByRole('button', { name: '详情', exact: true }).click();
    await page.getByRole('button', { name: '打开预览', exact: true }).click();
    const frame = await host();
    try {
      const result = await call(frame, 'captured');
      expect(result.wgs84).toMatchObject({ latitude: 31.23, longitude: 121.47 });
      expect(result.gcj02).toMatchObject({ latitude: 31.24, longitude: 121.48 });
      expect(result.wifi.wifi.SSID).toBe('Controlled fixture');
      expect(result.ip).toMatchObject({ localip: '192.0.2.2', netmask: '255.255.255.0' });
      expect(result.battery).toMatchObject({ level: 0, isCharging: false, isLowPowerModeEnabled: true });
      expect(result.accessibility.open).toBe(false);
      expect(result.ua.userAgent).toBe(fp.userAgent);
      const identity = await call(frame, 'identity');
      expect(identity.system.SDKVersion).toBe('3.18.2');
      expect(identity.system.cpuType).toBe('fixture-cpu');
      expect((await call(frame, 'request', '/echo')).ua).toBe(fp.userAgent);
    } finally {
      await page.getByRole('button', { name: '停止 / 关闭预览', exact: true }).click();
      await page.locator('iframe.preview').waitFor({ state: 'detached' });
    }
  }, 60000);
  it('shows source-complete fingerprint coverage and filters actual template configuration', async () => {
    await page.getByRole('button', { name: '指纹覆盖', exact: true }).click();
    await page.getByText('541 条表格 / 338 段正文', { exact: true }).waitFor();
    const panel = page.locator('#coverage-controls');
    await panel.locator('select').nth(1).selectOption('pdd');
    await page.getByRole('button', { name: '拼多多 46 槽', exact: true }).click();
    expect(await page.locator('#coverage-results tbody tr').count()).toBe(46);
    await panel.locator('input').fill('sRecord');
    expect(await page.locator('#coverage-results tbody tr').count()).toBe(1);
    expect(await page.locator('#coverage-results').innerText()).toContain('统一 off');
    await page.locator('#coverage-controls input').fill('');
    await page.locator('#coverage-controls select').nth(1).selectOption('');
    await page.getByRole('button', { name: '全部原文追溯', exact: true }).click();
    expect(await page.locator('#coverage-results tbody tr').count()).toBe(879);
    await page.locator('#coverage-controls input').fill('xiaoxiang-T11-R001');
    expect(await page.locator('#coverage-results tbody tr').count()).toBe(1);
    expect(await page.locator('#coverage-results').innerText()).toContain('nb_fingerprint');
    await page.getByRole('button', { name: '当前模板字段', exact: true }).click();
    await page.locator('#coverage-controls input').fill('');
    await page.locator('#coverage-controls select').nth(0).selectOption({ label: 'iPhone 测试模板' });
    await page.getByRole('heading', { name: /^1 \/ \d+ 个$/ }).waitFor();
    expect(await page.locator('#coverage-results').innerText()).toContain('systemInfo');
  });
  it('renders administrator login when randomUUID is unavailable on HTTP IP origins', async () => {
    const context = await browser.newContext();
    try {
      await context.addInitScript(() => Object.defineProperty(crypto, 'randomUUID', { value: undefined, configurable: true }));
      const p = await context.newPage();
      const errors: string[] = [];
      p.on('pageerror', e => errors.push(e.message));
      const response = await p.goto(base + '/#coverage');
      await p.getByRole('heading', { name: '管理员登录', exact: true }).waitFor();
      expect(response?.status()).toBe(200);
      expect(errors).toEqual([]);
    } finally {
      await context.close();
    }
  });
});
