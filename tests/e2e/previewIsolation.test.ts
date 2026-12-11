import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { WebSocket } from 'ws';
import { chromium, type Browser, type BrowserContext, type Page, type Frame } from 'playwright';
import { beforeAll, afterAll, describe, it, expect } from 'vitest';
import { PlatformServer } from '../../packages/core/src/platform/PlatformServer';
import { fingerprint } from '../../packages/core/src/platform/fingerprints';
import { createProject } from '../helpers';
import { chromeLaunchOptions, e2eReady } from './runner';

/** Test the native browser boundary, deliberately bypassing wx and GameGlobal shims. */
describe.skipIf(!e2eReady)('device preview browser security boundary', () => {
  let root: string, project: string, game: string, server: PlatformServer, base: string;
  let browser: Browser, context: BrowserContext, manager: Page, b: Page, g: Page, a: Frame;
  let first: any, second: any, third: any, secondPreview: any, firstOrigin: string;
  let cookie: string;
  const options = () => ({
    dataDirectory: root,
    host: '127.0.0.1',
    port: 0,
    baseLibVersion: '3.18.2',
    catalog: {
      format: 1 as const,
      apps: [
        { appid: 'wx0000000000000001', name: 'Isolation fixture', version: '1', state: 'ready' as const, projectPath: project },
        {
          appid: 'wx0000000000000002',
          name: 'Hostile game fixture',
          version: '1',
          kind: 'minigame',
          state: 'ready' as const,
          projectPath: game
        }
      ]
    },
    logger: { log() {}, warn() {}, error() {} }
  });
  async function api(p: string, method = 'GET', body?: any) {
    const response = await context.request.fetch(base + '/api/platform/v1/' + p, { method, data: body });
    const result = await response.json();
    expect(response.ok(), JSON.stringify(result)).toBe(true);
    return result;
  }
  async function open(id: string, owner: string) {
    const preview = await server.startDevice(id, owner);
    const page = await context.newPage();
    await page.goto(base + preview.url);
    return { page, preview };
  }
  async function privateRequest(address: string, host?: string, url = '/') {
    return await new Promise<{ status: number; body: string }>((resolve, reject) => {
      http
        .get(
          address + url,
          { headers: { ...(host ? { host } : {}), cookie, 'x-wxa-backend-token': 'browser-supplied-wrong-token' } },
          res => {
            let body = '';
            res.on('data', c => (body += c));
            res.on('end', () => resolve({ status: res.statusCode!, body }));
          }
        )
        .on('error', reject);
    });
  }
  beforeAll(async () => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), 'wxa-browser-isolation-'));
    project = createProject({
      'project.config.json': { appid: 'wx0000000000000001' },
      'app.json': { pages: ['pages/index/index', 'pages/detail/detail'] },
      'app.js': 'App({})',
      'pages/index/index.js':
        "Page({ write(v){wx.setStorageSync('persist',v)}, read(){return wx.getStorageSync('persist')},isolate(){const w=globalThis.__rawBrowserState.nativeFunction('return this')();try{void w.top.document;return false}catch(e){return e.name==='SecurityError'}} })",
      'pages/index/index.wxml': '<view id="fixture">Business index</view>',
      'pages/detail/detail.js': 'Page({})',
      'pages/detail/detail.wxml': '<view>Business detail</view>'
    });
    game = createProject({
      'wxa.game.json': {
        format: 1,
        kind: 'minigame',
        appid: 'wx0000000000000002',
        version: '1',
        entry: 'game.js',
        config: {},
        subpackages: [],
        plugins: []
      },
      'game.js': `"use strict";
        GameGlobal.document = {hostile:true}; GameGlobal.location = {href:'game.js'};
        GameGlobal.navigator = {platform:'game'}; GameGlobal.parent = GameGlobal.top = GameGlobal;
        GameGlobal.window = GameGlobal; window = GameGlobal;
        const escaped = __rawBrowserState.nativeFunction('return this')();
        let blocked = false; try { escaped.top.document.body.innerHTML = 'PWNED'; } catch { blocked = true; }
        escaped.__gameIsolation = { blocked, shadow: window.document.hostile, browserDocument: !!escaped.document.createElement };
        const c=wx.createCanvas();c.getContext('2d').fillRect(0,0,20,20);`
    });
    server = new PlatformServer(options());
    base = await server.start();
    browser = await chromium.launch(chromeLaunchOptions);
    context = await browser.newContext();
    await context.addInitScript(() => {
      (window as any).__rawBrowserState = {
        nativeFunction: window.Function,
        local: window.localStorage,
        session: window.sessionStorage,
        cookie: Object.getOwnPropertyDescriptor(Document.prototype, 'cookie')
      };
    });
    await api('auth/setup', 'POST', { username: 'admin', password: 'controlled-browser-test-password' });
    cookie = 'wxa_admin=' + (await context.cookies(base)).find(c => c.name === 'wxa_admin')!.value;
    const fp = server.store.put(
      'fingerprints',
      fingerprint({
        name: 'Fixture',
        userAgent: 'Isolation fixture UA',
        systemInfo: { platform: 'ios', system: 'iOS 17', model: 'iPhone 13', screenWidth: 390, screenHeight: 844, pixelRatio: 3 }
      })
    );
    const pkgs = server.store.list('packages');
    first = server.createDevice({
      name: 'Device A',
      packageId: pkgs.find(p => p.kind !== 'minigame')!.id,
      fingerprintId: fp.id,
      direct: true
    });
    second = server.createDevice({ name: 'Device B', packageId: first.packageId, fingerprintId: fp.id, direct: true });
    third = server.createDevice({
      name: 'Game C',
      packageId: pkgs.find(p => p.kind === 'minigame')!.id,
      fingerprintId: fp.id,
      direct: true
    });
    server.store.put('settings', { ...server.settings(), maxPreviews: 4 });
    manager = await context.newPage();
    await manager.goto(base + '/?device=' + first.id);
    await manager.getByRole('button', { name: '打开预览', exact: true }).click();
    a = (await (await manager.locator('iframe.preview').elementHandle())!.contentFrame())!;
    await a.waitForFunction(() => !!(window as any).__wxa_test_api__);
    await a.evaluate(() => (window as any).__wxa_test_api__.ready);
    firstOrigin = new URL(a.url()).origin;
    ({ page: b, preview: secondPreview } = await open(second.id, 'isolation-owner-B'));
    await b.waitForFunction(() => !!(window as any).__wxa_test_api__);
    await b.evaluate(() => (window as any).__wxa_test_api__.ready);
    // Embed the game too: its Function-constructor escape must still stop at the device origin.
    const gamePreview = await server.startDevice(third.id, 'isolation-owner-game');
    g = await context.newPage();
    await g.goto(base + '/');
    await g.evaluate(src => {
      const f = document.createElement('iframe');
      f.src = src;
      f.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-downloads');
      document.body.append(f);
    }, gamePreview.isolatedUrl);
    const gf = (await (await g.locator('iframe').elementHandle())!.contentFrame())!;
    await gf.waitForFunction(() => (window as any).__wxa_game__?.entryExecuted || (window as any).__wxa_game__?.phase === 'failed');
    const gameState = await gf.evaluate(() => (window as any).__wxa_game__);
    expect(gameState.entryExecuted, JSON.stringify(gameState)).toBe(true);
  }, 90000);
  afterAll(async () => {
    await browser?.close();
    await server?.close();
    for (const folder of [root, project, game]) if (folder) fs.rmSync(folder, { recursive: true, force: true });
  });
  it('separates management, same-app devices, and game origins; blocks escaped globals and ancestor DOM', async () => {
    expect(firstOrigin).not.toBe(new URL(base).origin);
    expect(firstOrigin).not.toBe(new URL(b.url()).origin);
    const gameFrame = g.frames()[1];
    expect(new URL(gameFrame.url()).origin).not.toBe(firstOrigin);
    expect(await gameFrame.evaluate(() => (window as any).__gameIsolation)).toEqual({ blocked: true, shadow: true, browserDocument: true });
    for (const f of [a, gameFrame]) {
      expect(
        await f.evaluate(() => {
          try {
            void window.top!.document;
            return false;
          } catch (e) {
            return (e as Error).name === 'SecurityError';
          }
        })
      ).toBe(true);
    }
    expect(await a.evaluate(() => (window as any).__wxa_test_api__.callPageMethod('isolate'))).toBe(true);
    expect(await manager.locator('body').innerText()).not.toContain('PWNED');
    expect(
      await a.evaluate(() => {
        const w = Function('return this')();
        try {
          w.document.domain = 'localhost';
        } catch {}
        return { originAgentCluster: w.originAgentCluster, domain: w.document.domain, host: w.location.hostname };
      })
    ).toMatchObject({ originAgentCluster: true, domain: new URL(a.url()).hostname, host: new URL(a.url()).hostname });
  });
  it('isolates native Storage, cookies, IndexedDB, CacheStorage, BroadcastChannel and dedicated Worker origins', async () => {
    await manager.evaluate(() => {
      (window as any).__rawBrowserState.local.setItem('raw', 'manager');
    });
    const write = async (frame: Frame | Page, value: string) =>
      frame.evaluate(async value => {
        const w = window as any;
        w.__rawBrowserState.local.setItem('raw', value);
        w.__rawBrowserState.session.setItem('raw', value);
        w.__rawBrowserState.cookie.set.call(document, 'raw=' + value + ';Path=/');
        const db = await new Promise<IDBDatabase>((resolve, reject) => {
          const r = indexedDB.open('raw-isolation', 1);
          r.onupgradeneeded = () => r.result.createObjectStore('values');
          r.onsuccess = () => resolve(r.result);
          r.onerror = () => reject(r.error);
        });
        await new Promise<void>((resolve, reject) => {
          const tx = db.transaction('values', 'readwrite');
          tx.objectStore('values').put(value, 'raw');
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        });
        db.close();
        await (await caches.open('raw-isolation')).put('/raw-isolation', new Response(value));
        w.__broadcast = [];
        w.__bc = new BroadcastChannel('raw-isolation');
        w.__bc.onmessage = (e: MessageEvent) => w.__broadcast.push(e.data);
      }, value);
    await write(a, 'A');
    await write(b, 'B');
    await a.evaluate(() => (window as any).__bc.postMessage('from A'));
    await b.evaluate(() => (window as any).__bc.postMessage('from B'));
    const read = async (frame: Frame | Page) =>
      frame.evaluate(async () => {
        const w = window as any;
        const db = await new Promise<IDBDatabase>(resolve => {
          const r = indexedDB.open('raw-isolation', 1);
          r.onsuccess = () => resolve(r.result);
        });
        const idb = await new Promise(resolve => {
          const r = db.transaction('values').objectStore('values').get('raw');
          r.onsuccess = () => resolve(r.result);
        });
        db.close();
        const worker = await new Promise(resolve => {
          const u = URL.createObjectURL(new Blob(['postMessage(location.origin)'], { type: 'text/javascript' }));
          const worker = new Worker(u);
          worker.onmessage = e => {
            worker.terminate();
            URL.revokeObjectURL(u);
            resolve(e.data);
          };
        });
        return {
          local: w.__rawBrowserState.local.getItem('raw'),
          session: w.__rawBrowserState.session.getItem('raw'),
          cookie: w.__rawBrowserState.cookie.get.call(document),
          idb,
          cache: await (await (await caches.open('raw-isolation')).match('/raw-isolation'))!.text(),
          events: w.__broadcast,
          worker
        };
      });
    const rawA = await read(a);
    expect(['', 'raw=A']).toContain(rawA.cookie); // Chromium may block native cookies in cross-site iframes.
    expect({ ...rawA, cookie: '' }).toEqual({
      local: 'A',
      session: 'A',
      cookie: '',
      idb: 'A',
      cache: 'A',
      events: [],
      worker: firstOrigin
    });
    expect(await read(b)).toEqual({
      local: 'B',
      session: 'B',
      cookie: 'raw=B',
      idb: 'B',
      cache: 'B',
      events: [],
      worker: new URL(b.url()).origin
    });
    await a.evaluate(() => (window as any).__rawBrowserState.cookie.set.call(document, 'poison=1;Domain=localhost;Path=/'));
    expect(await manager.evaluate(() => ({ value: localStorage.getItem('raw'), cookie: document.cookie }))).toEqual({
      value: 'manager',
      cookie: ''
    });
    expect((await context.cookies()).filter(c => c.name === 'wxa_admin').every(c => c.domain === 'localhost')).toBe(true);
  });
  it('rejects control APIs, other devices, forged host/session combinations and proxy traversal', async () => {
    const aPath = new URL(a.url()).pathname.replace(/\/$/, '');
    for (const target of [
      '/api/platform/v1/devices',
      secondPreview.url + '__platform__/storage',
      '/legacy',
      '/__apps__/wx0000000000000001/'
    ]) {
      expect((await privateRequest(base, new URL(a.url()).host, target)).status).toBe(403);
    }
    expect((await privateRequest(base, new URL(b.url()).host, aPath + '/__platform__/storage')).status).toBe(403);
    expect((await privateRequest(base, new URL(a.url()).host, aPath + '/__platform__/storage')).status).toBe(200);
    const results = await a.evaluate(
      async targets => {
        const prefix = location.pathname.replace(/\/$/, '');
        return await Promise.all(
          targets.map(async url => (await fetch(prefix + '/__platform__/resource?url=' + encodeURIComponent(url))).status)
        );
      },
      [base + '/api/platform/v1/devices', secondPreview.isolatedUrl + '__platform__/storage']
    );
    expect(results).toEqual([403, 403]);
    const direct = await a.evaluate(async base => {
      try {
        const response = await fetch(base + '/api/platform/v1/devices', { credentials: 'include' });
        return response.status === 403 ? 'blocked' : 'accessible';
      } catch {
        return 'blocked';
      }
    }, base);
    expect(direct).toBe('blocked');
    expect((await privateRequest(base, undefined, '/legacy')).status).toBe(410);
  });
  it('protects every private Catalog/Dev/Game backend even if its port is discovered', async () => {
    for (const live of (server as any).runners.values()) {
      expect((await privateRequest(live.server.url)).status).toBe(403);
      const denied = await new Promise<boolean>(resolve => {
        const ws = new WebSocket(live.server.url.replace(/^http/, 'ws') + '/__apps__/' + first.appid + '/__wxa__/ws', {
          headers: { cookie, origin: firstOrigin }
        });
        ws.once('error', () => resolve(true));
        ws.once('open', () => {
          ws.close();
          resolve(false);
        });
      });
      expect(denied).toBe(true);
      for (const instance of live.server.instances.values()) {
        const child = await instance;
        expect((await privateRequest(child.url, undefined, '/__wxa__/app-info.json')).status).toBe(403);
      }
      const info = await a.evaluate(
        async () => await (await fetch(location.pathname.replace(/\/$/, '') + '/__wxa__/app-info.json')).text()
      );
      expect(info).not.toContain(live.backendToken);
      const status = await a.evaluate(
        async target =>
          (await fetch(location.pathname.replace(/\/$/, '') + '/__platform__/resource?url=' + encodeURIComponent(target))).status,
        live.server.url + '/'
      );
      expect(status).toBe(403);
    }
  });
  it('rejects wrong message sources and unsupported commands; routes and flushes through the authorized bridge', async () => {
    await manager.evaluate(() => {
      const f = document.createElement('iframe');
      f.id = 'spoof';
      document.body.append(f);
    });
    const spoofFrame = (await (await manager.locator('#spoof').elementHandle())!.contentFrame())!;
    const spoof = await spoofFrame.evaluate(
      async () =>
        await new Promise(resolve => {
          const target = window.parent.document.querySelector('iframe.preview') as HTMLIFrameElement;
          const channel = new MessageChannel();
          channel.port1.onmessage = () => resolve('accepted');
          target.contentWindow!.postMessage({ type: 'wxa-device-control', action: 'stop' }, new URL(target.src).origin, [channel.port2]);
          setTimeout(() => {
            channel.port1.close();
            resolve('ignored');
          }, 150);
        })
    );
    await manager.locator('#spoof').evaluate(f => f.remove());
    expect(spoof).toBe('ignored');
    const synthetic = await a.evaluate(
      async managerOrigin =>
        await new Promise(resolve => {
          const channel = new MessageChannel();
          channel.port1.onmessage = () => resolve('accepted');
          window.dispatchEvent(
            new MessageEvent('message', {
              origin: managerOrigin,
              source: window.parent,
              data: { type: 'wxa-device-control', action: 'stop' },
              ports: [channel.port2]
            })
          );
          setTimeout(() => {
            channel.port1.close();
            resolve('ignored');
          }, 150);
        }),
      new URL(base).origin
    );
    expect(synthetic).toBe('ignored');
    const unsupported = await manager.evaluate(
      async () =>
        await new Promise(resolve => {
          const frame = document.querySelector('iframe.preview') as HTMLIFrameElement;
          const c = new MessageChannel();
          setTimeout(() => {
            c.port1.close();
            resolve({ ok: 'timeout' });
          }, 2000);
          c.port1.onmessage = e => {
            c.port1.close();
            resolve(e.data);
          };
          frame.contentWindow!.postMessage({ type: 'wxa-device-control', action: 'eval', code: 'top.PWNED=1' }, new URL(frame.src).origin, [
            c.port2
          ]);
        })
    );
    expect(
      unsupported,
      JSON.stringify(
        await a.evaluate(async () => ({
          origin: location.origin,
          info: await (await fetch(location.pathname.replace(/\/$/, '') + '/__wxa__/app-info.json')).json()
        }))
      )
    ).toMatchObject({ ok: false });
    await manager.locator('#pagePath').fill('pages/detail/detail');
    await manager.locator('#openPath').click();
    await a.waitForFunction(
      () =>
        (window as any).__wxaHost?.currentPage()?.path === 'pages/detail/detail' || document.querySelector('iframe[src*="pages%2Fdetail"]')
    );
    await a.evaluate(() => (window as any).__wxaDeviceBrowserStore.setItem('confirmed', 'A-saved'));
    await manager.getByRole('button', { name: '停止 / 关闭预览', exact: true }).click();
    await manager.locator('iframe.preview').waitFor({ state: 'detached' });
    expect(server.store.get('storage', first.id)?.values.confirmed).toBe('A-saved');
    expect(server.store.get('devices', second.id)?.state).toBe('previewing');
  }, 30000);
  it('preserves device origin on reopen but rotates it for reset/restore and rejects expired sessions', async () => {
    const opened = await open(first.id, 'isolation-reopen');
    await opened.page.waitForFunction(() => !!(window as any).__wxa_test_api__);
    expect(new URL(opened.page.url()).origin).toBe(firstOrigin);
    expect(await opened.page.evaluate(() => (window as any).__wxaDeviceBrowserStore.getItem('confirmed'))).toBe('A-saved');
    await opened.page.evaluate(() => (window as any).__wxaDeviceStop());
    await server.stopDevice(first.id);
    await opened.page.close();
    await api('devices/' + first.id + '/reset-storage', 'POST', {});
    const reset = await open(first.id, 'isolation-reset');
    await reset.page.waitForFunction(() => !!(window as any).__wxa_test_api__);
    const resetOrigin = new URL(reset.page.url()).origin;
    expect(resetOrigin).not.toBe(firstOrigin);
    expect(
      await reset.page.evaluate(async () => ({
        native: (window as any).__rawBrowserState.local.getItem('raw'),
        cache: await caches.has('raw-isolation'),
        saved: (window as any).__wxaDeviceBrowserStore.getItem('confirmed')
      }))
    ).toEqual({ native: null, cache: false, saved: null });
    expect((await privateRequest(base, new URL(firstOrigin).host, opened.preview.url + '__platform__/storage')).status).toBe(403);
    await reset.page.evaluate(() => (window as any).__wxaDeviceStop());
    await server.stopDevice(first.id);
    await reset.page.close();
    const backup = server.store.list('backups').find(x => x.deviceId === first.id)!;
    await api('devices/' + first.id + '/restore', 'POST', { backupId: backup.id });
    const restored = await open(first.id, 'isolation-restored');
    await restored.page.waitForFunction(() => !!(window as any).__wxa_test_api__);
    expect(new URL(restored.page.url()).origin).not.toBe(resetOrigin);
    expect(new URL(restored.page.url()).origin).not.toBe(firstOrigin);
    expect(await restored.page.evaluate(() => (window as any).__wxaDeviceBrowserStore.getItem('confirmed'))).toBe('A-saved');
    await restored.page.evaluate(() => (window as any).__wxaDeviceStop());
    await server.stopDevice(first.id);
    await restored.page.close();
  }, 60000);
  it('releases only the matching controller lease after takeover', async () => {
    const old = await server.startDevice(first.id, 'old-controller');
    const live = await server.startDevice(first.id, 'new-controller', true);
    await api('devices/' + first.id + '/release', 'POST', { owner: 'old-controller', lease: old.lease });
    expect(server.store.get('devices', first.id)?.state).toBe('previewing');
    await api('devices/' + first.id + '/release', 'POST', { owner: 'new-controller', lease: live.lease });
    expect(server.store.get('devices', first.id)?.state).toBe('stopped');
  });
  it('uses the browser-facing port through a forwarding proxy, including heartbeat and graceful stop', async () => {
    const sockets = new Set<any>();
    const front = http.createServer((req, res) => {
      const target = http.request(base + req.url, { method: req.method, headers: req.headers }, response => {
        res.writeHead(response.statusCode!, response.headers);
        response.pipe(res);
      });
      target.on('error', () => res.destroy());
      req.pipe(target);
    });
    front.on('connection', socket => {
      sockets.add(socket);
      socket.once('close', () => sockets.delete(socket));
    });
    front.on('upgrade', (req, socket, head) => {
      const target = http.request(base + req.url, { headers: req.headers });
      target.on('upgrade', (response, remote, bytes) => {
        socket.write(
          'HTTP/1.1 101 Switching Protocols\r\n' +
            Object.entries(response.headers)
              .map(([k, v]) => k + ': ' + v)
              .join('\r\n') +
            '\r\n\r\n'
        );
        if (bytes.length) socket.write(bytes);
        if (head.length) remote.write(head);
        socket.pipe(remote).pipe(socket);
        remote.on('error', () => socket.destroy());
        socket.on('error', () => remote.destroy());
        socket.once('close', () => remote.destroy());
      });
      target.on('error', () => socket.destroy());
      target.end();
    });
    await new Promise<void>(resolve => front.listen(0, '127.0.0.1', resolve));
    const publicBase = 'http://localhost:' + (front.address() as any).port;
    const page = await context.newPage();
    try {
      await page.goto(publicBase + '/?device=' + first.id);
      await page.getByRole('button', { name: '打开预览', exact: true }).click();
      const frame = (await (await page.locator('iframe.preview').elementHandle())!.contentFrame())!;
      await frame.waitForFunction(() => (window as any).__wxa_test_api__);
      expect(new URL(frame.url()).port).toBe(new URL(publicBase).port);
      expect(new URL(frame.url()).origin).not.toBe(publicBase);
      await frame.evaluate(() => (window as any).__wxaDeviceBrowserStore.setItem('forwarded', 'saved'));
      await page.getByRole('button', { name: '停止 / 关闭预览', exact: true }).click();
      await page.locator('iframe.preview').waitFor({ state: 'detached' });
      expect(server.store.get('storage', first.id)?.values.forwarded).toBe('saved');
    } finally {
      await page.close();
      await server.stopDevice(first.id);
      for (const socket of sockets) socket.destroy();
      await new Promise<void>(resolve => front.close(() => resolve()));
    }
  }, 30000);
  it('fails closed for unsupported remote origins and prevents browser execution on old management URLs', async () => {
    await expect(server.startDevice(first.id, 'unsupported-origin', false, 'https://manager.example.com')).rejects.toThrow(
      '禁止回退到同源'
    );
    const started = await server.startDevice(first.id, 'legacy-link-test');
    const response = await context.request.get(base + started.url, { headers: { accept: 'text/html' }, maxRedirects: 0 });
    expect(response.status()).toBe(307);
    expect(response.headers().location).toBe(started.isolatedUrl);
    await server.stopDevice(first.id);
  });
});
