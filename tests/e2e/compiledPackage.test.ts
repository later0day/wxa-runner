import fs from 'fs';
import http from 'node:http';
import path from 'path';
import { execFileSync } from 'child_process';
import { brotliCompressSync } from 'zlib';
import { createHash } from 'node:crypto';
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
  let rejected: http.Server, rejectedUrl: string;
  beforeAll(async () => {
    rejected = http.createServer((_req, res) => {
      res.writeHead(403, { 'content-type': 'text/html' });
      res.end('<h1>403 Forbidden</h1>');
    });
    await new Promise<void>(resolve => rejected.listen(0, '127.0.0.1', resolve));
    rejectedUrl = 'http://127.0.0.1:' + (rejected.address() as import('node:net').AddressInfo).port + '/aggregate';
    const source = createProject({
      'app.json': {
        pages: [MAIN, 'queued/page'],
        subPackages: [{ root: 'part', name: 'detail-package', pages: ['pages/detail/detail'] }],
        workers: 'workers',
        plugins: { cached: { provider: PLUGIN, version: '1.0.0', export: 'plugin-host/value.js' } }
      },
      'app.js': 'console=Object.assign({},console);App({themeColor:"#aabbcc"});',
      'queued/page.wxml': '<view id="queued">{{late}}</view>',
      'queued/page.js': `const runtime={pending:[],O(result,chunks,callback){if(callback)this.pending.push(callback);else this.pending.splice(0).forEach(fn=>fn());}};
        wx.__fixtureChunks__=wx.__fixtureChunks__||[];
        wx.__fixtureChunks__.push=function(chunk){chunk[2](runtime);};
        wx.__fixtureChunks__.push([[],{},r=>r.O(undefined,[1],()=>Page({data:{late:7}}))]);`,
      [MAIN + '.wxml']:
        '<view id="batch">{{batch}}</view><button id="load" bindtap="load">load</button><view id="value">{{value}}</view><button id="worker" bindtap="startWorker">worker</button><view id="reply">{{reply}}</view>',
      [MAIN + '.js']:
        `Page({accountInfo(){return wx.getAccountInfoSync()},safetyRequest(url){return new Promise(resolve=>wx.request({url,success:r=>{if(wx.getAccountInfoSync().miniProgram.envVersion==='develop')wx.showModal({title:'安全基线网络SDK报错',content:String(r.statusCode)});resolve({status:r.statusCode,body:r.data})},fail:resolve}))},data:{batch:'',value:''},onLoad(){wx.batchSetStorageSync([{key:'zero',value:0},{key:'false',value:false}]);this.setData({batch:JSON.stringify(wx.batchGetStorageSync(['zero','missing','false']))});},load(){require.async('../../part/value.js').then(value=>this.setData({value}));},asyncShared(){globalThis.fixtureAsyncStarted=true;const pending=require.async('../../shared/value.js');globalThis.fixtureAsyncCallerReturned=true;return pending;},auth(name){return new Promise(resolve=>wx[name]({complete:resolve}));},diagnosticStack(){return new Error('compiled diagnostic').stack;},startWorker(){this.worker=wx.createWorker('workers/index.js');this.worker.onMessage(reply=>this.setData({reply:JSON.stringify(reply)}));this.worker.postMessage({value:21});},onUnload(){if(this.worker)this.worker.terminate();}});`,
      [DETAIL + '.wxml']: '<view id="detail">compiled detail</view><view id="theme">{{themeColor}}</view>',
      [DETAIL + '.js']:
        'console=Object.assign({},console);const value=require("../../../shared/value.js");globalThis.compiledShared=value;Page({data:{themeColor:app.themeColor,value,alias:require("../../../legacy/value.js"),forward:globalThis.fixtureProvider(require("../../forward.js"))}});',
      'part/value.js': 'module.exports="loaded from compiled subpackage";',
      'workers/index.js': "const twice=require('./twice.js');worker.onMessage(message=>worker.postMessage({value:twice(message.value)}));",
      'workers/twice.js': 'module.exports=value=>value*2;'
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
      `\nrequire('app.js');__wxRoute='${MAIN}';__wxRouteBegin=true;__wxAppCurrentFile__='${MAIN}.js';require('${MAIN}.js');__wxRoute='queued/page';__wxRouteBegin=true;__wxAppCurrentFile__='queued/page.js';require('queued/page.js');`;
    const subScript =
      'define("part/forward.js",function(require,module){globalThis.forwardRuns=(globalThis.forwardRuns||0)+1;module.exports=require("./later.js");});require("part/forward.js");' +
      'define("part/later.js",function(require,module){module.exports=84;});' +
      build.modules
        .filter(id => id.startsWith('part/'))
        .map(id => builder.getModuleScript(id))
        .join('\n') +
      `\n__wxRoute='${DETAIL}';__wxRouteBegin=true;__wxAppCurrentFile__='${DETAIL}.js';require('${DETAIL}.js');`;
    const fragment = (page: string) =>
      `<script>document.dispatchEvent(new CustomEvent('generateFuncReady',{detail:{generateFunc:$gwx('./${page}.wxml')}}));</script>`;
    const config = {
      ...build.wxConfig,
      envVersion: undefined,
      appContactInfo: { user_version: '1.2.3' },
      subPackages: [...build.wxConfig.subPackages, { root: 'broken' }, { root: 'shared' }, { root: 'bootstrap' }, { root: 'plugin-host' }],
      workers: undefined,
      pages: build.pages,
      renderer: { default: 'skyline', allUsed: ['skyline'] }
    };
    const plugin = await packFakePlugin(PLUGIN, [
      {
        name: 'hello',
        path: 'pages/hello',
        title: 'cached plugin',
        wxml: '<view id="plugin">offline plugin</view><view id="host-value">{{hostValue}}</view>',
        js: 'Page({data:{hostValue:requireMiniProgram().value}});'
      }
    ]);
    temporary = createProject({
      'main.wxapkg': packWxvpkg({
        '/app-config.json': JSON.stringify(config),
        '/app-service.js': mainScript,
        '/app-wxss.js': build.pageFrame,
        '/workers.js': build.workerModules.map(id => builder.getModuleScript(id)).join('\n'),
        ['/' + MAIN + '.html']: fragment(MAIN),
        '/queued/page.html': fragment('queued/page'),
        '/data.br': brotliCompressSync(Buffer.from('compressed package data'))
      }),
      'part.wxapkg': packWxvpkg({
        '/part/app-service.js': subScript,
        '/part/page-frame.html': '<script>globalThis.compiledFrameLoads=(globalThis.compiledFrameLoads||0)+1;</script>',
        ['/' + DETAIL + '.html']: fragment(DETAIL)
      }),
      'broken.wxapkg': packWxvpkg({
        '/broken/app-service.js':
          'globalThis.compiledAttempts=(globalThis.compiledAttempts||0)+1;if(!globalThis.compiledCanRecover)throw new Error("compiled package execution failed");globalThis.compiledRecovered=true;',
        '/broken/page-frame.js': ';'
      }),
      'shared.wxapkg': packWxvpkg({
        '/shared/app-service.js':
          'globalThis.compiledSharedRuns=(globalThis.compiledSharedRuns||0)+1;define("shared/consumer.js",function(){if(!globalThis.fixtureAsyncStarted&&!globalThis.fixtureProviderReady)throw new Error("provider must initialize before package entries");});require("shared/consumer.js");define("shared/value.js",function(require,module,exports){if(globalThis.fixtureAsyncStarted&&!globalThis.fixtureAsyncCallerReturned)throw new Error("async require executed before caller initialization");globalThis.fixtureProviderReady=true;module.exports=42;});__wxRoute="shared/dependency";__wxRouteBegin=true;__wxAppCurrentFile__="shared/dependency.js";wx.__fixtureChunks__.push([[],{},r=>r.O()]);',
        '/shared/page-frame.js': ';'
      }),
      'bootstrap.wxapkg': packWxvpkg({
        '/bootstrap/app-service.js':
          'globalThis.fixtureBootstrapRuns=(globalThis.fixtureBootstrapRuns||0)+1;globalThis.fixtureProvider=value=>value;',
        '/bootstrap/page-frame.js': ';'
      }),
      'plugin-host.wxapkg': packWxvpkg({
        '/plugin-host/app-service.js':
          'define("plugin-host/value.js",function(require,module){globalThis.fixturePluginHostRuns=(globalThis.fixturePluginHostRuns||0)+1;module.exports={value:126};});',
        '/plugin-host/page-frame.js': ';'
      }),
      'plugin.wxapkg': plugin,
      'manifest.json': {
        appid: 'wx0000000000000001',
        version: '1',
        packages: [
          { name: 'main.wxapkg', kind: 'code' },
          { name: 'part.wxapkg', kind: 'code' },
          { name: 'broken.wxapkg', kind: 'code' },
          { name: 'shared.wxapkg', kind: 'code' },
          { name: 'bootstrap.wxapkg', kind: 'code' },
          { name: 'plugin-host.wxapkg', kind: 'code' },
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
    runner = await startRunner(output, {
      baseLibVersion: '3.18.2',
      compiled: {
        version: '1',
        dependencies: { part: ['bootstrap'], bootstrap: ['part'] },
        moduleAliases: { 'legacy/value.js': 'shared/value.js' },
        framePatches: [
          {
            file: 'app-wxss.js',
            sha256: createHash('sha256').update(build.pageFrame).digest('hex'),
            replacements: [{ from: 'compiled detail', to: 'compiled view repair' }]
          }
        ],
        servicePatches: [
          {
            file: 'part/app-service.js',
            sha256: createHash('sha256').update(subScript).digest('hex'),
            replacements: [
              { from: 'globalThis.compiledShared=value;Page(', to: 'globalThis.compiledShared=value;const app=getApp();Page(' }
            ]
          }
        ]
      }
    });
    fs.rmSync(source, { recursive: true, force: true });
    builder.dispose();
  });
  afterAll(async () => {
    await runner?.close();
    fs.rmSync(temporary, { recursive: true, force: true });
    rejected?.closeAllConnections();
    await new Promise<void>(resolve => rejected?.close(() => resolve()));
  });

  it('按哈希修补模块内的 App 绑定，分包直接冷开可渲染且不污染全局', async () => {
    const frame = await runner.open('/?path=' + encodeURIComponent(DETAIL));
    await expectText(frame, '#theme', '#aabbcc');
    expect(await runner.page.evaluate(() => typeof (window as any).__wxaHost.serviceWindow().app)).toBe('undefined');
    expect(
      await runner.page.evaluate(() => {
        const win = (window as any).__wxaHost.serviceWindow();
        return { runs: win.fixtureBootstrapRuns, loading: [...win.__wxaCompiledLoading] };
      })
    ).toEqual({ runs: 1, loading: [] });
    expect(await runner.page.evaluate(() => window.__wxa_test_api__.errors())).toEqual([]);
  });

  it('发布包 SDK 与原生账号信息一致，真实 HTTP 403 保留且不触发开发环境弹窗', async () => {
    await runner.open('/');
    expect(await runner.page.evaluate(() => window.__wxa_test_api__.callPageMethod('accountInfo'))).toMatchObject({
      miniProgram: { envVersion: 'release', version: '1.2.3' }
    });
    expect(
      await runner.page.evaluate(() =>
        (window as any).__wxaHost.api.invoke('getAccountInfoSync', {}, { api: 'getAccountInfoSync', from: 'service', webviewId: 0 })
      )
    ).toMatchObject({ miniProgram: { envVersion: 'release', version: '1.2.3' } });
    expect(await runner.page.evaluate(url => window.__wxa_test_api__.callPageMethod('safetyRequest', url), rejectedUrl)).toEqual({
      status: 403,
      body: '<h1>403 Forbidden</h1>'
    });
    expect(await runner.page.getByText('安全基线网络SDK报错', { exact: true }).count()).toBe(0);
  });

  it('compiled business errors retain positions without disclosing the preview origin', async () => {
    await runner.open('/');
    const stack = await runner.page.evaluate(() => window.__wxa_test_api__.callPageMethod('diagnosticStack'));
    expect(stack).toContain('app:///app-service.js:');
    expect(stack).not.toContain('localhost');
    expect(stack).not.toContain('127.0.0.1');
    expect(stack).not.toContain('/__wxa__/');
  });

  it('首页渲染、Skyline 降级到 WebView，新版 SDK 批量缓存不报错', async () => {
    const frame = await runner.open('/');
    await expectText(frame, '#batch', '[0,"",false]');
    expect(await runner.page.evaluate(() => window.__wxa_test_api__.errors())).toEqual([]);
  });

  it('未接入 code 来源时 login/checkSession 明确失败，setup/mock 可接入自定义登录', async () => {
    await runner.open('/');
    const result = await runner.page.evaluate(async () => {
      const api = window.__wxa_test_api__;
      const call = (name: string) => api.callPageMethod('auth', name) as Promise<{ errMsg: string; code?: string }>;
      const login = await call('login');
      const session = await call('checkSession');
      api.mock('login', { code: 'custom-provider-code' });
      const supplied = await call('login');
      api.unmock('login');
      api.mock('checkSession', {});
      const restoredSession = await call('checkSession');
      api.unmock('checkSession');
      return { login, session, supplied, restoredSession };
    });
    expect(result.login.errMsg).toContain('login:fail 未配置真实 code 来源');
    expect(result.login.code).toBeUndefined();
    expect(result.session.errMsg).toContain('checkSession:fail');
    expect(result.supplied).toMatchObject({ code: 'custom-provider-code' });
    expect(result.restoredSession).toMatchObject({ errMsg: 'checkSession:ok' });
  });

  it('手机包未保留 workers 配置时仍加载编译后的 Worker，模块依赖和通信可用', async () => {
    const frame = await runner.open('/');
    await frame.click('#worker');
    await expectText(frame, '#reply', '{"value":42}');
    expect(await runner.page.evaluate(() => window.__wxa_test_api__.errors())).toEqual([]);
  });

  it('未先调用 require.async 时也能从主包导航到分包页面', async () => {
    await runner.open('/');
    expect(await runner.page.evaluate(url => window.__wxa_test_api__.navigateTo(url), '/' + DETAIL)).toMatchObject({
      errMsg: 'navigateTo:ok'
    });
    const current = (await runner.page.evaluate(() => window.__wxa_test_api__.currentPage()))!;
    await expectText(runner.page.frame({ name: current.frameName })!, '#detail', 'compiled view repair');
    expect(await runner.page.evaluate(() => window.__wxa_test_api__.pageData())).toMatchObject({ value: 42 });
    expect(await runner.page.frame({ name: current.frameName })!.evaluate(() => (window as any).compiledFrameLoads)).toBe(1);
    expect(await runner.page.evaluate(() => window.__wxa_test_api__.errors())).toEqual([]);
  });

  it('同步 require 自动加载另一个分包，后续重复导航不重复执行依赖', async () => {
    await runner.open('/');
    await runner.page.evaluate(url => window.__wxa_test_api__.navigateTo(url), '/' + DETAIL);
    await runner.page.evaluate(() => window.__wxa_test_api__.navigateBack());
    await runner.page.evaluate(url => window.__wxa_test_api__.navigateTo(url), '/' + DETAIL);
    expect(
      await runner.page.evaluate(() => {
        const win = (window as any).__wxaHost.serviceWindow();
        return { value: win.compiledShared, runs: win.compiledSharedRuns, loaded: [...win.__wxaCompiledLoaded] };
      })
    ).toMatchObject({ value: 42, runs: 1, loaded: expect.arrayContaining(['part/app-service.js', 'shared/app-service.js']) });
    expect(await runner.page.evaluate(() => window.__wxa_test_api__.errors())).toEqual([]);
  });

  it('分包内先执行后定义的依赖可冷加载，真实 SDK 缓存不重复执行工厂', async () => {
    await runner.open('/');
    await runner.page.evaluate(url => window.__wxa_test_api__.navigateTo(url), '/' + DETAIL);
    expect(await runner.page.evaluate(() => window.__wxa_test_api__.pageData())).toMatchObject({ forward: 84, alias: 42 });
    await runner.page.evaluate(() => window.__wxa_test_api__.navigateBack());
    await runner.page.evaluate(url => window.__wxa_test_api__.navigateTo(url), '/' + DETAIL);
    expect(await runner.page.evaluate(() => (window as any).__wxaHost.serviceWindow().forwardRuns)).toBe(1);
    expect(await runner.page.evaluate(() => (window as any).__wxaHost.serviceWindow().fixtureBootstrapRuns)).toBe(1);
    expect(await runner.page.evaluate(() => window.__wxa_test_api__.errors())).toEqual([]);
  });

  it('异步 require 也能解析尚未加载的包，保留原生 Promise 和模块缓存', async () => {
    await runner.open('/');
    expect(await runner.page.evaluate(() => window.__wxa_test_api__.callPageMethod('asyncShared'))).toBe(42);
    expect(await runner.page.evaluate(() => (window as any).__wxaHost.serviceWindow().compiledSharedRuns)).toBe(1);
    expect(await runner.page.evaluate(() => window.__wxa_test_api__.errors())).toEqual([]);
  });

  it('webpack 延迟入口在另一个分包到达时仍注册到自己的页面，并保留调用页面上下文', async () => {
    await runner.open('/');
    expect(
      await runner.page.evaluate(() => (window as any).__wxaHost.serviceWindow().__virtualDOM__.componentExists('queued/page'))
    ).toBeFalsy();
    await runner.page.evaluate(url => window.__wxa_test_api__.navigateTo(url), '/' + DETAIL);
    expect(await runner.page.evaluate(() => window.__wxa_test_api__.pageData())).toMatchObject({ value: 42 });
    expect(
      await runner.page.evaluate(() => (window as any).__wxaHost.serviceWindow().__virtualDOM__.componentExists('queued/page'))
    ).toBeTruthy();
    await runner.page.evaluate(() => window.__wxa_test_api__.navigateTo('/queued/page'));
    const current = (await runner.page.evaluate(() => window.__wxa_test_api__.currentPage()))!;
    await expectText(runner.page.frame({ name: current.frameName })!, '#queued', '7');
    expect(await runner.page.evaluate(() => window.__wxa_test_api__.errors())).toEqual([]);
  });

  it.each(['redirectTo', 'reLaunch'] as const)('%s 也自动注册尚未加载的分包', async method => {
    await runner.open('/');
    expect(
      await runner.page.evaluate(([method, url]) => window.__wxa_test_api__[method](url), [method, '/' + DETAIL] as const)
    ).toMatchObject({ errMsg: method + ':ok' });
    const current = (await runner.page.evaluate(() => window.__wxa_test_api__.currentPage()))!;
    await expectText(runner.page.frame({ name: current.frameName })!, '#detail', 'compiled view repair');
  });

  it('分包别名转换成 root 后真正注入，不只接受名称并返回成功', async () => {
    await runner.open('/');
    const result = await runner.page.evaluate(() => {
      const host = (window as any).__wxaHost;
      return host.api.invoke(
        'injectSubPackages',
        { subPackages: ['detail-package'] },
        { api: 'injectSubPackages', from: 'service', webviewId: 0 }
      );
    });
    expect(result).toMatchObject({ errMsg: 'injectSubPackages:ok' });
    await runner.page.evaluate(url => window.__wxa_test_api__.navigateTo(url), '/' + DETAIL);
    const current = (await runner.page.evaluate(() => window.__wxa_test_api__.currentPage()))!;
    await expectText(runner.page.frame({ name: current.frameName })!, '#detail', 'compiled view repair');
  });

  it('分包执行抛错明确失败且不标记已加载；依赖修复后可重试，成功后只执行一次', async () => {
    await runner.open('/');
    const result = await runner.page.evaluate(() => {
      const host = (window as any).__wxaHost;
      const win = host.serviceWindow();
      const inject = () =>
        host.api.invoke('injectSubPackages', { subPackages: ['broken'] }, { api: 'injectSubPackages', from: 'service', webviewId: 0 });
      const failed = inject();
      const markedAfterFailure = win.__wxaCompiledLoaded.has('broken/app-service.js');
      win.compiledCanRecover = true;
      const recovered = inject();
      const repeated = inject();
      return {
        failed,
        markedAfterFailure,
        recovered,
        repeated,
        attempts: win.compiledAttempts,
        markedAfterRecovery: win.__wxaCompiledLoaded.has('broken/app-service.js')
      };
    });
    expect(result.failed.errMsg).toContain('injectSubPackages:fail');
    expect(result.failed.errMsg).toContain('compiled package execution failed');
    expect(result).toMatchObject({
      markedAfterFailure: false,
      recovered: { errMsg: 'injectSubPackages:ok' },
      repeated: { errMsg: 'injectSubPackages:ok' },
      attempts: 2,
      markedAfterRecovery: true
    });
  });

  it('require.async 真正注入分包，分包页面可导航', async () => {
    const frame = await runner.open('/');
    await frame.click('#load');
    await expectText(frame, '#value', 'loaded from compiled subpackage');
    expect(await runner.page.evaluate(url => window.__wxa_test_api__.navigateTo(url), '/' + DETAIL)).toMatchObject({
      errMsg: 'navigateTo:ok'
    });
    const current = (await runner.page.evaluate(() => window.__wxa_test_api__.currentPage()))!;
    await expectText(runner.page.frame({ name: current.frameName })!, '#detail', 'compiled view repair');
    expect(await runner.page.evaluate(() => window.__wxa_test_api__.errors())).toEqual([]);
  });

  it('直接打开分包页面，同时加载对应逻辑与模板', async () => {
    await runner.page.evaluate(() => localStorage.clear());
    const frame = await runner.open('/?path=' + encodeURIComponent(DETAIL));
    await expectText(frame, '#detail', 'compiled view repair');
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
  it('插件 requireMiniProgram 自动加载宿主分包并保留 SDK 缓存', async () => {
    await runner.open('/');
    expect(await runner.page.evaluate(() => window.__wxa_test_api__.errors())).toEqual([]);
    expect(await runner.page.evaluate(() => (window as any).__wxaHost.serviceWindow().fixturePluginHostRuns)).toBe(1);
    await runner.page.evaluate(() => window.__wxa_test_api__.navigateTo('/__plugin__/wx0000000000000002/pages/hello'));
    const current = (await runner.page.evaluate(() => window.__wxa_test_api__.currentPage()))!;
    await expectText(runner.page.frame({ name: current.frameName })!, '#host-value', '126');
    await runner.page.evaluate(() => window.__wxa_test_api__.navigateBack());
    await runner.page.evaluate(() => window.__wxa_test_api__.navigateTo('/__plugin__/wx0000000000000002/pages/hello'));
    expect(await runner.page.evaluate(() => window.__wxa_test_api__.errors())).toEqual([]);
    expect(await runner.page.evaluate(() => (window as any).__wxaHost.serviceWindow().fixturePluginHostRuns)).toBe(1);
  });
});
