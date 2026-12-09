import fs from 'fs';
import http from 'http';
import type { AddressInfo } from 'net';
import path from 'path';
import inspector from '@open-wxa/wxa-inspector';
import { chromium, type Browser, type Frame, type Page } from 'playwright';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { DevServer } from '../../packages/core/src/server/DevServer';
import { createProject, REPO_ROOT } from '../helpers';
import { chromeLaunchOptions, e2eReady, startRunner } from './runner';

const APP = {
  'project.config.json': { appid: 'wxtest0000000000', compileType: 'miniprogram' },
  'app.js': 'App({});',
  'app.json': { pages: ['pages/index/index'] },
  'pages/index/index.wxml':
    '<view id="greeting">Inspector target</view>\n<button id="increment" bindtap="increment">Count {{count}}</button>',
  'pages/index/index.js': `Page({
    data: { count: 0 },
    increment() { this.setData({ count: this.data.count + 1 }); },
    send(options) {
      return new Promise(resolve => {
        this.task = wx.request({ ...options,
          success: res => resolve({ status: res.statusCode }),
          fail: err => resolve({ error: err.errMsg })
        });
      });
    },
    begin(options) { this.send(options); },
    abort() { this.task.abort(); },
    async bulk(url, count) {
      for (let i = 0; i < count; i++) await this.send({ url: url + '?i=' + i });
    }
  });`
};

