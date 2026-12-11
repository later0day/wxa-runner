/** Observe the real PDD package on an isolated copy of its existing device.
 * Evidence containing cookies, signing material or frame bodies stays in logs/.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { randomBytes, createHash } from 'node:crypto';
import { inflateRawSync } from 'node:zlib';
import { chromium } from 'playwright';
import { PlatformServer } from '../packages/core/dist/index.mjs';
import { withPlatformOperator } from './lib/platform-operator.mjs';

const output = path.resolve(process.env.WXA_PDD_HOME_OUTPUT || 'logs/pdd-homepage-2026-12-11');
const scenario = process.env.WXA_PDD_HOME_SCENARIO || 'real';
if (!['real', 'anonymous-success', 'anonymous-denied'].includes(scenario)) throw Error('Unknown scenario');
const seconds = Number(process.env.WXA_PDD_HOME_SECONDS || 30);
if (!Number.isFinite(seconds) || seconds < 5 || seconds > 120) throw Error('Observation must be 5–120 seconds');
fs.mkdirSync(output, { recursive: true, mode: 0o700 });
const result = { checkedAt: new Date().toISOString(), scenario, responses: [], sockets: [], errors: [], crashes: 0, samples: [] };
await withPlatformOperator(async ({ store }) => {
  const source = store.get('devices', '784ed26c-e1f6-4105-abb3-ef4c5fe54690');
  if (source?.appid !== 'wx32540bd863b27570') throw Error('Expected existing PDD device');
  const pkg = store.get('packages', source.packageId),
    proxy = store.get('proxies', source.proxyId);
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'wxa-pdd-home-'));
  let server, browser;
  const pending = new Set();
  try {
    const config = JSON.parse(fs.readFileSync('config/catalog-preview.json', 'utf8'));
    if (scenario !== 'real') {
      const setupFile = path.join(root, 'controlled-fixture.mjs');
      const goods = [1, 2].map(n => ({
        goods_id: 9000000 + n,
        goods_name: '本地回归测试商品' + n,
        group: { price: 1299 },
        market_price: 1999,
        sales: 10,
        thumb_url: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg"/>'
      }));
      const response =
        scenario === 'anonymous-success'
          ? { body: { success: true, has_more: false, data: goods } }
          : { status: 403, body: { error_code: 40001, judgement: 'SUSPECT', success: false } };
      fs.writeFileSync(
        setupFile,
        'export default ' +
          JSON.stringify({
            network: {
              routes: {
                'GET **/api/barrow/query**': response,
                'GET **/api/caterham/query/fenlei_gyl_group**': response,
                'GET **/api/flow/doom/ext/order/user/me**': { status: 424, body: { error_code: 40001 } }
              }
            }
          }) +
          ';'
      );
      config.setupByApp = { ...config.setupByApp, [source.appid]: setupFile };
    }
    server = new PlatformServer({
      ...config,
      catalog: { format: 1, apps: [{ ...pkg, state: 'ready' }] },
      dataDirectory: root,
      host: '127.0.0.1',
      port: 0,
      baseLibVersion: '3.18.2',
      logger: { log() {}, warn() {}, error() {} }
    });
    server.store.put('fingerprints', source.fingerprint);
    server.store.put('proxies', { ...proxy, secret: server.store.encrypt(store.decrypt(proxy.secret)) });
    const imported = server.store.list('packages').find(p => p.appid === source.appid && String(p.version) === String(pkg.version));
    const d = server.createDevice({
      name: 'Isolated PDD homepage check',
      packageId: imported.id,
      fingerprintId: source.fingerprint.id,
      proxyId: proxy.id,
      direct: false,
      wxid: source.wxid,
      networkTransport: scenario === 'real' ? source.networkTransport : 'http-only'
    });
    server.store.put('devices', { ...d, environment: source.environment });
    result.copiedSavedState = scenario === 'real' && process.env.WXA_PDD_HOME_FRESH !== '1';
    if (result.copiedSavedState) {
      for (const kind of ['storage', 'cookies']) {
        const row = store.get(kind, source.id);
        if (row) server.store.put(kind, { ...row, id: d.id });
      }
    }
    if (result.copiedSavedState) {
      const files = path.join(store.directory, 'devices', source.id);
      if (fs.existsSync(files)) fs.cpSync(files, path.join(root, 'devices', d.id), { recursive: true });
    }
    const token = randomBytes(32).toString('hex');
    server.store.put('sessions', { id: createHash('sha256').update(token).digest('hex'), expires: Date.now() + 300000 });
    const base = await server.start();
    browser = await chromium.launch({
      executablePath: process.env.WXA_CHROME || '/root/.cache/ms-playwright/chromium-1248/chrome-linux64/chrome',
      args: ['--no-sandbox']
    });
    const context = await browser.newContext({ viewport: { width: 1400, height: 1080 } });
    await context.addCookies([{ name: 'wxa_admin', value: token, url: base, httpOnly: true, sameSite: 'Strict' }]);
    const page = await context.newPage();
    page.on('crash', () => result.crashes++);
    page.on('pageerror', error => result.errors.push(error.stack || error.message));
    page.on('websocket', socket => {
      if (!socket.url().includes('/__platform__/socket/')) return;
      const row = { frames: [], errors: [] };
      result.sockets.push(row);
      for (const name of ['framesent', 'framereceived'])
        socket.on(name, e => {
          if (row.frames.length < 100)
            row.frames.push({
              direction: name,
              binary: typeof e.payload !== 'string',
              data: typeof e.payload === 'string' ? e.payload : e.payload.toString('base64')
            });
        });
      socket.on('socketerror', error => row.errors.push(String(error)));
    });
    page.on('response', response => {
      const url = response.url();
      if (!url.includes('/__wxa__/proxy/') && !url.includes('/__wxa__/api/code-login')) return;
      const task = (async () => {
        const row = {
          url,
          status: response.status(),
          method: response.request().method(),
          requestHeaders: response.request().headers(),
          request: response.request().postData(),
          headers: response.headers()
        };
        result.responses.push(row);
        try {
          row.body = (await response.text()).slice(0, 1500000);
        } catch {
          row.readFailed = true;
        }
      })()
        .catch(error => result.errors.push('response observation: ' + error.message))
        .finally(() => pending.delete(task));
      pending.add(task);
    });
    const mark = Date.now();
    const preview = await server.startDevice(d.id, 'isolated-pdd-home-audit');
    await page.goto(base + preview.url, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForFunction(() => !!window.__wxa_test_api__, undefined, { timeout: 60000 });
    for (let i = 0; i < Math.ceil(seconds / 5); i++) {
      await page.waitForTimeout(5000);
      const state = await page.evaluate(() => ({
        page: window.__wxa_test_api__.currentPage(),
        data: window.__wxa_test_api__.pageData(),
        errors: window.__wxa_test_api__.errors(),
        component: (() => {
          const win = window.__wxaHost.serviceWindow();
          const p = win.getCurrentPages().at(-1),
            c = p.selectComponent('#goods-list-0');
          return c
            ? {
                data: c.data,
                loadBars: c.selectAllComponents('load-more-bar').map(bar => bar.data),
                isLoadingGoods: c.isLoadingGoods,
                controllerKeys: Object.keys(c.controller || {}),
                controllerData: c.controller?.data
              }
            : null;
        })()
      }));
      result.samples.push({ elapsedMs: Date.now() - mark, ...state });
    }
    result.businessFrames = [];
    if (process.env.WXA_PDD_COMPARE_HTTP === '1') {
      result.httpComparison = [];
      const sent = result.sockets.flatMap(s => s.frames).filter(f => f.direction === 'framesent');
      const checked = new Set();
      let issuedAnonymousCookie;
      if (process.env.WXA_PDD_COMPARE_WS_COOKIES === '1') {
        for (const frame of result.sockets.flatMap(s => s.frames).filter(f => f.direction === 'framereceived' && f.binary)) {
          let bytes = Buffer.from(frame.data, 'base64');
          const gzip = bytes.indexOf(Buffer.from([0x1f, 0x8b, 0x08, 0x00]));
          if (gzip >= 0) {
            try {
              bytes = inflateRawSync(bytes.subarray(gzip + 10));
            } catch {
              continue;
            }
          }
          const cookie = /set-cookie:\s*(api_uid=[^;\r\n]+);[^\r\n]*domain=\.?pinduoduo\.com(?:;|\s)/i.exec(bytes.toString('utf8'));
          if (cookie) issuedAnonymousCookie = cookie[1];
        }
      }

      for (const frame of sent) {
        const bytes = frame.binary ? Buffer.from(frame.data, 'base64') : Buffer.from(frame.data);
        const text = bytes.toString('utf8');
        const line = /GET (\/api\/(?:barrow\/query|caterham\/query\/fenlei_gyl_group)[^\r\n]*) HTTP\/1\.1\r\n/.exec(text);
        if (!line) continue;
        const uri = line[1],
          pathname = uri.split('?')[0];
        if (checked.has(pathname)) continue;
        checked.add(pathname);
        const headers = Object.fromEntries(
          text
            .slice(line.index + line[0].length)
            .split('\r\n\r\n')[0]
            .split('\r\n')
            .filter(l => l.includes(':'))
            .map(l => {
              const i = l.indexOf(':');
              return [l.slice(0, i), l.slice(i + 1).trim()];
            })
        );
        const response = await server.runners
          .get(d.id)
          .send('https://api.pinduoduo.com' + uri, { headers, signal: AbortSignal.timeout(15000) });
        const body = await response.json();
        result.httpComparison.push({ pathname, status: response.status, body });
        if (issuedAnonymousCookie) {
          const comparison = await server.runners.get(d.id).send('https://api.pinduoduo.com' + uri, {
            headers: { ...headers, Cookie: issuedAnonymousCookie },
            signal: AbortSignal.timeout(15000)
          });
          result.httpComparison.push({
            pathname,
            cookieSource: 'upstream-issued anonymous api_uid from same preview Titan response',
            status: comparison.status,
            body: await comparison.json()
          });
        }
      }
    }
    for (const f of page.frames().filter(f => /webview/.test(f.url())))
      result.businessFrames.push({
        name: f.name(),
        text: await f.locator('body').innerText(),
        expressions: await f.evaluate(() => globalThis.__WXML_GLOBAL__?.ops_cached?.$gwx_30?.filter((_, i) => [65, 70, 76].includes(i))),
        html: (await f.locator('body').innerHTML()).slice(0, 500000)
      });
    if (scenario === 'anonymous-denied') {
      await page.evaluate(() => {
        const win = window.__wxaHost.serviceWindow(),
          proto = Object.getPrototypeOf(win.getCurrentPages().at(-1).selectComponent('#goods-list-0').controller);
        const original = proto.genFetch;
        win.__pddGoodsFetchCount = 0;
        proto.genFetch = function (...args) {
          win.__pddGoodsFetchCount++;
          return original.apply(this, args);
        };
      });
      await page.waitForTimeout(1500);
      const automatic = await page.evaluate(() => window.__wxaHost.serviceWindow().__pddGoodsFetchCount);
      const frame = page.frames().find(f => /webview/.test(f.url()));
      await frame.getByText('刷新', { exact: true }).click();
      try {
        await page.waitForFunction(
          () => {
            const win = window.__wxaHost.serviceWindow(),
              c = win.getCurrentPages().at(-1).selectComponent('#goods-list-0');
            return win.__pddGoodsFetchCount >= 2 && c && !c.isLoadingGoods && c.data.isError;
          },
          undefined,
          { timeout: 30000 }
        );
      } catch {
        result.retryTimedOut = true;
        result.retryState = await page.evaluate(() => {
          const win = window.__wxaHost.serviceWindow(),
            c = win.getCurrentPages().at(-1).selectComponent('#goods-list-0');
          return { loading: c.isLoadingGoods, data: c.data, errors: window.__wxa_test_api__.errors() };
        });
      }
      const retried = await page.evaluate(() => window.__wxaHost.serviceWindow().__pddGoodsFetchCount);
      await page.waitForTimeout(1500);
      const settled = await page.evaluate(() => window.__wxaHost.serviceWindow().__pddGoodsFetchCount);
      result.retry = { automaticRequests: automatic, manualRequests: retried - automatic, stableAfterRetry: settled === retried };
    }
    await page.screenshot({ path: path.join(output, 'homepage.png') });
    await Promise.all(pending);
    result.traffic = server.store.list('traffic').filter(r => r.deviceId === d.id);
    result.anonymousFailureProbe = await page.evaluate(() => {
      const win = window.__wxaHost.serviceWindow(),
        proto = win.require('43.js').default.prototype;
      const calls = [];
      proto.executeFailStrategy.call(
        { auth: false, config: { header: {} }, canRetry: () => false, finished: (...args) => calls.push(args) },
        { error_code: 40001 }
      );
      return { calls, patched: proto.executeFailStrategy.toString().includes('!this.auth') };
    });
    result.recordedRequests = await page.evaluate(() => window.__wxa_test_api__.requests());
    result.originalSHA256 = createHash('sha256')
      .update(fs.readFileSync(path.join(pkg.projectPath, 'app-service.js')))
      .digest('hex');
    const component = result.samples.at(-1)?.component;
    result.assertions = {
      loadingSettled: component?.isLoadingGoods === false,
      errorState: component?.data?.isError === true,
      goodsCount: component?.data?.goodsList?.length || 0,
      placeholderNodes: result.businessFrames.reduce((n, f) => n + (f.html.match(/<wx-skeleton\b/g) || []).length, 0),
      controlledProductVisible: result.businessFrames.some(f => f.text.includes('本地回归测试商品1')),
      failureVisible: result.businessFrames.some(f => f.text.includes('内容加载失败，请稍后重试') && f.text.includes('刷新')),
      userInfo424ObservedOverHTTP: result.responses.some(r => r.status === 424 && r.url.includes('/user/me')),
      userInfo424Controlled: scenario !== 'real' && result.recordedRequests.some(r => r.url.includes('/user/me') && r.routedBy),
      anonymousHttpGoodsRequest: result.recordedRequests.some(
        r =>
          r.url.includes('/api/barrow/query') &&
          !Object.entries(r.header || {}).some(([name, value]) => name.toLowerCase() === 'accesstoken' && value)
      ),
      noCrash: result.crashes === 0
    };
    fs.writeFileSync(path.join(output, 'private-evidence.json'), JSON.stringify(result, null, 2) + '\n', { mode: 0o600 });
    const failures = result.responses
      .filter(r => r.status >= 400)
      .map(r => ({
        status: r.status,
        path: new URL(r.url).pathname.replace(/^.*\/proxy\//, ''),
        errorCode: (() => {
          try {
            return JSON.parse(r.body).error_code;
          } catch {
            return undefined;
          }
        })()
      }));
    console.log(
      JSON.stringify({
        scenario,
        assertions: result.assertions,
        retry: result.retry,
        retryTimedOut: result.retryTimedOut,
        retryState: result.retryState,
        responses: result.responses.length,
        failures,
        sockets: result.sockets.map(s => ({ frames: s.frames.length, errors: s.errors })),
        crashes: result.crashes,
        httpComparison: result.httpComparison?.map(r => ({
          path: r.pathname,
          cookieSource: r.cookieSource,
          status: r.status,
          errorCode: r.body?.error_code,
          judgement: r.body?.judgement
        })),
        pageDataKeys: Object.keys(result.samples.at(-1)?.data || {}),
        frameText: result.businessFrames.map(f => f.text.slice(0, 600))
      })
    );
    if (
      scenario !== 'real' &&
      (!result.assertions.loadingSettled ||
        !result.assertions.noCrash ||
        result.assertions.placeholderNodes ||
        (scenario === 'anonymous-success'
          ? !result.assertions.controlledProductVisible ||
            !result.assertions.anonymousHttpGoodsRequest ||
            !result.assertions.userInfo424Controlled
          : !result.assertions.errorState ||
            !result.assertions.failureVisible ||
            result.retry?.automaticRequests !== 0 ||
            result.retry?.manualRequests !== 2 ||
            !result.retry?.stableAfterRetry))
    )
      throw Error('Controlled anonymous homepage regression failed');
  } finally {
    await browser?.close();
    await server?.close();
    fs.rmSync(root, { recursive: true, force: true });
  }
});
