/** Read-only compatibility audit: a local fixture, real 3.18.2 SDK, no business orders or login. */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { chromium } from 'playwright';
import { DevServer } from '../packages/core/dist/index.mjs';

const { build } = createRequire(new URL('../packages/core/package.json', import.meta.url))('esbuild');

const output = path.resolve(process.env.WXA_AUDIT_OUTPUT || 'logs/audit-wx-reports');
fs.mkdirSync(output, { recursive: true });
const temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'wxa-api-audit-'));
const bundle = path.join(temporary, 'source.mjs');
await build({
  stdin: {
    contents: [
      "export {fingerprint, fingerprintCsv, fingerprintWindowInsets} from './packages/core/src/platform/fingerprints.ts';",
      "export {createSystemApis} from './packages/core/src/runtime/host/api/system.ts';",
      "export {createMiscApis} from './packages/core/src/runtime/host/api/misc.ts';",
      "export {ApiRegistry} from './packages/core/src/runtime/host/api/registry.ts';"
    ].join('\n'),
    resolveDir: process.cwd(),
    sourcefile: 'audit-entry.ts'
  },
  outfile: bundle,
  bundle: true,
  platform: 'node',
  format: 'esm',
  logLevel: 'silent'
});
const { fingerprint, fingerprintCsv, fingerprintWindowInsets, createSystemApis, createMiscApis, ApiRegistry } = await import(bundle);
const csv = process.env.WXA_FINGERPRINT_CSV || '/root/.codex/attachments/f1d5cae7-9fd3-47f8-b851-281a12f46a55/模版.csv';
const result = { generatedAt: new Date().toISOString(), baseLibVersion: '3.18.2', csv: null, source: {}, browser: {} };
result.scope =
  'Diagnostic observations, not a business E2E pass. Isolated source fixture; no production device writes. Fixture checkSession uses mock mode.';
