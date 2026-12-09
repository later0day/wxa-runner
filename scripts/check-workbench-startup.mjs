// 对工作台真实首屏做限速冷启动和持续观察，不用“身份匹配”代替画面验证。
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const origin = process.env.WXA_CATALOG_URL || 'http://localhost:3000';
const appid = process.env.WXA_APPID || 'wx336dcaf6a1ecf632';
const expectedText = process.env.WXA_EXPECT_TEXT || '火车票查询';
const bytesPerSecond = Number(process.env.WXA_DOWNLOAD_KBPS || 500) * 1000;
const observationMs = Math.max(30000, Number(process.env.WXA_STABLE_MS || 30000));
const output = path.resolve(process.env.WXA_CATALOG_OUTPUT || 'logs/catalog/startup-stability');
fs.mkdirSync(output, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.WXA_CHROME || chromium.executablePath() });
const context = await browser.newContext({ viewport: { width: 1280, height: 1000 } });
await context.addInitScript(() => Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }));
const page = await context.newPage();
const cdp = await context.newCDPSession(page);
await cdp.send('Performance.enable');
await cdp.send('Network.emulateNetworkConditions', {
  offline: false,
  latency: 100,
  downloadThroughput: bytesPerSecond,
  uploadThroughput: bytesPerSecond
});
const report = {
  checkedAt: new Date().toISOString(),
  origin,
  appid,
  bytesPerSecond,
  latencyMs: 100,
  observationMs,
  crashed: false,
  samples: [],
  pageErrors: [],
  passed: false
};
page.on('crash', () => {
  report.crashed = true;
});
page.on('pageerror', error => report.pageErrors.push(error.message.slice(0, 500)));
try {
  await page.goto(origin + '/?app=' + appid);
  const started = Date.now();
  let visibleSince;
  while (Date.now() - started < 125000 + observationMs) {
    const sample = await page.evaluate(() => {
      const host = document.querySelector('#preview')?.contentWindow;
      const view = host?.document.querySelector('iframe[data-current]')?.contentDocument;
      return {
        status: document.querySelector('#status')?.textContent,
        appid: host?.__wxaHost?.info.appid,
        textCharacters: view?.body?.innerText?.trim().length || 0,
        startupError: host?.__wxaStartupError,
        trafficRows: host?.document.querySelectorAll('.wxa-traffic-row').length,
        serviceWorker: !!host?.navigator.serviceWorker?.controller
      };
    });
    const metrics = Object.fromEntries(
      (await cdp.send('Performance.getMetrics')).metrics
        .filter(item => ['JSHeapUsedSize', 'Nodes', 'Documents'].includes(item.name))
        .map(item => [item.name, item.value])
    );
    report.samples.push({ elapsedMs: Date.now() - started, ...sample, metrics });
    assert.equal(report.crashed, false, '页面发生崩溃');
    assert.ok(!sample.startupError, sample.startupError);
    if (sample.appid === appid && sample.status?.startsWith('已启动') && sample.textCharacters > 0) {
      visibleSince ??= Date.now();
      if (Date.now() - visibleSince >= observationMs) break;
    } else visibleSince = undefined;
    await page.waitForTimeout(5000);
  }
  assert.ok(visibleSince && Date.now() - visibleSince >= observationMs, '首屏未持续显示 ' + observationMs / 1000 + ' 秒');
  const business = page.frameLocator('#preview').frameLocator('iframe[data-current]');
  await business.getByText(expectedText, { exact: true }).first().waitFor({ state: 'visible', timeout: 5000 });
  assert.equal(report.samples.at(-1).trafficRows, 0, '关闭的流量面板不应构建列表 DOM');
  assert.equal(report.samples.at(-1).serviceWorker, true, '未覆盖普通浏览器的 Service Worker 路径');
  await page.screenshot({ path: path.join(output, 'workbench.png') });
  report.passed = true;
} catch (error) {
  report.error = error.message;
  process.exitCode = 1;
} finally {
  fs.writeFileSync(path.join(output, 'startup.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify(report, null, 2));
  await browser.close();
}
