/** CDP function-call breakpoints observe original public wx methods without replacing them. */
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { withPlatformOperator } from './lib/platform-operator.mjs';
const out = path.resolve(process.env.WXA_CHAIN_OUTPUT || 'logs/full-diff-business-2026-12-11');
const plan = JSON.parse(fs.readFileSync(path.join(out, 'plan.json'), 'utf8'));
const inventory = JSON.parse(fs.readFileSync('reports/platform/wx-api-audit-2026-12-10/report-api-inventory.json', 'utf8'));
const prior = JSON.parse(fs.readFileSync(path.join(out, 'business-paths.json'), 'utf8'));
const rows = [];
const save = () => fs.writeFileSync(path.join(out, 'public-wx-callers.json'), JSON.stringify(rows, null, 2) + '\n');
await withPlatformOperator(async ({ api, base, token }) => {
  const browser = await chromium.launch({
    executablePath: process.env.WXA_CHROME || '/root/.cache/ms-playwright/chromium-1248/chrome-linux64/chrome',
    args: ['--no-sandbox']
  });
  try {
    for (const device of plan.devices) {
      const row = {
        id: device.id,
        report: device.report,
        checkedAt: new Date().toISOString(),
        scope:
          'Original wx function identity unchanged; call breakpoints affect timing; samples capped at three original business calls per API',
        apis: {},
        routes: []
      };
      rows.push(row);
      save();
      const context = await browser.newContext();
      await context.addCookies([{ name: 'wxa_admin', value: token, url: base, httpOnly: true, sameSite: 'Strict' }]);
      const page = await context.newPage(),
        cdp = await context.newCDPSession(page);
      let live,
        installed = false;
      const sourceCache = new Map(),
        callBps = new Map();
      const source = async id => {
        if (!sourceCache.has(id)) {
          const r = await cdp.send('Debugger.getScriptSource', { scriptId: id });
          sourceCache.set(id, r.scriptSource);
        }
        return sourceCache.get(id);
      };
      const isBusiness = s => /define\(["'][^"']+\.js["'],function\(/.test(s);
      const names = [
        ...new Set([
          ...inventory.reports[device.report].apis,
          'startWifi',
          'checkSession',
          'checkIsOpenAccessibility',
          'getLaunchOptionsSync',
          'getEnterOptionsSync',
          ...(/pdd|meituan|xiaoxiang/.test(device.report)
            ? [
                'startAccelerometer',
                'onAccelerometerChange',
                'startGyroscope',
                'onGyroscopeChange',
                'startCompass',
                'onCompassChange',
                'startDeviceMotionListening',
                'onDeviceMotionChange'
              ]
            : []),
          ...(device.report === 'meituan'
            ? ['checkIsSupportSoterAuthentication', 'checkIsSoterEnrolledInDevice', 'startSoterAuthentication']
            : [])
        ])
      ];
      for (const name of names) row.apis[name] = { samples: [], allBreakpointHits: 0 };
      let phase = 'homepage';
      cdp.on('Debugger.paused', async event => {
        try {
          for (const bp of event.hitBreakpoints || []) {
            const name = callBps.get(bp);
            if (!name) continue;
            const r = row.apis[name];
            r.allBreakpointHits++;
            const callers = [];
            for (const f of event.callFrames.slice(1, 14)) {
              let s;
              try {
                s = await source(f.location.scriptId);
              } catch {
                continue;
              }
              if (!isBusiness(s)) continue;
              const lines = s.split('\n');
              let offset = f.location.columnNumber;
              for (let i = 0; i < f.location.lineNumber; i++) offset += (lines[i]?.length || 0) + 1;
              const definitions = [...s.matchAll(/define\(["']([^"']+)["'],function\(/g)];
              const m = definitions.filter(m => m.index <= offset).at(-1);
              if (m)
                callers.push({
                  module: m[1],
                  function: f.functionName || '(anonymous)',
                  line: f.location.lineNumber + 1,
                  column: f.location.columnNumber + 1
                });
            }
            if (callers.length && r.samples.length < 3) r.samples.push({ phase, callers: callers.slice(0, 5) });
            if (r.samples.length >= 3 || r.allBreakpointHits >= 30) await cdp.send('Debugger.removeBreakpoint', { breakpointId: bp });
          }
        } catch (e) {
          (row.debuggerErrors ||= []).push(e.message.slice(0, 130));
        } finally {
          await cdp.send('Debugger.resume').catch(() => {});
        }
      });
      try {
        if ((await api('devices/' + device.id)).state !== 'stopped') throw Error('Existing preview; no takeover');
        await cdp.send('Debugger.enable');
        live = await api('devices/' + device.id + '/start', 'POST', { owner: 'public-wx-observation-' + device.id });
        await page.goto(base + live.url, { waitUntil: 'domcontentloaded', timeout: 60000 });
        await page.waitForFunction(() => window.__wxa_test_api__ && window.__wxaHost?.serviceWindow()?.wx, undefined, { timeout: 45000 });
        await page.waitForTimeout(5000);
        for (const name of names) {
          try {
            const r = await cdp.send('Runtime.evaluate', {
              expression: `window.__wxaHost.serviceWindow().wx[${JSON.stringify(name)}]`,
              silent: true
            });
            if (r.result.type !== 'function') {
              row.apis[name].attach = 'not available';
              continue;
            }
            const bp = await cdp.send('Debugger.setBreakpointOnFunctionCall', { objectId: r.result.objectId });
            callBps.set(bp.breakpointId, name);
            row.apis[name].attach = 'attached';
          } catch (e) {
            row.apis[name].attach = 'unsupported breakpoint: ' + e.message.slice(0, 90);
          }
        }
        installed = true;
        row.attachmentPhase = 'After initial startup, before original homepage reLaunch and business navigation';
        await page.evaluate(() => {
          for (const pattern of [
            '**/paycustomer/sign/deduct/**',
            '**/mallmember/member/autopay/purchase-process**',
            '**/cashier/directpay**',
            '**/api/wallet/nopass/**'
          ])
            window.__wxa_test_api__.route(pattern, () => ({ status: 599, body: { code: 'AUDIT_BLOCKED' } }));
        });
        const initial = await page.evaluate(() => window.__wxa_test_api__.currentPage()?.path);
        if (initial) await page.evaluate(p => window.__wxa_test_api__.reLaunch('/' + p), initial);
        await page.waitForTimeout(2500);
        for (const step of prior
          .find(d => d.report === device.report)
          .steps.filter(s => s.target && s.navigation?.errMsg?.endsWith(':ok'))
          .slice(0, 5)) {
          phase = step.target;
          const route = { target: step.target };
          row.routes.push(route);
          try {
            route.result = await Promise.race([
              page.evaluate(async target => {
                const a = window.__wxa_test_api__,
                  tabs = ['pages/my/index/index', 'pages/personal/personal', 'index/pages/mine/mine', 'pages/userCenter/index'];
                return tabs.includes(target) ? a.switchTab('/' + target) : a.redirectTo('/' + target);
              }, step.target),
              new Promise(resolve => setTimeout(() => resolve({ errMsg: 'observer navigation timeout' }), 15000))
            ]);
            await page.waitForTimeout(1800);
          } catch (e) {
            route.error = e.message.slice(0, 150);
          }
        }
        row.instrumentationInstalled = installed;
      } catch (e) {
        row.executionError = e.message.slice(0, 250);
      } finally {
        await cdp.send('Debugger.disable').catch(() => {});
        if (live) await context.request.post(base + live.url + '__platform__/release', { data: '', timeout: 10000 }).catch(() => {});
        await context.close();
        save();
        console.log(
          JSON.stringify({
            report: device.report,
            attached: Object.values(row.apis).filter(a => a.attach === 'attached').length,
            originalBusinessObserved: Object.values(row.apis).filter(a => a.samples.length).length,
            error: row.executionError
          })
        );
      }
    }
  } finally {
    await browser.close();
  }
});
if (rows.some(r => r.executionError || !r.instrumentationInstalled)) process.exitCode = 2;
