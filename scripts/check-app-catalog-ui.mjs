// Exercises the actual workbench buttons, app isolation, and inspector at one public URL.
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
const origin = process.env.WXA_CATALOG_URL || 'http://localhost:3000';
const output = path.resolve(process.env.WXA_CATALOG_OUTPUT || 'logs/catalog/ui');
fs.mkdirSync(output, { recursive: true });
const heapMb = Number(process.env.WXA_BROWSER_HEAP_MB || 0);
const browser = await chromium.launch({
  executablePath: process.env.WXA_CHROME || chromium.executablePath(),
  args: heapMb >= 64 ? ['--js-flags=--max-old-space-size=' + Math.floor(heapMb)] : []
});
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
// 日常浏览器会注册网络面板的 Service Worker，快切检查也覆盖这条路径。
if (process.env.WXA_REAL_BROWSER !== '0')
  await context.addInitScript(() => Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }));
const page = await context.newPage();
const rounds = Math.max(1, Math.floor(Number(process.env.WXA_SWITCH_ROUNDS || 1)));
const results = [];
let expectedSwitches = 0;
const checks = { inspectorPassed: false, browsingPassed: false, completed: false };
let crashed = false;
page.on('crash', () => {
  crashed = true;
});
const cdp = await context.newCDPSession(page);
await cdp.send('Performance.enable');
try {
  await page.goto(origin);
  await page.locator('button[data-appid]').first().waitFor();
  const apps = (await (await page.request.get(origin + '/__catalog__/apps')).json()).apps;
  expectedSwitches = apps.length * rounds;
  const switches = Array.from({ length: rounds }, (_, round) => apps.map(app => ({ app, round: round + 1 }))).flat();
  for (const { app, round } of switches) {
    const row = { round, appid: app.appid, name: app.name };
    try {
      await page.locator(`button[data-appid="${app.appid}"]`).click();
      await page.waitForFunction(id => document.getElementById('identity')?.textContent.startsWith(id), app.appid);
      if (app.state !== 'ready') {
        row.state = 'explicitly-unsupported';
        row.passed = (await page.locator('#preview').isHidden()) && (await page.locator('#empty').innerText()).includes('game.js');
      } else if (app.kind === 'minigame') {
        await page.waitForFunction(
          () =>
            !!document.querySelector('#preview').contentWindow?.__wxa_game__?.entryExecuted ||
            document.querySelector('#preview').contentWindow?.__wxa_game__?.phase === 'failed',
          undefined,
          { timeout: 30000 }
        );
        const frame = page.frames().find(frame => frame.parentFrame() === page.mainFrame());
        row.frame = frame?.url();
        row.identity = frame && (await frame.evaluate(() => window.__wxa_game__?.appid));
        row.status = await page.locator('#status').innerText();
        row.state = 'game-switch-verified';
        row.passed = row.identity === app.appid && new URL(row.frame).pathname.startsWith(`/__apps__/${app.appid}/`);
      } else {
        await page.waitForFunction(() => document.getElementById('status').textContent !== '启动中', undefined, { timeout: 30000 });
        row.status = await page.locator('#status').innerText();
        const frame = page.frames().find(frame => frame.parentFrame() === page.mainFrame());
        row.frame = frame?.url();
        row.identity = frame && (await frame.evaluate(() => window.__wxaHost?.info.appid));
        row.state = 'switch-verified';
        row.passed =
          row.identity === app.appid &&
          new URL(row.frame).pathname.startsWith(`/__apps__/${app.appid}/`) &&
          row.status.startsWith('已启动');
      }
      row.switchPassed = row.passed;
      const frame = page.frames().find(frame => frame.parentFrame() === page.mainFrame());
      if (frame && app.kind !== 'minigame') {
        row.currentScreen = await frame.evaluate(() => {
          const view = document.querySelector('iframe[data-current]')?.contentDocument;
          return {
            textCharacters: view?.body?.innerText?.trim().length || 0,
            graphics: Array.from(view?.querySelectorAll('img,canvas,svg') || []).filter(el => {
              const rect = el.getBoundingClientRect();
              return rect.width > 1 && rect.height > 1;
            }).length,
            runtimeErrors: window.__wxa_test_api__?.errors().filter(error => !error.api).length || 0
          };
        });
      }
      row.metrics = Object.fromEntries(
        (await cdp.send('Performance.getMetrics')).metrics
          .filter(metric => ['JSHeapUsedSize', 'Documents', 'Nodes'].includes(metric.name))
          .map(metric => [metric.name, metric.value])
      );
    } catch (error) {
      row.passed = false;
      row.error = String(error.message).slice(0, 500);
    }
    results.push(row);
    fs.writeFileSync(path.join(output, 'switches.json'), JSON.stringify(results, null, 2) + '\n');
    console.log(JSON.stringify(row));
    if (crashed) throw new Error('工作台页面崩溃，停止后续切换');
  }
  await page.locator('button[data-appid="wx122ef876a7132eb4"]').click();
  await page.waitForFunction(() => document.getElementById('identity')?.textContent.startsWith('wx122ef876a7132eb4'));
  await page.waitForFunction(() => document.getElementById('status').textContent.startsWith('已启动'));
  const business = page.frameLocator('#preview').frameLocator('iframe[data-current]');
  await business.getByText('不同意，进入浏览模式', { exact: true }).last().click({ timeout: 15000 });
  await page.waitForTimeout(1500);
  const browsing = {
    appid: 'wx122ef876a7132eb4',
    action: '不同意隐私授权，进入浏览模式',
    text: (await business.locator('body').innerText()).slice(0, 2000)
  };
  browsing.passed = /¥|￥/.test(browsing.text);
  fs.writeFileSync(path.join(output, 'pupu-browsing.json'), JSON.stringify(browsing, null, 2));
  await page.screenshot({ path: path.join(output, 'pupu-browsing.png') });
  const appid = 'wx336dcaf6a1ecf632';
  await page.locator(`button[data-appid="${appid}"]`).click();
  await page.waitForFunction(id => document.getElementById('identity')?.textContent.startsWith(id), appid);
  await page.waitForFunction(() => document.getElementById('status').textContent.startsWith('已启动'));
  await page.locator('#validation').click();
  await page.waitForFunction(() => document.getElementById('report').textContent.includes('checkedAt'));
  await page.screenshot({ path: path.join(output, 'workbench.png'), fullPage: true });
  const inspector = await page.context().newPage();
  const webSockets = [];
  inspector.on('websocket', socket => webSockets.push(socket.url()));
  await inspector.goto(origin + '/__apps__/' + appid + '/__wxa-inspector__/');
  await inspector
    .frameLocator('iframe.app')
    .locator('body')
    .evaluate(async () => {
      const deadline = Date.now() + 25000;
      while (!window.__wxa_test_api__ && Date.now() < deadline) await new Promise(resolve => setTimeout(resolve, 50));
      if (!window.__wxa_test_api__) throw new Error('检查器内的小程序未启动');
      await window.__wxa_test_api__.ready;
    });
  await inspector.waitForTimeout(1000);
  await inspector.frameLocator('iframe.app').locator('.wxa-traffic-toggle').click();
  const frames = inspector.frames().map(frame => frame.url());
  const evidence = {
    frames,
    webSockets,
    trafficVisible: await inspector.frameLocator('iframe.app').locator('.wxa-traffic').isVisible(),
    identity: await inspector
      .frameLocator('iframe.app')
      .locator('body')
      .evaluate(() => window.__wxaHost.info.appid),
    title: await inspector.title()
  };
  evidence.passed =
    evidence.identity === appid && evidence.trafficVisible && webSockets.some(url => url.includes(`/__apps__/${appid}/__wxa__/ws`));
  fs.writeFileSync(path.join(output, 'inspector.json'), JSON.stringify(evidence, null, 2));
  await inspector.screenshot({ path: path.join(output, 'inspector.png') });
  checks.inspectorPassed = evidence.passed;
  checks.browsingPassed = browsing.passed;
  checks.completed = true;
  if (crashed || results.some(row => !row.passed) || !evidence.passed || !browsing.passed) process.exitCode = 1;
} finally {
  fs.writeFileSync(
    path.join(output, 'summary.json'),
    JSON.stringify(
      {
        checkedAt: new Date().toISOString(),
        origin,
        heapLimitMb: heapMb || null,
        crashed,
        scope: '工作台切换、应用身份、当前画面信号、流量面板；不代表每个业务流程全部通过',
        rounds,
        expectedSwitches,
        total: results.length,
        switchPassed: results.filter(row => row.passed && row.switchPassed).length,
        withoutCurrentScreenContent: results
          .filter(row => row.currentScreen && !row.currentScreen.textCharacters && !row.currentScreen.graphics)
          .map(row => ({ appid: row.appid, name: row.name, status: row.status })),
        ...checks
      },
      null,
      2
    )
  );
  await browser.close();
}
