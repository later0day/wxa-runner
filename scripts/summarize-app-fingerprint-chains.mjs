/** Join report-specific API inventory, actual original-app reads and redacted wire observations. */
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { isDeepStrictEqual as equal } from 'node:util';
const input = path.resolve(process.env.WXA_CHAIN_OUTPUT || 'logs/app-fingerprint-chains');
const output = path.resolve(process.env.WXA_CHAIN_REPORT || 'reports/platform/app-fingerprint-chains-2026-12-10');
fs.mkdirSync(output, { recursive: true });
const records = JSON.parse(fs.readFileSync(path.join(input, 'devices.json'), 'utf8'));
const plan = JSON.parse(fs.readFileSync(path.join(input, 'plan.json'), 'utf8'));
const coverage = JSON.parse(fs.readFileSync(path.join(input, 'coverage.json'), 'utf8'));
const requests = JSON.parse(fs.readFileSync(path.join(input, 'requests.json'), 'utf8'));
const events = JSON.parse(fs.readFileSync(path.join(input, 'events.json'), 'utf8'));
const serializer = JSON.parse(fs.readFileSync(path.join(input, 'pdd-serializer.json'), 'utf8'));
const inventory = JSON.parse(fs.readFileSync('reports/platform/wx-api-audit-2026-12-10/report-api-inventory.json', 'utf8'));
const pddFields = JSON.parse(fs.readFileSync('reports/platform/wx-api-audit-2026-12-10/pdd-fields.json', 'utf8')).fields;
const { parse } = createRequire(new URL('../packages/core/package.json', import.meta.url))('acorn');
const moduleMarkers = {
  jd: [
    'common/finger-report/index.js',
    'common/finger-report/fm.min-1.1.2.6.js',
    'common/request/params-sign.js',
    'miniprogram_npm/@legos/js-security-jdxcx/index.js'
  ],
  pdd: ['libs/lightMiniApp.js', '43.js', '7.js', '26.js'],
  xiaoxiang: ['b07c.js', 'd3d9.js', '8328.js', '5095.js', '508f.js', 'b851.js', 'd9d2.js', 'c0f2.js']
};
function modules(record) {
  const root = path.resolve(process.env.WXA_APPS_ROOT || '/root/wxa/apps/catalog', record.appid);
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'wxa.compiled.json'), 'utf8'));
  if (manifest.appid !== record.appid || String(manifest.version) !== String(record.version))
    throw new Error('Compiled package identity/version mismatch: ' + record.appid);
  const files = [
    'app-service.js',
    ...manifest.serviceFiles.filter(f => record.report === 'xiaoxiang' && /feature-payment\/|(?:skuDetail|comment)\//.test(f))
  ];
  const found = [];
  for (const file of [...new Set(files)]) {
    const text = fs.readFileSync(path.join(root, file), 'utf8');
    const ast = parse(text, { ecmaVersion: 'latest', allowReturnOutsideFunction: true });
    for (const node of ast.body) {
      const call = node.type === 'ExpressionStatement' ? node.expression : null;
      if (
        call?.type !== 'CallExpression' ||
        call.callee.name !== 'define' ||
        typeof call.arguments[0]?.value !== 'string' ||
        !call.arguments[1]
      )
        continue;
      const id = call.arguments[0].value,
        code = text.slice(call.arguments[1].start, call.arguments[1].end);
      const selected =
        (moduleMarkers[record.report] || []).includes(id) ||
        (record.report === 'meituan' && /jsdfpVersion|jsguard|Soter|getRiskControlFingerprint/.test(code)) ||
        (record.report === 'xiaoxiang' && file !== 'app-service.js' && /nb_fingerprint|purchase-process/.test(code));
      if (!selected) continue;
      found.push({
        file,
        module: id,
        sha256: createHash('sha256').update(code).digest('hex'),
        signals: [
          'h5st',
          'getFingerPrint',
          'getFingerAsync',
          'fingerPrintData',
          'getRiskControlFingerprint',
          'Soter',
          'nb_fingerprint',
          'purchase-process',
          'signPlatform'
        ].filter(s => code.includes(s))
      });
    }
  }
  return found;
}
const alias = {
  getDeviceInfo: ['getSystemInfo:deviceInfo'],
  getAppBaseInfo: ['getSystemInfo:appBaseInfo'],
  getWindowInfo: ['getSystemInfo:windowInfo'],
  getStorageInfoSync: ['getStorageInfo'],
  createOffscreenCanvas: []
};
const skipGeometry = new Set(['windowHeight', 'windowWidth', 'safeArea', 'screenTop', 'statusBarHeight']);
const apps = [];
for (const record of records) {
  const spec = plan.devices.find(d => d.id === record.id),
    trace = record.business?.trace || {},
    observed = record.observed;
  const apiValues = Object.fromEntries(Object.entries(observed.records).map(([k, r]) => [k, r.value]));
  const compare = [];
  for (const [api, samples] of Object.entries(trace.businessResults || {})) {
    const [name, type] = api.split(':');
    let expected = apiValues[name];
    if (name === 'getSystemInfo') {
      const group = {
        deviceInfo: 'getDeviceInfo',
        appBaseInfo: 'getAppBaseInfo',
        windowInfo: 'getWindowInfo',
        systemSetting: 'getSystemSetting'
      }[type];
      expected = group ? apiValues[group] : type?.endsWith('Authorized') ? apiValues.getAppAuthorizeSetting : apiValues.getSystemInfoSync;
    }
    if (!expected) continue;
    samples.forEach((sample, index) => {
      for (const [field, actual] of Object.entries(sample)) {
        if (field === 'errMsg' || skipGeometry.has(field) || !Object.hasOwn(expected, field)) continue;
        compare.push({
          api,
          sample: index,
          field,
          matched: equal(actual, expected[field]),
          ...(equal(actual, expected[field]) ? {} : { actual, expected: expected[field] })
        });
      }
    });
  }
  const apiMatrix = inventory.reports[spec.report].apis.map(api => {
    let probe = observed.records[api];
    const event = observed.registrations.find(r => r.api === api);
    if (event) probe = event;
    if (api === 'createOffscreenCanvas')
      probe = { outcome: equal(observed.stateChecks.canvas, [255, 0, 0, 255]) ? 'pixel-matched' : 'failed' };
    if (api === 'setClipboardData') probe = observed.stateChecks.clipboardSet;
    if (api === 'getClipboardData') probe = observed.stateChecks.clipboardRead;
    if (['getStorageSync', 'setStorageSync'].includes(api))
      probe = { outcome: observed.stateChecks.storage?.marker === 'isolated-device' ? 'roundtrip-matched' : 'failed' };
    const extra = events.find(e => e.id === record.id);
    if (api === 'setKeepScreenOn')
      probe = {
        outcome:
          extra?.wake?.acquire.outcome === 'success' && extra?.wake?.release.outcome === 'success' ? 'acquired-and-released' : 'failed'
      };
    if (
      api === 'onNetworkStatusChange' &&
      extra?.networkEvents?.some(e => e.isConnected === false) &&
      extra.networkEvents.some(e => e.isConnected === true)
    )
      probe = { outcome: 'delivered-offline-and-online' };
    const names = [api, ...(alias[api] || [])];
    if (['getSystemInfoSync', 'getSystemInfoAsync'].includes(api)) names.push('getSystemInfo');
    const businessNativeEvidence = Object.fromEntries(
      names
        .filter(n => trace.businessCalls?.[n] || trace.businessResults?.[n])
        .map(n => [n, trace.businessCalls?.[n] || trace.businessResults[n].length])
    );
    return {
      api,
      probe: probe
        ? { outcome: probe.outcome, ...(probe.outcome === 'fail' ? { error: probe.value?.errMsg } : {}) }
        : { outcome: 'not-probed' },
      businessNativeEvidence,
      attribution: ['getSystemInfoSync', 'getSystemInfoAsync', 'getSystemInfo'].includes(api)
        ? 'Shared native entry: exact public variant cannot be inferred from native calls.'
        : 'Native observation does not prove every business branch or event source.'
    };
  });
  const request = requests.find(r => r.id === record.id);
  const fieldStats = {};
  for (const r of request?.observation?.requests || [])
    for (const field of r.fields) {
      const stat = (fieldStats[field.name] ||= { present: 0, nonEmpty: 0 });
      stat.present++;
      if (field.nonEmpty) stat.nonEmpty++;
    }
  const c = coverage.devices.find(d => d.id === record.id);
  apps.push({
    id: record.id,
    name: record.name,
    report: spec.report,
    appid: record.appid,
    version: record.version,
    proxyId: record.proxyId,
    model: record.model,
    checkedAt: record.checkedAt,
    observeMs: 15000,
    runnerReady: record.runnerReady,
    sdkAvailableMs: record.sdkAvailableMs,
    route: record.business?.route,
    sourceFieldChecks: c.fields.length,
    sourceMismatches: c.mismatchCount,
    snapshotUnchanged: c.snapshotUnchanged,
    uaMatches: [c.logicalUaMatches, c.rendererUaMatches, c.rendererApiUaMatches],
    wxEcho: record.observed.echo,
    rendererEcho: record.renderer.echo,
    nativeReadChecks: compare,
    nativeReadMismatches: compare.filter(r => !r.matched).length,
    nativeSampleLimitPerGroup: 5,
    apiMatrix,
    requestFieldStats: fieldStats,
    requestCount: request?.observation?.requestCount,
    requestEvidence: request?.observation,
    sourceModules: modules({ ...record, report: spec.report })
  });
}
const fieldCategories = {
  template: ['sys', 'batteryInfo', 'networkType', 'deviceInfo', 'brightness', 'rendererUserAgent'],
  runtime: ['cookie', 'scene', 'pages', 'enterOptions', 'wxenv', 'reportTimestamp', 'reportVersion'],
  missingConfiguration: ['location', 'localip', 'isOpenAccessibility'],
  nativeUnavailable: [
    'accelerometerData',
    'deviceMotionData',
    'gyroscopeData',
    'serialNum',
    'keysWmpf',
    'sCapture',
    'sRecord',
    'cpsSequence',
    'grsSequence',
    'mmWar'
  ],
  identity: ['uid', 'loginFlag', 'apiLoginFlag', 'shareTicket', 'ogid', 'wxSessionState'],
  integrity: ['hooks', 'hookFuncs', 'FKGJ']
};
const pddMatrix = pddFields.map(f => ({
  ...f,
  sourceStatus: Object.entries(fieldCategories).find(([, list]) => list.includes(f.field))?.[0] || 'businessContextOrInteraction',
  serializerInput: serializer.samples.map(sample => {
    const item = sample.fields.find(input => input.field === f.field);
    if (!item) throw new Error('Missing serializer field observation: ' + f.field);
    const { value: _value, ...metadata } = item;
    return metadata;
  }),
  wireVerification: 'Original serializer input observed. Encoded wire payload not decoded; service success is not per-field acceptance.'
}));
const pddRecord = records.find(r => r.appid === 'wx32540bd863b27570');
const pddValues = pddRecord.observed.records;
const serializerChecks = [];
for (const [index, sample] of serializer.samples.entries()) {
  const f = Object.fromEntries(sample.fields.map(field => [field.field, field]));
  for (const name of ['sys', 'deviceInfo']) {
    const expected = pddValues[name === 'sys' ? 'getSystemInfoSync' : 'getDeviceInfo'].value;
    for (const [key, value] of Object.entries(f[name].value))
      if (Object.hasOwn(expected, key) && !skipGeometry.has(key) && !['safeAreaStr', 'errMsg'].includes(key))
        serializerChecks.push({ sample: index, field: name + '.' + key, matched: equal(value, expected[key]) });
  }
  const battery = value => Object.fromEntries(Object.entries(value).filter(([key]) => key !== 'errMsg'));
  for (const [field, matched] of [
    ['batteryInfo', equal(battery(f.batteryInfo.value), battery(pddValues.getBatteryInfo.value))],
    ['networkType.data', f.networkType.value.data === pddValues.getNetworkType.value.networkType],
    ['networkType.hasSystemProxy', f.networkType.value.hasSystemProxy === pddValues.getNetworkType.value.hasSystemProxy],
    ['brightness', Number(f.brightness.value) === pddValues.getScreenBrightness.value.value],
    ['rendererUserAgent', f.rendererUserAgent.value === pddRecord.template.userAgent]
  ])
    serializerChecks.push({ sample: index, field, matched });
}
serializer.valueChecks = serializerChecks;
serializer.valueMismatches = serializerChecks.filter(row => !row.matched).length;
fs.writeFileSync(path.join(output, 'pdd-serializer.json'), JSON.stringify(serializer, null, 2) + '\n');
const result = {
  checkedAt: new Date().toISOString(),
  scope:
    'Four newly created exact-app/version devices. Original app native-read observations, SDK probes and wire metadata are separate evidence. No payment or real login.',
  apps,
  pdd46: pddMatrix,
  sourceFieldChecks: apps.reduce((n, a) => n + a.sourceFieldChecks, 0),
  sourceMismatches: apps.reduce((n, a) => n + a.sourceMismatches, 0),
  nativeReadChecks: apps.reduce((n, a) => n + a.nativeReadChecks.length, 0),
  nativeReadMismatches: apps.reduce((n, a) => n + a.nativeReadMismatches, 0)
};
fs.writeFileSync(path.join(output, 'matrix.json'), JSON.stringify(result, null, 2) + '\n');
if (
  apps.length !== 4 ||
  !serializer.samples.length ||
  serializer.valueMismatches ||
  result.sourceMismatches ||
  result.nativeReadMismatches ||
  apps.some(a => a.apiMatrix.some(row => row.probe.outcome === 'not-probed'))
)
  throw new Error(
    'Audit evidence incomplete or observed fingerprint values disagree; inspect matrix.json. Unsupported capabilities remain failures, not passes.'
  );
console.log(
  JSON.stringify({
    apps: apps.length,
    sourceFieldChecks: result.sourceFieldChecks,
    sourceMismatches: result.sourceMismatches,
    nativeReadChecks: result.nativeReadChecks,
    nativeReadMismatches: result.nativeReadMismatches
  })
);
