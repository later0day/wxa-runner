/** Real platform devices + official SDK. Native-only/identity capabilities stay explicitly unverified. */
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { chromium } from 'playwright';
import { withPlatformOperator } from './lib/platform-operator.mjs';

const output = path.resolve(process.env.WXA_LIVE_AUDIT_OUTPUT || 'logs/live-fingerprint-audit');
const eventObserveMs = Number(process.env.WXA_EVENT_OBSERVE_MS || 20000);
if (!Number.isFinite(eventObserveMs) || eventObserveMs < 0 || eventObserveMs > 60000)
  throw new Error('WXA_EVENT_OBSERVE_MS must be between 0 and 60000');
const plan = JSON.parse(fs.readFileSync(path.join(output, 'plan.json'), 'utf8'));
const results = [];
const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const save = () => fs.writeFileSync(path.join(output, 'devices.json'), JSON.stringify(results, null, 2) + '\n');
await withPlatformOperator(async ({ api, token, base }) => {
  const browser = await chromium.launch({
    executablePath: process.env.WXA_CHROME || '/root/.cache/ms-playwright/chromium-1248/chrome-linux64/chrome',
    args: ['--no-sandbox']
  });
  try {
    for (const device of plan.devices) {
      const row = { ...device, checkedAt: new Date().toISOString(), pageErrors: [] };
      results.push(row);
      save();
      const context = await browser.newContext({ viewport: { width: 1440, height: 1100 } });
      await context.addCookies([{ name: 'wxa_admin', value: token, url: base, httpOnly: true, sameSite: 'Strict' }]);
      const page = await context.newPage();
      page.on('pageerror', e => row.pageErrors.push(e.message.slice(0, 300)));
      page.on('crash', () => {
        row.crashed = true;
      });
      await page.addInitScript(() => {
        let host;
        Object.defineProperty(window, '__wxaHost', {
          configurable: true,
          get: () => host,
          set(value) {
            host = value;
            const state = (window.__audit = {
              phase: 'business',
              businessCalls: {},
              probeCalls: {},
              businessSystemPropertyCalls: {},
              businessResults: {},
              businessRequests: [],
              events: {}
            });
            const invoke = host.invoke;
            host.invoke = function (kind, from, name, args, callback) {
              const counts = state.phase === 'business' ? state.businessCalls : state.probeCalls;
              counts[name] = (counts[name] || 0) + 1;
              if (state.phase === 'business' && name === 'getSystemInfo')
                state.businessSystemPropertyCalls[args?.type || '(aggregate)'] =
                  (state.businessSystemPropertyCalls[args?.type || '(aggregate)'] || 0) + 1;
              // Observe the native boundary without wrapping public wx functions.
              // Preserve callbacks/return values and never export business tokens.
              if (state.phase === 'business') {
                if (/^createRequestTask(?:Async)?$/.test(name)) {
                  try {
                    const url = new URL(args.url);
                    const keys = new Set([...url.searchParams.keys(), ...Object.keys(args.header || {}).map(k => k.toLowerCase())]);
                    const inspect = (value, depth = 0) => {
                      if (depth > 6 || !value || typeof value !== 'object') return;
                      for (const [key, data] of Object.entries(value)) {
                        keys.add(key);
                        inspect(data, depth + 1);
                      }
                    };
                    let body = args.data;
                    let bodyEncoding = typeof body === 'object' && body !== null ? 'object' : 'none';
                    if (typeof body === 'string') {
                      try {
                        body = JSON.parse(body);
                        bodyEncoding = 'json';
                      } catch {
                        bodyEncoding = /^[A-Za-z_][\w.-]*=/.test(body) ? 'form' : 'opaque';
                        body = bodyEncoding === 'form' ? Object.fromEntries(new URLSearchParams(body)) : null;
                      }
                    }
                    inspect(body);
                    const selected = [...keys].filter(k =>
                      /^(?:h5st|rfp|anti[-_]content|3ak|nb_fingerprint|fingerprint|wxFingerprintToken|wxMtgsigToken|mtgsig|eid|pfb|signPlatform|latitude|longitude)$/i.test(
                        k
                      )
                    );
                    if (state.businessRequests.length < 500)
                      state.businessRequests.push({
                        endpoint: url.origin + url.pathname,
                        method: args.method || 'GET',
                        fields: selected,
                        bodyRepresentation: bodyEncoding,
                        // Opaque encoded payloads are not interpreted as missing fields.
                        opaqueBody: bodyEncoding === 'opaque'
                      });
                  } catch {
                    /* malformed URL is reported by the real request implementation */
                  }
                }
                if (
                  /^(?:getSystemInfo|getSystemInfoSync|getSystemInfoAsync|getDeviceInfo|getWindowInfo|getAppBaseInfo|getNetworkType|getBatteryInfo|getScreenBrightness|getConnectedWifi|getLocalIPAddress|getLocation|checkIsOpenAccessibility|getRiskControlFingerprint|getScreenRecordingState|enableAccelerometer|enableGyroscope|enableCompass|enableDeviceMotionChangeListening)$/.test(
                    name
                  ) &&
                  typeof callback === 'function'
                ) {
                  const original = callback;
                  callback = result => {
                    const key = name + (args?.type ? ':' + args.type : '');
                    const samples = (state.businessResults[key] ||= []);
                    if (samples.length < 5 && result && typeof result === 'object') {
                      const allowed =
                        /^(?:getSystemInfo|getSystemInfoSync|getSystemInfoAsync|getDeviceInfo|getWindowInfo|getAppBaseInfo|getNetworkType|getBatteryInfo|getScreenBrightness)$/.test(
                          name
                        );
                      samples.push(allowed ? JSON.parse(JSON.stringify(result)) : { errMsg: result.errMsg, keys: Object.keys(result) });
                    }
                    return original(result);
                  };
                }
              }
              return invoke.call(this, kind, from, name, args, callback);
            };
            const emit = host.emitToService;
            host.emitToService = function (name, ...args) {
              state.events[name] = (state.events[name] || 0) + 1;
              return emit.call(this, name, ...args);
            };
          }
        });
      });
      let live;
      try {
        const original = await api('devices/' + device.id);
        if (original.state !== 'stopped') throw new Error('Existing preview; audit does not take over this device');
        row.template = original.fingerprint;
        row.templateHashBefore = digest(original.fingerprint);
        const started = Date.now();
        live = await api('devices/' + device.id + '/start', 'POST', { owner: 'fingerprint-audit-' + device.id });
        await page.goto(base + live.url, { timeout: 45000 });
        await page.waitForFunction(() => window.__wxa_test_api__, undefined, { timeout: 30000 });
        await page.waitForFunction(() => window.__wxaHost?.serviceWindow()?.wx?.getDeviceInfo, undefined, { timeout: 30000 });
        row.sdkAvailableMs = Date.now() - started;
        await Promise.race([
          page
            .evaluate(() => window.__wxa_test_api__.ready)
            .then(() => {
              row.runnerReady = true;
            }),
          new Promise(resolve => setTimeout(resolve, 15000))
        ]);
        await page.waitForTimeout(Number(process.env.WXA_BUSINESS_OBSERVE_MS || 3000));
        row.business = await page.evaluate(() => ({
          trace: structuredClone(window.__audit),
          route: window.__wxa_test_api__.currentPage()?.path,
          errors: window.__wxa_test_api__.errors().map(e => ({ api: e.api, message: e.message.slice(0, 250) })),
          requestCount: window.__wxa_test_api__.requests().length
        }));
        await page.screenshot({ path: path.join(output, device.id + '.png') });
        await page.evaluate(ms => {
          window.__auditObserveMs = ms;
        }, eventObserveMs);
        row.observed = await page.evaluate(async () => {
          const host = window.__wxaHost,
            win = host.serviceWindow(),
            wx = win.wx;
          window.__audit.phase = 'probe';
          const records = {};
          const plain = x => {
            try {
              return JSON.parse(JSON.stringify(x));
            } catch {
              return String(x);
            }
          };
          const ask = (name, args = {}) =>
            new Promise(resolve => {
              if (typeof wx[name] !== 'function') {
                resolve({ outcome: 'missing-sdk-function' });
                return;
              }
              const timer = setTimeout(() => resolve({ outcome: 'timeout' }), name === 'request' ? 18000 : 2500);
              const done = (outcome, value) => {
                clearTimeout(timer);
                resolve({ outcome, value: plain(value) });
              };
              try {
                const p = wx[name]({ ...args, success: r => done('success', r), fail: r => done('fail', r) });
                if (p?.then)
                  p.then(
                    r => done('success', r),
                    r => done('fail', r)
                  );
              } catch (e) {
                done('throw', { message: e.message });
              }
            });
          for (const name of [
            'getSystemInfoSync',
            'getDeviceInfo',
            'getWindowInfo',
            'getAppBaseInfo',
            'getAppAuthorizeSetting',
            'getSystemSetting',
            'getBatteryInfoSync',
            'getStorageInfoSync',
            'getLaunchOptionsSync',
            'getEnterOptionsSync',
            'getAccountInfoSync'
          ]) {
            try {
              records[name] = { outcome: 'returned', value: plain(wx[name]()) };
            } catch (e) {
              records[name] = { outcome: 'throw', message: e.message };
            }
          }
          const registrations = [],
            cleanup = [];
          for (const name of [
            'onNetworkStatusChange',
            'onAccelerometerChange',
            'onDeviceMotionChange',
            'onGyroscopeChange',
            'onCompassChange',
            'onUserCaptureScreen',
            'onScreenRecordingStateChanged',
            'onMemoryWarning',
            'onKeyboardHeightChange',
            'onAppShow',
            'onAppHide',
            'onWindowResize'
          ]) {
            let count = 0;
            const row = { api: name, outcome: 'registered-only', callbacks: 0, invalid: 0 };
            const fn = value => {
              count++;
              row.callbacks = count;
              const valid =
                name === 'onAccelerometerChange'
                  ? ['x', 'y', 'z'].every(k => Number.isFinite(value?.[k]))
                  : name === 'onScreenRecordingStateChanged'
                    ? ['start', 'stop'].includes(value?.state)
                    : true;
              if (!valid) row.invalid++;
              row.outcome = row.invalid ? 'invalid-event' : 'observed-event';
            };
            try {
              wx[name](fn);
              cleanup.push(() => wx['off' + name.slice(2)]?.(fn));
              registrations.push(row);
            } catch (e) {
              registrations.push({ api: name, outcome: 'throw', message: e.message });
            }
          }

          const sensorStarts = ['startAccelerometer', 'startGyroscope', 'startCompass', 'startDeviceMotionListening'];
          for (const name of [
            'getSystemInfo',
            'getSystemInfoAsync',
            'getNetworkType',
            'getBatteryInfo',
            'getScreenBrightness',
            'getRendererUserAgent',
            'startWifi',
            'getConnectedWifi',
            'stopWifi',
            'getLocalIPAddress',
            'getLocation',
            'checkIsOpenAccessibility',
            'getDeviceBenchmarkInfo',
            'getScreenRecordingState',
            'getRiskControlFingerprint',
            'getUserProfile',
            'checkSession',
            'checkIsSupportSoterAuthentication',
            'checkIsSoterEnrolledInDevice',
            'startSoterAuthentication',
            ...sensorStarts
          ]) {
            records[name] = await ask(name, {
              desc: '设备指纹验收',
              type: 'wgs84',
              checkAuthMode: 'fingerPrint',
              requestAuthModes: ['fingerPrint'],
              challenge: 'local-audit',
              authContent: 'local-audit'
            });
          }
          const originalBrightness = records.getScreenBrightness.value?.value;
          const setBrightness = await ask('setScreenBrightness', { value: 0.37 });
          const changedBrightness = await ask('getScreenBrightness');
          if (typeof originalBrightness === 'number') await ask('setScreenBrightness', { value: originalBrightness });
          const oldClip = await ask('getClipboardData');
          const clipboardSet = await ask('setClipboardData', { data: 'wxa-device-audit' }),
            clipboardRead = await ask('getClipboardData');
          await ask('setClipboardData', { data: oldClip.value?.data || '' });
          const key = '__wxa_fingerprint_audit_' + Date.now();
          wx.setStorageSync(key, { marker: 'isolated-device' });
          const storage = plain(wx.getStorageSync(key));
          wx.removeStorageSync(key);
          let canvas;
          try {
            const c = wx.createOffscreenCanvas({ type: '2d', width: 2, height: 2 }),
              ctx = c.getContext('2d');
            ctx.fillStyle = '#ff0000';
            ctx.fillRect(0, 0, 2, 2);
            canvas = Array.from(ctx.getImageData(0, 0, 1, 1).data);
          } catch (e) {
            canvas = { error: e.message };
          }
          // Register before start; keep sampling/listeners alive for a measured
          // window. Do not inject screen, memory or hardware events.
          const eventObservationStarted = Date.now();
          await new Promise(resolve => setTimeout(resolve, Math.max(0, Math.min(60000, Number(window.__auditObserveMs) || 0))));
          const eventObservationMs = Date.now() - eventObservationStarted;
          for (const name of ['stopAccelerometer', 'stopGyroscope', 'stopCompass', 'stopDeviceMotionListening'])
            records[name] = await ask(name);
          for (const remove of cleanup) remove();
          const nativeProfile = await host.api.invoke(
            'getUserProfile',
            {},
            { api: 'getUserProfile', from: 'service', webviewId: host.currentPage()?.id || 1 }
          );
          const diagnostics = {
            nativeProfileProvider: {
              scope: 'native handler only; bypasses SDK tap gate, not a successful public API call',
              errMsg: nativeProfile?.errMsg,
              keys: Object.keys(nativeProfile || {})
            },
            missingSources: {
              location: !host.device.fingerprint?.systemInfo?.location && !host.device.fingerprint?.systemInfo?.locations,
              wifi: !host.device.fingerprint?.systemInfo?.wifi,
              localIPAddress: !host.device.fingerprint?.systemInfo?.localIPAddress && !host.device.fingerprint?.systemInfo?.localip
            },
            sensorEnvironment: {
              secureContext: isSecureContext,
              deviceMotionEvent: typeof DeviceMotionEvent,
              deviceOrientationEvent: typeof DeviceOrientationEvent
            },
            eventObservationMs,
            syntheticEventsInjected: false
          };
          const request = await ask('request', { url: 'https://httpbin.org/anything/wxa-fingerprint-audit', timeout: 15000 });
          // Keep only echo headers/IP; no business tokens or payloads are exported.
          const data = request.value?.data;
          const echo = {
            outcome: request.outcome,
            statusCode: request.value?.statusCode,
            origin: data?.origin,
            userAgent: data?.headers?.['User-Agent'],
            referer: data?.headers?.Referer,
            error: request.value?.errMsg
          };
          return {
            records,
            diagnostics,
            stateChecks: { setBrightness, changedBrightness, clipboardSet, clipboardRead, storage, canvas },
            registrations,
            logicalUserAgent: win.navigator.userAgent,
            echo,
            serviceWorkerControlled: !!navigator.serviceWorker.controller
          };
        });
        const view = page.frames().find(f => f.name().startsWith('wxa-webview'));
        row.renderer = view
          ? await view.evaluate(async () => {
              let echo;
              try {
                const r = await fetch('https://httpbin.org/anything/wxa-renderer-audit', { signal: AbortSignal.timeout(15000) }),
                  d = await r.json();
                echo = { status: r.status, origin: d.origin, userAgent: d.headers?.['User-Agent'], referer: d.headers?.Referer };
              } catch (e) {
                echo = { error: e.message };
              }
              return { userAgent: navigator.userAgent, serviceWorkerControlled: !!navigator.serviceWorker.controller, echo };
            })
          : { missing: true };
        row.serverTraffic = (await api('devices/' + device.id + '/traffic'))
          .filter(r => /httpbin\.org/.test(r.url))
          .map(r => ({
            method: r.method,
            proxyId: r.proxyId,
            status: r.statusCode || r.status,
            error: r.error,
            scope: r.url.includes('wxa-renderer-audit') ? 'renderer' : r.url.includes('wxa-fingerprint-audit') ? 'wx.request' : 'other'
          }));
        row.templateHashAfter = digest((await api('devices/' + device.id)).fingerprint);
        await page.evaluate(async () => {
          await window.__wxaStorageSaved;
        });
      } catch (e) {
        row.failure = String(e.message)
          .replace(/\w+:\/\/[^@\s]+@/g, 'proxy://***@')
          .slice(0, 800);
      } finally {
        if (live) {
          await context.setOffline(false).catch(() => {});
          // Releasing only this lease cannot stop a newer user takeover.
          const released = await context.request
            .post(base + live.url + '__platform__/release', { data: '', timeout: 10000 })
            .catch(() => undefined);
          if (!released?.ok()) row.stopError = 'Audit lease release was not confirmed';
          await context.close();
        } else await context.close();
        save();
        console.log(
          JSON.stringify({
            name: row.name,
            ready: row.runnerReady,
            sdkMs: row.sdkAvailableMs,
            failure: row.failure,
            echo: row.observed?.echo?.statusCode,
            rendererEcho: row.renderer?.echo?.status,
            businessErrors: row.business?.errors.length
          })
        );
      }
    }
  } finally {
    await browser.close();
  }
});
