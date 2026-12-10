/** Observe the unmodified Meituan package in an isolated temporary platform.
 * Uses the existing device's fingerprint/proxy; never takes over its live preview,
 * invents identity, suppresses errors or rewrites outgoing business payloads.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { randomBytes, createHash } from 'node:crypto';
import { chromium } from 'playwright';
import { PlatformServer } from '../packages/core/dist/index.mjs';
import { withPlatformOperator } from './lib/platform-operator.mjs';

const output = path.resolve(process.env.WXA_PRIVACY_AUDIT_OUTPUT || 'logs/meituan-diagnostic-privacy-2026-12-11');
fs.mkdirSync(output, { recursive: true, mode: 0o700 });
const result = { checkedAt: new Date().toISOString(), logs: [], loginFailures: [], pageCrashes: 0, originalPackage: true };
await withPlatformOperator(async ({ store }) => {
  const original = store.get('devices', '4f787f6a-0d88-4a78-98eb-6531c20cf1c5');
  if (original?.appid !== 'wxde8ac0a21135c07d') throw Error('Expected the existing Meituan device');
  const pkg = store.get('packages', original.packageId);
  const proxy = original.proxyId && store.get('proxies', original.proxyId);
  const temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'wxa-mt-diagnostic-'));
  let server, browser;
  try {
    const config = JSON.parse(fs.readFileSync('config/catalog-preview.json', 'utf8'));
    server = new PlatformServer({
      ...config,
      catalog: { format: 1, apps: [{ ...pkg, state: 'ready' }] },
      dataDirectory: temporary,
      host: '127.0.0.1',
      port: 0,
      baseLibVersion: '3.18.2',
      logger: { log() {}, warn() {}, error() {} }
    });
    server.store.put('fingerprints', original.fingerprint);
    if (proxy) server.store.put('proxies', { ...proxy, secret: server.store.encrypt(store.decrypt(proxy.secret)) });
    const migrated = server.store.list('packages').find(p => p.appid === original.appid && p.version === pkg.version);
    const device = server.createDevice({
      name: 'Isolated Meituan diagnostic check',
      packageId: migrated.id,
      fingerprintId: original.fingerprint.id,
      proxyId: original.proxyId,
      direct: original.direct,
      wxid: original.wxid,
      networkTransport: original.networkTransport
    });
    server.store.put('devices', { ...device, environment: original.environment });
    const token = randomBytes(32).toString('hex');
    server.store.put('sessions', { id: createHash('sha256').update(token).digest('hex'), expires: Date.now() + 120000 });
    const base = await server.start();
    browser = await chromium.launch({
      executablePath: process.env.WXA_CHROME || '/root/.cache/ms-playwright/chromium-1248/chrome-linux64/chrome',
      args: ['--no-sandbox']
    });
    const context = await browser.newContext();
    await context.addCookies([{ name: 'wxa_admin', value: token, url: base, httpOnly: true, sameSite: 'Strict' }]);
    const page = await context.newPage();
    page.on('crash', () => result.pageCrashes++);
    const pending = new Set();
    page.on('response', response => {
      const url = response.url();
      if (!url.includes('/__wxa__/proxy/https/catfront.dianping.com/mp/api/log') && !url.includes('/__wxa__/api/code-login')) return;
      const task = (async () => {
        if (url.includes('code-login')) {
          const body = await response.json().catch(() => ({}));
          result.loginFailures.push({ status: response.status(), error: body.error });
        } else {
          const body = response.request().postDataJSON();
          // Only diagnostics are retained; no arbitrary business or identity payloads.
          for (const log of body.logs || [])
            if (log.type === 'jsError') {
              result.logs.push({ status: response.status(), type: log.type, name: log.name, content: log.content, pageUrl: log.pageUrl });
            }
        }
      })().finally(() => pending.delete(task));
      pending.add(task);
    });
    const preview = await server.startDevice(device.id, 'isolated-diagnostics-audit');
    await page.goto(base + preview.url, { waitUntil: 'domcontentloaded', timeout: 60000 });
    for (let i = 0; i < 10; i++) {
      await page.waitForTimeout(3000);
      if (result.logs.some(log => log.content?.includes("reading 'openId'"))) break;
    }
    await Promise.all(pending);
    result.openIdReproduced = result.logs.some(log => log.content?.includes("reading 'openId'"));
    result.hasVirtualBusinessSource = result.logs.some(log => /app:\/\/\/app-service\.js:\d+:\d+/.test(log.content));
    const diagnostic = JSON.stringify(result.logs);
    result.platformAddressLeaked =
      /localhost|127\.0\.0\.1|\/__devices__\/|\/session\/|\/__wxa__\//.test(diagnostic) || diagnostic.includes(new URL(base).host);
    result.realCollectorAccepted = result.logs.some(log => log.status === 200);
    result.sourceSHA256 = createHash('sha256')
      .update(fs.readFileSync(path.join(pkg.projectPath, 'app-service.js')))
      .digest('hex');
    result.businessLoginPassed = false;
    result.passed =
      result.openIdReproduced &&
      result.hasVirtualBusinessSource &&
      !result.platformAddressLeaked &&
      result.realCollectorAccepted &&
      result.pageCrashes === 0;
    fs.writeFileSync(path.join(output, 'evidence.json'), JSON.stringify(result, null, 2) + '\n', { mode: 0o600 });
    console.log(
      JSON.stringify({
        passed: result.passed,
        diagnosticLogs: result.logs.length,
        realCollectorAccepted: result.realCollectorAccepted,
        platformAddressLeaked: result.platformAddressLeaked,
        loginFailureCount: result.loginFailures.length
      })
    );
    if (!result.passed) throw Error('Meituan diagnostic privacy check did not pass; inspect local evidence');
  } finally {
    await browser?.close();
    await server?.close();
    fs.rmSync(temporary, { recursive: true, force: true });
  }
});