result.packages = [];
const appsRoot = process.env.WXA_APPS_ROOT || '/root/wxa/apps/catalog';
for (const [name, appid, target] of [
  ['京东', 'wx91d27dbf599dff74', '900'],
  ['拼多多', 'wx32540bd863b27570', '1878'],
  ['美团', 'wxde8ac0a21135c07d', '1599'],
  ['小象超市', 'wx92916b3adca84096', '704']
]) {
  const file = path.join(appsRoot, appid, 'wxa.compiled.json');
  const manifest = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : null;
  result.packages.push({
    name,
    appid,
    target,
    installed: manifest?.version ?? null,
    matches: manifest?.version === target,
    manifestSha256: manifest ? createHash('sha256').update(fs.readFileSync(file)).digest('hex') : null
  });
}
const pdd = path.join(appsRoot, 'wx32540bd863b27570/app-service.js');
if (fs.existsSync(pdd)) {
  const source = fs.readFileSync(pdd, 'utf8');
  const begin = source.indexOf('function To(t)');
  const end = source.indexOf('var Do=', begin);
  const observed = begin >= 0 && end > begin ? Array.from(source.slice(begin, end).matchAll(/No\.es\("([^"\\]*)"\)/g), m => m[1]) : [];
  const expected =
    'sys batteryInfo networkType jsCode FKGJ cookie reportVersion uid reportTimestamp scene shareTicket app appVersion loginFlag apiLoginFlag accelerometerData deviceMotionData gyroscopeData location pages hooks move deviceInfo localip brightness modelMove enterOptions serialNum keysWmpf sCapture sRecord qUrl wxenv inputEvents ogid cpsSequence grsSequence hookFuncs rendererUserAgent record appLifeCL kbHeight mmWar sLink isOpenAccessibility wxSessionState'.split(
      ' '
    );
  result.pddSerializer = {
    count: observed.length,
    fields: observed,
    matchesReported46InOrder: JSON.stringify(expected) === JSON.stringify(observed),
    sourceSha256: createHash('sha256').update(source).digest('hex')
  };
}
if (fs.existsSync(csv)) {
  const parsed = fingerprintCsv(fs.readFileSync(csv, 'utf8'));
  const fields = {};
  const nested = {};
  const networkMismatch = { signalStrength: 0, hasSystemProxy: 0 };
  for (const template of parsed.templates) {
    for (const key of Object.keys(template.systemInfo)) fields[key] = (fields[key] || 0) + 1;
    for (const key of ['network', 'battery', 'location', 'wifi', 'safeArea']) {
      const value = template.systemInfo[key];
      if (value && typeof value === 'object') {
        for (const field of Object.keys(value)) nested[key + '.' + field] = (nested[key + '.' + field] || 0) + 1;
      }
    }
    const apis = createSystemApis({
      device: { ...template.systemInfo, ...fingerprintWindowInsets(template.systemInfo), fingerprint: template },
      baseLibVersion: '3.18.2',
      windowHeight: () => 700,
      screenTop: () => 0
    });
    const network = apis.getNetworkType({}, { api: 'getNetworkType' });
    for (const key of Object.keys(networkMismatch)) {
      const expected = template.systemInfo.network?.[key];
      if (expected !== undefined && network[key] !== expected) networkMismatch[key]++;
    }
  }
  result.csv = {
    total: parsed.total,
    unique: parsed.templates.length,
    duplicates: parsed.duplicates,
    errors: parsed.errors,
    fields,
    nested,
    networkMismatch
  };
}
const profile = fingerprint({
  user_agent: 'WXA-Audit-Template-UA/1.0',
  network: '5g',
  memory_size: '6144',
  system_info: {
    brand: 'AuditBrand',
    model: 'AuditPhone',
    system: 'Android 14',
    platform: 'android',
    version: '8.0.60',
    SDKVersion: '2.10.0',
    screenWidth: 390,
    screenHeight: 844,
    pixelRatio: 3,
    statusBarHeight: 47,
    safeArea: { top: 47, bottom: 810 },
    batteryLevel: 62,
    isCharging: false,
    network: { networkType: 'wifi', signalStrength: 37, hasSystemProxy: true },
    brightness: 0.23,
    rendererUserAgent: 'AuditRenderer/1.0',
    localip: '192.0.2.31',
    location: { latitude: 31.23, longitude: 121.47 },
    isOpenAccessibility: true,
    cameraAuthorized: 'denied'
  }
});
const device = { ...profile.systemInfo, ...fingerprintWindowInsets(profile.systemInfo), fingerprint: profile };
const registry = new ApiRegistry();
registry.register(createMiscApis('wxauditfixture', { mockLogin: false }));
registry.register(createSystemApis({ device, baseLibVersion: '3.18.2', windowHeight: () => 700, screenTop: () => 0 }));
for (const name of [
  'getDeviceInfo',
  'getAppBaseInfo',
  'getWindowInfo',
  'getSystemInfoSync',
  'getNetworkType',
  'getBatteryInfo',
  'getScreenBrightness',
  'getLocation',
  'getRendererUserAgent',
  'getLocalIPAddress',
  'getConnectedWifi',
  'getScreenRecordingState',
  'getRiskControlFingerprint',
  'startAccelerometer',
  'startDeviceMotionListening',
  'startGyroscope',
  'startCompass'
]) {
  const native =
    {
      startAccelerometer: 'enableAccelerometer',
      startDeviceMotionListening: 'enableDeviceMotionChangeListening',
      startGyroscope: 'enableGyroscope',
      startCompass: 'enableCompass'
    }[name] || name;
  result.source[name] = {
    nativeApi: native,
    registeredInSystemOrMisc: registry.has(native),
    result: await registry.invoke(native, native.startsWith('enable') ? { enable: true } : {}, {
      api: native,
      from: 'service',
      webviewId: 1
    })
  };
}
await registry.invoke('setScreenBrightness', { value: 0.41 }, { api: 'setScreenBrightness', from: 'service', webviewId: 1 });
result.source.brightnessAfterSet = await registry.invoke(
  'getScreenBrightness',
  {},
  { api: 'getScreenBrightness', from: 'service', webviewId: 1 }
);
const project = path.join(temporary, 'project');
fs.mkdirSync(path.join(project, 'pages/index'), { recursive: true });
for (const [name, value] of Object.entries({
  'project.config.json': { appid: 'wxauditfixture', compileType: 'miniprogram' },
  'app.json': {
    pages: ['pages/index/index'],
    requiredPrivateInfos: ['getLocation'],
    permission: { 'scope.userLocation': { desc: 'Local audit fixture' } }
  },
  'app.js': 'App({});',
  'pages/index/index.js': 'Page({data:{}});',
  'pages/index/index.wxml': '<view>API audit fixture</view>'
}))
  fs.writeFileSync(path.join(project, name), typeof value === 'string' ? value : JSON.stringify(value));
let server, browser;
try {
  server = new DevServer({
    projectPath: project,
    device,
    port: 0,
    host: '127.0.0.1',
    watch: false,
    setup: false,
    baseLibVersion: '3.18.2',
    runtimeDir: path.resolve('packages/core/dist/runtime'),
    logger: { log() {}, warn() {}, error() {} }
  });
  const base = await server.start();
  browser = await chromium.launch({
    executablePath: process.env.WXA_CHROME || '/root/.cache/ms-playwright/chromium-1248/chrome-linux64/chrome',
    args: ['--no-sandbox']
  });
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(base);
  await page.waitForFunction(() => window.__wxa_test_api__, undefined, { timeout: 20000 });
  await page.evaluate(() => window.__wxa_test_api__.ready);
  result.browser = await page.evaluate(async () => {
    const host = window.__wxaHost;
    const win = host.serviceWindow();
    const wx = win.wx;
    const records = [],
      native = [];
    const original = host.invoke;
    host.invoke = function (kind, from, api, args, callback) {
      native.push({ api, registered: host.api.has(api), ...(api === 'getSystemInfo' ? { args } : {}) });
      return original.call(this, kind, from, api, args, callback);
    };
    const serialize = value => {
      try {
        return JSON.parse(JSON.stringify(value));
      } catch {
        return String(value);
      }
    };
    const names = [
      'getSystemInfoSync',
      'getSystemInfo',
      'getSystemInfoAsync',
      'getDeviceInfo',
      'getWindowInfo',
      'getAppBaseInfo',
      'getAppAuthorizeSetting',
      'getSystemSetting',
      'getBatteryInfo',
      'getBatteryInfoSync',
      'getNetworkType',
      'getConnectedWifi',
      'getLocalIPAddress',
      'getRendererUserAgent',
      'getScreenBrightness',
      'getScreenRecordingState',
      'getRiskControlFingerprint',
      'getLocation',
      'getStorageInfoSync',
      'getClipboardData',
      'getUserProfile',
      'getLaunchOptionsSync',
      'getEnterOptionsSync',
      'startAccelerometer',
      'startDeviceMotionListening',
      'startGyroscope',
      'startCompass',
      'checkSession',
      'checkIsOpenAccessibility',
      'getDeviceBenchmarkInfo',
      'checkIsSupportSoterAuthentication',
      'checkIsSoterEnrolledInDevice'
    ];
    const sync = new Set(['getDeviceInfo', 'getWindowInfo', 'getAppBaseInfo', 'getAppAuthorizeSetting', 'getSystemSetting']);
    for (const name of names) {
      const start = native.length;
      let observed;
      if (typeof wx[name] !== 'function') observed = { outcome: 'missing-sdk-function' };
      else if (sync.has(name) || name.endsWith('Sync')) {
        try {
          observed = { outcome: 'returned', result: serialize(wx[name]()) };
        } catch (error) {
          observed = { outcome: 'threw', message: error.message };
        }
      } else {
        observed = await new Promise(resolve => {
          const timer = setTimeout(() => resolve({ outcome: 'no-result-2000ms' }), 2000);
          const done = (outcome, value) => {
            clearTimeout(timer);
            resolve({ outcome, result: serialize(value) });
          };
          try {
            const pending = wx[name]({
              ...(name === 'checkIsSoterEnrolledInDevice' ? { checkAuthMode: 'fingerPrint' } : {}),
              success: value => done('success', value),
              fail: value => done('fail', value)
            });
            // Some SDK APIs return a Promise instead of using the callback form.
            if (pending?.then)
              pending.then(
                value => done('success', value),
                value => done('fail', value)
              );
          } catch (error) {
            done('threw', { message: error.message });
          }
        });
      }
      records.push({ api: name, ...observed, native: native.slice(start) });
    }
    const eventNames = [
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
    ];
    const events = [];
    for (const api of eventNames) {
      const start = native.length;
      let calls = 0;
      const listener = () => {
        calls++;
      };
      try {
        if (typeof wx[api] !== 'function') events.push({ api, outcome: 'missing-sdk-function' });
        else {
          wx[api](listener);
          await new Promise(resolve => setTimeout(resolve, 50));
          events.push({ api, outcome: 'registered-only', callbacksIn50ms: calls, native: native.slice(start) });
          wx['off' + api.slice(2)]?.(listener);
        }
      } catch (error) {
        events.push({ api, outcome: 'threw', message: error.message });
      }
    }
    let canvas;
    try {
      const c = wx.createOffscreenCanvas({ type: '2d', width: 4, height: 4 });
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#ff0000';
      ctx.fillRect(0, 0, 4, 4);
      canvas = { outcome: 'drawn', pixel: Array.from(ctx.getImageData(0, 0, 1, 1).data) };
    } catch (error) {
      canvas = { outcome: 'threw', message: error.message };
    }
    const key = 'wxa-audit-storage';
    wx.setStorageSync(key, { isolatedFixture: true });
    const storageRoundtrip = serialize(wx.getStorageSync(key));
    wx.removeStorageSync(key);
    host.invoke = original;
    return {
      records,
      events,
      canvas,
      storageRoundtrip,
      logicalUserAgent: win.navigator.userAgent,
      errors: window.__wxa_test_api__.errors()
    };
  });
  result.browser.pageErrors = errors;
} finally {
  if (browser) await browser.close();
  if (server) await server.close();
  fs.rmSync(temporary, { recursive: true, force: true });
}
fs.writeFileSync(path.join(output, 'probe.json'), JSON.stringify(result, null, 2) + '\n');
console.log(
  JSON.stringify(
    {
      output: path.join(output, 'probe.json'),
      csv: result.csv && {
        total: result.csv.total,
        unique: result.csv.unique,
        errors: result.csv.errors.length
      },
      browser: result.browser.records?.length,
      canvas: result.browser.canvas,
      pageErrors: result.browser.pageErrors
    },
    null,
    2
  )
);
