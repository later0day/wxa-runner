import fs from 'fs';
import http from 'http';
import { AddressInfo } from 'net';
import { gunzipSync } from 'zlib';
import { chromium, Browser, Page } from 'playwright';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { CatalogServer } from '../../packages/core/src/server/CatalogServer';
import { createProject } from '../helpers';
import { chromeLaunchOptions, e2eReady, expectText } from './runner';

describe.skipIf(!e2eReady)('业务快切：应用路径隔离和统一 code API', () => {
  const ids = ['wx0000000000000001', 'wx0000000000000002'];
  const projects: string[] = [];
  const logins: { wxid: string; appid: string }[] = [];
  let upstream: http.Server;
  let server: CatalogServer;
  let browser: Browser;
  let page: Page;
  let base: string;
  beforeAll(async () => {
    upstream = http.createServer((req, res) => {
      let text = '';
      req.on('data', chunk => (text += chunk));
      req.on('end', () => {
        logins.push(JSON.parse(text));
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ data: { code: 'fixture-code-' + logins.length } }));
      });
    });
    await new Promise<void>(resolve => upstream.listen(0, '127.0.0.1', resolve));
    for (const [index, appid] of ids.entries()) {
      projects.push(
        createProject({
          'project.config.json': { appid },
          'app.json': { pages: ['pages/index/index', 'part/detail/detail', 'blank/empty'], workers: 'workers' },
          'app.js': 'App({});',
          'value.txt': 'asset-' + index,
          'large.js': '/*' + 'fixture'.repeat(5000) + '*/',
          'pages/index/index.wxml': '<view id="business">{{name}}</view><view id="code">{{code}}</view><view id="result">{{result}}</view>',
          'pages/index/index.js': `Page({data:{name:'business-${index}',code:'',result:''},login(){return new Promise(resolve=>wx.login({complete:r=>{this.setData({code:r.code||r.errMsg});resolve(r)}}))},store(value){wx.setStorageSync('shared-key',value)},read(){return wx.getStorageSync('shared-key')},files(){const fs=wx.getFileSystemManager(),p=wx.env.USER_DATA_PATH+'/catalog.txt';fs.writeFileSync(p,'file-${index}','utf8');return fs.readFileSync(p,'utf8')},asset(){return new Promise(resolve=>wx.getFileSystemManager().readFile({filePath:'/value.txt',encoding:'utf8',success:r=>resolve(r.data),fail:resolve}))},worker(){return new Promise(resolve=>{const w=wx.createWorker('workers/index.js');w.onMessage(r=>{w.terminate();resolve(r)});w.postMessage(21)})}});`,
          'part/detail/detail.wxml': '<view id="detail">detail-' + index + '</view>',
          'part/detail/detail.js': 'Page({});',
          'blank/empty.wxml': '<view></view>',
          'blank/empty.js': 'Page({});',
          'workers/index.js': 'worker.onMessage(value=>worker.postMessage(value*2));'
        })
      );
    }
    server = new CatalogServer({
      catalog: {
        format: 1,
        apps: ids.map((appid, index) => ({ appid, name: '业务 ' + index, projectPath: projects[index], state: 'ready', pages: 2 }))
      },
      port: 0,
      runtimeDir: process.env.WXA_RUNTIME_DIR,
      baseLibVersion: '3.18.2',
      networkTransport: 'http-only',
      codeApi: { url: `http://127.0.0.1:${(upstream.address() as AddressInfo).port}/login`, headers: { Authorization: 'fixture-secret' } },
      extensions: [
        {
          name: 'fixture-tool',
          setup: () => ({
            entry: { label: '测试扩展', path: '/__fixture__/' },
            middlewares: [
              {
                path: '/__fixture__',
                handler: (_req, res) => {
                  res.setHeader('Content-Type', 'text/html');
                  res.end(
                    `<iframe id="app" src="/"></iframe><script>fetch('/__wxa__/app-info.json').then(r=>r.json()).then(r=>window.appid=r.appid);const ws=new WebSocket('ws://'+location.host+'/__wxa__/ws');ws.onopen=()=>window.connected=true;</script>`
                  );
                }
              }
            ]
          })
        }
      ],
      logger: { log() {}, warn() {}, error() {} }
    });
    base = await server.start();
    browser = await chromium.launch(chromeLaunchOptions);
    page = await (await browser.newContext()).newPage();
    await page.addInitScript(() => localStorage.setItem('wxa:code-api:wxid', 'fixture-wxid'));
  });
  afterAll(async () => {
    await browser?.close();
    await server?.close();
    upstream?.closeAllConnections();
    await new Promise<void>(resolve => upstream?.close(() => resolve()));
    projects.forEach(project => fs.rmSync(project, { recursive: true, force: true }));
  });
  const ready = async (appid?: string) => {
    await page.waitForFunction(
      id =>
        document.getElementById('status')?.textContent === '已启动' &&
        (!id || document.getElementById('identity')?.textContent.startsWith(id)),
      appid
    );
    const host = page.frameLocator('#preview');
    await host.locator('iframe[data-current]').waitFor();
    return page.frames().find(frame => frame.name() === 'wxa-webview-1')!;
  };

  it('点击业务切换和切回；数据按 appid 隔离，旧标签不串包', async () => {
    await page.goto(base + '/?app=' + ids[0]);
    await expectText(await ready(), '#business', 'business-0');
    await page.evaluate(() => {
      (window as any).__oldWorkbench = true;
    });
    const frame = page.frameLocator('#preview');
    await frame.locator('body').evaluate(() => (window as any).__wxa_test_api__.callPageMethod('store', 'saved-in-first'));
    const other = await page.context().newPage();
    await other.goto(base + '/__apps__/' + ids[0] + '/');
    await other.waitForFunction(() => !!(window as any).__wxa_test_api__);
    await other.evaluate(() => (window as any).__wxa_test_api__.ready);
    await page.locator(`button[data-appid="${ids[1]}"]`).click();
    await expectText(await ready(ids[1]), '#business', 'business-1');
    expect(await page.evaluate(() => (window as any).__oldWorkbench)).toBeUndefined();
    expect(await frame.locator('body').evaluate(() => (window as any).__wxa_test_api__.callPageMethod('read'))).toBe('');
    expect((await (await other.request.get(base + '/__apps__/' + ids[0] + '/__wxa__/app-info.json')).json()).appid).toBe(ids[0]);
    await page.locator(`button[data-appid="${ids[0]}"]`).click();
    await expectText(await ready(ids[0]), '#business', 'business-0');
    expect(await frame.locator('body').evaluate(() => (window as any).__wxa_test_api__.callPageMethod('read'))).toBe('saved-in-first');
    await other.close();
  });

  it('两个应用的 wx.login 都走 code API，appid 固定绑定当前业务，每次获取新 code', async () => {
    for (const appid of ids) {
      await page.goto(base + '/?app=' + appid);
      await ready();
      const result = await page
        .frameLocator('#preview')
        .locator('body')
        .evaluate(() => (window as any).__wxa_test_api__.callPageMethod('login'));
      expect(result).toMatchObject({ errMsg: 'login:ok', code: expect.stringMatching(/^fixture-code-/) });
      expect(logins.at(-1)).toEqual({ wxid: 'fixture-wxid', appid });
    }
    const response = await page.request.post(base + '/__apps__/' + ids[0] + '/__wxa__/api/code-login', {
      data: { wxid: 'fixture-wxid', appid: ids[1] }
    });
    expect(response.ok()).toBe(true);
    expect(logins.at(-1)?.appid).toBe(ids[0]);
    const info = await (await page.request.get(base + '/__apps__/' + ids[0] + '/__wxa__/app-info.json')).text();
    expect(info).not.toContain('fixture-secret');
    expect(info).not.toContain('fixture-code-');
  });

  it('有命名空间时用户文件、包内文件和 Worker 仍可用', async () => {
    await page.goto(base + '/?app=' + ids[0]);
    await ready();
    const host = page.frameLocator('#preview').locator('body');
    expect(await host.evaluate(() => (window as any).__wxa_test_api__.callPageMethod('files'))).toBe('file-0');
    expect(await host.evaluate(() => (window as any).__wxa_test_api__.callPageMethod('asset'))).toBe('asset-0');
    expect(await host.evaluate(() => (window as any).__wxa_test_api__.callPageMethod('worker'))).toBe(42);
    await page.locator('#route').fill('part/detail/detail');
    await page.locator('#open-route').click();
    await page.waitForTimeout(1000);
    await expectText(
      page.frames().find(frame => frame.name() === 'wxa-webview-1')!,
      '#detail',
      'detail-0'
    );
  });

  it('未知业务不能启动，缺少 wxid 时明确失败', async () => {
    expect((await page.request.get(base + '/__apps__/wxffffffffffffffff/')).status()).toBe(404);
    expect((await page.request.post(base + '/__apps__/' + ids[0] + '/__wxa__/api/code-login', { data: {} })).status()).toBe(503);
  });

  it('启动脚本下载失败时工作台显示具体错误，刷新后可以重试', async () => {
    await page.route('**/__wxa__/service-bootstrap.js*', route => route.abort());
    try {
      await page.goto(base + '/?app=' + ids[0]);
      await page.waitForFunction(() => document.getElementById('status')?.textContent === '启动失败');
      expect(await page.locator('#empty').isVisible()).toBe(true);
      const error = await page.locator('#empty').innerText();
      expect(error).toContain('app:///app-service.js');
      expect(error).not.toContain(new URL(base).origin);
    } finally {
      await page.unrouteAll();
    }
    await page.locator('#refresh').click();
    await expectText(await ready(), '#business', 'business-0');
  });

  it('指定页没有内容时保留空白提示，不按历史报告认定首屏正常', async () => {
    await page.goto(base + '/?app=' + ids[0]);
    await ready();
    await page.locator('#route').fill('blank/empty');
    await page.locator('#open-route').click();
    await page.waitForFunction(() => document.getElementById('status')?.textContent === '已启动 · 当前页面为空');
    expect(await page.locator('#empty').isVisible()).toBe(true);
    expect(await page.locator('#empty').innerText()).toContain('当前页面没有可见内容');
    await page.locator('#refresh').click();
    await expectText(await ready(), '#business', 'business-0');
  });

  it('转发运行器 JS 时提供 gzip；禁用 gzip 时保留原文', async () => {
    const html = await (await page.request.get(base + '/__apps__/' + ids[0] + '/')).text();
    expect(html).toMatch(/runtime\/host\.js\?runtime=[a-z0-9]+/);
    const get = (url: string, encoding: string) =>
      new Promise<{ headers: http.IncomingHttpHeaders; body: Buffer }>((resolve, reject) => {
        http
          .get(url, { headers: { 'accept-encoding': encoding } }, res => {
            const chunks: Buffer[] = [];
            res.on('data', chunk => chunks.push(chunk));
            res.on('end', () => resolve({ headers: res.headers, body: Buffer.concat(chunks) }));
            res.on('error', reject);
          })
          .on('error', reject);
      });
    const url = base + '/__apps__/' + ids[0] + '/__wxa__/runtime/host.js';
    const plain = await get(url, 'gzip;q=0, identity');
    const compressed = await get(url, 'gzip');
    expect(plain.headers['content-encoding']).toBeUndefined();
    expect(compressed.headers['content-encoding']).toBe('gzip');
    expect(compressed.headers['cache-control']).toBe('no-cache');
    expect(compressed.headers.vary).toContain('Accept-Encoding');
    expect(gunzipSync(compressed.body)).toEqual(plain.body);
    expect(compressed.body.length).toBeLessThan(plain.body.length / 2);
    for (const route of ['/large.js', '/__wxa__/app-info.json', '/__wxa__/appservice.html']) {
      const url = base + '/__apps__/' + ids[0] + route;
      const plain = await get(url, 'identity');
      const compressed = await get(url, 'gzip');
      expect(plain.headers['content-encoding']).toBeUndefined();
      expect(compressed.headers['content-encoding']).toBe('gzip');
      expect(gunzipSync(compressed.body)).toEqual(plain.body);
    }
    const summary = await (await page.request.get(base + '/__apps__/' + ids[0] + '/__wxa__/app-info.json?summary=1')).json();
    expect(summary.appid).toBe(ids[0]);
    expect(summary.pages).toContain('pages/index/index');
    expect(summary.wxConfig).toBeUndefined();
    const asset = base + '/__apps__/' + ids[0] + '/large.js';
    const initial = await page.request.get(asset);
    const unchanged = await page.request.get(asset, { headers: { 'if-none-match': initial.headers().etag } });
    expect(unchanged.status()).toBe(304);
    expect(unchanged.headers()['cache-control']).toBe('no-cache');
    fs.writeFileSync(projects[0] + '/large.js', '/*changed*/');
    const changed = await page.request.get(asset, { headers: { 'if-none-match': initial.headers().etag } });
    expect(changed.status()).toBe(200);
    expect(await changed.text()).toBe('/*changed*/');
  });

  it('扩展页面、内嵌预览和 WebSocket 都保持在当前业务；流量面板可打开', async () => {
    await page.goto(base + '/__apps__/' + ids[0] + '/__fixture__/');
    await page.waitForFunction(id => (window as any).appid === id && (window as any).connected, ids[0]);
    const preview = page.frameLocator('#app');
    await preview.locator('.wxa-traffic-toggle').click();
    expect(await preview.locator('.wxa-traffic').isVisible()).toBe(true);
    const frame = page.frames().find(frame => frame.parentFrame() === page.mainFrame());
    expect(new URL(frame!.url()).pathname).toBe('/__apps__/' + ids[0] + '/');
    expect(
      (await preview.locator('body').evaluate(() => fetch(location.pathname + '__wxa__/app-info.json').then(r => r.json()))).appid
    ).toBe(ids[0]);
  });
});
