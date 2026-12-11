import fs from 'node:fs';
import os from 'node:os';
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
          document: { adapterDocument: true },
          location: { href: 'game.js' },
          navigator: { platform: 'game-adapter' }

        };
        for (const key in adapter) GameGlobal[key] = adapter[key];
        GameGlobal.window = adapter;
        window = GameGlobal;
        window.top = window.parent = window;
        globalThis.gameStorage = {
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
  it('关闭重开恢复 wx 适配器数据，预览会话存储重新隔离', async () => {
    await stop(first.id, a);
    a = await open(first.id);
    expect(await a.evaluate(() => (window as any).gameStorage.read())).toEqual({ value: 'saved-A', native: 'saved-A', session: null });
    expect(await b.evaluate(() => (window as any).gameStorage.read())).toEqual({ value: 'B', native: 'B', session: 'B' });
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
