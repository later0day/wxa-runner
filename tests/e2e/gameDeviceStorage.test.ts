import fs from 'node:fs';
import os from 'node:os';
import http from 'node:http';
import path from 'node:path';
import { createHash, randomBytes } from 'node:crypto';
import { chromium, type Browser, type BrowserContext, type Page } from 'playwright';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PlatformServer } from '../../packages/core/src/platform/PlatformServer';
import { fingerprint } from '../../packages/core/src/platform/fingerprints';
import { createProject } from '../helpers';
import { chromeLaunchOptions, e2eReady } from './runner';

describe.skipIf(!e2eReady)('小游戏适配器接管存储后的设备隔离', () => {
  let root: string, project: string, server: PlatformServer, browser: Browser, context: BrowserContext, base: string;
  let first: any, second: any, a: Page, b: Page;
  const token = randomBytes(32).toString('hex');
  const appid = 'wx0000000000000005';
  const options = () => ({
    dataDirectory: root,
    host: '127.0.0.1',
    port: 0,
    baseLibVersion: '3.18.2',
    catalog: {
      format: 1 as const,
      apps: [{ appid, name: 'Strict game adapter', version: '1', kind: 'minigame' as const, state: 'ready' as const, projectPath: project }]
    },
    logger: { log() {}, warn() {}, error() {} }
  });
  async function open(id: string) {
    const preview = await server.startDevice(id, 'game-storage-test-' + id);
    const page = await context.newPage();
    await page.goto(base + preview.url, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => (window as any).__wxa_game__?.entryExecuted || (window as any).__wxa_game__?.phase === 'failed');
    expect(await page.evaluate(() => (window as any).__wxa_game__)).toMatchObject({ entryExecuted: true, draws: 1, errors: [] });
    return page;
  }
  async function stop(id: string, page: Page) {
    await page.evaluate(() => (window as any).__wxaDeviceStop());
    await server.stopDevice(id);
    await page.close();
  }
  async function connect() {
    base = await server.start();
    context = await browser.newContext();
    await context.addCookies([{ name: 'wxa_admin', value: token, url: base, httpOnly: true, sameSite: 'Strict' }]);
  }
  beforeAll(async () => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), 'wxa-game-device-storage-'));
    project = createProject({
      'wxa.game.json': { format: 1, kind: 'minigame', appid, version: '1', entry: 'game.js', config: {}, subpackages: [], plugins: [] },
      // Like Cocos' weapp adapter, copy wx-backed storage onto GameGlobal in
      // strict mode. This failed before any rendering on device previews.
      'game.js': `"use strict";
        const session = globalThis.sessionStorage;
        let touchCount = 0;
        // Cocos registers this handler before installing its document adapter.
        wx.onTouchStart(event => document.dispatchEvent({type:'touchstart', touches:event.touches}));
        const adapter = {
          localStorage: {
            getItem: key => wx.getStorageSync(key),
            setItem: (key, value) => wx.setStorageSync(key, String(value)),
            removeItem: key => wx.removeStorageSync(key),
            clear: () => wx.clearStorageSync()
          },
          sessionStorage: {
            getItem: key => session.getItem(key),
            setItem: (key, value) => session.setItem(key, value)
          },
          document: { adapterDocument: true, dispatchEvent(event) { if(event.type === 'touchstart' && event.touches.length) touchCount++; } },
          location: { href: 'game.js' },
          navigator: { platform: 'game-adapter' }

        };
        for (const key in adapter) GameGlobal[key] = adapter[key];
        GameGlobal.window = adapter;
        window = GameGlobal;
        window.top = window.parent = window;
        globalThis.gameStorage = {
          touchCount() { return touchCount; },
          write(value) { window.localStorage.setItem('value', value); window.sessionStorage.setItem('session', value); },
          read() { return { value: window.localStorage.getItem('value'), native: wx.getStorageSync('value'), session: window.sessionStorage.getItem('session') }; },
          clear() { window.localStorage.clear(); },
          scope() { return { document: window.document.adapterDocument, href: window.location.href, platform: window.navigator.platform, sameGlobal: window === GameGlobal && globalThis === GameGlobal }; }
        };
        const canvas = wx.createCanvas();
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = 'red'; ctx.fillRect(0, 0, 10, 10);`
    });
    server = new PlatformServer(options());
    const profile = server.store.put(
      'fingerprints',
      fingerprint({
        name: 'Controlled game fixture',
        userAgent: 'Fixture MicroMessenger/8.0.63',
        systemInfo: { platform: 'ios', system: 'iOS 17', screenWidth: 390, screenHeight: 844, pixelRatio: 3 }
      })
    );
    const pkg = server.store.list('packages')[0];
    first = server.createDevice({ name: 'Game A', packageId: pkg.id, fingerprintId: profile.id, direct: true });
    second = server.createDevice({ name: 'Game B', packageId: pkg.id, fingerprintId: profile.id, direct: true });
    server.store.put('sessions', { id: createHash('sha256').update(token).digest('hex'), expires: Date.now() + 300000 });
    browser = await chromium.launch({ ...chromeLaunchOptions, args: ['--no-sandbox'] });
    await connect();
  });
  afterAll(async () => {
    await browser?.close();
    await server?.close();
    if (root) fs.rmSync(root, { recursive: true, force: true });
    if (project) fs.rmSync(project, { recursive: true, force: true });
  });
  it('严格模式适配器可启动，两台同 appid 设备的存储和清理互不影响', async () => {
    a = await open(first.id);
    b = await open(second.id);
    expect(await a.evaluate(() => (window as any).gameStorage.scope())).toEqual({
      document: true,
      href: 'game.js',
      platform: 'game-adapter',
      sameGlobal: true
    });
    expect(await a.evaluate(() => ({ document: !!document.body, href: location.pathname }))).toMatchObject({
      document: true,
      href: expect.stringContaining('/__devices__/')
    });
    for (const [page, value] of [
      [a, 'A'],
      [b, 'B']
    ] as const) {
      await page.evaluate(value => (window as any).gameStorage.write(value), value);
      expect(await page.evaluate(() => (window as any).gameStorage.read())).toEqual({ value, native: value, session: value });
    }
    await a.evaluate(() => (window as any).gameStorage.clear());
    expect((await a.evaluate(() => (window as any).gameStorage.read())).value).toBe('');
    expect((await b.evaluate(() => (window as any).gameStorage.read())).value).toBe('B');
    await a.evaluate(() => (window as any).gameStorage.write('saved-A'));
  });
  it('实际点击派发普通对象触摸事件到适配器 document，浏览器 document 不接收', async () => {
    await a.evaluate(() => {
      (window as any).__nativeTouchCount = 0;
      document.addEventListener('touchstart', () => (window as any).__nativeTouchCount++);
    });
    await a.locator('#game-canvas').click();
    expect(await a.evaluate(() => (window as any).gameStorage.touchCount())).toBe(1);
    expect(await a.evaluate(() => (window as any).__nativeTouchCount)).toBe(0);
    expect(await a.evaluate(() => (window as any).__wxa_game__.errors)).toEqual([]);
    expect(await b.evaluate(() => (window as any).gameStorage.touchCount())).toBe(0);
  });
  it('关闭重开恢复 wx 适配器数据，预览会话存储重新隔离', async () => {
    await stop(first.id, a);
    a = await open(first.id);
    expect(await a.evaluate(() => (window as any).gameStorage.read())).toEqual({ value: 'saved-A', native: 'saved-A', session: null });
    expect(await b.evaluate(() => (window as any).gameStorage.read())).toEqual({ value: 'B', native: 'B', session: 'B' });
  });
  it('游戏重开后，旧本地文件 URL 经 wx.request、图片和资源接管读取，不连接旧端口或代理', async () => {
    const stale = await a.evaluate(() => {
      const file = wx.env.USER_DATA_PATH + '/persisted.json';
      wx.getFileSystemManager().writeFileSync(file, JSON.stringify({ fixture: 'cached-A' }), 'utf8');
      const image = wx.env.USER_DATA_PATH + '/persisted.svg';
      wx.getFileSystemManager().writeFileSync(
        image,
        '<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"><rect width="8" height="8" fill="red"/></svg>',
        'utf8'
      );
      return { file, image };
    });
    const request = async (page: Page, url: string) =>
      page.evaluate(
        url =>
          new Promise(resolve =>
            wx.request({ url, success: r => resolve({ status: r.statusCode, data: r.data }), fail: e => resolve({ error: e.errMsg }) })
          ),
        url
      );
    // This URL is deliberately an unreachable old public port, as in persisted Cocos cacheList entries.
    const oldPort = (url: string) => url.replace(new URL(url).origin, 'http://localhost:1');
    await stop(first.id, a);
    a = await open(first.id);
    expect(await request(a, oldPort(stale.file))).toEqual({ status: 200, data: { fixture: 'cached-A' } });
    const imageLoaded = await a.evaluate(
      url =>
        new Promise(resolve => {
          const image = wx.createImage();
          image.onload = () => resolve(image.width === 8);
          image.onerror = () => resolve(false);
          image.src = url;
        }),
      oldPort(stale.image)
    );
    expect(imageLoaded).toBe(true);
    const resource = await a.evaluate(async url => {
      const response = await fetch(location.pathname.replace(/\/$/, '') + '/__platform__/resource?url=' + encodeURIComponent(url));
      return { status: response.status, body: await response.json() };
    }, oldPort(stale.file));
    expect(resource).toEqual({ status: 200, body: { fixture: 'cached-A' } });
    // Same file/session belonging to A must still be denied when requested from B.
    expect(await request(b, oldPort(stale.file))).toMatchObject({ error: expect.any(String) });
    expect(
      server.store
        .list('traffic')
        .filter(t => t.deviceId === first.id && t.scope === '设备本地文件')
        .every(t => t.proxyId === null)
    ).toBe(true);
  });
  it('将 Cocos 临时缓存重命名后落盘，停止重开仍保留准确二进制', async () => {
    await a.evaluate(() => {
      const files = wx.getFileSystemManager(),
        root = wx.env.USER_DATA_PATH;
      files.writeFileSync(root + '/rename-temp.bin', new Uint8Array([0, 1, 254, 255]).buffer);
      files.renameSync(root + '/rename-temp.bin', root + '/rename-final.bin');
    });
    await stop(first.id, a);
    a = await open(first.id);
    expect(
      await a.evaluate(() =>
        Array.from(new Uint8Array(wx.getFileSystemManager().readFileSync(wx.env.USER_DATA_PATH + '/rename-final.bin')))
      )
    ).toEqual([0, 1, 254, 255]);
  });
  it('只读文件操作不重写缓存，写入仍立即保存', async () => {
    const directory = path.join(root, 'devices', first.id);
    const snapshot = path.join(directory, first.fileSession + '.json');
    const oldTime = new Date('2020-01-01T00:00:00Z');
    fs.utimesSync(snapshot, oldTime, oldTime);
    const file = await a.evaluate(async () => {
      const wx = (window as any).wx;
      const files = wx.getFileSystemManager();
      const file = wx.env.USER_DATA_PATH + '/persisted.json';
      files.statSync(file);
      files.readdirSync(wx.env.USER_DATA_PATH);
      await new Promise((resolve, reject) => files.readFile({ filePath: file, encoding: 'utf8', success: resolve, fail: reject }));
      return file;
    });
    expect(fs.statSync(snapshot).mtimeMs).toBe(oldTime.getTime());
    await a.evaluate(file => (window as any).wx.getFileSystemManager().appendFileSync(file, '\n', 'utf8'), file);
    expect(fs.statSync(snapshot).mtimeMs).toBeGreaterThan(oldTime.getTime());
    const rows = JSON.parse(fs.readFileSync(snapshot, 'utf8'));
    const saved = rows.entries.find(([name]: [string]) => name.endsWith('/persisted.json'));
    expect(fs.readFileSync(path.join(directory, first.fileSession + '.files', saved[1].blob), 'utf8')).toBe('{"fixture":"cached-A"}\n');
  });
  it('浏览器超时也写入设备错误，保留请求路径但不记录查询凭据', async () => {
    const upstream = http.createServer((_req, res) => {
      const timer = setTimeout(() => res.end('late response'), 500);
      res.on('close', () => clearTimeout(timer));
    });
    await new Promise<void>(resolve => upstream.listen(0, '127.0.0.1', resolve));
    const origin = 'http://127.0.0.1:' + (upstream.address() as any).port;
    try {
      const result = await a.evaluate(
        url =>
          new Promise(resolve =>
            wx.request({ url, timeout: 100, success: () => resolve('unexpected success'), fail: (error: any) => resolve(error.errMsg) })
          ),
        origin + '/client-timeout?token=DO_NOT_RECORD'
      );
      expect(result).toContain('timeout');
      let message: any;
      for (let i = 0; i < 30 && !message; i++) {
        message = server.store
          .list('errors')
          .filter(row => row.deviceId === first.id)
          .map(row => {
            try {
              return JSON.parse(row.message);
            } catch {
              return null;
            }
          })
          .find(row => row?.type === 'client-request-failed' && row.url === origin + '/client-timeout');
        if (!message) await new Promise(resolve => setTimeout(resolve, 100));
      }
      expect(message).toMatchObject({ type: 'client-request-failed', url: origin + '/client-timeout', method: 'GET', error: 'timeout' });
      expect(message.durationMs).toBeGreaterThanOrEqual(90);
      expect(JSON.stringify(message)).not.toContain('DO_NOT_RECORD');
    } finally {
      upstream.closeAllConnections();
      await new Promise<void>(resolve => upstream.close(() => resolve()));
    }
  });
  it('小游戏登录阻塞显示原因并记录到自己的设备，不下发虚假 code', async () => {
    await a.route('**/__wxa__/api/code-login', route =>
      route.fulfill({
        status: 503,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'code API 没有在线且支持取码的设备，请先恢复取码设备' })
      })
    );
    try {
      const result = await a.evaluate(() => new Promise(resolve => wx.login({ success: resolve, fail: resolve })));
      expect(result).toEqual({ errMsg: 'login:fail code API 没有在线且支持取码的设备，请先恢复取码设备' });
      expect(await a.locator('aside').innerText()).toContain('小游戏登录受阻');
      let message: any;
      for (let i = 0; i < 30 && !message; i++) {
        message = server.store.list('errors').find(row => row.deviceId === first.id && row.message.includes('"type":"login-failed"'));
        if (!message) await new Promise(resolve => setTimeout(resolve, 100));
      }
      expect(JSON.parse(message.message)).toEqual({ type: 'login-failed', error: (result as any).errMsg });
      expect(
        server.store.list('errors').filter(row => row.deviceId === second.id && row.message.includes('"type":"login-failed"'))
      ).toEqual([]);
    } finally {
      await a.unroute('**/__wxa__/api/code-login');
    }
  });
  it('服务重启和新浏览器上下文后，两台设备仍各自恢复数据', async () => {
    await stop(first.id, a);
    await stop(second.id, b);
    await context.close();
    await server.close();
    server = new PlatformServer(options());
    await connect();
    a = await open(first.id);
    b = await open(second.id);
    expect((await a.evaluate(() => (window as any).gameStorage.read())).value).toBe('saved-A');
    expect((await b.evaluate(() => (window as any).gameStorage.read())).value).toBe('B');
    await stop(first.id, a);
    await stop(second.id, b);
  });
});
