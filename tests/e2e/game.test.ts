import fs from 'fs';
import http from 'http';
import { brotliCompressSync } from 'zlib';
import { chromium, type Browser, type Page } from 'playwright';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { CatalogServer } from '../../packages/core/src/server/CatalogServer';
import { createProject } from '../helpers';
import { chromeLaunchOptions, e2eReady } from './runner';

describe.skipIf(!e2eReady)('小游戏：官方 WAGame、真实 Canvas、分包和 code API', () => {
  let root: string, base: string, server: CatalogServer, browser: Browser, page: Page, codeServer: http.Server;
  const logins: any[] = [];
  beforeAll(async () => {
    root = createProject({
      'wxa.game.json': {
        format: 1,
        kind: 'minigame',
        appid: 'wx0000000000000003',
        version: '1',
        entry: 'game.js',
        config: {
          deviceOrientation: 'portrait',
          subPackages: [
            { name: 'part', root: 'part/' },
            { name: 'single', root: 'single.js' },
            { name: 'broken', root: 'broken/' }
          ]
        },
        subpackages: [
          { name: 'part', root: 'part/', entry: 'part/game.js', present: true },
          { name: 'single', root: 'single.js/', entry: 'single.js', present: true },
          { name: 'broken', root: 'broken/', entry: 'broken/game.js', present: true }
        ],
        plugins: [{ alias: 'fixture', provider: 'wx0000000000000004', cached: true }]
      },
      'game.js': `var sharedGameChunkValue=41;define('game.js',function(require,module,exports){globalThis.canvas=wx.createCanvas();const ctx=canvas.getContext('2d');ctx.fillStyle='rgb(255,0,0)';ctx.fillRect(0,0,20,20);globalThis.loadPart=()=>new Promise((resolve,reject)=>wx.loadSubpackage({name:'part',success(){resolve(require('part/value.js'))},fail:reject}));globalThis.loadSingle=()=>new Promise((resolve,reject)=>wx.loadSubpackage({name:'single',success(){resolve(globalThis.singleRuns)},fail:reject}));});require('game.js');`,
      'part/game.js': `globalThis.partRuns=(globalThis.partRuns||0)+1;define('part/value.js',function(require,module,exports){module.exports=sharedGameChunkValue+1});`,
      'single.js': 'globalThis.singleRuns=(globalThis.singleRuns||0)+1;',
      'broken/game.js': 'throw new Error("fixture broken game package");',
      'empty.wasm': Buffer.from('0061736d01000000', 'hex'),
      'empty.wasm.br': brotliCompressSync(Buffer.from('0061736d01000000', 'hex')),
      'value.txt': 'game asset',
      '__plugin__/wx0000000000000004/plugin.js': `define('__plugin__/wx0000000000000004',function(require,module,exports){module.exports={env:pluginEnv.customEnv,runCount:globalThis.pluginRuns=(globalThis.pluginRuns||0)+1,report(data){pluginEnv.reportKeyValue(data)}};});`
    });
    codeServer = http.createServer((req, res) => {
      if (req.method === 'GET') {
        res.setHeader('Content-Type', 'text/plain');
        const delay = Number(new URL(req.url!, 'http://localhost').searchParams.get('delay')) || 0;
        const timer = setTimeout(() => res.end('download fixture'), delay);
        res.on('close', () => clearTimeout(timer));
        return;
      }
      let body = '';
      req.on('data', chunk => (body += chunk));
      req.on('end', () => {
        logins.push(JSON.parse(body));
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ code: 'game-code-' + logins.length }));
      });
    });
    await new Promise<void>(resolve => codeServer.listen(0, '127.0.0.1', resolve));
    server = new CatalogServer({
      catalog: {
        format: 1,
        apps: [{ appid: 'wx0000000000000003', name: '画布游戏', kind: 'minigame', state: 'ready', projectPath: root }]
      },
      port: 0,
      baseLibVersion: '3.18.2',
      networkTransport: 'http-only',
      codeApi: { url: `http://127.0.0.1:${(codeServer.address() as any).port}/code` }
    });
    base = await server.start();
    browser = await chromium.launch(chromeLaunchOptions);
    page = await browser.newPage();
    await page.addInitScript(() => localStorage.setItem('wxa:code-api:wxid', 'fixture-game-wxid'));
    await page.goto(base + '/__apps__/wx0000000000000003/');
    await page.waitForFunction(() => !!(window as any).__wxa_game__ && (window as any).__wxa_game__.phase !== 'loading');
  });
  afterAll(async () => {
    await browser?.close();
    await server?.close();
    codeServer?.closeAllConnections();
    await new Promise<void>(r => codeServer?.close(() => r()));
    if (root) fs.rmSync(root, { recursive: true, force: true });
  });
  it('小游戏默认请求可等待超过 15 秒，并继续遵守业务显式的短超时', async () => {
    const url = `http://127.0.0.1:${(codeServer.address() as any).port}/slow?delay=19000`;
    const result = await page.evaluate(
      url =>
        new Promise(resolve => {
          wx.request({
            url,
            success: (res: any) => resolve({ status: res.statusCode, data: res.data }),
            fail: (error: any) => resolve({ error: error.errMsg })
          });
        }),
      url
    );
    expect(result).toEqual({ status: 200, data: 'download fixture' });
    const short = await page.evaluate(
      url =>
        new Promise(resolve => {
          wx.request({ url, timeout: 100, success: () => resolve('unexpected success'), fail: (error: any) => resolve(error.errMsg) });
        }),
      url
    );
    expect(short).toContain('timeout');
  }, 30000);
  it('游戏同步代码阻塞后，排队的请求仍有完整执行超时预算', async () => {
    const url = `http://127.0.0.1:${(codeServer.address() as any).port}/fast`;
    const result = await page.evaluate(url => {
      const result = new Promise(resolve =>
        wx.request({ url, timeout: 250, success: (res: any) => resolve(res.statusCode), fail: (error: any) => resolve(error.errMsg) })
      );
      const until = performance.now() + 500;
      while (performance.now() < until) {
        /* Synchronous Cocos initialization. */
      }
      return result;
    }, url);
    expect(result).toBe(200);
  });
  it('小游戏分别读取请求和下载的配置超时', async () => {
    const url = `http://127.0.0.1:${(codeServer.address() as any).port}/slow?delay=500`;
    await page.evaluate(() => {
      (window as any).__wxConfig.networkTimeout = { request: 1000, downloadFile: 100 };
    });
    try {
      const request = await page.evaluate(
        url =>
          new Promise(resolve =>
            wx.request({ url, success: (res: any) => resolve(res.statusCode), fail: (error: any) => resolve(error.errMsg) })
          ),
        url
      );
      expect(request).toBe(200);
      const download = await page.evaluate(
        url =>
          new Promise(resolve =>
            wx.downloadFile({ url, success: () => resolve('unexpected success'), fail: (error: any) => resolve(error.errMsg) })
          ),
        url
      );
      expect(download).toContain('timeout');
    } finally {
      await page.evaluate(() => {
        (window as any).__wxConfig.networkTimeout = { request: 60000, downloadFile: 60000 };
      });
    }
  });
  it('导入的小游戏以 release 环境运行，未声明的展示版本保持未知', async () => {
    expect(await page.evaluate(() => (window as any).wx.getAccountInfoSync())).toMatchObject({
      miniProgram: { envVersion: 'release', version: '' }
    });
  });
  it('官方 SDK 启动并画出红色像素，不用 App/Page 伪装', async () => {
    expect(
      await page.evaluate(() => ({
        state: (window as any).__wxa_game__,
        pixel: Array.from((window as any).canvas.getContext('2d').getImageData(1, 1, 1, 1).data),
        sdk: (window as any).wx.version.version
      }))
    ).toMatchObject({ state: { entryExecuted: true, draws: 1, errors: [] }, pixel: [255, 0, 0, 255], sdk: '3.18.2' });
  });
  it('微信原生半屏能力不可用时，游戏的存在性检查跳过预加载，画布继续运行', async () => {
    expect(
      await page.evaluate(async () => {
        const wx = (window as any).wx;
        let preload = 'skipped-unavailable';
        // Same guard used by the imported game's WeCare/game-circle preload.
        if (wx.createPageManager) {
          try {
            await wx.createPageManager().load({ openlink: 'fixture-native-page' });
            preload = 'loaded';
          } catch (error) {
            preload = (error as any).errMsg || String(error);
          }
        }
        const canvas = wx.createCanvas();
        canvas.getContext('2d').fillRect(0, 0, 1, 1);
        return {
          preload,
          available: wx.canIUse?.('createPageManager') ?? false,
          nestedAvailable: wx.canIUse?.('createPageManager.return.load') ?? false,
          storageAvailable: typeof wx.getStorageSync === 'function',
          errors: (window as any).__wxa_game__.errors,
          pixel: [...canvas.getContext('2d').getImageData(0, 0, 1, 1).data]
        };
      })
    ).toEqual({
      preload: 'skipped-unavailable',
      available: false,
      nestedAvailable: false,
      storageAvailable: true,
      errors: [],
      pixel: [0, 0, 0, 255]
    });
  });
  it('console.error 诊断保留显示，未抛异常时不误标游戏入口失败', async () => {
    await page.evaluate(() => console.error('fixture telemetry configuration diagnostic'));
    expect(await page.evaluate(() => (window as any).__wxa_game__)).toMatchObject({
      phase: 'entry-executed',
      errors: [],
      diagnostics: ['fixture telemetry configuration diagnostic']
    });
    expect(await page.locator('aside').innerText()).toContain('小游戏运行日志');
    expect(await page.locator('aside').innerText()).toContain('fixture telemetry configuration diagnostic');
  });
  it('浏览器指针映射到游戏逻辑尺寸，保留画布留白后的坐标', async () => {
    await page.evaluate(() =>
      (() => {
        // Cocos replaces the canvas prototype and removes browser-only methods.
        (window as any).canvas.setPointerCapture = undefined;
        (window as any).wx.onTouchStart((event: any) => {
          (window as any).lastTouch = event.changedTouches[0];
        });
      })()
    );
    await page.mouse.click(640, 360);
    const touch = await page.evaluate(() => (window as any).lastTouch);
    expect(touch.clientX).toBeCloseTo(187.5, 0);
    expect(touch.clientY).toBeCloseTo(406, 0);
  });
  it('插件收到调用方的 customEnv，隔离环境并保留 SDK 缓存', async () => {
    expect(
      await page.evaluate(() => {
        const plugin = (window as any).requirePlugin('fixture', { customEnv: { value: 42 } });
        const again = (window as any).requirePlugin('fixture');
        return { value: plugin.env.value, runs: plugin.runCount, same: plugin === again, leaked: 'pluginEnv' in window };
      })
    ).toEqual({ value: 42, runs: 1, same: true, leaked: false });
  });
  it('插件遥测回调接收真实参数、标记本地接收且限制历史条数', async () => {
    expect(
      await page.evaluate(() => {
        const plugin = (window as any).requirePlugin('fixture');
        for (let n = 0; n < 105; n++) plugin.report({ key: 20267, value: 'fixture-' + n, immediately: true });
        const records = (window as any).__wxa_game__.pluginReports;
        return { count: records.length, first: records[0].value, last: records.at(-1) };
      })
    ).toEqual({
      count: 100,
      first: 'fixture-5',
      last: {
        provider: 'wx0000000000000004',
        key: '20267',
        value: 'fixture-104',
        immediately: true,
        destination: 'runner-local',
        timestamp: expect.any(Number)
      }
    });
  });
  it('下载的同源临时图片可被真实 Image 解码', async () => {
    expect(
      await page.evaluate(async () => {
        const wx = (window as any).wx;
        const bytes = Uint8Array.from(atob((window as any).canvas.toDataURL().split(',')[1]), c => c.charCodeAt(0));
        const file = wx.env.USER_DATA_PATH + '/canvas.png';
        wx.getFileSystemManager().writeFileSync(file, bytes.buffer);
        const image = wx.createImage();
        return new Promise(resolve => {
          image.onload = () => resolve(image.width > 0);
          image.onerror = () => resolve(false);
          image.src = file;
        });
      })
    ).toBe(true);
  });
  it('冷加载、重复加载和单文件分包由 SDK 执行一次', async () => {
    expect(await page.evaluate(() => (window as any).loadPart())).toBe(42);
    expect(await page.evaluate(() => (window as any).loadPart())).toBe(42);
    expect(await page.evaluate(() => (window as any).partRuns)).toBe(1);
    expect(await page.evaluate(() => (window as any).loadSingle())).toBe(1);
  });
  it('无效包和执行异常明确失败，失败入口不加入已加载集合', async () => {
    const result = await page.evaluate(async () => {
      const out = [];
      for (const name of ['absent', 'broken'])
        out.push(
          await new Promise(resolve =>
            (window as any).wx.loadSubpackage({ name, success: () => resolve('unexpected success'), fail: resolve })
          )
        );
      return out;
    });
    expect(result.every((r: any) => r.errMsg?.includes(':fail'))).toBe(true);
    expect(await page.evaluate(() => (window as any).__wxa_game__.loaded)).not.toContain('broken/game.js');
    expect(await page.locator('aside').innerText()).toContain('fixture broken game package');
    const stacks = await page.evaluate(() => (window as any).__wxa_game__.errorDetails);
    expect(stacks.some((stack: string) => stack.includes('app:///broken/game.js:'))).toBe(true);
    expect(JSON.stringify(stacks)).not.toMatch(/localhost|127\.0\.0\.1|\/__apps__\//);
  });
  it('本地 WASM 和 Brotli WASM 使用真实浏览器编译器', async () => {
    expect(
      await page.evaluate(async () => {
        const w = (window as any).WXWebAssembly;
        return (
          await Promise.all(
            ['empty.wasm', 'empty.wasm.br'].map(async path => (await w.instantiate(path, {})).module instanceof WebAssembly.Module)
          )
        ).every(Boolean);
      })
    ).toBe(true);
  });
  it('下载文件得到可读写的真实临时地址，失败不伪装成功', async () => {
    const url = `http://127.0.0.1:${(codeServer.address() as any).port}/asset`;
    const result = await page.evaluate(async url => {
      const wx = (window as any).wx;
      const result: any = await new Promise(resolve => wx.downloadFile({ url, success: resolve, fail: resolve }));
      const fs = wx.getFileSystemManager();
      const downloaded = fs.readFileSync(result.tempFilePath, 'utf8');
      const target = wx.env.USER_DATA_PATH + '/copied.txt';
      fs.copyFileSync(result.tempFilePath, target);
      return { downloaded, copied: fs.readFileSync(target, 'utf8') };
    }, url);
    expect(result).toEqual({ downloaded: 'download fixture', copied: 'download fixture' });
  });
  it('引擎接管 DOM 后网络流量仍记录真实请求和响应', async () => {
    const url = `http://127.0.0.1:${(codeServer.address() as any).port}/asset`;
    expect(
      await page.evaluate(
        url => new Promise(resolve => (window as any).wx.request({ url, success: (r: any) => resolve(r.statusCode), fail: resolve })),
        url
      )
    ).toBe(200);
    await page.locator('.wxa-traffic-toggle').click();
    await page.locator('.wxa-traffic-row').last().click();
    expect(await page.locator('.wxa-traffic pre').innerText()).toContain('download fixture');
    await page.locator('.wxa-traffic-toggle').click();
  });
  it('文件持久读写、包内资源读取；登录经统一 code API 绑定当前 appid', async () => {
    const out = await page.evaluate(async () => {
      (window as any).XMLHttpRequest = function () {
        throw new Error('game adapter XHR must not handle filesystem RPC');
      };
      const wx = (window as any).wx;
      const fm = wx.getFileSystemManager();
      const file = wx.env.USER_DATA_PATH + '/value.txt';
      fm.writeFileSync(file, 'written', 'utf8');
      const stored = fm.readFileSync(file, 'utf8');
      const asset = fm.readFileSync('value.txt', 'utf8');
      if (!(fm.readFileSync(file, '') instanceof ArrayBuffer)) throw new Error('empty encoding must return bytes');
      const code = await new Promise(resolve => wx.login({ success: resolve, fail: resolve }));
      return { stored, asset, code };
    });
    expect(out).toMatchObject({ stored: 'written', asset: 'game asset', code: { code: 'game-code-1', errMsg: 'login:ok' } });
    expect(logins).toEqual([{ wxid: 'fixture-game-wxid', appid: 'wx0000000000000003' }]);
  });
  it('取码失败时官方基础库调用 fail 和 complete，而不是静默留在登录封面', async () => {
    await page.route('**/__wxa__/api/code-login', route =>
      route.fulfill({
        status: 503,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'code API 没有在线且支持取码的设备，请先恢复取码设备' })
      })
    );
    try {
      const result = await page.evaluate(
        () =>
          new Promise(resolve => {
            const calls: string[] = [];
            wx.login({
              success: () => calls.push('success'),
              fail: (error: any) => calls.push('fail:' + error.errMsg),
              complete: (error: any) => {
                calls.push('complete:' + error.errMsg);
                resolve(calls);
              }
            });
          })
      );
      expect(result).toEqual([
        'fail:login:fail code API 没有在线且支持取码的设备，请先恢复取码设备',
        'complete:login:fail code API 没有在线且支持取码的设备，请先恢复取码设备'
      ]);
      expect(await page.locator('aside').innerText()).toContain('小游戏登录受阻');
      expect(await page.locator('aside').innerText()).toContain('没有在线且支持取码的设备');
      expect(await page.getByRole('button', { name: '重新加载预览', exact: true }).isVisible()).toBe(true);
      expect(await page.evaluate(() => (window as any).__wxa_game__.login.status)).toBe('failed');
    } finally {
      await page.unroute('**/__wxa__/api/code-login');
    }
  });
  it('取码恢复后登录成功清除阻塞提示，不保留登录 code 到诊断状态', async () => {
    const result = await page.evaluate(() => new Promise(resolve => wx.login({ success: resolve, fail: resolve })));
    expect(result).toMatchObject({ errMsg: 'login:ok' });
    expect(await page.locator('aside').innerText()).not.toContain('小游戏登录受阻');
    expect(await page.getByRole('button', { name: '重新加载预览', exact: true }).count()).toBe(0);
    expect(await page.evaluate(() => (window as any).__wxa_game__.login)).toEqual({ status: 'succeeded', message: '' });
  });
  it('登录阻塞时可手动重新加载预览，保留已保存的应用存储', async () => {
    await page.route('**/__wxa__/api/code-login', route =>
      route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ error: 'fixture code provider offline' }) })
    );
    try {
      await page.evaluate(async () => {
        wx.setStorageSync('reload-preserves-data', 'saved before reload');
        await new Promise(resolve => wx.login({ success: resolve, fail: resolve }));
      });
      await page.getByRole('button', { name: '重新加载预览', exact: true }).click();
      await page.waitForFunction(() => (window as any).__wxa_game__?.entryExecuted);
      expect(await page.evaluate(() => wx.getStorageSync('reload-preserves-data'))).toBe('saved before reload');
      expect(await page.evaluate(() => (window as any).__wxa_game__.login.status)).toBe('idle');
    } finally {
      await page.unroute('**/__wxa__/api/code-login');
    }
  });
});
