import fs from 'fs';
import http from 'http';
import { chromium, type Browser } from 'playwright';
import { WebSocketServer } from 'ws';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { CatalogServer } from '../../packages/core/src/server/CatalogServer';
import { createProject } from '../helpers';
import { chromeLaunchOptions, e2eReady } from './runner';

// Runs inside the real SDK's business realm, also serialized into Page below.
async function probe(url: string) {
  const scope = globalThis as any;
  const wx = scope.wx;
  const rows = [];
  for (const kind of ['TCP', 'UDP', 'QUIC', 'wx.WebSocket', 'WebSocket']) {
    const row: any = { kind, error: 0, close: 0, open: 0, success: 0, complete: 0, http: 0 };
    await new Promise<void>((resolve, reject) => {
      const deadline = setTimeout(() => reject(new Error(kind + ' fallback hung')), 5000);
      const fallback = (error: any) => {
        row.error++;
        row.code = error.code;
        wx.request({
          url,
          enableQuic: true,
          success(r: any) {
            row.http++;
            row.status = r.statusCode;
            row.data = r.data;
          },
          complete() {
            clearTimeout(deadline);
            setTimeout(resolve, 20);
          }
        });
      };
      if (kind === 'WebSocket') {
        const task = new scope.WebSocket(url.replace('http:', 'ws:'));
        task.onerror = fallback;
        task.onclose = () => row.close++;
        task.onopen = () => row.open++;
      } else {
        const task =
          kind === 'wx.WebSocket'
            ? wx.connectSocket({ url: url.replace('http:', 'ws:'), fail: () => (row.fail = true), complete: () => row.complete++ })
            : wx['create' + kind + 'Socket']();
        task.onError(fallback);
        task.onClose(() => row.close++);
        (task.onOpen || task.onConnect).call(task, () => row.open++);
        if (kind === 'UDP') task.send({ address: '127.0.0.1', port: 9, message: 'must not send' });
        else if (kind !== 'wx.WebSocket') task.connect({ address: '127.0.0.1', port: 9 });
      }
    });
    rows.push(row);
  }
  return {
    rows,
    capabilities: ['createTCPSocket', 'createUDPSocket', 'createQUICSocket', 'connectSocket'].map(k =>
      typeof wx.canIUse === 'function' ? wx.canIUse(k) : null
    )
  };
}

describe.skipIf(!e2eReady)('HTTP-only: real SDK business failures trigger actual HTTP fallback', () => {
  const appid = 'wx0000000000000011',
    gameid = 'wx0000000000000012';
  let server: CatalogServer, upstream: http.Server, ws: WebSocketServer, browser: Browser;
  let base: string, url: string;
  const projects: string[] = [];
  let connections = 0,
    requests = 0;
  beforeAll(async () => {
    upstream = http.createServer((_req, res) => {
      requests++;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ fallback: 'actual HTTP' }));
    });
    ws = new WebSocketServer({ server: upstream });
    ws.on('connection', () => connections++);
    await new Promise<void>(resolve => upstream.listen(0, '127.0.0.1', resolve));
    url = `http://127.0.0.1:${(upstream.address() as any).port}/fallback`;
    projects.push(
      createProject({
        'project.config.json': { appid },
        'app.json': { pages: ['pages/index/index'] },
        'app.js': 'App({});',
        'pages/index/index.js': `Page({probe:${probe.toString()}});`,
        'pages/index/index.wxml': '<view>HTTP fallback test</view>'
      })
    );
    projects.push(
      createProject({
        'wxa.game.json': { format: 1, kind: 'minigame', appid: gameid, entry: 'game.js', config: {}, subpackages: [], plugins: [] },
        'game.js': `globalThis.probe=${probe.toString()};wx.createCanvas().getContext('2d').fillRect(0,0,10,10);`
      })
    );
    server = new CatalogServer({
      catalog: {
        format: 1,
        apps: [
          { appid, name: 'app', state: 'ready', projectPath: projects[0] },
          { appid: gameid, name: 'game', kind: 'minigame', state: 'ready', projectPath: projects[1] }
        ]
      },
      port: 0,
      networkTransport: 'http-only',
      baseLibVersion: '3.18.2',
      logger: { log() {}, warn() {}, error() {} }
    });
    base = await server.start();
    browser = await chromium.launch(chromeLaunchOptions);
  });
  afterAll(async () => {
    await browser?.close();
    await server?.close();
    ws?.close();
    upstream?.closeAllConnections();
    await new Promise<void>(resolve => upstream?.close(() => resolve()));
    projects.forEach(p => fs.rmSync(p, { recursive: true, force: true }));
  });
  for (const [name, id] of [
    ['miniapp', appid],
    ['minigame', gameid]
  ])
    it(name + ': five transports fail once and business HTTP succeeds', async () => {
      const context = await browser.newContext();
      const page = await context.newPage();
      const errors: string[] = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(base + '/__apps__/' + id + '/');
      if (id === appid) {
        await page.waitForFunction(() => !!(window as any).__wxa_test_api__);
        await page.evaluate(() => (window as any).__wxa_test_api__.ready);
      } else await page.waitForFunction(() => !!(window as any).probe);
      const count = requests;
      const result = await page.evaluate(
        async ({ id, appid, url }) =>
          id === appid ? (window as any).__wxa_test_api__.callPageMethod('probe', url) : (window as any).probe(url),
        { id, appid, url }
      );
      expect(result.capabilities).toEqual(id === appid ? [false, false, false, false] : [null, null, null, null]);
      for (const row of result.rows)
        expect(row).toMatchObject({
          error: 1,
          close: 1,
          open: 0,
          success: 0,
          http: 1,
          status: 200,
          code: 'WXA_HTTP_ONLY',
          data: { fallback: 'actual HTTP' }
        });
      expect(result.rows.find((r: any) => r.kind === 'wx.WebSocket')).toMatchObject({ fail: true, complete: 1 });
      expect(requests - count).toBe(5);
      expect(connections).toBe(0);
      expect(errors).toEqual([]);
      await page.locator('.wxa-traffic-toggle').click();
      expect(await page.locator('.wxa-traffic').innerText()).toContain('已阻止');
      expect(await page.locator('.wxa-traffic-row').count()).toBe(10);
      // Miniapp host sockets stay available; a game's window is its business realm.
      expect(
        await page.evaluate(
          () =>
            new Promise(resolve => {
              const socket = new WebSocket('ws://' + location.host + location.pathname + '__wxa__/ws');
              socket.onopen = () => {
                socket.close();
                resolve(true);
              };
              socket.onerror = () => resolve(false);
            })
        )
      ).toBe(id === appid);
      await context.close();
    });
});
