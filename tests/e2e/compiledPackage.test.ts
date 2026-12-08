import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { brotliCompressSync } from 'zlib';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppBuilder } from '../../packages/core/src/project/AppBuilder';
import { MiniProgram } from '../../packages/core/src/project/MiniProgram';
import { createProject, packWxvpkg, REPO_ROOT } from '../helpers';
import { packFakePlugin } from '../fakePlugin';
import { e2eReady, expectText, Runner, startRunner } from './runner';

const PLUGIN = 'wx0000000000000002';
const MAIN = 'pages/index/index';
const DETAIL = 'part/pages/detail/detail';

describe.skipIf(!e2eReady)('手机发布包：没有源码、票据也可启动', () => {
  let runner: Runner;
  let temporary: string;
  beforeAll(async () => {
    const source = createProject({
      'app.json': {
        pages: [MAIN],
        subPackages: [{ root: 'part', pages: ['pages/detail/detail'] }],
        plugins: { cached: { provider: PLUGIN, version: '1.0.0' } }
      },
      'app.js': 'App({});',
      [MAIN + '.wxml']: '<view id="batch">{{batch}}</view><button id="load" bindtap="load">load</button><view id="value">{{value}}</view>',
      [MAIN + '.js']:
        `Page({data:{batch:'',value:''},onLoad(){wx.batchSetStorageSync([{key:'zero',value:0},{key:'false',value:false}]);this.setData({batch:JSON.stringify(wx.batchGetStorageSync(['zero','missing','false']))});},load(){require.async('../../part/value.js').then(value=>this.setData({value}));}});`,
      [DETAIL + '.wxml']: '<view id="detail">compiled detail</view>',
      [DETAIL + '.js']: 'Page({});',
      'part/value.js': 'module.exports="loaded from compiled subpackage";'
    });
    const builder = new AppBuilder(new MiniProgram(source));
    const build = await builder.build();
    const mainScript =
      build.serviceTemplates +
      '\n' +
      build.modules
        .filter(id => !id.startsWith('part/'))
        .map(id => builder.getModuleScript(id))
        .join('\n') +
      `\nrequire('app.js');__wxRoute='${MAIN}';__wxRouteBegin=true;require('${MAIN}.js');`;
    const subScript =
      build.modules
        .filter(id => id.startsWith('part/'))
        .map(id => builder.getModuleScript(id))
        .join('\n') + `\n__wxRoute='${DETAIL}';__wxRouteBegin=true;require('${DETAIL}.js');`;
    const fragment = (page: string) =>
      `<script>document.dispatchEvent(new CustomEvent('generateFuncReady',{detail:{generateFunc:$gwx('./${page}.wxml')}}));</script>`;
    const config = { ...build.wxConfig, pages: build.pages, renderer: { default: 'skyline', allUsed: ['skyline'] } };
    const plugin = await packFakePlugin(PLUGIN, [
      { name: 'hello', path: 'pages/hello', title: 'cached plugin', wxml: '<view id="plugin">offline plugin</view>', js: 'Page({});' }
    ]);
    temporary = createProject({
      'main.wxapkg': packWxvpkg({
        '/app-config.json': JSON.stringify(config),
        '/app-service.js': mainScript,
        '/app-wxss.js': build.pageFrame,
        ['/' + MAIN + '.html']: fragment(MAIN),
        '/data.br': brotliCompressSync(Buffer.from('compressed package data'))
      }),
      'part.wxapkg': packWxvpkg({
        '/part/app-service.js': subScript,
        '/part/page-frame.js': 'globalThis.compiledFrameLoads=(globalThis.compiledFrameLoads||0)+1;',
        ['/' + DETAIL + '.html']: fragment(DETAIL)
      }),
      'plugin.wxapkg': plugin,
      'manifest.json': {
        appid: 'wx0000000000000001',
        version: '1',
        packages: [
          { name: 'main.wxapkg', kind: 'code' },
          { name: 'part.wxapkg', kind: 'code' },
          { name: 'plugin.wxapkg', kind: 'plugin', provider: PLUGIN }
        ]
      }
    });
    const output = path.join(temporary, 'imported');
    execFileSync(process.execPath, [
      path.join(REPO_ROOT, 'scripts/import-wxapkg.mjs'),
      path.join(temporary, 'manifest.json'),
      '--out',
      output
    ]);
    expect(fs.readdirSync(output).some(file => file.endsWith('.wxml'))).toBe(false);
    runner = await startRunner(output, { baseLibVersion: '3.18.2' });
    fs.rmSync(source, { recursive: true, force: true });
    builder.dispose();
  });
  afterAll(async () => {
    await runner?.close();
    fs.rmSync(temporary, { recursive: true, force: true });
  });

  it('首页渲染、Skyline 降级到 WebView，新版 SDK 批量缓存不报错', async () => {
    const frame = await runner.open('/');
    await expectText(frame, '#batch', '[0,"",false]');
    expect(await runner.page.evaluate(() => window.__wxa_test_api__.errors())).toEqual([]);
  });

  it('require.async 真正注入分包，分包页面可导航', async () => {
    const frame = await runner.open('/');
    await frame.click('#load');
    await expectText(frame, '#value', 'loaded from compiled subpackage');
    expect(await runner.page.evaluate(url => window.__wxa_test_api__.navigateTo(url), '/' + DETAIL)).toMatchObject({
      errMsg: 'navigateTo:ok'
    });
    const current = (await runner.page.evaluate(() => window.__wxa_test_api__.currentPage()))!;
    await expectText(runner.page.frame({ name: current.frameName })!, '#detail', 'compiled detail');
    expect(await runner.page.evaluate(() => window.__wxa_test_api__.errors())).toEqual([]);
  });

  it('直接打开分包页面，同时加载对应逻辑与模板', async () => {
    await runner.page.evaluate(() => localStorage.clear());
    const frame = await runner.open('/?path=' + encodeURIComponent(DETAIL));
    await expectText(frame, '#detail', 'compiled detail');
    expect(await runner.page.evaluate(() => window.__wxa_test_api__.pageData())).not.toBeNull();
  });

  it('本地插件无需开发者票据即可加载，br 文件返回真实解压数据', async () => {
    await runner.page.evaluate(() => localStorage.clear());
    const frame = await runner.open('/?path=' + encodeURIComponent(`__plugin__/${PLUGIN}/pages/hello`));
    await expectText(frame, '#plugin', 'offline plugin');
    const response = await runner.page.request.post(runner.base + '/__wxa__/fs/compiled-test', {
      data: { operation: 'readCompressedFile', args: { filePath: '/data.br', compressionAlgorithm: 'br' } }
    });
    const body = await response.json();
    expect(Buffer.from(body.result.data, 'base64').toString()).toBe('compressed package data');
    expect((await (await runner.page.request.get(runner.base + '/__wxa__/app-info.json')).json()).devtoolsLogin).toBe(false);
  });
});
