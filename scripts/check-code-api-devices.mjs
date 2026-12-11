/** Verify fresh wx.login codes through stopped, existing devices. Never log codes or provider credentials. */
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { withPlatformOperator } from './lib/platform-operator.mjs';

const output = path.resolve(process.env.WXA_CODE_CHECK_OUTPUT || 'logs/code-api-devices');
fs.mkdirSync(output, { recursive: true, mode: 0o700 });
const results = [];
await withPlatformOperator(async ({ api, base, token }) => {
  const devices = (await api('devices')).filter(d => !process.env.WXA_CODE_CHECK_APPID || d.appid === process.env.WXA_CODE_CHECK_APPID);
  if (!devices.length) throw Error('No matching existing devices');
  const browser = await chromium.launch({
    executablePath: process.env.WXA_CHROME || '/root/.cache/ms-playwright/chromium-1248/chrome-linux64/chrome',
    args: ['--no-sandbox', '--enable-unsafe-swiftshader']
  });
  try {
    for (const device of devices) {
      const row = { id: device.id, appid: device.appid, name: device.name, checkedAt: new Date().toISOString(), responses: [], crashes: 0 };
      results.push(row);
      let live, page, context;
      const observations = [];
      const seen = new Set();
      try {
        if ((await api('devices/' + device.id)).state !== 'stopped') throw Error('Existing preview; no takeover');
        context = await browser.newContext();
        await context.addCookies([{ name: 'wxa_admin', value: token, url: base, httpOnly: true, sameSite: 'Strict' }]);
        live = await api('devices/' + device.id + '/start', 'POST', { owner: 'code-api-actual-sdk-check' });
        page = await context.newPage();
        page.on('crash', () => row.crashes++);
        page.on('response', response => {
          if (!new URL(response.url()).pathname.endsWith('/__wxa__/api/code-login')) return;
          observations.push(
            response
              .json()
              .then(body => {
                const valid = typeof body.code === 'string' && body.code.length > 0;
                row.responses.push({
                  status: response.status(),
                  codeLength: valid ? body.code.length : 0,
                  duplicate: valid ? seen.has(body.code) : false,
                  ...(body.error ? { error: body.error } : {})
                });
                if (valid) seen.add(body.code);
              })
              .catch(() => {})
          );
        });
        await page.goto(base + live.url, { waitUntil: 'domcontentloaded', timeout: 45000 });
        await page.waitForFunction(() => typeof (window.__wxaHost?.serviceWindow()?.wx || window.wx)?.login === 'function', undefined, {
          timeout: 40000
        });
        const started = Date.now();
        row.sdk = await page.evaluate(async () => {
          const wx = window.__wxaHost?.serviceWindow()?.wx || window.wx;
          return new Promise(resolve =>
            wx.login({
              timeout: 90000,
              success: r => resolve({ errMsg: r.errMsg, codeLength: typeof r.code === 'string' ? r.code.length : 0 }),
              fail: r => resolve({ errMsg: r.errMsg, codeLength: 0 })
            })
          );
        });
        row.latencyMs = Date.now() - started;
        await Promise.all(observations);
        row.passed = row.sdk.errMsg === 'login:ok' && row.sdk.codeLength === 32 && row.crashes === 0;
        await page.evaluate(() => window.__wxaDeviceStop?.());
      } catch (e) {
        row.error = String(e.message)
          .replace(/\/session\/[^/\s]+/g, '/session/<redacted>')
          .slice(0, 500);
        row.passed = false;
      } finally {
        if (live) await api('devices/' + device.id + '/stop', 'POST');
        await context?.close();
        row.finalState = (await api('devices/' + device.id)).state;
        fs.writeFileSync(path.join(output, 'results.json'), JSON.stringify(results, null, 2) + '\n', { mode: 0o600 });
        console.log(JSON.stringify(row));
      }
    }
  } finally {
    await browser.close();
  }
});
if (results.some(r => !r.passed)) process.exitCode = 2;
