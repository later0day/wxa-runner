// Private rehearsal data; never initializes or changes the production administrator.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { randomBytes } from 'node:crypto';
import { chromium } from 'playwright';
const { PlatformServer } = await import(process.env.WXA_PLATFORM_CORE_ENTRY || '../packages/core/dist/index.mjs');
const repository = process.cwd(),
  file = path.resolve('config/app-catalog.json'),
  catalog = JSON.parse(fs.readFileSync(file, 'utf8'));
for (const app of catalog.apps) app.projectPath = path.resolve(path.dirname(file), app.projectPath);
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'wxa-platform-timing-'));
const config = JSON.parse(fs.readFileSync('config/catalog-preview.json', 'utf8'));
const server = new PlatformServer({
  ...config,
  catalog,
  dataDirectory: root,
  baseLibVersion: '3.18.2',
  port: 0,
  host: '127.0.0.1',
  runtimeDir: path.resolve(process.env.WXA_RUNTIME_DIR || 'packages/core/dist/runtime'),
  importerRoot: repository,
  logger: { log() {}, warn() {}, error() {} }
});
server.importFingerprints(
  fs.readFileSync(process.env.WXA_FINGERPRINT_CSV || '/root/.codex/attachments/f1d5cae7-9fd3-47f8-b851-281a12f46a55/模版.csv', 'utf8')
);
const base = await server.start(),
  browser = await chromium.launch({ executablePath: process.env.WXA_CHROME || chromium.executablePath() });
const results = [],
  expectedText = process.env.WXA_EXPECT_TEXT || '新人特价任选1件';
try {
  for (const slow of [false, true]) {
    const context = await browser.newContext(),
      page = await context.newPage();
    const request = async (p, body) => {
      const r = await page.request.post(base + '/api/platform/v1/' + p, { data: body });
      const data = await r.json();
      if (!r.ok()) throw new Error(data.error);
      return data;
    };
    const password = randomBytes(32).toString('hex');
    if (!server.store.get('admin', 'main')) await request('auth/setup', { username: 'admin', password });
    else {
      const auth = server.store.get('admin', 'main');
      const { scryptSync } = await import('node:crypto');
      server.store.put('admin', { ...auth, password: scryptSync(password, auth.salt, 32).toString('hex') });
      await request('auth/login', { username: 'admin', password });
    }
    const fp = server.store.list('fingerprints').find(f => f.systemInfo.screenWidth === 390) || server.store.list('fingerprints')[0];
    const pkg = server.store.list('packages').find(p => p.appid === 'wx1e113254eda17715');
    const device = await request('devices', { name: 'Timing', packageId: pkg.id, fingerprintId: fp.id, direct: true });
    if (slow) {
      const cdp = await context.newCDPSession(page);
      await cdp.send('Network.emulateNetworkConditions', {
        offline: false,
        latency: 100,
        downloadThroughput: 500000,
        uploadThroughput: 500000
      });
    }
    for (let run = 0; run < 2; run++) {
      const started = Date.now();
      await page.goto(base + '/?device=' + device.id);
      await page.getByRole('button', { name: '打开预览', exact: true }).click();
      let runnerReadyMs, firstContentMs, businessMs, networkReadyMs, resourceEndMs, frame;
      for (let n = 0; n < 400; n++) {
        frame = page.frames().find(f => f.url().includes('/session/') && !f.url().includes('/__wxa__/'));
        if (frame) {
          const sample = await frame
            .evaluate(expectedText => {
              const d = document.querySelector('iframe[data-current]')?.contentDocument,
                text = d?.body?.innerText || '';
              return {
                ready: performance.getEntriesByName('wxa:runner-ready')[0]?.startTime,
                network: performance.getEntriesByName('wxa:network-ready')[0]?.startTime,
                text: text.trim().length,
                textSample: text.slice(0, 120),
                business: text.includes(expectedText),
                resourceEnd:
                  performance.timeOrigin +
                  Math.max(
                    0,
                    ...performance
                      .getEntriesByType('resource')
                      .filter(r =>
                        /\/(?:__baselib__|__wxa__\/(?:runtime|app-info|appservice|page-|service-|compiled-service|module))/.test(
                          new URL(r.name).pathname
                        )
                      )
                      .map(r => r.responseEnd)
                  ),
                error: window.__wxaStartupError
              };
            }, expectedText)
            .catch(() => null);
          if (sample) {
            const elapsed = Date.now() - started;
            if (n % 50 === 0) console.log(JSON.stringify({ stage: 'sample', elapsed, ...sample }));
            if (sample.error) throw new Error(sample.error);
            if (sample.ready && !runnerReadyMs) runnerReadyMs = elapsed;
            if (sample.network && !networkReadyMs) networkReadyMs = elapsed;
            if (sample.text && !firstContentMs) firstContentMs = elapsed;
            if (sample.business && !businessMs) {
              businessMs = elapsed;
              resourceEndMs = sample.resourceEnd - started;
            }
            if (runnerReadyMs && businessMs) break;
          }
        }
        await page.waitForTimeout(100);
      }
      if (!businessMs) {
        fs.mkdirSync('logs/platform', { recursive: true });
        await page.screenshot({ path: 'logs/platform/perf-failure.png' });
        console.log(JSON.stringify({ frames: page.frames().map(f => new URL(f.url()).pathname) }));
        throw new Error('指定业务界面未出现');
      }
      const row = {
        condition: slow ? '500 KB/s + 100 ms' : 'server local',
        cache: run ? 'warm' : 'cold',
        resourceEndMs: Math.round(resourceEndMs),
        networkReadyMs,
        runnerReadyMs,
        firstContentMs,
        businessMs,
        marker: expectedText,
        scope: '未登录首页的指定业务内容；不代表登录或交易通过'
      };
      results.push(row);
      console.log(JSON.stringify(row));
      fs.mkdirSync('logs/platform', { recursive: true });
      await page.screenshot({ path: 'logs/platform/dingdong-' + (slow ? 'slow' : 'local') + '-' + run + '.png' });
      await page.getByRole('button', { name: '停止 / 关闭预览', exact: true }).click();
      await page.locator('iframe.preview').waitFor({ state: 'detached' });
    }
    await context.close();
  }
} finally {
  fs.mkdirSync('logs/platform', { recursive: true });
  fs.writeFileSync('logs/platform/startup.json', JSON.stringify(results, null, 2));
  await browser.close();
  await server.close();
  fs.rmSync(root, { recursive: true, force: true });
}
