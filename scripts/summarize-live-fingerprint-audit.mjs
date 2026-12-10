import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { isDeepStrictEqual as equal } from 'node:util';
const output = path.resolve(process.env.WXA_LIVE_AUDIT_OUTPUT || 'logs/live-fingerprint-audit');
const records = JSON.parse(fs.readFileSync(path.join(output, 'devices.json'), 'utf8'));
const derived = new Set(['safeArea', 'windowWidth', 'windowHeight', 'statusBarHeight', 'screenTop']);
const evaluate = (f, info, windowInfo, app, permissions, network) =>
  Object.entries(f.systemInfo).map(([field, source]) => {
    let expected = source,
      policy = 'template';
    if (field === 'SDKVersion') {
      expected = '3.18.2';
      policy = 'actual-runtime-version';
    }
    if (field === 'errMsg') return { field, policy: 'protocol-metadata', status: 'not-a-fingerprint-field' };
    if (field === 'memorySize') {
      expected = f.memorySize;
      policy = 'standalone-memory-column';
    }
    if (derived.has(field)) {
      expected = windowInfo[field];
      policy = 'shell-derived-geometry';
    }
    if (field === 'network') {
      const { errMsg: _message, ...data } = network;
      expected = { ...source, ...data };
      policy = 'normalized-network-and-actual-proxy';
    }
    if (field.endsWith('Authorized')) {
      expected = typeof source === 'boolean' ? source : source === 'authorized';
      policy = 'legacy-boolean-modern-enum';
    }
    const actual = info[field];
    const match = equal(actual, expected);
    const row = { field, policy, status: match ? 'matched' : 'mismatch', source, expected, actual };
    if (field.endsWith('Authorized') && permissions) {
      const modern = typeof source === 'boolean' ? (source ? 'authorized' : 'denied') : source;
      if (permissions[field] !== modern) {
        row.status = 'mismatch';
        row.modernActual = permissions[field];
        row.modernExpected = modern;
      }
    }
    if (
      ['enableDebug', 'version', 'language', 'fontSizeSetting', 'fontSizeScaleFactor', 'translateLanguage', 'appName', 'host'].includes(
        field
      ) &&
      app &&
      !equal(app[field], expected)
    ) {
      row.status = 'mismatch';
      row.dedicatedActual = app[field];
    }
    return row;
  });
