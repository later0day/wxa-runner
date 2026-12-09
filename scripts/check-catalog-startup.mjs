// 记录工作台首屏启动关键路径；不保存请求参数、正文或凭据。
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
const output = path.resolve(process.env.WXA_OUTPUT || 'logs/catalog/startup-timing.json');
fs.mkdirSync(path.dirname(output), { recursive: true });
const origin = process.env.WXA_CATALOG_URL || 'http://localhost:3000',
  app = process.env.WXA_APPID || 'wx1e113254eda17715';
const browser = await chromium.launch({ executablePath: process.env.WXA_CHROME || chromium.executablePath() });
const context = await browser.newContext();
await context.addInitScript(() => Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }));
const page = await context.newPage();
if (process.env.WXA_DOWNLOAD_KBPS) {
  const cdp = await context.newCDPSession(page);
  await cdp.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: 100,
    downloadThroughput: Number(process.env.WXA_DOWNLOAD_KBPS) * 1000,
    uploadThroughput: 500000
  });
}
const expectedText = process.env.WXA_EXPECT_TEXT || '';
const runs = [];
try {
  for (let run = 0; run < 2; run++) {
    const start = Date.now(),
      requests = [],
      samples = [];
    page.on('requestfinished', onReq);
    function onReq(req) {
      const t = req.timing();
      if (t.startTime < start) return;
      if (new URL(req.url()).origin === origin)
        requests.push({
          path: new URL(req.url()).pathname,
          time: Date.now() - start,
          ttfb: Math.round(t.responseStart),
          duration: Math.round(t.responseEnd),
          bytes: req
            .sizes()
            .then(x => x.responseBodySize)
            .catch(() => null)
        });
    }
    await page.goto(origin + '/?app=' + app);
    let readyAt, contentAt, businessAt;
    for (let i = 0; i < 400; i++) {
      const s = await page.evaluate(expected => {
        const w = document.querySelector('#preview')?.contentWindow;
        const d = w?.document.querySelector('iframe[data-current]')?.contentDocument;
        return {
          status: document.querySelector('#status')?.textContent,
          host: !!w?.__wxaHost,
          text: d?.body?.innerText?.trim().length || 0,
          businessVisible: !!expected && !!d?.body?.innerText?.includes(expected),
          error: w?.__wxaStartupError
        };
      }, expectedText);
      samples.push({ time: Date.now() - start, ...s });
      if (s.businessVisible && !businessAt) businessAt = Date.now() - start;
      if (s.text && !contentAt) contentAt = Date.now() - start;
      if (s.status?.startsWith('已启动') && !readyAt) readyAt = Date.now() - start;
      if (readyAt && contentAt && (!expectedText || businessAt)) break;
      await page.waitForTimeout(100);
    }
    await page.screenshot({ path: (process.env.WXA_OUTPUT || 'logs/catalog/startup-timing.json').replace(/\.json$/, '-' + run + '.png') });
    page.off('requestfinished', onReq);
    for (const r of requests) r.bytes = await r.bytes;
    runs.push({ run, readyAt, contentAt, scope: '首个非空画面与运行器启动状态，不代表业务数据与交易流程通过', requests, samples });
    if (!readyAt || !contentAt || (expectedText && !businessAt)) process.exitCode = 1;
    console.log(
      JSON.stringify({ run, readyAt, contentAt, businessAt, slow: requests.sort((a, b) => b.duration - a.duration).slice(0, 10) })
    );
  }
} finally {
  fs.writeFileSync(output, JSON.stringify(runs, null, 2));
  await browser.close();
}
