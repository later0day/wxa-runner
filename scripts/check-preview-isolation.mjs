/** Inspect existing device previews without taking over active controllers or changing their configuration. */
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { withPlatformOperator } from './lib/platform-operator.mjs';

const output = path.resolve(process.env.WXA_ISOLATION_OUTPUT || 'logs/preview-isolation-live');
fs.mkdirSync(output, { recursive: true, mode: 0o700 });
const results = [];
await withPlatformOperator(
  async ({ api, token, base }) => {
    const devices = await api('devices');
    const wanted = ['wx09a75a3a7bb79b59', 'wx91d27dbf599dff74', 'wx32540bd863b27570', 'wxde8ac0a21135c07d', 'wx92916b3adca84096'];
    const browser = await chromium.launch({
      executablePath: process.env.WXA_CHROME || '/root/.cache/ms-playwright/chromium-1248/chrome-linux64/chrome',
      args: ['--no-sandbox', '--enable-unsafe-swiftshader']
    });
    try {
      const context = await browser.newContext();
      await context.addCookies([{ name: 'wxa_admin', value: token, url: base, httpOnly: true, sameSite: 'Strict' }]);
      for (const appid of wanted) {
        const device = devices.find(d => d.appid === appid);
        if (!device) throw Error('Expected existing device missing: ' + appid);
        if ((await api('devices/' + device.id)).state !== 'stopped') throw Error('Active controller; no takeover: ' + appid);
        const row = {
          appid,
          name: device.name,
          version: device.version,
          checkedAt: new Date().toISOString(),
          businessVerified: false,
          crashes: 0
        };
        results.push(row);
        const page = await context.newPage();
        const cookieChecks = [];
        page.on('response', response => {
          const request = response.request();
          const url = new URL(request.url());
          if (/^wxa-[0-9a-f]{32}\.localhost$/.test(url.hostname) && request.isNavigationRequest())
            cookieChecks.push(
              request
                .allHeaders()
                .then(headers => /(?:^|;\s*)wxa_admin=/.test(headers.cookie || ''))
                .catch(() => null)
            );
        });
        page.on('crash', () => row.crashes++);
        let frame;
        try {
          await page.goto(base + '/?device=' + device.id, { waitUntil: 'domcontentloaded' });
          const started = Date.now();
          await page.getByRole('button', { name: '打开预览', exact: true }).click();
          frame = await (await page.locator('iframe.preview').elementHandle()).contentFrame();
          await frame.waitForFunction(
            () =>
              !!window.__wxa_test_api__ ||
              window.__wxa_game__?.phase === 'ready' ||
              window.__wxa_game__?.entryExecuted ||
              window.__wxaStartupError ||
              window.__wxa_game__?.phase === 'failed',
            undefined,
            { timeout: 45000 }
          );
          row.runtimeObservedMs = Date.now() - started;
          await frame.waitForTimeout(3000);
          Object.assign(
            row,
            await frame.evaluate(async () => {
              let ancestorBlocked = false;
              try {
                void window.parent.document;
              } catch (e) {
                ancestorBlocked = e.name === 'SecurityError';
              }
              const response = await fetch(location.origin + '/api/platform/v1/devices');
              const game = window.__wxa_game__;
              return {
                origin: location.origin,
                managerDifferent: location.origin !== new URL(document.referrer).origin,
                ancestorBlocked,
                controlApiStatus: response.status,
                workerControlled: !!navigator.serviceWorker.controller,
                runnerObserved: !!window.__wxa_test_api__,
                startupError: window.__wxaStartupError || null,
                game: game
                  ? {
                      phase: game.phase,
                      entryExecuted: game.entryExecuted,
                      draws: game.draws,
                      errorCount: game.errors.length,
                      missingApis: game.missingApis
                    }
                  : null
              };
            })
          );
          const observedCookies = (await Promise.all(cookieChecks)).filter(value => value !== null);
          row.cookieRequestsObserved = observedCookies.length;
          row.adminCookieSent = observedCookies.some(Boolean);
          await page.screenshot({ path: path.join(output, appid + '.png'), fullPage: true });
          row.isolationPassed =
            row.managerDifferent &&
            row.ancestorBlocked &&
            row.controlApiStatus === 403 &&
            row.workerControlled &&
            !row.adminCookieSent &&
            row.cookieRequestsObserved > 0 &&
            !row.crashes;
          await page.getByRole('button', { name: '停止 / 关闭预览', exact: true }).click();
          await page.locator('iframe.preview').waitFor({ state: 'detached', timeout: 20000 });
          row.gracefulStop = true;
        } catch (error) {
          row.error = String(error.message)
            .replace(/\/session\/[^/\s]+/g, '/session/<redacted>')
            .slice(0, 1500);
          row.isolationPassed = false;
        } finally {
          await page.close();
          await api('devices/' + device.id + '/stop', 'POST', {});
          fs.writeFileSync(path.join(output, 'results.json'), JSON.stringify(results, null, 2) + '\n');
          console.log(
            JSON.stringify({
              appid,
              isolationPassed: row.isolationPassed,
              gracefulStop: row.gracefulStop,
              runtimeObservedMs: row.runtimeObservedMs,
              error: row.error
            })
          );
        }
      }
    } finally {
      await browser.close();
    }
  },
  { base: process.env.WXA_PLATFORM_URL || 'http://localhost:3000' }
);
if (results.some(row => !row.isolationPassed || !row.gracefulStop)) process.exitCode = 2;
