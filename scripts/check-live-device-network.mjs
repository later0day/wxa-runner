/** Bounded read-only retries of the SAME bound proxy; no direct or proxy-switch fallback. */
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { withPlatformOperator } from './lib/platform-operator.mjs';
const output = path.resolve(process.env.WXA_LIVE_AUDIT_OUTPUT || 'logs/live-fingerprint-audit');
const devices = JSON.parse(fs.readFileSync(path.join(output, 'created-devices.json'), 'utf8'));
const rows = [];
await withPlatformOperator(async ({ api, base, token }) => {
  const browser = await chromium.launch({
    executablePath: process.env.WXA_CHROME || '/root/.cache/ms-playwright/chromium-1248/chrome-linux64/chrome',
    args: ['--no-sandbox']
  });
  try {
    for (const d of devices) {
      const row = { id: d.id, name: d.name, proxyId: d.proxyId, checkedAt: new Date().toISOString() };
      rows.push(row);
      const context = await browser.newContext();
      await context.addCookies([{ name: 'wxa_admin', value: token, url: base, httpOnly: true, sameSite: 'Strict' }]);
      const page = await context.newPage();
      let live;
      try {
        live = await api('devices/' + d.id + '/start', 'POST', { owner: 'network-recheck-' + d.id });
        await page.goto(base + live.url);
        await page.waitForFunction(() => window.__wxaHost?.serviceWindow()?.wx?.request, undefined, { timeout: 30000 });
        row.sdk = await page.evaluate(async () => {
          const wx = window.__wxaHost.serviceWindow().wx;
          const ask = (api, args = {}) =>
            new Promise(resolve => {
              const t = setTimeout(() => resolve({ outcome: 'timeout' }), api === 'request' ? 17000 : 2500);
              const done = (outcome, r) => {
                clearTimeout(t);
                resolve({ outcome, ...r });
              };
              try {
                const p = wx[api]({ ...args, success: r => done('success', r), fail: r => done('fail', r) });
                if (p?.then)
                  p.then(
                    r => done('success', r),
                    r => done('fail', r)
                  );
              } catch (e) {
                done('throw', { error: e.message });
              }
            });
          const attempts = [];
          for (let i = 0; i < 3; i++) {
            const r = await ask('request', { url: 'https://httpbin.org/anything/wxa-final-network', timeout: 15000 });
            const data = r.data;
            attempts.push({
              outcome: r.outcome,
              status: r.statusCode,
              error: r.errMsg,
              origin: data?.origin,
              userAgent: data?.headers?.['User-Agent'],
              referer: data?.headers?.Referer
            });
            if (r.statusCode === 200) break;
            await new Promise(resolve => setTimeout(resolve, 1500));
          }
          const wake = await ask('setKeepScreenOn', { keepScreenOn: true });
          const release = await ask('setKeepScreenOn', { keepScreenOn: false });
          const net = [];
          const listener = r => net.push(r);
          wx.onNetworkStatusChange(listener);
          window.__networkAudit = { net, listener };
          return { attempts, wake, release };
        });
        await context.setOffline(true);
        await page.waitForTimeout(100);
        await context.setOffline(false);
        await page.waitForTimeout(100);
        row.networkEvents = await page.evaluate(() => {
          const state = window.__networkAudit;
          window.__wxaHost.serviceWindow().wx.offNetworkStatusChange(state.listener);
          return state.net;
        });
        const frame = page.frames().find(f => f.name().startsWith('wxa-webview'));
        if (frame)
          row.renderer = await frame.evaluate(async () => {
            try {
              const r = await fetch('https://httpbin.org/anything/wxa-final-renderer', { signal: AbortSignal.timeout(15000) });
              const d = await r.json();
              return {
                status: r.status,
                origin: d.origin,
                userAgent: d.headers?.['User-Agent'],
                referer: d.headers?.Referer,
                serviceWorkerControlled: !!navigator.serviceWorker.controller
              };
            } catch (e) {
              return { error: e.message };
            }
          });
      } catch (e) {
        row.error = e.message.slice(0, 400);
      } finally {
        await context.setOffline(false).catch(() => {});
        await context.close();
        if (live) await api('devices/' + d.id + '/stop', 'POST', {});
        fs.writeFileSync(path.join(output, 'network-recheck.json'), JSON.stringify(rows, null, 2) + '\n');
        console.log(
          JSON.stringify({ name: d.name, status: row.sdk?.attempts.at(-1)?.status, renderer: row.renderer?.status, error: row.error })
        );
      }
    }
  } finally {
    await browser.close();
  }
});
