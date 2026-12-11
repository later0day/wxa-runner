/** Original package / real bound proxy. Never replaces a business response or identity. */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createHash, randomBytes } from 'node:crypto';
import { chromium } from 'playwright';
import { PlatformServer } from '../packages/core/dist/index.mjs';
import { withPlatformOperator } from './lib/platform-operator.mjs';

const output = path.resolve(process.env.WXA_MT_PREVIEW_OUTPUT || 'logs/meituan-release-preview');
const deployed = process.env.WXA_MT_DEPLOYED === '1';
fs.mkdirSync(output, { recursive: true, mode: 0o700 });
const result = {
  checkedAt: new Date().toISOString(),
  mode: deployed ? 'deployed-device' : 'isolated-original-package',
  requests: [],
  captureErrors: 0,
  modalTitles: [],
  crashes: 0
};
await withPlatformOperator(async ({ store, api, base: platformBase, token: operatorToken }) => {
  const source = store.list('devices').find(d => d.appid === 'wxde8ac0a21135c07d');
  if (!source) throw Error('Existing Meituan device required');
  if (deployed && (await api('devices/' + source.id)).state !== 'stopped') throw Error('Existing preview; no takeover');
  const pkg = store.get('packages', source.packageId),
    proxy = store.get('proxies', source.proxyId);
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'wxa-mt-release-'));
  let browser, server, live;
  try {
    let base, token, preview;
    if (deployed) {
      base = platformBase;
      token = operatorToken;
      live = await api('devices/' + source.id + '/start', 'POST', { owner: 'meituan-release-deployment-check' });
      preview = live;
    } else {
      server = new PlatformServer({
        ...JSON.parse(fs.readFileSync('config/catalog-preview.json')),
        catalog: { format: 1, apps: [pkg] },
        dataDirectory: root,
        port: 0,
        host: '127.0.0.1',
        baseLibVersion: '3.18.2',
        logger: { log() {}, warn() {}, error() {} }
      });
      server.store.put('fingerprints', source.fingerprint);
      server.store.put('proxies', { ...proxy, secret: server.store.encrypt(store.decrypt(proxy.secret)) });
      const migrated = server.store.list('packages').find(p => p.appid === pkg.appid);
      const device = server.createDevice({
        name: 'Meituan release regression',
        packageId: migrated.id,
        fingerprintId: source.fingerprint.id,
        proxyId: proxy.id,
        wxid: source.wxid,
        networkTransport: source.networkTransport
      });
      server.store.put('devices', { ...device, environment: source.environment });
      token = randomBytes(32).toString('hex');
      server.store.put('sessions', { id: createHash('sha256').update(token).digest('hex'), expires: Date.now() + 180000 });
      base = await server.start();
      preview = await server.startDevice(device.id, 'meituan-release-regression');
    }
    browser = await chromium.launch({
      executablePath: process.env.WXA_CHROME || '/root/.cache/ms-playwright/chromium-1248/chrome-linux64/chrome',
      args: ['--no-sandbox']
    });
    const context = await browser.newContext();
    await context.addCookies([{ name: 'wxa_admin', value: token, url: base, httpOnly: true, sameSite: 'Strict' }]);
    const page = await context.newPage(),
      pending = new Set();
    page.on('crash', () => result.crashes++);
    page.on('response', response => {
      if (!/\/__wxa__\/proxy\/https\/web\.meituan\.com\/api\/miniprogram\/index\/(aggregate|popWindow)/.test(response.url())) return;
      const task = (async () => {
        const original = response.request(),
          headers = original.headers();
        let businessHeaders = {};
        try {
          businessHeaders = JSON.parse(headers['x-wxa-headers'] || '{}');
        } catch {}
        const url = new URL(
          response
            .url()
            .split('/__wxa__/proxy/')[1]
            .replace(/^https\//, 'https://')
        );
        const body = await response.text();
        result.requests.push({
          endpoint: url.origin + url.pathname,
          queryNames: [...url.searchParams.keys()],
          method: original.method(),
          status: response.status(),
          contentType: response.headers()['content-type'],
          businessHeaderNames: Object.keys(businessHeaders).sort(),
          credentialFieldsNonEmpty: Object.fromEntries(
            ['openId', 'openIdCipher', 'token', 'csecuuid', 'uuid', 'mtgsig'].map(k => [
              k,
              businessHeaders[k] != null && !['', 'null', 'undefined'].includes(String(businessHeaders[k]).trim())
            ])
          ),
          upstreamServer: response.headers()['server'],
          platformProxyError: response.headers()['x-wxa-proxy-error'] === '1',
          htmlForbidden: /403 Forbidden/.test(body),
          bodyBytes: Buffer.byteLength(body)
        });
      })()
        .catch(() => result.captureErrors++)
        .finally(() => pending.delete(task));
      pending.add(task);
    });
    await page.goto(base + preview.url, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForFunction(() => !!window.__wxa_test_api__, undefined, { timeout: 30000 });
    await page.evaluate(() => window.__wxa_test_api__.ready);
    result.account = await page.evaluate(() => {
      const host = window.__wxaHost;
      return {
        sdk: host.serviceWindow().wx.getAccountInfoSync(),
        native: host.api.invoke('getAccountInfoSync', {}, { api: 'getAccountInfoSync', from: 'service', webviewId: 0 })
      };
    });
    for (let i = 0; i < 45; i++) {
      const titles = await page.locator('.wxa-modal-title').allTextContents();
      result.modalTitles = [...new Set([...result.modalTitles, ...titles])];
      if (i >= 5 && result.requests.some(r => r.endpoint.endsWith('/aggregate'))) break;
      await page.waitForTimeout(1000);
    }
    await Promise.allSettled([...pending]);
    result.page = await page.evaluate(() => ({
      path: window.__wxa_test_api__.currentPage()?.path,
      text: window.__wxaHost.currentPage()?.win?.document.body.innerText.slice(0, 300),
      errors: window.__wxa_test_api__.errors().map(e => e.message)
    }));
    result.debugModalVisible = result.modalTitles.includes('安全基线网络SDK报错');
    result.expectedEnvironment = process.env.WXA_MT_EXPECT_ENV || 'release';
    result.accountMatches =
      result.account.sdk.miniProgram.envVersion === result.expectedEnvironment &&
      result.account.native.miniProgram.envVersion === result.expectedEnvironment;
    result.aggregateObserved = result.requests.some(r => r.endpoint.endsWith('/aggregate'));
    result.aggregatePassed = result.requests.some(r => r.endpoint.endsWith('/aggregate') && r.status === 200);
    await page.screenshot({ path: path.join(output, 'preview.png'), fullPage: true });
    if (deployed) await page.evaluate(() => window.__wxaDeviceStop());
    fs.writeFileSync(path.join(output, 'evidence.json'), JSON.stringify(result, null, 2) + '\n', { mode: 0o600 });
    console.log(
      JSON.stringify({
        accountMatches: result.accountMatches,
        environment: result.account.sdk.miniProgram.envVersion,
        aggregateObserved: result.aggregateObserved,
        aggregatePassed: result.aggregatePassed,
        debugModalVisible: result.debugModalVisible,
        crashes: result.crashes
      })
    );
    if (
      !result.accountMatches ||
      result.crashes ||
      result.captureErrors ||
      !result.aggregateObserved ||
      (result.expectedEnvironment === 'release' && result.debugModalVisible)
    )
      throw Error('Original Meituan release preview regression failed');
  } finally {
    try {
      if (live) await api('devices/' + source.id + '/stop', 'POST');
    } finally {
      await browser?.close();
      await server?.close();
      fs.rmSync(root, { recursive: true, force: true });
    }
  }
});
