/** Browser events/Wake Lock and durable stop, not real phone event attestation. */
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { withPlatformOperator } from './lib/platform-operator.mjs';
const directory = path.resolve(process.env.WXA_CHAIN_OUTPUT || 'logs/reference-fingerprint-2026-12-10');
const plan = JSON.parse(fs.readFileSync(path.join(directory, 'plan.json'), 'utf8'));
const rows = [];
await withPlatformOperator(async ({ api, base, token }) => {
  const browser = await chromium.launch({
    executablePath: process.env.WXA_CHROME || '/root/.cache/ms-playwright/chromium-1248/chrome-linux64/chrome',
    args: ['--no-sandbox']
  });
  try {
    for (const device of plan.devices) {
      const context = await browser.newContext();
      await context.addCookies([{ name: 'wxa_admin', value: token, url: base, httpOnly: true, sameSite: 'Strict' }]);
      const page = await context.newPage();
      const row = {
        id: device.id,
        report: device.report,
        checkedAt: new Date().toISOString(),
        scope: 'Browser offline/online and Wake Lock; no phone screenshot/recording/memory/sensor event injected'
      };
      rows.push(row);
      let live;
      try {
        if ((await api('devices/' + device.id)).state !== 'stopped') throw Error('Existing preview; no takeover');
        live = await api('devices/' + device.id + '/start', 'POST', { owner: 'reference-events-' + device.id });
        await page.goto(base + live.url, { waitUntil: 'domcontentloaded' });
        await page.waitForFunction(() => window.__wxaHost?.serviceWindow()?.wx?.setKeepScreenOn, undefined, { timeout: 30000 });
        row.wake = await page.evaluate(async () => {
          const wx = window.__wxaHost.serviceWindow().wx;
          const ask = keepScreenOn =>
            new Promise(resolve => {
              const timer = setTimeout(() => resolve({ outcome: 'timeout' }), 5000);
              const done = (outcome, r) => {
                clearTimeout(timer);
                resolve({ outcome, errMsg: r.errMsg });
              };
              try {
                const p = wx.setKeepScreenOn({ keepScreenOn, success: r => done('success', r), fail: r => done('fail', r) });
                p?.catch(() => {});
              } catch {
                clearTimeout(timer);
                resolve({ outcome: 'throw' });
              }
            });
          const acquire = await ask(true),
            release = await ask(false);
          const events = [];
          const listener = r => events.push(r);
          wx.onNetworkStatusChange(listener);
          window.__referenceNetwork = { events, listener };
          return { acquire, release };
        });
        await context.setOffline(true);
        await page.waitForTimeout(200);
        await context.setOffline(false);
        await page.waitForTimeout(200);
        row.networkEvents = await page.evaluate(() => {
          const { events, listener } = window.__referenceNetwork;
          window.__wxaHost.serviceWindow().wx.offNetworkStatusChange(listener);
          return events;
        });
        row.stop = await page.evaluate(async () => {
          const start = performance.now();
          await window.__wxaDeviceStop();
          return { outcome: 'confirmed', elapsedMs: Math.round(performance.now() - start) };
        });
      } catch {
        row.executionError = 'Audit did not complete; inspect server availability and preview lease';
      } finally {
        await context.setOffline(false).catch(() => {});
        if (live) await context.request.post(base + live.url + '__platform__/release', { data: '', timeout: 10000 }).catch(() => {});
        await context.close();
        fs.writeFileSync(path.join(directory, 'events.json'), JSON.stringify(rows, null, 2) + '\n');
      }
    }
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
    try {
      await context.addCookies([{ name: 'wxa_admin', value: token, url: base, httpOnly: true, sameSite: 'Strict' }]);
      const page = await context.newPage();
      await page.goto(base + '/#fingerprints');
      const row = page.getByRole('row').filter({ hasText: '通用参考 · iPhone 12 · iOS 18.6 · 微信 8.0.63' });
      await row.getByText('公开规格与 CSV 参考 · 非真机采集', { exact: true }).waitFor();
      await row.getByRole('button', { name: '参考来源', exact: true }).click();
      await page.getByText('参考来源、已核实字段和缺项', { exact: true }).waitFor();
      await page.screenshot({ path: path.join(directory, 'reference-ui.png') });
      fs.writeFileSync(
        path.join(directory, 'ui.json'),
        JSON.stringify({ checkedAt: new Date().toISOString(), referenceBadge: true, sourceDetails: true }) + '\n'
      );
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
  }
});
console.log(
  JSON.stringify(
    rows.map(r => ({ report: r.report, wake: r.wake, events: r.networkEvents?.length, stop: r.stop, error: r.executionError }))
  )
);
if (rows.some(r => r.executionError || r.stop?.outcome !== 'confirmed')) process.exitCode = 2;
