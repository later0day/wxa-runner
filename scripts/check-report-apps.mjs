// Fresh, isolated guest previews. Records failures; never equates rendering with business acceptance.
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { CatalogServer } from '../packages/core/dist/index.mjs';
const output = path.resolve(process.env.WXA_REPORT_APPS_OUTPUT || 'logs/audit-wx-reports/apps-after');
fs.mkdirSync(output, { recursive: true });
const ids = ['wx91d27dbf599dff74', 'wx32540bd863b27570', 'wxde8ac0a21135c07d', 'wx92916b3adca84096'];
const catalog = JSON.parse(fs.readFileSync('config/app-catalog.json', 'utf8'));
const config = JSON.parse(fs.readFileSync('config/catalog-preview.json', 'utf8'));
const browser = await chromium.launch({
  executablePath: process.env.WXA_CHROME || '/root/.cache/ms-playwright/chromium-1248/chrome-linux64/chrome',
  args: ['--no-sandbox']
});
const results = [];
try {
  for (const id of ids) {
    const app = catalog.apps.find(app => app.appid === id);
    if (!app) throw new Error('App missing: ' + id);
    const server = new CatalogServer({
      ...config,
      catalog: { format: 1, apps: [{ ...app, projectPath: path.resolve('config', app.projectPath) }] },
      port: 0,
      host: '127.0.0.1',
      baseLibVersion: '3.18.2',
      runtimeDir: path.resolve('packages/core/dist/runtime'),
      logger: { log() {}, warn() {}, error() {} }
    });
    const context = await browser.newContext({ viewport: { width: 1200, height: 1100 } });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message.slice(0, 200)));
    const row = { appid: id, name: app.name, version: app.version, scope: 'fresh guest startup only', errors };
    const begin = performance.now();
    try {
      const base = await server.start();
      await page.goto(base + '/__apps__/' + id + '/');
      await page.waitForFunction(() => window.__wxa_test_api__, undefined, { timeout: 15000 });
      let readyTimer;
      try {
        await Promise.race([
          page.evaluate(() => window.__wxa_test_api__.ready),
          new Promise((_, reject) => {
            readyTimer = setTimeout(() => reject(new Error('runner-ready timeout')), 15000);
          })
        ]);
      } finally {
        clearTimeout(readyTimer);
      }
      row.readyMs = Math.round(performance.now() - begin);
      await page.waitForTimeout(4000);
      row.observed = await page.evaluate(() => {
        const test = window.__wxa_test_api__,
          current = test.currentPage();
        const body = current && document.querySelector('iframe[name="' + current.frameName + '"]')?.contentDocument?.body;
        const requests = test.requests();
        return {
          current: current && { path: current.path, webviewId: current.webviewId },
          textLength: body?.innerText?.trim().length || 0,
          mediaElements: body?.querySelectorAll('img,canvas,video').length || 0,
          runtimeErrors: test.errors().map(e => ({ api: e.api, message: e.message.slice(0, 200) })),
          requestCount: requests.length,
          pddFingerprintReportRequests: requests.filter(r => /\/xg\/pfb\/wxapp/.test(r.url)).length,
          businessAcceptance: 'not verified: code API, native WeChat capabilities and authenticated workflows unavailable'
        };
      });
      await page.screenshot({ path: path.join(output, id + '.png') });
    } catch (error) {
      row.failure = error.message;
    } finally {
      await context.close();
      await server.close();
    }
    results.push(row);
    fs.writeFileSync(path.join(output, 'summary.json'), JSON.stringify(results, null, 2) + '\n');
    console.log(JSON.stringify(row));
  }
} finally {
  await browser.close();
}
