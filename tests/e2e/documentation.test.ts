import fs from 'fs';
import http from 'http';
import type { AddressInfo } from 'net';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { createProject } from '../helpers';
import { e2eReady, expectText, type Runner, startRunner } from './runner';

const APP = {
  'project.config.json': { appid: 'wxtest0000000000', compileType: 'miniprogram' },
  'app.json': {
    pages: ['pages/index/index', 'pages/detail/detail', 'pages/tab/tab'],
    requiredPrivateInfos: ['getLocation'],
    permission: { 'scope.userLocation': { desc: '文档测试定位' } },
    tabBar: {
      list: [
        { pagePath: 'pages/index/index', text: '首页' },
        { pagePath: 'pages/tab/tab', text: '其他' }
      ]
    }
  },
  'app.js': `App({ onLaunch() {
    const date = wx.getStorageSync('date');
    this.launched = {
      token: wx.getStorageSync('token') || '',
      user: wx.getStorageSync('user'), number: wx.getStorageSync('number'),
      flag: wx.getStorageSync('flag'), dateIsDate: date instanceof Date,
      date: date instanceof Date ? date.toISOString() : date
    };
  } });`,
  'pages/index/index.wxml':
    '<view id="token">{{token}}</view><view id="value">{{value}}</view><button id="profile-btn" bindtap="profile">用户信息</button><view id="profile">{{profile}}</view>',
  'pages/index/index.js': `Page({
    data: { token: '', value: 'ready' },
    onLoad() { this.setData({ token: getApp().launched.token }); },
    launch() { return getApp().launched; },
    profile() { wx.getUserProfile({desc:'文档测试',success:r=>this.setData({profile:r.userInfo.nickName}),fail:e=>this.setData({profile:e.errMsg})}); },
    invoke(name, options = {}) {
      return new Promise(resolve => wx[name]({ ...options,
        success: res => resolve({ ok: true, ...res }),
        fail: err => resolve({ ok: false, ...err })
      }));
    },
    send(url, options = {}) {
      return new Promise(resolve => {
        this.task = wx.request({ url, ...options,
          success: res => resolve({ status: res.statusCode, data: res.data, header: res.header }),
          fail: err => resolve({ error: err.errMsg })
        });
      });
    },
    begin(url, options) { this.pending = this.send(url, options); },
    finish() { return this.pending; },
    abort() { this.task.abort(); }
  });`,
  'pages/detail/detail.wxml': '<view id="id">{{id}}</view>',
  'pages/detail/detail.js': 'Page({data:{id:""},onLoad(query){this.setData({id:query.id||""});}});',
  'pages/tab/tab.wxml': '<view id="tab">tab</view>',
  'pages/tab/tab.js': 'Page({});'
};

