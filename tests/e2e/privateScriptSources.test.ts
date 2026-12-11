import http from 'node:http';
import { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { e2eReady, Runner, startRunner } from './runner';

describe.skipIf(!e2eReady)('outgoing diagnostic stacks do not disclose preview addresses', () => {
  let runner: Runner;
  let collector: http.Server;
  let target: string;
  const logs: any[] = [];
  beforeAll(async () => {
    collector = http.createServer((req, res) => {
      let body = '';
      req.on('data', chunk => (body += chunk));
      req.on('end', () => {
        logs.push(JSON.parse(body));
        res.end('OK');
      });
    });
    await new Promise<void>(resolve => collector.listen(0, '127.0.0.1', resolve));
    target = `http://127.0.0.1:${(collector.address() as AddressInfo).port}/log`;
    runner = await startRunner(
      {
        'app.json': { pages: ['pages/index/index'] },
        'wxa.setup.js': `export default {run(){globalThis.setupDiagnostic=()=>{try{throw new Error('setup callback failure')}catch(error){return error.stack}}}};`,
        'pages/index/index.wxml': '<view>diagnostics</view>',
        'pages/index/index.js': `Page({
        report(url) {
          let error;
          try { const login = undefined; login.openId; } catch (caught) { error = caught; }
          const data = { container:'miniProgram', mpLibVer:'3.18.2',
            logs:[{type:'jsError',name:error.message,content:error.stack}],
            businessUrl:'https://business.example/orders',unionId:'' };
          this.localDiagnostic = data;
          return new Promise(resolve => wx.request({url,method:'POST',data,complete:resolve}));
        }, lastDiagnostic(){return this.localDiagnostic},
        sendBusiness(url){return new Promise(resolve=>wx.request({url,method:'POST',data:{businessUrl:'https://business.example/orders',unionId:'',mpLibVer:'3.18.2'},complete:resolve}))}
      });`
      },
      {
        baseLibVersion: '3.18.2',
        extensions: {
          webviewScripts: [
            {
              content:
                'window.inlineDiagnostic=function(){try{throw new Error("inline callback failure")}catch(error){return error.stack}};'
            }
          ]
        }
      }
    );
  });
  afterAll(async () => {
    await runner?.close();
    await new Promise<void>(resolve => collector?.close(() => resolve()));
  });

  it('keeps private SDK stacks local and sends ordinary business data unchanged to a real receiver', async () => {
    await runner.open('/');
    const result = await runner.page.evaluate(url => window.__wxa_test_api__.callPageMethod('report', url), target);
    expect(result).toMatchObject({ errMsg: expect.stringContaining('withheld by privacy policy') });
    expect(logs).toHaveLength(0);
    const local = await runner.page.evaluate(() => window.__wxa_test_api__.callPageMethod('lastDiagnostic'));
    expect(local.logs[0].name).toContain("reading 'openId'");
    expect(local.logs[0].content).toMatch(/app:\/\/\/pages\/index\/index.js:\d+:\d+/);
    await runner.page.evaluate(url => window.__wxa_test_api__.callPageMethod('sendBusiness', url), target);
    expect(logs).toHaveLength(1);
    const text = JSON.stringify(logs[0]);
    expect(text).not.toContain('localhost');
    expect(text).not.toContain('127.0.0.1');
    expect(text).not.toContain(new URL(runner.base).port);
    expect(logs[0].businessUrl).toBe('https://business.example/orders');
    expect(logs[0].unionId).toBe('');
    expect(logs[0].mpLibVer).toBe('3.18.2');
  });

  it('external async scripts, SDK and bridge responses have virtual labels; cache and source maps still work', async () => {
    for (const [path, label] of [
      ['/__wxa__/service-bootstrap.js', 'app:///app-service.js'],
      ['/__baselib__/WAServiceMainContext.js', 'app-runtime:///baselib/WAServiceMainContext.js'],
      ['/__wxa__/runtime/frame.js', 'app-runtime:///runtime/frame.js']
    ]) {
      const response = await fetch(runner.base + path);
      expect(response.status).toBe(200);
      if (path.startsWith('/__baselib__/')) expect(response.headers.get('sourcemap')).toBe(runner.base + path + '.map');
      if (path.startsWith('/__wxa__/runtime/'))
        expect(await response.clone().text()).toContain('sourceMappingURL=' + runner.base + path + '.map');
      expect((await response.text()).trimEnd()).toMatch(new RegExp('sourceURL=' + label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$'));
      if (path !== '/__wxa__/service-bootstrap.js' && response.headers.get('etag')) {
        const cached = await fetch(runner.base + path, { headers: { 'if-none-match': response.headers.get('etag')! } });
        expect(cached.status).toBe(304);
      }
    }
    await runner.page.evaluate(async () => {
      const script = document.createElement('script');
      script.src = '/__wxa__/module/pages/index/index.js';
      (window as any).define = (_id: string, factory: Function) => {
        (window as any).Page = (page: any) => ((window as any).fixturePage = page);
        factory();
      };
      await new Promise<void>((resolve, reject) => {
        script.onload = () => resolve();
        script.onerror = reject;
        document.head.append(script);
      });
    });
    expect(await runner.page.evaluate(() => (window as any).fixturePage.report.toString())).toContain('openId');
    const asyncLog = await runner.page.evaluate(async () => {
      (window as any).wx = {
        request: ({ data, complete }: any) => {
          (window as any).capturedAsyncLog = data;
          complete({});
        }
      };
      await (window as any).fixturePage.report('/collector');
      return (window as any).capturedAsyncLog;
    });
    expect(asyncLog.logs[0].content).toContain('app:///pages/index/index.js:');
    expect(JSON.stringify(asyncLog)).not.toMatch(/localhost|127\.0\.0\.1/);
    const map = await fetch(runner.base + '/__baselib__/WAServiceMainContext.js.map');
    expect(map.status).toBe(200);
    expect((await map.json()).version).toBe(3);
  });
  it('inline webview callbacks retain the real error without the HTML preview address', async () => {
    const frame = await runner.open('/');
    const stack = await frame.evaluate(() => (window as any).inlineDiagnostic());
    expect(stack).toContain('inline callback failure');
    expect(stack).toMatch(/app-runtime:\/\/\/webview\/pages\/index\/index.html#inline-\d+/);
    expect(stack).not.toMatch(/localhost|127\.0\.0\.1|__devices__|session/);
  });
  it('setup module callbacks do not disclose their device HTTP source', async () => {
    const stack = await runner.page.evaluate(() => (window as any).setupDiagnostic());
    expect(stack).toContain('setup callback failure');
    expect(stack).toContain('app-runtime:///setup.js:');
    expect(stack).not.toMatch(/localhost|127\.0\.0\.1|__devices__|session/);
  });
});
