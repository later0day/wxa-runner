/** Observe actual original-app POST bodies, decode in memory and publish metadata only. */
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { withPlatformOperator } from './lib/platform-operator.mjs';
import { decodePddWire, wireMetadata } from './lib/pdd-wire.mjs';
const directory = path.resolve(process.env.WXA_CHAIN_OUTPUT || 'logs/full-diff-business-2026-12-11');
const device = JSON.parse(fs.readFileSync(path.join(directory, 'plan.json'), 'utf8')).devices.find(d => d.report === 'pdd');
const records = JSON.parse(fs.readFileSync(path.join(directory, 'devices.json'), 'utf8')).find(d => d.id === device.id).observed.records;
const expected = {
  sys: records.getSystemInfoSync.value,
  batteryInfo: records.getBatteryInfo.value,
  networkType: { data: records.getNetworkType.value.networkType, ...records.getNetworkType.value },
  deviceInfo: records.getDeviceInfo.value,
  localip: records.getLocalIPAddress.value,
  rendererUserAgent: records.getRendererUserAgent.value.userAgent
};
const fields = JSON.parse(fs.readFileSync('reports/platform/wx-api-audit-2026-12-10/pdd-fields.json', 'utf8')).fields;
const result = {
  id: device.id,
  checkedAt: new Date().toISOString(),
  scope: 'Actual encoded POST decoded in memory; no payload values exported; not per-field server acceptance',
  samples: []
};
await withPlatformOperator(async ({ api, base, token }) => {
  const browser = await chromium.launch({
    executablePath: process.env.WXA_CHROME || '/root/.cache/ms-playwright/chromium-1248/chrome-linux64/chrome',
    args: ['--no-sandbox']
  });
  const context = await browser.newContext();
  let live;
  try {
    if ((await api('devices/' + device.id)).state !== 'stopped') throw Error('Existing preview; no takeover');
    await context.addCookies([{ name: 'wxa_admin', value: token, url: base, httpOnly: true, sameSite: 'Strict' }]);
    const page = await context.newPage();
    live = await api('devices/' + device.id + '/start', 'POST', { owner: 'actual-pdd-wire-' + device.id });
    await page.goto(base + live.url);
    await page.waitForFunction(() => window.__wxa_test_api__ && window.__wxaHost?.serviceWindow()?.wx);
    await page.waitForTimeout(12000);
    result.liveGeometry = await page.evaluate(() => ({
      system: window.__wxaHost.serviceWindow().wx.getSystemInfoSync().windowHeight,
      window: window.__wxaHost.serviceWindow().wx.getWindowInfo().windowHeight
    }));
    const payloads = await page.evaluate(() =>
      window.__wxa_test_api__
        .requests()
        .filter(r => r.url.includes('/xg/pfb/wxapp'))
        .map(r => {
          let body = r.data;
          try {
            if (typeof body === 'string') body = JSON.parse(body);
          } catch {}
          return body?.data;
        })
        .filter(Boolean)
    );
    for (const payload of payloads) {
      try {
        const pairs = decodePddWire(payload),
          names = pairs.map(e => e.name);
        const mappingChecks = [];
        for (const pair of pairs) {
          if (!(pair.name in expected)) continue;
          let actual = pair.value;
          try {
            actual = JSON.parse(actual);
          } catch {}
          const want = expected[pair.name];
          if (actual && typeof actual === 'object')
            for (const [key, value] of Object.entries(actual)) {
              let e = key === 'safeAreaStr' ? want.safeArea : want[key],
                v = value;
              if (key === 'safeAreaStr')
                try {
                  v = JSON.parse(v);
                } catch {}
              mappingChecks.push({
                field: pair.name + '.' + key,
                matched: JSON.stringify(v) === JSON.stringify(e),
                ...(key === 'windowHeight' ? { actual: v, previousProbe: e } : {})
              });
            }
          else mappingChecks.push({ field: pair.name, matched: actual === want });
        }
        result.samples.push({
          decoded: true,
          mappingChecks,
          count: pairs.length,
          knownNames: names.every(n => fields.some(f => f.field === n)),
          orderMatchesReport: names.every(
            (n, i) => i === 0 || fields.findIndex(f => f.field === names[i - 1]) < fields.findIndex(f => f.field === n)
          ),
          fields: fields.map(f => {
            const pair = pairs.find(p => p.name === f.field);
            return { ...f, ...(pair ? { present: true, ...wireMetadata(pair) } : { present: false }) };
          })
        });
      } catch (e) {
        result.samples.push({ decoded: false, error: e.message });
      }
    }
  } finally {
    if (live) await context.request.post(base + live.url + '__platform__/release', { data: '', timeout: 10000 }).catch(() => {});
    await browser.close();
    fs.writeFileSync(path.join(directory, 'pdd-wire.json'), JSON.stringify(result, null, 2) + '\n');
  }
});
console.log(
  JSON.stringify({
    samples: result.samples.length,
    decoded: result.samples.filter(s => s.decoded).length,
    fields: result.samples[0]?.count
  })
);
if (!result.samples.length || result.samples.some(s => !s.decoded || !s.orderMatchesReport || !s.knownNames)) process.exitCode = 2;
