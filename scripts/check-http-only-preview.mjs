// Deployed-catalog smoke: real business TCP failure -> HTTP, inspector sockets,
// and the game's WebSocket after Cocos has replaced the browser constructor.
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
const origin = process.env.WXA_CATALOG_URL || 'http://localhost:3000';
const output = process.env.WXA_CATALOG_OUTPUT || 'logs/catalog/http-only-production';
fs.mkdirSync(output, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.WXA_CHROME || chromium.executablePath() });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const status = await page.goto(origin + '/?app=wx336dcaf6a1ecf632');
  await page.waitForFunction(() => document.getElementById('status')?.textContent.startsWith('已启动'));
  const frame = page.frames().find(frame => frame.parentFrame() === page.mainFrame());
  const miniapp = await frame.evaluate(async origin => {
    const host = window.__wxaHost,
      wx = host.serviceWindow().wx;
    const result = await new Promise(resolve => {
      const task = wx.createTCPSocket();
      let errors = 0,
        closes = 0;
      task.onClose(() => closes++);
      task.onError(error => {
        errors++;
        wx.request({
          url: origin + '/__catalog__/apps',
          success: response =>
            setTimeout(() => resolve({ error, errors, closes, status: response.statusCode, apps: response.data.apps.length }), 20),
          fail: resolve
        });
      });
      task.connect({ address: 'must-not-connect.invalid', port: 13840 });
    });
    return { appid: host.info.appid, policy: host.info.networkTransport, result };
  }, origin);
  await page.screenshot({ path: path.join(output, 'workbench.png') });
  const sockets = [];
  page.on('websocket', socket => sockets.push(socket.url()));
  await page.goto(origin + '/__apps__/wx336dcaf6a1ecf632/__wxa-inspector__/');
  await page
    .frameLocator('iframe.app')
    .locator('body')
    .evaluate(async () => {
      while (!window.__wxa_test_api__) await new Promise(resolve => setTimeout(resolve, 50));
      await window.__wxa_test_api__.ready;
    });
  await page.frameLocator('iframe.app').locator('.wxa-traffic-toggle').click();
  const inspector = {
    title: await page.title(),
    traffic: await page.frameLocator('iframe.app').locator('.wxa-traffic').isVisible(),
    sockets: [...sockets]
  };
  await page.screenshot({ path: path.join(output, 'inspector.png') });
  sockets.length = 0;
  await page.goto(origin + '/__apps__/wx141bfb9b73c970a9/');
  await page.waitForFunction(() => window.__wxa_game__?.entryExecuted, undefined, { timeout: 30000 });
  const game = await page.evaluate(
    origin =>
      new Promise(resolve => {
        let errors = 0,
          closes = 0,
          opens = 0,
          closeCode;
        const task = new WebSocket(origin.replace(/^http/, 'ws') + '/must-not-connect');
        task.onopen = () => {
          opens++;
          task.close();
        };
        task.onclose = event => {
          closes++;
          closeCode = event.code;
        };
        task.onerror = () => {
          errors++;
          wx.request({
            url: origin + '/__catalog__/apps',
            success: response =>
              setTimeout(
                () =>
                  resolve({
                    appid: window.__wxa_game__.appid,
                    entry: window.__wxa_game__.entryExecuted,
                    errors,
                    closes,
                    opens,
                    closeCode,
                    http: response.statusCode,
                    readyState: task.readyState
                  }),
                20
              ),
            fail: resolve
          });
        };
        setTimeout(() => resolve({ error: 'game fallback timed out', errors, closes, opens }), 5000);
      }),
    origin
  );
  game.networkWebSockets = [...sockets];
  const report = { checkedAt: new Date().toISOString(), url: origin, status: status.status(), miniapp, inspector, game };
  report.passed =
    report.status === 200 &&
    miniapp.policy === 'http-only' &&
    miniapp.result.status === 200 &&
    miniapp.result.errors === 1 &&
    miniapp.result.closes === 1 &&
    inspector.traffic &&
    inspector.sockets.length > 0 &&
    game.entry &&
    game.errors === 1 &&
    game.closes === 1 &&
    game.opens === 0 &&
    game.closeCode === 1008 &&
    game.http === 200 &&
    game.networkWebSockets.length === 0;
  fs.writeFileSync(path.join(output, 'smoke.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify(report));
  if (!report.passed) process.exitCode = 1;
} finally {
  await browser.close();
}
