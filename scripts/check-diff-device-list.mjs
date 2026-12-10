/** Verify reset membership in both management API and actual rendered UI. */
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { withPlatformOperator } from './lib/platform-operator.mjs';
const output = path.resolve(process.env.WXA_CHAIN_OUTPUT || 'logs/full-diff-business-2026-12-11');
const plan = JSON.parse(fs.readFileSync(path.join(output, 'plan.json'), 'utf8'));
const reset = JSON.parse(fs.readFileSync(path.join(output, 'reset.json'), 'utf8'));
await withPlatformOperator(async ({ api, base, token }) => {
  const devices = await api('devices');
  assert.equal(devices.length, 4);
  assert.deepEqual(devices.map(d => d.id).sort(), plan.devices.map(d => d.id).sort());
  assert.ok(reset.deleted.every(old => !devices.some(d => d.id === old.id)));
  const browser = await chromium.launch({
    executablePath: process.env.WXA_CHROME || '/root/.cache/ms-playwright/chromium-1248/chrome-linux64/chrome',
    args: ['--no-sandbox']
  });
  try {
    const context = await browser.newContext({ viewport: { width: 1550, height: 1000 } });
    await context.addCookies([{ name: 'wxa_admin', value: token, url: base, httpOnly: true, sameSite: 'Strict' }]);
    const page = await context.newPage();
    const response = await page.goto(base + '/#devices');
    assert.equal(response.status(), 200);
    for (const d of plan.devices) await page.getByRole('row').filter({ hasText: d.name }).waitFor();
    const body = await page.locator('body').innerText();
    assert.ok(reset.deleted.every(d => !body.includes(d.name)));
    const screenshot = path.join(output, 'devices-ui.png');
    await page.screenshot({ path: screenshot });
    const result = {
      checkedAt: new Date().toISOString(),
      httpStatus: response.status(),
      deviceCount: devices.length,
      oldDeviceIdsAbsent: reset.deleted.length,
      allFourNamesVisible: true,
      devices: devices.map(d => ({ id: d.id, name: d.name, state: d.state })),
      publicForwardingNote:
        'Browser UI was verified against backend 127.0.0.1:3000; ambient host-forwarded localhost:61940 is not independently reachable from this container.'
    };
    fs.writeFileSync(path.join(output, 'devices-ui.json'), JSON.stringify(result, null, 2) + '\n');
    console.log(JSON.stringify(result));
  } finally {
    await browser.close();
  }
});
