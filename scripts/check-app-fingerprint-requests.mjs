/** Observe original app requests; export field presence/length only, never token values. */
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { withPlatformOperator } from './lib/platform-operator.mjs';
const directory = path.resolve(process.env.WXA_CHAIN_OUTPUT || 'logs/app-fingerprint-chains');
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
      await page.addInitScript(() => {
        const pending = new Map();
        window.__fingerprintResponses = [];
        window.addEventListener('wxa:traffic', event => {
          const detail = event.detail;
          if (detail.url) {
            try {
              const u = new URL(detail.url);
              pending.set(detail.id, u.origin + u.pathname);
            } catch {}
          }
          const endpoint = pending.get(detail.id);
          if (!endpoint || !['success', 'fail'].includes(detail.state)) return;
          const row = { endpoint, transportState: detail.state, status: detail.statusCode, application: {} };
          try {
            const body = JSON.parse(detail.response);
            for (const key of ['success', 'code', 'error_code', 'errorCode', 'status'])
              if (
                ['boolean', 'number'].includes(typeof body?.[key]) ||
                (typeof body?.[key] === 'string' && /^[\w-]{1,32}$/.test(body[key]))
              )
                row.application[key] = body[key];
            const nonEmpty = value => value !== null && value !== undefined && value !== '';
            row.tokenFields = Object.entries(body?.data || {})
              .filter(([key]) => /^(?:a|b|fingerprint|fp|rfp|token|dfp|wxFingerprintToken)$/i.test(key))
              .map(([name, value]) => ({ name, nonEmpty: nonEmpty(value) }));
          } catch {
            /* HTML/binary response has no proven JSON application result. */
          }
          if (window.__fingerprintResponses.length < 1000) window.__fingerprintResponses.push(row);
        });
      });
      let live;
      const row = { id: device.id, report: device.report, checkedAt: new Date().toISOString(), observeMs: 15000 };
      rows.push(row);
      try {
        live = await api('devices/' + device.id + '/start', 'POST', { owner: 'diff-requests-' + device.id });
        await page.goto(base + live.url);
        await page.waitForFunction(() => window.__wxa_test_api__ && window.__wxaHost?.serviceWindow()?.wx, undefined, { timeout: 30000 });
        await page.waitForTimeout(row.observeMs);
        row.observation = await page.evaluate(() => {
          const meaningful =
            /finger|dfp|^rfp$|^h5st$|anti[-_]content|^3ak$|mtgsig|^eid$|^pfb$|signPlatform|^(?:latitude|longitude)$|risk_request|verifyAuthToken|jsgVersion|encryptVersion/i;
          const summarize = value => ({
            type: Array.isArray(value) ? 'array' : typeof value,
            nonEmpty: value !== null && value !== undefined && value !== '' && (!Array.isArray(value) || value.length > 0),
            ...(typeof value === 'string' || Array.isArray(value) ? { length: value.length } : {})
          });
          const requests = window.__wxa_test_api__
            .requests()
            .map(request => {
              let url;
              try {
                url = new URL(request.url);
              } catch {
                return null;
              }
              const fields = [];
              const inspect = (value, where, depth = 0) => {
                if (depth > 6 || !value || typeof value !== 'object' || ArrayBuffer.isView(value) || value instanceof ArrayBuffer) return;
                for (const [key, child] of Object.entries(value)) {
                  if (meaningful.test(key)) fields.push({ name: key, where, ...summarize(child) });
                  if (typeof child === 'object') inspect(child, where, depth + 1);
                  else if (typeof child === 'string' && child.length < 1048576 && (child.startsWith('{') || child.startsWith('[')))
                    try {
                      inspect(JSON.parse(child), where, depth + 1);
                    } catch {}
                }
              };
              inspect(Object.fromEntries(url.searchParams), 'query');
              inspect(request.header || {}, 'header');
              let body = request.data,
                encoding = typeof body;
              if (typeof body === 'string') {
                try {
                  body = JSON.parse(body);
                  encoding = 'json';
                } catch {
                  if (/^[A-Za-z_][\w.-]*=/.test(body)) {
                    body = Object.fromEntries(new URLSearchParams(body));
                    encoding = 'form';
                  } else {
                    body = null;
                    encoding = 'opaque';
                  }
                }
              }
              inspect(body, 'body');
              const isReport = /fingerprint|\/pfb\/|jsguard|finger-report/i.test(url.pathname);
              if (!fields.length && !isReport) return null;
              const encodedPayload =
                body && typeof body === 'object'
                  ? Object.entries(body)
                      .filter(([key]) => /^(?:data|fingerPrintData|fingerprintData|payload)$/i.test(key))
                      .map(([name, value]) => ({ name, ...summarize(value) }))
                  : [];
              return { endpoint: url.origin + url.pathname, method: request.method, fields, bodyEncoding: encoding, encodedPayload };
            })
            .filter(Boolean);
          const win = window.__wxaHost.serviceWindow();
          let appState = [];
          try {
            const app = win.getApp?.();
            if (app)
              appState = Object.entries(Object.getOwnPropertyDescriptors(app))
                .filter(([key]) => /finger|dfp|jsguard/i.test(key))
                .map(([name, descriptor]) => ({
                  name,
                  ...(Object.hasOwn(descriptor, 'value')
                    ? {
                        ...summarize(descriptor.value),
                        methods:
                          descriptor.value && typeof descriptor.value === 'object'
                            ? Object.keys(Object.getOwnPropertyDescriptors(descriptor.value)).filter(
                                key => typeof Object.getOwnPropertyDescriptor(descriptor.value, key)?.value === 'function'
                              )
                            : []
                      }
                    : { type: 'accessor-not-invoked' })
                }));
          } catch {}
          return {
            route: window.__wxa_test_api__.currentPage()?.path,
            requestCount: window.__wxa_test_api__.requests().length,
            requests,
            appState,
            applicationResponses: window.__fingerprintResponses.filter(r => requests.some(q => q.endpoint === r.endpoint))
          };
        });
        const traffic = await api('devices/' + device.id + '/traffic');
        row.responses = traffic
          .filter(t => t.createdAt >= row.checkedAt)
          .map(t => {
            let target;
            try {
              target = new URL(t.url.replace(/^(https?)\//, '$1://'));
            } catch {
              return null;
            }
            return { endpoint: target.origin + target.pathname, status: t.status, proxyId: t.proxyId };
          })
          .filter(t => t && row.observation.requests.some(r => r.endpoint === t.endpoint));
        await page.screenshot({ path: path.join(directory, device.report + '-business.png') });
      } catch (error) {
        row.error = error.message.slice(0, 300);
      } finally {
        await context.close();
        if (live) await api('devices/' + device.id + '/stop', 'POST', {});
        fs.writeFileSync(path.join(directory, 'requests.json'), JSON.stringify(rows, null, 2) + '\n');
        console.log(JSON.stringify({ name: device.name, requests: row.observation?.requests.length, error: row.error }));
      }
    }
  } finally {
    await browser.close();
  }
});
