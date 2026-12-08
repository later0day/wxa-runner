import fs from 'fs';
import http from 'http';
import type { AddressInfo } from 'net';
import os from 'os';
import path from 'path';
import express from 'express';
import { chromium, type Browser, type Frame, type Page } from 'playwright';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { createPack } from '../../packages/viewer/src/pack/createPack';
import { exportViewer } from '../../packages/viewer/src/server/viewerSite';
import { createProject } from '../helpers';
import { chromeLaunchOptions, e2eReady, expectText } from './runner';

describe.skipIf(!e2eReady)('文档场景：导出查看器到纯静态服务器', () => {
  let directory: string;
  let project: string;
  let browser: Browser;
  let page: Page;
  let server: http.Server;
  let url: string;
  const serverRequests: string[] = [];
  const pageErrors: string[] = [];
  async function current() {
    const isHost = (frame: Frame) => new URL(frame.url()).pathname === '/__wxa__/host.html';
    await vi
      .waitFor(() => expect(page.frames().some(isHost)).toBe(true), { timeout: 20000 })
      .catch(async error => {
        throw new Error(
          `${error}\nframes=${page.frames().map(frame => frame.url())}\nerrors=${pageErrors}\nbody=${await page.locator('body').innerText()}`
        );
      });
    const host = page.frames().find(isHost)!;
    await host.waitForFunction(() => window.__wxa_test_api__);
    await host.evaluate(() => window.__wxa_test_api__.ready);
    const { frameName } = (await host.evaluate(() => window.__wxa_test_api__.currentPage()))!;
    return { host, view: page.frame({ name: frameName })! };
  }
  async function restart(host: Frame, action: () => Promise<unknown>) {
    const detached = page.waitForEvent('framedetached', { predicate: frame => frame === host });
    await action();
    await detached;
    return current();
  }

  beforeAll(async () => {
    directory = fs.mkdtempSync(path.join(os.tmpdir(), 'wxa-docs-static-'));
    project = createProject({
      'project.config.json': { appid: 'wxstatic000000000', compileType: 'miniprogram' },
      'app.json': { pages: ['pages/index/index'] },
      'app.js': 'App({});',
      'pages/index/index.wxml': '<view id="token">{{token}}</view><view id="reply">{{reply}}</view>',
      'pages/index/index.js': `Page({data:{token:'',reply:''},onLoad(){this.setData({token:wx.getStorageSync('token')});wx.request({url:'https://example.invalid/offline',success:r=>this.setData({reply:r.data})});}});`,
      'wxa.setup.ts': `export default ({env})=>({storage:{token:env.WXA_TOKEN||'pack-default'},network:{routes:{'**/offline':{body:'static-mock'}}}});`
    });
    const pack = path.join(directory, 'demo.wxapack');
    fs.writeFileSync(pack, (await createPack({ projectPath: project })).bytes);
    const output = exportViewer(path.join(directory, 'export'), { packs: [pack] });
    // 只有 express.static，没有 DevServer、ViewerServer 或动态小程序路由。
    const app = express();
    app.use((req, _res, next) => {
      serverRequests.push(req.path);
      next();
    });
    app.use(express.static(path.join(output, 'site')));
    server = http.createServer(app);
    await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
    url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    browser = await chromium.launch(chromeLaunchOptions);
    page = await browser.newPage();
    page.on('pageerror', error => pageErrors.push(error.message));
  });
  afterAll(async () => {
    await browser?.close();
    server?.closeAllConnections();
    if (server) await new Promise<void>(resolve => server.close(() => resolve()));
    if (project) fs.rmSync(project, { recursive: true, force: true });
    if (directory) fs.rmSync(directory, { recursive: true, force: true });
  });

  it('[viewer.static] 默认包自动导入、官方渲染和 Mock 请求由 Service Worker 完成', async () => {
    await page.goto(url);
    const { host, view } = await current();
    await expectText(view, '#token', 'pack-default');
    await expectText(view, '#reply', 'static-mock');
    expect(await page.evaluate(() => navigator.serviceWorker.controller?.scriptURL)).toBe(url + '/pack-sw.js');
    expect(await host.evaluate(() => window.__wxa_test_api__.errors())).toEqual([]);
    expect(await host.locator('.wxa-traffic-toggle').count()).toBe(0);
    expect(serverRequests).not.toContain('/__wxa__/app-info.json');
    expect(serverRequests).not.toContain('/__wxa__/appservice.html');
    expect(serverRequests.some(value => value.startsWith('/__wxa__/proxy/'))).toBe(false);
  });

  it('[viewer.persist] 静态站点里修改变量和 setup，重新加载仍保留并生效', async () => {
    let { host } = await current();
    await page.getByRole('tab', { name: /环境变量/ }).click();
    await page.getByLabel('变量名').first().fill('WXA_TOKEN');
    await page.getByLabel('变量值').first().fill('from-static');
    ({ host } = await restart(host, () => page.getByRole('button', { name: '保存变量' }).click()));
    await page.getByRole('tab', { name: 'setup', exact: true }).click();
    await page
      .getByLabel('setup 源码')
      .fill(`export default ({env})=>({storage:{token:'override:'+env.WXA_TOKEN},network:{routes:{'**/offline':{body:'static-mock'}}}});`);
    let result = await restart(host, () => page.getByRole('button', { name: '保存 setup', exact: true }).click());
    await expectText(result.view, '#token', 'override:from-static');
    await page.reload();
    result = await current();
    await expectText(result.view, '#token', 'override:from-static');
    expect(pageErrors).toEqual([]);
  });

  it('[viewer.invalid] UI 导入损坏包会提示错误，原项目和配置保留', async () => {
    await page
      .locator('input[type=file]')
      .setInputFiles({ name: 'broken.wxapack', mimeType: 'application/octet-stream', buffer: Buffer.from('broken') });
    await page.getByRole('alert').waitFor();
    expect(await page.getByRole('alert').innerText()).not.toBe('');
    const { view } = await current();
    await expectText(view, '#token', 'override:from-static');
  });
});