const rows = records.map(d => {
  const r = d.observed?.records || {},
    value = name => r[name]?.value || {};
  const fields = evaluate(
    d.template,
    value('getSystemInfoSync'),
    value('getWindowInfo'),
    value('getAppBaseInfo'),
    value('getAppAuthorizeSetting'),
    value('getNetworkType')
  );
  const ua = d.template.userAgent;
  const mismatch = fields.filter(f => f.status === 'mismatch');
  const s = d.observed?.stateChecks;
  return {
    id: d.id,
    name: d.name,
    appid: d.appid,
    version: d.version,
    proxyId: d.proxyId,
    model: d.model,
    runnerReady: d.runnerReady,
    sdkAvailableMs: d.sdkAvailableMs,
    fields,
    mismatchCount: mismatch.length,
    logicalUaMatches: d.observed?.logicalUserAgent === ua,
    rendererUaMatches: d.renderer?.userAgent === ua,
    rendererApiUaMatches: value('getRendererUserAgent').userAgent === ua,
    snapshotUnchanged: d.templateHashBefore === d.templateHashAfter,
    brightnessRoundtrip: s?.changedBrightness.value?.value === 0.37,
    clipboardRoundtrip: s?.clipboardRead.value?.data === 'wxa-device-audit',
    storageRoundtrip: s?.storage?.marker === 'isolated-device',
    canvasMatches: equal(s?.canvas, [255, 0, 0, 255]),
    wxEcho: d.observed?.echo,
    rendererEcho: d.renderer?.echo,
    serviceWorkerControlled: d.observed?.serviceWorkerControlled,
    nativeBusinessCalls: d.business?.trace.businessCalls,
    systemPropertyBusinessCalls: d.business?.trace.businessSystemPropertyCalls,
    businessErrors: d.business?.errors,
    apiOutcomes: Object.fromEntries(
      Object.entries(r).map(([n, v]) => [n, { outcome: v.outcome, ...(v.outcome === 'fail' ? { reason: v.value?.errMsg } : {}) }])
    ),
    warnings: [...(d.template.network === 'unknown' ? ['CSV 网络类型缺少有效来源，保留 unknown；没有从 UA 猜测网络类型。'] : [])]
  };
});
// Re-run all unique original profiles through the source native mapping; keep this
// separate from the production-device real SDK checks above.
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'wxa-field-mapping-'));
let csvSummary;
try {
  const { build } = createRequire(new URL('../packages/core/package.json', import.meta.url))('esbuild');
  const bundle = path.join(temp, 'mapping.mjs');
  await build({
    stdin: {
      contents:
        "export {fingerprintCsv,fingerprintWindowInsets} from './packages/core/src/platform/fingerprints.ts';export {createSystemApis} from './packages/core/src/runtime/host/api/system.ts';",
      resolveDir: process.cwd()
    },
    outfile: bundle,
    bundle: true,
    platform: 'node',
    format: 'esm',
    logLevel: 'silent'
  });
  const { fingerprintCsv, fingerprintWindowInsets, createSystemApis } = await import(pathToFileURL(bundle));
  const csv = fingerprintCsv(
    fs.readFileSync(process.env.WXA_FINGERPRINT_CSV || '/root/.codex/attachments/f1d5cae7-9fd3-47f8-b851-281a12f46a55/模版.csv', 'utf8')
  );
  const keys = {},
    mismatches = [];
  for (const f of csv.templates) {
    const api = createSystemApis({
      device: { ...f.systemInfo, ...fingerprintWindowInsets(f.systemInfo), fingerprint: f, hasSystemProxy: true },
      baseLibVersion: '3.18.2',
      windowHeight: () => 700,
      screenTop: () => 44
    });
    const call = n => api[n]({}, { api: n, from: 'service', webviewId: 1 });
    for (const check of evaluate(
      f,
      call('getSystemInfoSync'),
      call('getWindowInfo'),
      call('getAppBaseInfo'),
      call('getAppAuthorizeSetting'),
      call('getNetworkType')
    )) {
      const k = (keys[check.field] ||= { occurrences: 0, matched: 0, metadata: 0, mismatches: 0 });
      k.occurrences++;
      if (check.status === 'matched') k.matched++;
      else if (check.status === 'not-a-fingerprint-field') k.metadata++;
      else {
        k.mismatches++;
        mismatches.push({ templateHash: f.hash, ...check });
      }
    }
  }
  csvSummary = {
    rows: csv.total,
    unique: csv.templates.length,
    duplicates: csv.duplicates,
    parseErrors: csv.errors,
    fieldCount: Object.keys(keys).length,
    fields: keys,
    mismatches
  };
} finally {
  fs.rmSync(temp, { recursive: true, force: true });
}
const summary = {
  checkedAt: new Date().toISOString(),
  scope: `${rows.length} production devices using their saved fingerprint snapshots; native mapping replay of all 519 source CSV templates is a separate check, not 519 browser E2Es.`,
  devices: rows,
  csv: csvSummary
};
fs.writeFileSync(path.join(output, 'coverage.json'), JSON.stringify(summary, null, 2) + '\n');
console.log(
  JSON.stringify({
    devices: rows.length,
    liveFieldMismatches: rows.reduce((s, d) => s + d.mismatchCount, 0),
    sourceFieldCount: csvSummary.fieldCount,
    sourceFieldChecks: Object.values(csvSummary.fields).reduce((s, f) => s + f.occurrences, 0),
    sourceMismatches: csvSummary.mismatches.length,
    ua: rows.map(d => [d.logicalUaMatches, d.rendererUaMatches, d.rendererApiUaMatches])
  })
);
for (const d of rows) for (const f of d.fields.filter(f => f.status === 'mismatch')) console.log(JSON.stringify({ device: d.name, ...f }));
