/** Startup observation only. Controlled receiver tests separately verify withholding before transmission. */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createHash, randomBytes } from 'node:crypto';
import { chromium } from 'playwright';
import { PlatformServer } from '../packages/core/dist/index.mjs';
import { withPlatformOperator } from './lib/platform-operator.mjs';

const output = path.resolve(process.env.WXA_PRIVACY_OUTPUT || 'logs/catalog-outbound-privacy');
fs.mkdirSync(output, { recursive: true, mode: 0o700 });
const results = [];
await withPlatformOperator(async ({ store }) => {
  const packages = store.list('packages');
  const devices = store.list('devices');
  const reference = devices.find(d => d.proxyId && d.fingerprint);
  if (!reference) throw Error('An existing fingerprint and proxy are required');
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'wxa-outbound-audit-'));
  const server = new PlatformServer({
    catalog: { format: 1, apps: packages },
    dataDirectory: directory,
    port: 0,
    host: '127.0.0.1',
    baseLibVersion: '3.18.2',
    logger: { log() {}, warn() {}, error() {} }
  });
  let browser;
  try {
    for (const p of store.list('proxies')) server.store.put('proxies', { ...p, secret: server.store.encrypt(store.decrypt(p.secret)) });
    const token = randomBytes(32).toString('hex');
    server.store.put('sessions', { id: createHash('sha256').update(token).digest('hex'), expires: Date.now() + 7200000 });
    const base = await server.start();
    for (const pkg of packages) {
      let device;
      const row = {
        appid: pkg.appid,
        version: pkg.version,
        kind: pkg.kind,
        checkedAt: new Date().toISOString(),
        sentCandidates: 0,
        completedHTTP: 0,
        failedHTTP: 0
      };
      try {
        const imported = server.store.list('packages').find(p => p.appid === pkg.appid && String(p.version) === String(pkg.version));
        if (imported?.state !== 'ready') throw Error('Package not ready: ' + (imported?.error || pkg.state));
        const source = devices.find(d => d.appid === pkg.appid) || reference;
        server.store.put('fingerprints', source.fingerprint);
        device = server.createDevice({
          name: 'Outbound audit ' + pkg.appid,
          packageId: imported.id,
          fingerprintId: source.fingerprint.id,
          proxyId: source.proxyId || reference.proxyId,
          direct: false,
          networkTransport: source.networkTransport || 'http-only'
        });
        // Fresh storage, no copied identity/code, and no changes to the user's devices.
        const preview = await server.startDevice(device.id, 'outbound-audit');
        const live = server.runners.get(device.id);
        for (const key of ['send', 'h5Send']) {
          const send = live[key];
          const wrapped = async (...args) => {
            row.sentCandidates++;
            try {
              const result = await send(...args);
              row.completedHTTP++;
              return result;
            } catch (error) {
              row.failedHTTP++;
              throw error;
            }
          };
          wrapped.close = send.close;
          live[key] = wrapped;
        }
        browser = await chromium.launch({
          executablePath: process.env.WXA_CHROME || '/root/.cache/ms-playwright/chromium-1248/chrome-linux64/chrome',
          args: ['--no-sandbox']
        });
        const context = await browser.newContext();
        await context.addCookies([{ name: 'wxa_admin', value: token, url: base, httpOnly: true, sameSite: 'Strict' }]);
        const page = await context.newPage();
        row.crashes = 0;
        page.on('crash', () => row.crashes++);
        const response = await page.goto(base + preview.url, { waitUntil: 'domcontentloaded', timeout: 20000 });
        row.httpStatus = response.status();
        await page.waitForFunction(() => !!window.__wxa_game__ || !!window.__wxa_test_api__, undefined, { polling: 100, timeout: 10000 });
        await page.waitForTimeout(5000);
        row.runtime = await page.evaluate(() => {
          const game = window.__wxa_game__,
            host = window.__wxaHost;
          return {
            kind: game ? 'minigame' : 'miniprogram',
            entryExecuted: game?.entryExecuted,
            phase: game?.phase,
            draws: game?.draws,
            pluginReports: game?.pluginReports?.length || 0,
            localReports: host?.api?.localReports?.length || 0,
            currentPage: window.__wxa_test_api__?.currentPage()?.path,
            diagnostics: game?.diagnostics?.length || 0,
            errors: game?.errors?.length || 0
          };
        });
        row.status = row.crashes
          ? 'crashed'
          : row.runtime.kind === 'minigame' && !row.runtime.entryExecuted
            ? 'startup-incomplete'
            : 'startup-observed';
      } catch (error) {
        row.status = 'incomplete';
        row.reason = String(error.message)
          .replace(/https?:\/\/[^\s]+|\/__devices__\/[^\s]+/g, '<private address>')
          .slice(0, 500);
      } finally {
        const traffic = device ? server.store.list('traffic').filter(t => t.deviceId === device.id) : [];
        row.privacyBlocks = traffic.filter(
          t => t.privacyBlocked || /withheld by privacy policy/.test(String(t.error || '') + String(t.responseBody || ''))
        ).length;
        await browser?.close().catch(() => {});
        browser = undefined;
        if (device) await server.stopDevice(device.id).catch(() => {});
        results.push(row);
        fs.writeFileSync(
          path.join(output, 'summary.json'),
          JSON.stringify({ expected: packages.length, completed: results.length, observationMs: 5000, results }, null, 2),
          { mode: 0o600 }
        );
        console.log(JSON.stringify(row));
      }
    }
  } finally {
    await browser?.close().catch(() => {});
    await server.close();
    fs.rmSync(directory, { recursive: true, force: true });
  }
});
