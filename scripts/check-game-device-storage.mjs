/** Original game packages in isolated device previews; never marks gameplay as verified. */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { randomBytes, createHash } from 'node:crypto';
import { chromium } from 'playwright';
import { PlatformServer } from '../packages/core/dist/index.mjs';
import { withPlatformOperator } from './lib/platform-operator.mjs';

const output = path.resolve(process.env.WXA_GAME_DEVICE_OUTPUT || 'logs/game-device-storage');
fs.mkdirSync(output, { recursive: true, mode: 0o700 });
const only = process.env.WXA_GAME_DEVICE_APPID;
const deployed = process.env.WXA_GAME_DEVICE_DEPLOYED === '1';
if (deployed && !only) throw Error('Specify one existing game appid for deployed verification');
const results = [];
await withPlatformOperator(async ({ store, api, base: platformBase, token: operatorToken }) => {
  const existing = store.list('devices');
  const reference = existing.find(d => d.appid === 'wx09a75a3a7bb79b59');
  if (!reference) throw Error('Existing game device required');
  const packages = store.list('packages').filter(p => p.kind === 'minigame' && (!only || p.appid === only));
  if (!packages.length) throw Error('No matching game package');
  for (const pkg of packages) {
    const source = existing.find(d => d.appid === pkg.appid) || reference;
    if (deployed && (source.appid !== pkg.appid || (await api('devices/' + source.id)).state !== 'stopped'))
      throw Error('Existing stopped game device required; no takeover');
    const proxy = source.proxyId && store.get('proxies', source.proxyId);
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'wxa-game-device-storage-'));
    const row = {
      checkedAt: new Date().toISOString(),
      deployed,
      appid: pkg.appid,
      name: pkg.name,
      version: pkg.version,
      crashes: 0,
      pageErrors: []
    };
    results.push(row);
    let browser, server, live;
    try {
      let base, preview, token;
      if (deployed) {
        base = platformBase;
        token = operatorToken;
        preview = live = await api('devices/' + source.id + '/start', 'POST', { owner: 'game-storage-deployment-check' });
      } else {
        server = new PlatformServer({
          ...JSON.parse(fs.readFileSync('config/catalog-preview.json')),
          catalog: { format: 1, apps: [pkg] },
          dataDirectory: root,
          host: '127.0.0.1',
          port: 0,
          baseLibVersion: '3.18.2',
          logger: { log() {}, warn() {}, error() {} }
        });
        server.store.put('fingerprints', source.fingerprint);
        if (proxy) server.store.put('proxies', { ...proxy, secret: server.store.encrypt(store.decrypt(proxy.secret)) });
        const device = server.createDevice({
          name: 'Original game storage regression',
          packageId: server.store.list('packages')[0].id,
          fingerprintId: source.fingerprint.id,
          wxid: source.wxid,
          ...(proxy ? { proxyId: proxy.id } : { direct: true }),
          networkTransport: source.networkTransport
        });
        token = randomBytes(32).toString('hex');
        server.store.put('sessions', { id: createHash('sha256').update(token).digest('hex'), expires: Date.now() + 180000 });
        base = await server.start();
        preview = await server.startDevice(device.id, 'original-game-storage-regression');
      }
      browser = await chromium.launch({
        executablePath: process.env.WXA_CHROME || '/root/.cache/ms-playwright/chromium-1248/chrome-linux64/chrome',
        args: ['--no-sandbox', '--enable-unsafe-swiftshader']
      });
      const context = await browser.newContext();
      await context.addCookies([{ name: 'wxa_admin', value: token, url: base, httpOnly: true, sameSite: 'Strict' }]);
      const page = await context.newPage();
      page.on('crash', () => row.crashes++);
      page.on('pageerror', e => row.pageErrors.push(String(e.message).slice(0, 1000)));
      await page.goto(base + preview.url, { waitUntil: 'domcontentloaded', timeout: 45000 });
      await page.waitForFunction(() => window.__wxa_game__ && window.__wxa_game__.phase !== 'loading', undefined, { timeout: 30000 });
      await page.waitForTimeout(Number(process.env.WXA_GAME_DEVICE_OBSERVE_MS || 8000));
      row.runtime = await page.evaluate(() => {
        const game = window.__wxa_game__;
        return {
          phase: game.phase,
          entryExecuted: game.entryExecuted,
          draws: game.draws,
          loaded: game.loaded,
          errors: game.errors,
          diagnostics: game.diagnostics || [],
          missingApis: game.missingApis,
          localStorageWritable: Object.getOwnPropertyDescriptor(globalThis, 'localStorage')?.writable
        };
      });
      row.storageAssignmentFailure = [...row.runtime.errors, ...row.pageErrors].some(e =>
        /(?:read only property|only a getter).*['"]?(?:localStorage|sessionStorage)/.test(e)
      );
      row.startupPassed =
        row.runtime.entryExecuted &&
        row.runtime.draws > 0 &&
        row.runtime.errors.length === 0 &&
        row.pageErrors.length === 0 &&
        row.crashes === 0;
      await page.screenshot({ path: path.join(output, pkg.appid + '.png') });
      await page.evaluate(() => window.__wxaDeviceStop?.());
    } catch (error) {
      row.observationError = String(error.message).slice(0, 1000);
      row.startupPassed = false;
    } finally {
      try {
        if (live) await api('devices/' + source.id + '/stop', 'POST');
      } finally {
        await browser?.close();
        await server?.close();
        fs.rmSync(root, { recursive: true, force: true });
      }
      fs.writeFileSync(path.join(output, 'results.json'), JSON.stringify(results, null, 2) + '\n', { mode: 0o600 });
      console.log(JSON.stringify(row));
    }
  }
});
if (results.some(r => !r.startupPassed)) process.exitCode = 2;