describe.skipIf(!e2eReady)('恢复分支的流量面板与元素检查器', () => {
  let server: DevServer;
  let browser: Browser;
  let page: Page;
  let base: string;
  let project: string;
  let upstream: http.Server;
  let upstreamUrl: string;
  const pending = new Map<string, http.ServerResponse>();
  const opened: { file: string; line: number; col: number }[] = [];
  const waitFor = (check: () => Promise<void> | void) => vi.waitFor(check, { timeout: 5000 });
  const call = (method: string, ...args: unknown[]) =>
    page.evaluate(([method, args]) => window.__wxa_test_api__.callPageMethod(method, ...args), [method, args] as const);
  const send = (options: Record<string, unknown>) => call('send', options);
  const rows = () => page.locator('.wxa-traffic-row');

  async function ready(target: Page | Frame) {
    await target.waitForFunction(() => window.__wxa_test_api__);
    await target.evaluate(() => window.__wxa_test_api__.ready);
  }

  beforeAll(async () => {
    upstream = http.createServer((req, res) => {
      if (req.url!.startsWith('/pending')) {
        pending.set(req.url!, res);
        return;
      }
      if (req.url === '/broken') return req.socket.destroy();
      if (req.url === '/binary') return res.end(Buffer.from([0, 128, 255, 1]));
      if (req.url === '/large') return res.end('x'.repeat(262144) + 'TAIL_NOT_DISPLAYED');
      let body = '';
      req.on('data', chunk => {
        body += chunk;
      });
      req.on('end', () => {
        res.writeHead(202, { 'content-type': 'application/json', 'x-upstream': 'verified' });
        res.end(JSON.stringify({ method: req.method, body, token: req.headers['x-test'] }));
      });
    });
    await new Promise<void>(resolve => upstream.listen(0, '127.0.0.1', resolve));
    upstreamUrl = `http://127.0.0.1:${(upstream.address() as AddressInfo).port}`;
    project = createProject(APP);
    server = new DevServer({
      projectPath: project,
      port: 0,
      watch: true,
      runtimeDir: process.env.WXA_RUNTIME_DIR || path.join(REPO_ROOT, 'packages/core/dist/runtime'),
      logger: { log() {}, warn() {}, error() {} },
      extensions: [
        inspector({
          openEditor: (file, line, col) => {
            opened.push({ file, line, col });
          }
        })
      ]
    });
    base = await server.start();
    browser = await chromium.launch(chromeLaunchOptions);
    page = await browser.newPage();
  });

  beforeEach(async () => {
    await page.goto(base);
    await ready(page);
    await page.locator('.wxa-traffic-toggle').click();
  });

  afterAll(async () => {
    await browser?.close();
    await server?.close();
    upstream?.closeAllConnections();
    await new Promise<void>(resolve => (upstream ? upstream.close(() => resolve()) : resolve()));
    if (project) fs.rmSync(project, { recursive: true, force: true });
  });

  it('Mock 请求显示方法、状态、来源、请求和响应详情，响应中的标签作为文本呈现', async () => {
    await page.evaluate(() =>
      window.__wxa_test_api__.route('POST **/mock', {
        status: 201,
        header: { 'x-mock': 'yes' },
        body: { ok: true, text: '<img src=x onerror="window.injected=true">' }
      })
    );
    expect(
      await send({ url: 'https://example.invalid/mock', method: 'POST', header: { 'x-request': 'yes' }, data: { sku: 'A1' } })
    ).toEqual({ status: 201 });
    expect(await rows().count()).toBe(1);
    expect(await rows().innerText()).toMatch(/POST\s+201\s+https:\/\/example.invalid\/mock\s+\d+ms/);
    await rows().click();
    const detail = await page.locator('.wxa-traffic pre').innerText();
    for (const text of ['Mock: POST **/mock', 'x-request', 'A1', 'x-mock', '"ok": true', '<img']) expect(detail).toContain(text);
    expect(await page.locator('.wxa-traffic pre img').count()).toBe(0);
    await page.locator('.wxa-traffic-toggle').click();
    expect(await page.locator('.wxa-traffic').isVisible()).toBe(false);
  });

  it('真实代理 POST 保留请求头和请求体，并呈现上游状态与响应', async () => {
    expect(await send({ url: upstreamUrl + '/echo', method: 'POST', header: { 'x-test': 'sent' }, data: { sku: 'B2' } })).toEqual({
      status: 202
    });
    await rows().click();
    const detail = await page.locator('.wxa-traffic pre').innerText();
    for (const text of ['真实请求', 'B2', 'x-upstream', 'verified', 'POST', 'sent']) expect(detail).toContain(text);
    expect(detail).not.toContain('Mock:');
    expect(await rows().innerText()).toContain('202');
  });

  it('未完成请求先显示等待，响应到达后同一行更新', async () => {
    await call('begin', { url: upstreamUrl + '/pending-success' });
    await waitFor(() => expect(pending.has('/pending-success')).toBe(true));
    expect(await rows().count()).toBe(1);
    expect(await rows().innerText()).toContain('…');
    await rows().click();
    expect(await page.locator('.wxa-traffic pre').innerText()).toContain('等待响应…');
    pending.get('/pending-success')!.end('finished');
    await waitFor(async () => expect(await rows().innerText()).toContain('200'));
    expect(await rows().count()).toBe(1);
    expect(await page.locator('.wxa-traffic pre').innerText()).toContain('finished');
  });

  it('网络失败和取消都记录为失败，并展示具体原因', async () => {
    expect(await send({ url: upstreamUrl + '/broken' })).toHaveProperty('error');
    expect(await rows().innerText()).toContain('失败');
    await rows().click();
    expect(await page.locator('.wxa-traffic pre').innerText()).not.toContain('等待响应');
    await call('begin', { url: upstreamUrl + '/pending-abort' });
    await waitFor(() => expect(pending.has('/pending-abort')).toBe(true));
    await call('abort');
    await waitFor(async () => expect(await rows().last().innerText()).toContain('失败'));
    await rows().last().click();
    expect(await page.locator('.wxa-traffic pre').innerText()).toMatch(/abort/i);
  });

  it('URL 和方法过滤忽略大小写，清空同时移除列表和详情', async () => {
    await page.evaluate(() => window.__wxa_test_api__.route('**', { body: 'ok' }));
    await send({ url: 'https://example.invalid/alpha', method: 'GET' });
    await send({ url: 'https://example.invalid/beta', method: 'POST' });
    const filter = page.getByLabel('过滤请求');
    await filter.fill('pOsT');
    expect(await rows().count()).toBe(1);
    expect(await rows().innerText()).toContain('/beta');
    await filter.fill('ALPHA');
    expect(await rows().count()).toBe(1);
    expect(await rows().innerText()).toContain('/alpha');
    await filter.fill('');
    expect(await rows().count()).toBe(2);
    await rows().first().click();
    await page.getByRole('button', { name: '清空', exact: true }).click();
    expect(await rows().count()).toBe(0);
    expect(await page.locator('.wxa-traffic-toggle').innerText()).toBe('网络流量 (0)');
    expect(await page.locator('.wxa-traffic pre').innerText()).not.toContain('/alpha');
  });

  it('清空正在执行的请求后，迟到的响应不重新插回列表', async () => {
    await call('begin', { url: upstreamUrl + '/pending-clear' });
    await waitFor(() => expect(pending.has('/pending-clear')).toBe(true));
    await page.getByRole('button', { name: '清空', exact: true }).click();
    const completion = page.evaluate(
      () =>
        new Promise<void>(resolve => {
          window.addEventListener('wxa:traffic', function done(event) {
            if ((event as CustomEvent).detail.state !== 'pending') {
              window.removeEventListener('wxa:traffic', done);
              resolve();
            }
          });
        })
    );
    // 确认监听已安装，再让真实上游结束响应。
    await page.evaluate(() => undefined);
    pending.get('/pending-clear')!.end('late');
    await completion;
    expect(await rows().count()).toBe(0);
  });

  it('二进制显示字节数，超长 ASCII 响应只展示前 256 KiB', async () => {
    await send({ url: upstreamUrl + '/binary', responseType: 'arraybuffer' });
    await rows().click();
    expect(await page.locator('.wxa-traffic pre').innerText()).toContain('[二进制 4 字节]');
    await send({ url: upstreamUrl + '/large', dataType: 'text' });
    await rows().last().click();
    const detail = await page.locator('.wxa-traffic pre').innerText();
    expect(detail.split('响应体\n')[1]).toHaveLength(262144);
    expect(detail).not.toContain('TAIL_NOT_DISPLAYED');
  });

  it('超过 500 条只保留最新记录，刷新页面后清空', async () => {
    await page.evaluate(() => window.__wxa_test_api__.route('**', { body: 'ok' }));
    await call('bulk', 'https://example.invalid/cap', 501);
    expect(await rows().count()).toBe(500);
    expect(await rows().first().innerText()).toContain('?i=1');
    expect(await rows().last().innerText()).toContain('?i=500');
    await page.reload();
    await ready(page);
    expect(await page.locator('.wxa-traffic-toggle').innerText()).toBe('网络流量 (0)');
    expect(await page.locator('.wxa-traffic').isVisible()).toBe(false);
  }, 60000);

  it('关闭流量面板时突发请求不创建列表 DOM，打开后更新复用原行', async () => {
    await page.locator('.wxa-traffic-toggle').click();
    await page.evaluate(() => {
      for (let id = 1; id <= 1000; id++) {
        window.dispatchEvent(
          new CustomEvent('wxa:traffic', { detail: { id, state: 'pending', method: 'GET', url: 'https://example.invalid/burst/' + id } })
        );
        window.dispatchEvent(new CustomEvent('wxa:traffic', { detail: { id, state: 'success', statusCode: 200 } }));
      }
    });
    expect(await rows().count()).toBe(0);
    expect(await page.locator('.wxa-traffic-toggle').innerText()).toBe('网络流量 (500)');
    await page.locator('.wxa-traffic-toggle').click();
    expect(await rows().count()).toBe(500);
    expect(await rows().first().innerText()).toContain('/501');
    const original = await rows().last().elementHandle();
    await page.evaluate(() =>
      window.dispatchEvent(new CustomEvent('wxa:traffic', { detail: { id: 1000, state: 'fail', statusCode: 503 } }))
    );
    expect(
      await rows()
        .last()
        .evaluate((node, old) => node === old, original)
    ).toBe(true);
    expect(await rows().last().innerText()).toContain('503');
    await page.getByLabel('过滤请求').fill('/1000');
    expect(await rows().count()).toBe(1);
    await page.getByLabel('过滤请求').fill('');
    expect(await rows().first().innerText()).toContain('/501');
    expect(await rows().last().innerText()).toContain('/1000');
  });

  it('检查器可高亮源码位置、调用编辑器适配器、退出后正常点击，内部仍可打开流量面板', async () => {
    await page.goto(base + '/__wxa-inspector__/');
    await waitFor(() => expect(page.frames().some(frame => frame.url() === base + '/')).toBe(true));
    const host = page.frames().find(frame => frame.url() === base + '/')!;
    await ready(host);
    const { frameName } = (await host.evaluate(() => window.__wxa_test_api__.currentPage()))!;
    const view = page.frame({ name: frameName })!;
    const toggle = page.locator('.toggle');
    await toggle.click();
    await view.locator('#greeting').hover();
    const source = view.locator('[data-wxa-inspector="source"]');
    await source.waitFor({ state: 'visible' });
    expect(await source.textContent()).toContain('pages/index/index.wxml:1:1');
    expect(await view.locator('[data-wxa-inspector="box"]').isVisible()).toBe(true);
    await view.locator('#greeting').click();
    await waitFor(() => expect(opened).toEqual([{ file: path.join(project, 'pages/index/index.wxml'), line: 1, col: 1 }]));
    // 选中会退出；再次开启后用 Escape 退出，覆盖键盘路径。
    if ((await toggle.getAttribute('aria-pressed')) !== 'true') await toggle.click();
    await page.keyboard.press('Escape');
    await waitFor(async () => expect(await toggle.getAttribute('aria-pressed')).toBe('false'));
    await view.locator('#increment').click();
    await waitFor(async () => expect(await view.locator('#increment').innerText()).toBe('Count 1'));
    await host.locator('.wxa-traffic-toggle').click();
    expect(await host.locator('.wxa-traffic').isVisible()).toBe(true);
    expect(await host.evaluate(() => window.__wxa_test_api__.errors())).toEqual([]);
  });

  it('关闭 watch 的测试运行模式不注入流量面板', async () => {
    const runner = await startRunner(APP);
    try {
      await runner.open('/');
      expect(await runner.page.locator('.wxa-traffic-toggle').count()).toBe(0);
      expect(await runner.page.locator('.wxa-traffic').count()).toBe(0);
    } finally {
      await runner.close();
    }
  });
});
