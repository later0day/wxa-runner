/** Original app navigation, read-only module observation and explicit dry runs of signing request construction. */
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { chromium } from 'playwright';
import { withPlatformOperator } from './lib/platform-operator.mjs';
const output = path.resolve(process.env.WXA_CHAIN_OUTPUT || 'logs/full-diff-business-2026-12-11');
const plan = JSON.parse(fs.readFileSync(path.join(output, 'plan.json'), 'utf8'));
const fields = JSON.parse(fs.readFileSync('reports/platform/wx-api-audit-2026-12-10/pdd-fields.json', 'utf8')).fields;
const selected = process.env.WXA_REPORTS?.split(',');
const resultFile = path.join(output, process.env.WXA_PATH_RESULT || 'business-paths.json');
const previous = selected && fs.existsSync(resultFile) ? JSON.parse(fs.readFileSync(resultFile, 'utf8')) : [];
const rows = previous.filter(r => !selected.includes(r.report));
const paths = {
  jd: [
    'pages/search_taro/pages/searchMiddle/index',
    'pages/address/pages/location/index',
    'pages/my/index/index',
    'pages/login/index',
    'pages/jcapWebview/jcapWebview'
  ],
  pdd: [
    'package_a/search_result/search_result?search_key=wxa-audit-query',
    'pages/personal/personal',
    'package_c/goods/goods',
    'package_e/order/order'
  ],
  meituan: [
    'index/pages/mine/mine',
    'index/pages/login/login',
    'intelligent-order-home/pages/order-home/index',
    'index/pages/antiReq/index',
    'finance-member/pages/member-register/index'
  ],
  xiaoxiang: [
    'pages/userCenter/index',
    'pages/skuDetail/index',
    'subPackages/comment/pages/list/index',
    'feature-payment/pages/contract/index?deductType=3',
    'feature-payment/pages/deductSign/index',
    'subPackages/location/pages/locationEdit/index'
  ]
};
const save = () => fs.writeFileSync(resultFile, JSON.stringify(rows, null, 2) + '\n');
await withPlatformOperator(async ({ api, base, token }) => {
  const browser = await chromium.launch({
    executablePath: process.env.WXA_CHROME || '/root/.cache/ms-playwright/chromium-1248/chrome-linux64/chrome',
    args: ['--no-sandbox']
  });
  try {
    for (const d of plan.devices.filter(d => !selected || selected.includes(d.report))) {
      const row = {
        id: d.id,
        report: d.report,
        appid: d.appid,
        version: d.version,
        checkedAt: new Date().toISOString(),
        steps: [],
        serializer: [],
        consumerBreakpoints: [],
        errors: []
      };
      rows.push(row);
      save();
      const context = await browser.newContext({ viewport: { width: 1400, height: 1000 }, hasTouch: true });
      await context.addCookies([{ name: 'wxa_admin', value: token, url: base, httpOnly: true, sameSite: 'Strict' }]);
      const page = await context.newPage();
      const cdp = await context.newCDPSession(page);
      let live;
      const sourceMap = new Map(),
        breakpoints = new Map();
      const summaryExpression = `(v=>({type:Array.isArray(v)?'array':typeof v,nonEmpty:v!==undefined&&v!==null&&v!==''&&(typeof v!=='object'||Object.keys(v).length>0),length:typeof v==='string'||Array.isArray(v)?v.length:undefined,keys:v&&typeof v==='object'?Object.keys(v):undefined}))`;
      cdp.on('Debugger.scriptParsed', async event => {
        if (event.length < 1000 || sourceMap.has(event.scriptId)) return;
        try {
          const { scriptSource: s } = await cdp.send('Debugger.getScriptSource', { scriptId: event.scriptId });
          if (!s.includes('define("') && !s.includes("define('")) return;
          // Keep source only in memory. Export function/module names and coverage counts.
          sourceMap.set(event.scriptId, s);
          const markers =
            d.report === 'pdd'
              ? [['serializer', 'function To(t){', 't']]
              : d.report === 'xiaoxiang'
                ? [
                    ['nb_fingerprint', 'i.default.setCommonParams({nb_fingerprint:t})', 't'],
                    ['nb_fingerprint', 'c.default.setCommonParams({nb_fingerprint:e})', 'e'],
                    ['member-sign', 'yield I({url:"/mallmember/member/autopay/purchase-process",params:a})', 'a']
                  ]
                : [];
          for (const [kind, marker, variable] of markers) {
            const index = s.indexOf(marker);
            if (index < 0) continue;
            const position = index + (kind === 'serializer' ? marker.length : 0),
              prefix = s.slice(0, position).split('\n');
            const bp = await cdp.send('Debugger.setBreakpoint', {
              location: { scriptId: event.scriptId, lineNumber: prefix.length - 1, columnNumber: prefix.at(-1).length }
            });
            breakpoints.set(bp.breakpointId, { kind, variable });
          }
        } catch (e) {
          row.errors.push('debugger attach: ' + e.message.slice(0, 100));
        }
      });
      cdp.on('Debugger.paused', async event => {
        try {
          for (const id of event.hitBreakpoints || []) {
            const b = breakpoints.get(id);
            if (!b) continue;
            if (b.kind === 'serializer' && row.serializer.length < 12) {
              const expression = `(()=>{const value=t,aliases={hooks:'_hooks',serialNum:'wmpfNum',keysWmpf:'wmpfKeys',wxenv:'sceneEnv',appLifeCL:'appLifeCycleList'};return {phase:top.__diffAudit.phase,fields:${JSON.stringify(fields)}.map(f=>{const v=value[aliases[f.field]||f.field];return {...f,...${summaryExpression}(v),present:v!==undefined,...(f.field==='wxSessionState'?{sessionState:v}:{}),...(f.field==='reportVersion'?{reportVersion:v}:{}),...(typeof v==='string'&&/^[{[]/.test(v)?(()=>{try{const p=JSON.parse(v);return {parsedType:Array.isArray(p)?'array':typeof p,parsedSize:typeof p==='object'&&p!==null?Object.keys(p).length:undefined}}catch{return {}}})():{})}})}})()`;
              const r = await cdp.send('Debugger.evaluateOnCallFrame', {
                callFrameId: event.callFrames[0].callFrameId,
                expression,
                returnByValue: true,
                silent: true
              });
              if (r.exceptionDetails) row.errors.push('serializer expression failed');
              else row.serializer.push(r.result.value);
            } else if (b.kind !== 'serializer' && row.consumerBreakpoints.length < 20) {
              const expression =
                b.kind === 'member-sign'
                  ? `(()=>{const v=a;return {phase:top.__diffAudit.phase,fields:Object.entries(v).map(([name,v])=>({name,...${summaryExpression}(v),...(['buyScene','signPlatform','latitude','longitude'].includes(name)?{value:v}:{})}))}})()`
                  : `({phase:top.__diffAudit.phase,field:'nb_fingerprint',...${summaryExpression}(${b.variable})})`;
              const r = await cdp.send('Debugger.evaluateOnCallFrame', {
                callFrameId: event.callFrames[0].callFrameId,
                expression,
                returnByValue: true,
                silent: true
              });
              row.consumerBreakpoints.push({ kind: b.kind, ...r.result.value, evaluationFailed: !!r.exceptionDetails });
            }
            if (b.kind === 'serializer' && row.serializer.length >= 12) await cdp.send('Debugger.removeBreakpoint', { breakpointId: id });
          }
        } catch (e) {
          row.errors.push('debugger observation: ' + e.message.slice(0, 100));
        } finally {
          await cdp.send('Debugger.resume').catch(() => {});
        }
      });
      await page.addInitScript(() => {
        let host;
        Object.defineProperty(window, '__wxaHost', {
          configurable: true,
          get: () => host,
          set(value) {
            host = value;
            const state = (window.__diffAudit = {
              phase: 'homepage',
              counts: {},
              calls: [],
              responses: [],
              events: {},
              requestFields: [],
              guarded: []
            });
            const meaningful =
              /h5st|rfp|anti[-_]content|3ak|nb_fingerprint|fingerprint|wxFingerprintToken|wxMtgsigToken|mtgsig|eid|pfb|signPlatform|latitude|longitude|risk_request|verifyAuthToken|x-auth-token|openIdToken|userAgent/i;
            const summarize = v => ({
              type: Array.isArray(v) ? 'array' : typeof v,
              nonEmpty: v !== undefined && v !== null && v !== '' && (typeof v !== 'object' || Object.keys(v).length > 0),
              ...(typeof v === 'string' || Array.isArray(v) ? { length: v.length } : {})
            });
            const original = host.invoke;
            host.invoke = function (kind, from, name, args, cb) {
              const countKey = state.phase + ':' + name + (args?.type ? ':' + args.type : '');
              state.counts[countKey] = (state.counts[countKey] || 0) + 1;
              if (state.calls.length < 10000 && !/^(?:traceEvent|systemLog|report|remoteDebug|noticePerformance)/.test(name))
                state.calls.push({ phase: state.phase, api: name, type: args?.type, keys: Object.keys(args || {}) });
              if (name.startsWith('createRequestTask'))
                try {
                  const u = new URL(args.url),
                    fields = [];
                  const inspect = (v, where, depth = 0) => {
                    if (depth > 7 || !v || typeof v !== 'object' || ArrayBuffer.isView(v)) return;
                    for (const [k, c] of Object.entries(v)) {
                      if (meaningful.test(k))
                        fields.push({
                          name: k,
                          where,
                          ...summarize(c),
                          ...(['signPlatform', 'latitude', 'longitude', 'buyScene'].includes(k) ? { value: c } : {})
                        });
                      if (typeof c === 'object') inspect(c, where, depth + 1);
                      else if (typeof c === 'string' && c.length < 1048576 && /^[[{]/.test(c))
                        try {
                          inspect(JSON.parse(c), where, depth + 1);
                        } catch {}
                    }
                  };
                  inspect(Object.fromEntries(u.searchParams), 'query');
                  inspect(args.header, 'header');
                  let body = args.data;
                  if (typeof body === 'string')
                    try {
                      body = JSON.parse(body);
                    } catch {
                      body = /^[\w.-]+=/.test(body) ? Object.fromEntries(new URLSearchParams(body)) : null;
                    }
                  inspect(body, 'body');
                  state.requestFields.push({ phase: state.phase, endpoint: u.origin + u.pathname, method: args.method || 'GET', fields });
                } catch {}
              if (
                typeof cb === 'function' &&
                /getSystemInfo|getNetworkType|getLocation|getConnectedWifi|getLocalIPAddress|getScreenRecordingState|getUserProfile|getRiskControlFingerprint|enableAccelerometer|enableCompass|enableGyroscope|enableDeviceMotion|Soter/.test(
                  name
                )
              ) {
                const callback = cb;
                cb = r => {
                  if (state.responses.length < 1000)
                    state.responses.push({
                      phase: state.phase,
                      api: name,
                      type: args?.type,
                      errMsg: r?.errMsg,
                      keys: Object.keys(r || {})
                    });
                  return callback(r);
                };
              }
              return original.call(this, kind, from, name, args, cb);
            };
            const emit = host.emitToService;
            host.emitToService = function (name, ...args) {
              const key = state.phase + ':' + name;
              state.events[key] = (state.events[key] || 0) + 1;
              return emit.call(this, name, ...args);
            };
            window.addEventListener('wxa:traffic', event => {
              const r = event.detail;
              if (!['success', 'fail'].includes(r.state)) return;
              let data;
              try {
                data = JSON.parse(r.response);
              } catch {}
              const application = {};
              for (const k of ['success', 'code', 'error_code', 'errorCode', 'status'])
                if (['number', 'boolean'].includes(typeof data?.[k])) application[k] = data[k];
              if (state.responses.length < 2000)
                state.responses.push({ phase: state.phase, trafficId: r.id, state: r.state, status: r.statusCode, application });
            });
          }
        });
      });
      try {
        if ((await api('devices/' + d.id)).state !== 'stopped') throw Error('Existing preview; refusing takeover');
        await cdp.send('Debugger.enable');
        await cdp.send('Profiler.enable');
        await cdp.send('Profiler.startPreciseCoverage', { callCount: true, detailed: true });
        live = await api('devices/' + d.id + '/start', 'POST', { owner: 'full-diff-paths-' + d.id });
        await page.goto(base + live.url, { waitUntil: 'domcontentloaded' });
        await page.waitForFunction(() => window.__wxa_test_api__ && window.__wxaHost?.serviceWindow()?.wx, { timeout: 30000 });
        await page.waitForTimeout(5000);
        // Refuse state-changing signing/payment requests while preserving their original construction.
        await page.evaluate(() => {
          const denied = [
            '**/paycustomer/sign/deduct/**',
            '**/mallmember/member/autopay/purchase-process**',
            '**/cashier/directpay**',
            '**/api/wallet/nopass/**'
          ];
          for (const pattern of denied)
            window.__wxa_test_api__.route(pattern, () => {
              window.__diffAudit.guarded.push({ phase: window.__diffAudit.phase, pattern });
              return { status: 599, body: { code: 'AUDIT_BLOCKED', message: 'No real signing or payment in this verification' } };
            });
        });
        const snapshot = () =>
          page.evaluate(() => ({
            phase: window.__diffAudit.phase,
            route: window.__wxa_test_api__.currentPage()?.path,
            requestCount: window.__wxa_test_api__.requests().length,
            errors: window.__wxa_test_api__.errors().map(e => ({ api: e.api, message: e.message.slice(0, 220) }))
          }));
        row.steps.push({ ...(await snapshot()), action: 'homepage' });
        for (const target of process.env.WXA_PATHS
          ? Array.isArray(JSON.parse(process.env.WXA_PATHS))
            ? JSON.parse(process.env.WXA_PATHS)
            : JSON.parse(process.env.WXA_PATHS)[d.report]
          : paths[d.report]) {
          const step = { action: 'navigate original business route', target };
          row.steps.push(step);
          save();
          await page.evaluate(target => {
            window.__diffAudit.phase = target;
          }, target);
          try {
            step.navigation = await Promise.race([
              page.evaluate(async target => {
                const api = window.__wxa_test_api__;
                const clean = target.split('?')[0],
                  tabs = ['pages/my/index/index', 'pages/personal/personal', 'index/pages/mine/mine', 'pages/userCenter/index'];
                return tabs.includes(clean) ? api.switchTab('/' + target) : api.redirectTo('/' + target);
              }, target),
              new Promise(resolve => setTimeout(() => resolve({ errMsg: 'audit:navigation timeout' }), 18000))
            ]);
            await page.waitForTimeout(2500);
            step.before = await snapshot();
            if (d.report === 'xiaoxiang' && target.startsWith('feature-payment/'))
              step.commonParams = await page.evaluate(() => {
                try {
                  const c = window.__wxaHost.serviceWindow().require('feature-payment/8ad9.js').default.commonParams;
                  return {
                    keys: Object.keys(c || {}),
                    nb_fingerprint: { type: typeof c?.nb_fingerprint, nonEmpty: !!c?.nb_fingerprint, length: c?.nb_fingerprint?.length }
                  };
                } catch (e) {
                  return { error: e.message };
                }
              });
            // Controlled touch/scroll and text entry in rendered business controls; no sensor/native-event injection.
            const view = page.frames().find(f => f.name().startsWith('wxa-webview'));
            if (view) {
              const input = view.locator('input:visible').first();
              if (await input.count()) {
                const type = await input.getAttribute('type');
                const placeholder = (await input.getAttribute('placeholder')) || '';
                if (!/password|tel|number/.test(type || '') && !/手机|验证|密码/.test(placeholder)) {
                  await input
                    .fill('wxa-audit-query', { timeout: 1500 })
                    .then(() => {
                      step.typedSearchMarker = true;
                    })
                    .catch(() => {});
                }
              }
              await view
                .locator('body')
                .evaluate(el => el.scrollBy(0, 180))
                .catch(() => {});
              const body = await view.locator('body').boundingBox();
              if (body) {
                const x = body.x + Math.min(body.width / 2, 160),
                  y = body.y + Math.min(body.height / 2, 300);
                await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
                await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + 8, y: y - 45 }] });
                await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
                step.controlledTouch = true;
              }
              if (/login|personal|userCenter|mine|my\/index/.test(target)) {
                const button = view
                  .locator('wx-button')
                  .filter({ hasText: /^(微信登录|授权登录|立即登录|登录|获取用户信息)$/ })
                  .first();
                if (await button.count())
                  await button
                    .click({ timeout: 1500 })
                    .then(() => {
                      step.clickedBusinessLogin = true;
                    })
                    .catch(() => {});
              }
            }
            if (d.report === 'pdd') {
              await page.setViewportSize({ width: 1300, height: 950 });
              await page.waitForTimeout(400);
              await page.setViewportSize({ width: 1400, height: 1000 });
            }
            await page.waitForTimeout(2000);
            step.after = await snapshot();
            await page.screenshot({ path: path.join(output, d.report + '-path-' + row.steps.length + '.png') });
          } catch (e) {
            step.error = e.message.slice(0, 250);
          }
        }
        if (d.report === 'xiaoxiang') {
          // Call the unchanged original shared consumer with an unmistakable test card ID.
          // Requests are denied above: this validates construction only, never signing acceptance.
          row.memberConsumerDryRuns = await page.evaluate(async () => {
            window.__diffAudit.phase = 'controlled-original-member-sign-construction';
            const win = window.__wxaHost.serviceWindow(),
              result = [];
            for (const id of ['pages/skuDetail/4717.js', 'subPackages/comment/4717.js'])
              try {
                const m = win.require(id),
                  fn = m?.Service?.prototype?.getMemberSign;
                if (typeof fn !== 'function') {
                  result.push({ module: id, outcome: 'consumer not exported/loaded' });
                  continue;
                }
                const pending = fn.call(Object.create(m.Service.prototype), { cardId: 'AUDIT-NO-CONTRACT' });
                await Promise.race([
                  Promise.resolve(pending).then(
                    () => result.push({ module: id, outcome: 'completed; inspect guard' }),
                    e => result.push({ module: id, outcome: 'rejected', message: String(e?.message || e).slice(0, 150) })
                  ),
                  new Promise(resolve =>
                    setTimeout(() => {
                      result.push({ module: id, outcome: 'timeout' });
                      resolve();
                    }, 5000)
                  )
                ]);
              } catch (e) {
                result.push({ module: id, outcome: 'unavailable', message: e.message.slice(0, 160) });
              }
            return result;
          });
        }
        await page.waitForTimeout(2500);
        row.observation = await page.evaluate(() => structuredClone(window.__diffAudit));
        const coverage = await cdp.send('Profiler.takePreciseCoverage');
        row.moduleExecution = [];
        for (const script of coverage.result) {
          const source = sourceMap.get(script.scriptId);
          if (!source) continue;
          const definitions = [...source.matchAll(/define\(["']([^"']+)["']/g)];
          for (let i = 0; i < definitions.length; i++) {
            const m = definitions[i],
              start = m.index,
              end = definitions[i + 1]?.index ?? source.length;
            const name = m[1],
              text = source.slice(start, end);
            if (
              !/finger|jsguard|js-security|lightMiniApp|params-sign|login|cookie|JDReport|finance|yoda|4717|feature-payment|soter/i.test(
                name
              ) &&
              !/getRiskControlFingerprint|jsdfpVersion/.test(text) &&
              !(d.report === 'pdd' && /^(?:26|43|281|39|40|44|55|50|144|67|250)\.js$/.test(name))
            )
              continue;
            const funcs = script.functions.filter(f => f.ranges[0]?.startOffset >= start && f.ranges[0]?.startOffset < end);
            row.moduleExecution.push({
              module: name,
              compiledDefineSHA256: createHash('sha256').update(text).digest('hex'),
              compiledDefineBytes: Buffer.byteLength(text),
              functionCount: funcs.length,
              functionsCalled: funcs.filter(f => f.ranges[0]?.count > 0).length,
              signals: [
                'nb_fingerprint',
                'purchase-process',
                'h5st',
                'jsdfpVersion',
                'getRiskControlFingerprint',
                'getFingerPrint',
                'Soter',
                'x-auth-token',
                'openIdToken'
              ].filter(t => text.includes(t))
            });
          }
        }
      } catch (e) {
        row.executionError = e.message.slice(0, 500);
      } finally {
        await cdp.send('Debugger.disable').catch(() => {});
        await cdp.send('Profiler.stopPreciseCoverage').catch(() => {});
        if (live) await context.request.post(base + live.url + '__platform__/release', { data: '', timeout: 10000 }).catch(() => {});
        await context.close();
        save();
        console.log(
          JSON.stringify({
            report: d.report,
            steps: row.steps.length,
            serializer: row.serializer.length,
            consumers: row.consumerBreakpoints.length,
            error: row.executionError
          })
        );
      }
    }
  } finally {
    await browser.close();
  }
});
if (rows.some(r => r.executionError)) process.exitCode = 2;