describe.skipIf(!e2eReady)('文档场景：setup、默认行为和直接测试 API', () => {
  let runner: Runner | undefined;
  let project: string;
  let upstream: http.Server;
  let upstreamUrl: string;
  const received: string[] = [];

  beforeAll(async () => {
    upstream = http.createServer((req, res) => {
      received.push(req.url!);
      res.setHeader('content-type', 'application/json');
      res.end(JSON.stringify({ token: 'fresh-from-server', path: req.url, method: req.method }));
    });
    await new Promise<void>(resolve => upstream.listen(0, '127.0.0.1', resolve));
    upstreamUrl = `http://127.0.0.1:${(upstream.address() as AddressInfo).port}`;
  });

  afterEach(async () => {
    await runner?.close();
    runner = undefined;
    if (project) fs.rmSync(project, { recursive: true, force: true });
  });

  afterAll(async () => {
    upstream?.closeAllConnections();
    await new Promise<void>(resolve => upstream.close(() => resolve()));
  });

  async function open(files: Record<string, string | object> = {}, wait = true, disableSetup = false) {
    project = createProject({ ...APP, ...files });
    runner = await startRunner(project, { setup: disableSetup ? false : undefined });
    if (wait) return runner.open('/');
    await runner.page.goto(runner.base);
  }
  const call = (name: string, ...args: unknown[]) =>
    runner!.page.evaluate(([name, args]) => window.__wxa_test_api__.callPageMethod(name, ...args), [name, args] as const) as Promise<any>;

  it('[setup.types] TS import 与 Storage 的对象、数字、布尔、Date 在 App.onLaunch 前生效', async () => {
    await open({
      'user.ts': 'export const user = { id: 1, nickName: "测试用户" };',
      'wxa.setup.ts': `import { defineSetup } from '@open-wxa/wxa-runner-core/setup';
        import { user } from './user';
        export default defineSetup({storage:{token:'typed-token',user,number:42,flag:false,date:new Date('2026-10-29T00:00:00Z')}});`
    });
    expect(await call('launch')).toMatchObject({
      token: 'typed-token',
      user: { id: 1, nickName: '测试用户' },
      number: 42,
      flag: false,
      dateIsDate: true,
      date: '2026-10-29T00:00:00.000Z'
    });
  });

  it('[setup.run] async run 经真实代理申请 token，并覆盖声明式 mock 和 route 后才启动', async () => {
    const frame = await open({
      'wxa.setup.js': `export default {
        storage: { token: 'declared' }, mock: { login: { code: 'declared' } },
        network: { routes: { '**/run': { body: 'declared' } } },
        async run(wxa) {
          if (wxa.storage.get('token') !== 'declared') throw new Error('order');
          const response = await wxa.fetch('${upstreamUrl}/token', {method:'POST',header:{'x-docs':'run'},body:'request'});
          const data = await response.json();
          wxa.storage.set('token', data.token);
          wxa.mock('login', async () => ({code:'run-code'}));
          wxa.route('**/run', {body:'run-response'});
        }
      };`
    });
    await expectText(frame!, '#token', 'fresh-from-server');
    expect(await call('invoke', 'login')).toMatchObject({ ok: true, code: 'run-code' });
    expect(await call('send', 'https://example.invalid/run')).toMatchObject({ data: 'run-response' });
    expect(received).toContain('/token');
  });

  it('[setup.storage] run 的 remove 和 clear 删除声明式预置值', async () => {
    await open({
      'wxa.setup.js': `export default {storage:{token:'remove',other:1},run(wxa){wxa.storage.remove('token');if(wxa.storage.get('token')!==undefined)throw new Error('remove');wxa.storage.clear();wxa.storage.set('token','after-clear');}};`
    });
    expect(await call('launch')).toMatchObject({ token: 'after-clear' });
    expect(await runner!.page.evaluate(() => window.__wxa_test_api__.getStorage('other'))).toBeUndefined();
  });

  it('[setup.disabled] setup:false 跳过文件', async () => {
    await open({ 'wxa.setup.js': 'export default {storage:{token:"should-not-load"}};' }, true, true);
    expect(await call('launch')).toMatchObject({ token: '' });
    expect((await (await fetch(runner!.base + '/__wxa__/app-info.json')).json()).setup).toBeUndefined();
  });

  it('[setup.mock] mock 函数按 scope 返回成功或明确的授权失败', async () => {
    await open({
      'wxa.setup.js': `export default {mock:{authorize:async ({scope})=>{if([scope].flat().includes('scope.camera'))throw new Error('auth deny');return {};},getLocation:{latitude:31.23,longitude:121.47}}};`
    });
    const camera = await call('invoke', 'authorize', { scope: 'scope.camera' });
    expect(camera).toMatchObject({ ok: false, errMsg: 'authorize:fail auth deny' });
    expect(await call('invoke', 'authorize', { scope: 'scope.userLocation' })).toMatchObject({ ok: true });
    expect(await call('invoke', 'getLocation')).toMatchObject({ ok: true, latitude: 31.23, longitude: 121.47 });
  });

  it('[setup.defaults] 默认登录是假 code，定位和授权是固定值，支付及扫码失败', async () => {
    await open();
    expect(await call('invoke', 'login')).toMatchObject({ ok: true, code: expect.stringMatching(/^wxa_mock_code_/) });
    expect(await call('invoke', 'getLocation')).toMatchObject({ ok: true, latitude: expect.any(Number), longitude: expect.any(Number) });
    expect(await call('invoke', 'getSetting')).toMatchObject({ authSetting: { 'scope.userInfo': true, 'scope.userLocation': true } });
    expect(await call('invoke', 'getUserInfo')).toMatchObject({ userInfo: { nickName: 'wxa-runner' } });
    expect(await call('invoke', 'getUserProfile', { desc: '文档测试' })).toMatchObject({
      ok: false,
      errMsg: expect.stringContaining('user TAP gesture')
    });
    const frameName = (await runner!.page.evaluate(() => window.__wxa_test_api__.currentPage()))!.frameName;
    const view = runner!.page.frame({ name: frameName })!;
    await view.locator('#profile-btn').click();
    await expectText(view, '#profile', 'wxa-runner');
    expect(await call('invoke', 'scanCode')).toMatchObject({ ok: false, errMsg: expect.stringContaining('cancel') });
    expect(await call('invoke', 'requestPayment')).toMatchObject({ ok: false });
  });

  it('[setup.setting] 新基础库的 getSetting 仍使用 setup 和运行时 mock，unmock 恢复默认', async () => {
    await open({ 'wxa.setup.js': `export default {mock:{getSetting:{authSetting:{'scope.camera':false,'scope.userLocation':true}}}};` });
    expect(await call('invoke', 'getSetting')).toMatchObject({
      ok: true,
      authSetting: { 'scope.camera': false, 'scope.userLocation': true }
    });
    await runner!.page.evaluate(() =>
      window.__wxa_test_api__.mock('getSetting', () => {
        throw new Error('setting denied');
      })
    );
    expect(await call('invoke', 'getSetting')).toMatchObject({ ok: false, errMsg: expect.stringContaining('setting denied') });
    await runner!.page.evaluate(() => window.__wxa_test_api__.unmock('getSetting'));
    expect(await call('invoke', 'getSetting')).toMatchObject({ authSetting: { 'scope.userInfo': true } });
  });

  it('[setup.user] 新基础库的用户信息查询使用 mock 并保留失败语义', async () => {
    await open({
      'wxa.setup.js': `export default {mock:{getUserInfo:{userInfo:{nickName:'docs-user'}},getUserProfile:{userInfo:{nickName:'docs-profile'}}}};`
    });
    expect(await call('invoke', 'getUserInfo')).toMatchObject({ userInfo: { nickName: 'docs-user' } });
    await runner!.page.evaluate(() =>
      window.__wxa_test_api__.mock('getUserInfo', () => {
        throw new Error('user denied');
      })
    );
    expect(await call('invoke', 'getUserInfo')).toMatchObject({ ok: false, errMsg: expect.stringContaining('user denied') });
    const frameName = (await runner!.page.evaluate(() => window.__wxa_test_api__.currentPage()))!.frameName;
    const view = runner!.page.frame({ name: frameName })!;
    await view.locator('#profile-btn').click();
    await expectText(view, '#profile', 'docs-profile');
    await runner!.page.evaluate(() =>
      window.__wxa_test_api__.mock('getUserProfile', () => {
        throw new Error('profile denied');
      })
    );
    await view.locator('#profile-btn').click();
    await expectText(view, '#profile', /profile denied/);
  });

  it('[setup.routes] 单段/多段通配、方法与查询参数规则，后添加的 async 函数按请求体响应', async () => {
    await open({
      'wxa.setup.js': `export default {network:{routes:{
      'GET **/api/*':{body:'single'},
      'POST **/api/orders':async req=>({status:201,header:{'x-docs':'yes'},body:{id:JSON.parse(req.data).skuId}})
    }}};`
    });
    expect(await call('send', 'https://example.invalid/api/feed?x=1')).toMatchObject({ status: 200, data: 'single' });
    expect(await call('send', 'https://example.invalid/api/orders?x=1', { method: 'POST', data: { skuId: 7 } })).toMatchObject({
      status: 201,
      data: { id: 7 },
      header: { 'x-docs': 'yes' }
    });
    await runner!.page.evaluate(() => window.__wxa_test_api__.route('**/api/**', { status: 500, body: { message: 'server-error' } }));
    // HTTP 500 仍走 wx.request 的 success，与网络失败区分。
    expect(await call('send', 'https://example.invalid/api/user/1')).toMatchObject({ status: 500, data: { message: 'server-error' } });
    expect(await runner!.page.evaluate(() => window.__wxa_test_api__.errors())).toEqual([]);
  });

  it.each(['abort', 'timeout'])('[setup.delay.%s] Mock 延迟期间取消或超时，不会当作请求成功', async mode => {
    await open({ 'wxa.setup.js': `export default {network:{routes:{'**/slow':{delay:10000,body:'late'}}}};` });
    await call('begin', 'https://example.invalid/slow', { timeout: mode === 'timeout' ? 100 : 30000 });
    if (mode === 'abort') await call('abort');
    expect(await call('finish')).toMatchObject({ error: expect.stringMatching(mode === 'abort' ? /abort/ : /timeout/) });
  });

  it.each([
    ['syntax', 'export default {', /setup/],
    ['node-import', 'import fs from "node:fs";export default {storage:{x:fs.readFileSync("x")}};', /node:fs/],
    ['mock-request', 'export default {mock:{request:{}}};', /request/],
    ['mock-storage', 'export default {mock:{getStorageSync:{}}};', /storage/i],
    ['unknown-option', 'export default {storag:{token:"typo"}};', /storag/]
  ])('[setup.invalid.%s] 错误在模拟器可见，不带半成品状态启动', async (_name, source, message) => {
    await open({ 'wxa.setup.js': source }, false);
    await runner!.page.locator('.wxa-error').waitFor();
    expect(await runner!.page.locator('.wxa-error').innerText()).toMatch(message);
    expect(await runner!.page.evaluate(() => window.__wxa_test_api__?.currentPage() ?? null)).toBeNull();
  });

  it('[api.routing] 全部直接路由方法、query、页面栈与等待超时按文档运行', async () => {
    await open();
    const result = await runner!.page.evaluate(async () => {
      const api = window.__wxa_test_api__;
      await api.navigateTo('/pages/detail/detail?id=a%3Fb');
      const first = await api.waitForPage('pages/detail/detail');
      await api.redirectTo('/pages/detail/detail?id=redirect');
      const redirect = api.pageStack();
      await api.navigateBack();
      const back = api.currentPage();
      await api.switchTab('/pages/tab/tab');
      const tab = api.pageStack();
      await api.reLaunch('/pages/detail/detail?id=relaunch');
      return { first, redirect, back, tab, last: api.pageStack() };
    });
    expect(result.first.query).toEqual({ id: 'a?b' });
    expect(result.redirect).toHaveLength(2);
    expect(result.redirect[1].query).toEqual({ id: 'redirect' });
    expect(result.back?.path).toBe('pages/index/index');
    expect(result.tab.map(page => page.path)).toEqual(['pages/tab/tab']);
    expect(result.last).toHaveLength(1);
    expect(result.last[0].query).toEqual({ id: 'relaunch' });
    await expect(runner!.page.evaluate(() => window.__wxa_test_api__.waitForPage('pages/missing/missing', 50))).rejects.toThrow(/超时/);
  });

  it('[limits.stack] 第 11 层 navigateTo 失败，现有 10 层和当前页面不丢失', async () => {
    await open();
    const result = await runner!.page.evaluate(async () => {
      const api = window.__wxa_test_api__;
      for (let i = 0; i < 9; i++) await api.navigateTo('/pages/detail/detail?id=' + i);
      return { failed: await api.navigateTo('/pages/detail/detail?id=overflow'), stack: api.pageStack() };
    });
    expect(result.failed.errMsg).toMatch(/fail/);
    expect(result.stack).toHaveLength(10);
    expect(result.stack[9].query).toEqual({ id: '8' });
  });

  it('[api.copy-reset] pageData 返回拷贝，刷新撤销运行时 mock/route 并清空请求记录', async () => {
    await open();
    expect(
      await runner!.page.evaluate(() => {
        const api = window.__wxa_test_api__;
        const data = api.pageData()!;
        data.value = 'changed-copy';
        api.mock('login', { code: 'temporary' });
        api.route('**/reset', { body: 'temporary' });
        return api.pageData()?.value;
      })
    ).toBe('ready');
    expect(await call('invoke', 'login')).toMatchObject({ code: 'temporary' });
    expect(await call('send', upstreamUrl + '/reset')).toMatchObject({ data: 'temporary' });
    await runner!.page.reload();
    await runner!.page.waitForFunction(() => window.__wxa_test_api__);
    await runner!.page.evaluate(() => window.__wxa_test_api__.ready);
    expect(await runner!.page.evaluate(() => window.__wxa_test_api__.requests())).toEqual([]);
    expect(await call('invoke', 'login')).toMatchObject({ code: expect.stringMatching(/^wxa_mock_code_/) });
    expect(await call('send', upstreamUrl + '/reset')).toMatchObject({ data: { path: '/reset' } });
  });

  it('[limits.unimplemented] 未实现的蓝牙 API 虽返回成功，errors 仍报告且可用 mock 消除', async () => {
    await open();
    await call('invoke', 'openBluetoothAdapter');
    expect(await runner!.page.evaluate(() => window.__wxa_test_api__.errors())).toEqual([
      expect.objectContaining({ api: 'openBluetoothAdapter' })
    ]);
    await runner!.open('/');
    await runner!.page.evaluate(() => window.__wxa_test_api__.mock('openBluetoothAdapter', {}));
    expect(await call('invoke', 'openBluetoothAdapter')).toMatchObject({ ok: true });
    expect(await runner!.page.evaluate(() => window.__wxa_test_api__.errors())).toEqual([]);
  });
});
