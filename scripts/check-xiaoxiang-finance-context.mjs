/** Read-only diagnosis of the original guest finance fingerprint getter. */
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { withPlatformOperator } from './lib/platform-operator.mjs';
const output = path.resolve(process.env.WXA_CHAIN_OUTPUT || 'logs/full-diff-business-2026-12-11');
const device = JSON.parse(fs.readFileSync(path.join(output, 'plan.json'), 'utf8')).devices.find(d => d.report === 'xiaoxiang');
const result = {
  id: device.id,
  checkedAt: new Date().toISOString(),
  scope: 'Unmodified original guest context, no login-success event, no alias assignment, signing/payment blocked'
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
    live = await api('devices/' + device.id + '/start', 'POST', { owner: 'finance-context-' + device.id });
    await page.goto(base + live.url);
    await page.waitForFunction(() => window.__wxa_test_api__ && window.__wxaHost?.serviceWindow()?.wx);
    await page.waitForTimeout(5000);
    await page.evaluate(() => {
      for (const pattern of [
        '**/paycustomer/sign/deduct/**',
        '**/mallmember/member/autopay/purchase-process**',
        '**/cashier/directpay**',
        '**/api/wallet/nopass/**'
      ])
        window.__wxa_test_api__.route(pattern, () => ({ status: 599, body: { code: 'AUDIT_BLOCKED' } }));
    });
    await page.evaluate(() => window.__wxa_test_api__.redirectTo('/feature-payment/pages/contract/index?deductType=3'));
    await page.waitForTimeout(2500);
    result.context = await page.evaluate(async () => {
      const s = window.__wxaHost.serviceWindow(),
        a = s.getApp();
      const metadata = v => ({
        type: typeof v,
        thenable: typeof v?.then === 'function',
        keys: v && typeof v === 'object' ? Object.keys(v) : undefined
      });
      const r = {
        finger: metadata(a.finger),
        jsGuardPromise: metadata(a.$jsGuardPromise),
        hasGlobalJsGuard: !!a.globalData?.jsguardInstance
      };
      try {
        r.originalGetter = await Promise.race([
          s
            .require('feature-payment/7042.js')
            .getFingerPrint()
            .then(v => ({ resolved: true, nonEmpty: !!v, length: v?.length }))
            .catch(e => ({ resolved: false, error: String(e?.message || e).slice(0, 180) })),
          new Promise(resolve => setTimeout(() => resolve({ timeout: true }), 5000))
        ]);
      } catch (e) {
        r.originalGetter = { error: e.message };
      }
      return r;
    });
  } finally {
    if (live) await context.request.post(base + live.url + '__platform__/release', { data: '', timeout: 10000 }).catch(() => {});
    await browser.close();
    fs.writeFileSync(path.join(output, 'xiaoxiang-finance-context.json'), JSON.stringify(result, null, 2) + '\n');
  }
});
console.log(JSON.stringify(result));
