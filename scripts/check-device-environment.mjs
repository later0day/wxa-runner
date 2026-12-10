/** Explicitly enable the requested derived/simulated environment on four audit devices. */
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { withPlatformOperator } from './lib/platform-operator.mjs';
const output = 'logs/device-environment-2026-12-11';
fs.mkdirSync(output, { recursive: true });
const plan = JSON.parse(fs.readFileSync('reports/platform/reference-fingerprint-2026-12-10/plan.json', 'utf8'));
const rows = [];
await withPlatformOperator(async ({ api, base, token }) => {
  const browser = await chromium.launch({
    executablePath: process.env.WXA_CHROME || '/root/.cache/ms-playwright/chromium-1248/chrome-linux64/chrome',
    args: ['--no-sandbox']
  });
  try {
    for (const target of plan.devices) {
      const before = await api('devices/' + target.id);
      if (before.state !== 'stopped') throw Error('Existing preview; no takeover');
      const d = await api('devices/' + target.id + '/environment', 'POST', {
        proxyLocation: true,
        randomLocalIP: true,
        randomRecording: true
      });
      const context = await browser.newContext();
      await context.addCookies([{ name: 'wxa_admin', value: token, url: base, httpOnly: true, sameSite: 'Strict' }]);
      const page = await context.newPage();
      let live;
      const row = {
        id: target.id,
        report: target.report,
        source: 'derived-and-simulated',
        checkedAt: new Date().toISOString(),
        fingerprintUnchanged: JSON.stringify(d.fingerprint) === JSON.stringify(before.fingerprint)
      };
      rows.push(row);
      try {
        live = await api('devices/' + target.id + '/start', 'POST', { owner: 'environment-check-' + target.id });
        await page.goto(base + live.url, { waitUntil: 'domcontentloaded' });
        await page.waitForFunction(() => window.__wxaHost?.serviceWindow()?.wx?.getDeviceInfo, undefined, { timeout: 30000 });
        row.observed = await page.evaluate(async () => {
          const wx = window.__wxaHost.serviceWindow().wx;
          const ask = (name, args = {}) =>
            new Promise(resolve => {
              const timer = setTimeout(() => resolve({ errMsg: 'timeout' }), 18000);
              wx[name]({
                ...args,
                success: r => {
                  clearTimeout(timer);
                  resolve(r);
                },
                fail: r => {
                  clearTimeout(timer);
                  resolve(r);
                }
              });
            });
          const ip = await ask('getLocalIPAddress'),
            recording = await ask('getScreenRecordingState');
          const echo = await ask('request', { url: 'https://httpbin.org/ip', timeout: 15000 });
          return {
            wgs84: await ask('getLocation', { type: 'wgs84' }),
            gcj02: await ask('getLocation', { type: 'gcj02' }),
            ip,
            recording,
            ipAgain: await ask('getLocalIPAddress'),
            recordingAgain: await ask('getScreenRecordingState'),
            echo: { status: echo.statusCode, ip: echo.data?.origin }
          };
        });
        row.environment = (await api('devices/' + target.id)).environment;
        row.consistent =
          row.observed.echo.status === 200 &&
          row.environment.geo.ip === row.observed.echo.ip &&
          row.observed.wgs84.latitude === row.environment.geo.latitude &&
          row.observed.wgs84.longitude === row.environment.geo.longitude;
        row.stable =
          JSON.stringify(row.observed.ip) === JSON.stringify(row.observed.ipAgain) &&
          JSON.stringify(row.observed.recording) === JSON.stringify(row.observed.recordingAgain);
        await page.evaluate(() => window.__wxaDeviceStop());
      } catch (error) {
        row.error =
          ['代理出口不一致', '代理定位查询失败', '代理定位返回数据无效'].find(s => String(error.message).includes(s)) ||
          'Environment/start/network verification failed; no direct fallback';
      } finally {
        if (live) await context.request.post(base + live.url + '__platform__/release', { data: '', timeout: 10000 }).catch(() => {});
        await context.close();
        fs.writeFileSync(path.join(output, 'devices.json'), JSON.stringify(rows, null, 2) + '\n');
      }
    }
    const context = await browser.newContext({ viewport: { width: 1400, height: 1000 } });
    try {
      await context.addCookies([{ name: 'wxa_admin', value: token, url: base, httpOnly: true, sameSite: 'Strict' }]);
      const page = await context.newPage();
      await page.goto(base + '/?device=' + plan.devices[0].id);
      await page.getByRole('button', { name: '环境模拟', exact: true }).click();
      await page.getByRole('checkbox').first().waitFor();
      if (!(await page.getByRole('checkbox').first().isChecked())) throw Error('Saved simulation not reflected in UI');
      await page.screenshot({ path: path.join(output, 'ui.png') });
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
  }
});
console.log(JSON.stringify(rows.map(r => ({ report: r.report, consistent: r.consistent, stable: r.stable, error: r.error }))));
if (rows.some(r => !r.consistent || !r.stable || !r.fingerprintUnchanged)) process.exitCode = 2;
