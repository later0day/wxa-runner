/** Applies the same mini-program probe to explicitly selected platform devices.
 * No takeover, login, purchase, signing or native credential generation. */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { randomUUID } from 'node:crypto';
import { createRequire } from 'node:module';
import { chromium } from 'playwright';
import { withPlatformOperator } from './lib/platform-operator.mjs';
import { verifyReport, markdown } from './verify-device-capabilities.mjs';
const [planFile, output] = process.argv.slice(2);
if (!planFile || !output) throw new Error('用法：node scripts/check-device-verification.mjs <设备计划.json> <输出目录>');
const plan = JSON.parse(fs.readFileSync(planFile, 'utf8'));
if (
  !Array.isArray(plan.devices) ||
  !plan.devices.length ||
  plan.devices.some(d => !/^[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12}$/i.test(d?.id)) ||
  new Set(plan.devices.map(d => d.id)).size !== plan.devices.length
)
  throw new Error('计划需要 devices: [{id}]');
const observeMs = Number(process.env.WXA_VERIFY_OBSERVE_MS || 20000);
if (!Number.isFinite(observeMs) || observeMs < 0 || observeMs > 60000) throw new Error('观察时间须为 0–60000 毫秒');
const temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'wxa-generic-verification-'));
const { build } = createRequire(new URL('../packages/core/package.json', import.meta.url))('esbuild');
await build({
  entryPoints: ['examples/device-capture/verify.js'],
  outfile: path.join(temporary, 'probe.js'),
  bundle: true,
  platform: 'browser',
  format: 'iife',
  globalName: 'WxaGenericVerification',
  logLevel: 'silent'
});
const source = fs.readFileSync(path.join(temporary, 'probe.js'), 'utf8');
fs.mkdirSync(output, { recursive: true, mode: 0o700 });
const rows = [];
async function deadline(promise, ms) {
  let timer;
  try {
    return await Promise.race([
      promise,
      new Promise((_, reject) => {
        timer = setTimeout(() => {
          const error = new Error('verification deadline exceeded');
          error.name = 'TimeoutError';
          reject(error);
        }, ms);
      })
    ]);
  } finally {
    clearTimeout(timer);
  }
}
try {
  await withPlatformOperator(async ({ api, token, base }) => {
    const browser = await chromium.launch({
      executablePath: process.env.WXA_CHROME || '/root/.cache/ms-playwright/chromium-1248/chrome-linux64/chrome',
      args: ['--no-sandbox']
    });
    try {
      for (const target of plan.devices) {
        const context = await browser.newContext();
        await context.addCookies([{ name: 'wxa_admin', value: token, url: base, httpOnly: true, sameSite: 'Strict' }]);
        const storageResponses = [];
        let live,
          page,
          probeSummary,
          phase = 'device-record';
        try {
          const device = await api('devices/' + target.id);
          if (device.state !== 'stopped') {
            rows.push({ id: target.id, status: 'BLOCKED', reason: '已有预览，未接管' });
            continue;
          }
          phase = 'start';
          live = await api('devices/' + target.id + '/start', 'POST', { owner: 'generic-' + randomUUID() });
          page = await context.newPage();
          page.on('response', async response => {
            if (!new URL(response.url()).pathname.endsWith('/__platform__/storage')) return;
            const row = { status: response.status(), method: response.request().method() };
            storageResponses.push(row);
            if (!response.ok()) {
              const body = await response.json().catch(() => ({}));
              row.category = String(body.error || '').includes('存储快照已过期')
                ? 'STALE_SEQUENCE'
                : /too large|过大|超出/.test(String(body.error || ''))
                  ? 'SIZE_LIMIT'
                  : 'OTHER';
            }
          });
          phase = 'navigation';
          await page.goto(base + live.url, { timeout: 45000, waitUntil: 'domcontentloaded' });
          phase = 'sdk-ready';
          await page.waitForFunction(() => window.__wxaHost?.serviceWindow()?.wx?.getDeviceInfo, undefined, { timeout: 45000 });
          phase = 'probe';
          const report = await deadline(
            page.evaluate(
              async ({ source, observeMs }) => {
                const win = window.__wxaHost.serviceWindow();
                const probe = Function(source + ';return WxaGenericVerification;')();
                const verifier = probe.createVerification(win.wx, {
                  environment: 'runner',
                  location: true,
                  networkDetails: true,
                  accelerometer: true,
                  observeMs
                });
                try {
                  return await verifier.run();
                } finally {
                  await verifier.close();
                }
              },
              { source, observeMs }
            ),
            120000 + observeMs
          );
          const summary = verifyReport(report);
          probeSummary = summary;
          const deviceOutput = path.join(output, target.id);
          fs.mkdirSync(deviceOutput, { recursive: true, mode: 0o700 });
          for (const [name, data] of [
            ['report.json', JSON.stringify(report, null, 2)],
            ['summary.json', JSON.stringify(summary, null, 2)],
            ['report.md', markdown(summary)]
          ])
            fs.writeFileSync(path.join(deviceOutput, name), data.trimEnd() + '\n', { mode: 0o600 });
          phase = 'preview-stop';
          await deadline(
            page.evaluate(async () => {
              window.__wxaVerificationStopPhase = 'waiting';
              const stopping = typeof window.__wxaDeviceStop === 'function' ? window.__wxaDeviceStop() : window.__wxaStorageSaved;
              Promise.resolve(window.__wxaStorageSaved).then(
                () => {
                  window.__wxaVerificationStopPhase = 'last-storage-promise-fulfilled';
                },
                () => {
                  window.__wxaVerificationStopPhase = 'last-storage-promise-rejected';
                }
              );
              await stopping;
              window.__wxaVerificationStopPhase = 'complete';
            }),
            10000
          );
          rows.push({
            id: target.id,
            appid: device.appid,
            version: device.version,
            status: summary.apiContractsComplete ? 'PASS' : 'INCOMPLETE',
            counts: summary.counts,
            file: target.id + '/report.json',
            businessVerified: false,
            storageResponses
          });
        } catch (error) {
          const stopPhase =
            phase === 'preview-stop' && page
              ? await deadline(
                  page.evaluate(() => window.__wxaVerificationStopPhase),
                  2000
                ).catch(() => 'unknown')
              : undefined;
          rows.push({
            id: target.id,
            status: 'FAIL',
            ...(probeSummary
              ? { counts: probeSummary.counts, file: target.id + '/report.json', probeCompleted: true, businessVerified: false }
              : {}),
            phase,
            stopPhase,
            storageResponses,
            errorType: ['TimeoutError', 'TypeError', 'ReferenceError', 'RangeError'].includes(error.name) ? error.name : 'EXECUTION_ERROR',
            errorCategory:
              [
                '设备存储保存失败',
                'not a function',
                'Illegal invocation',
                'Maximum call stack',
                'Cannot read',
                'Target closed',
                'Execution context',
                'circular',
                'unregister',
                'serialize',
                '平台连接失败'
              ].find(s => String(error.message).includes(s)) || 'UNCLASSIFIED',
            reason: '验证执行失败；未导出可能包含凭据的原始异常'
          });
        } finally {
          // A lease-scoped release cannot stop a newer user takeover.
          if (live) await context.request.post(base + live.url + '__platform__/release', { data: '', timeout: 10000 }).catch(() => {});
          await context.close();
        }
        console.log(JSON.stringify(rows[rows.length - 1]));
      }
    } finally {
      await browser.close();
    }
  });
} finally {
  fs.rmSync(temporary, { recursive: true, force: true });
}
fs.writeFileSync(
  path.join(output, 'index.json'),
  JSON.stringify({ checkedAt: new Date().toISOString(), environment: 'runner', devices: rows }, null, 2) + '\n',
  { mode: 0o600 }
);
if (rows.some(r => r.status !== 'PASS')) process.exitCode = 2;
