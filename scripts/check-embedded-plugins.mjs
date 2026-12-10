import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { chromium } from 'playwright';
const coreDirectory = path.resolve(process.env.WXA_CHECK_CORE_DIR || 'packages/core/dist');
const { PlatformServer } = await import(path.join(coreDirectory, 'index.mjs'));
const prod = new DatabaseSync(process.env.WXA_PLATFORM_DATABASE || '/root/wxa/platform-data/platform.sqlite', { readOnly: true });
const list = k =>
  prod
    .prepare('select data from records where kind=?')
    .all(k)
    .map(r => JSON.parse(r.data));
const packages = list('packages'),
  fp = list('fingerprints')[0];
prod.close();
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'wxa-embedded-plugin-'));
const config = JSON.parse(fs.readFileSync('config/catalog-preview.json', 'utf8'));
const server = new PlatformServer({
  ...config,
  catalog: {
    format: 1,
    apps: packages
  },
  dataDirectory: root,
  baseLibVersion: '3.18.2',
  runtimeDir: path.join(coreDirectory, 'runtime'),
  importerRoot: process.cwd(),
  host: '127.0.0.1',
  port: 0,
  logger: { log() {}, warn() {}, error() {} }
});
const base = await server.start(),
  browser = await chromium.launch({
    executablePath: process.env.WXA_CHROME || '/root/.cache/ms-playwright/chromium-1248/chrome-linux64/chrome',
    args: ['--no-sandbox']
  });
const results = { checkedAt: new Date().toISOString(), apps: [], picker: {} };
fs.mkdirSync('logs/platform', { recursive: true });
try {
  const context = await browser.newContext({ viewport: { width: 1360, height: 1100 } }),
    page = await context.newPage();
  await page.request.post(base + '/api/platform/v1/auth/setup', { data: { username: 'check', password: randomBytes(20).toString('hex') } });
  const fingerprint = server.store.put('fingerprints', { ...fp, id: undefined });
  await page.goto(base + '/#devices');
  await page.getByRole('button', { name: '创建设备', exact: true }).click();
  const options = await page
    .locator('dialog select[name=packageId] option')
    .evaluateAll(opts => opts.filter(o => o.value).map(o => ({ label: o.textContent, disabled: o.disabled })));
  results.picker = { total: options.length, enabled: options.filter(o => !o.disabled).length };
  assert.equal(results.picker.enabled, 39);
  await page.locator('dialog button').filter({ hasText: '取消' }).click();
  for (const [appid, targets] of [
    ['wx4a0a73ec028e47d7', [['', 'wx52ee71ed810744ed']]],
    [
      'wx336dcaf6a1ecf632',
      [
        ['page/AC/sign/msindex/msindex', 'wx069ba97219f66d99'],
        ['page/home/miniTransit/miniTransit', 'wx104a1a20c3f81ec2'],
        ['page/home/subPackages/wxinvoice/wxinvoice', 'wx9db2c16d0633c2e7']
      ]
    ]
  ]) {
    const pkg = server.store.list('packages').find(p => p.appid === appid);
    assert.equal(pkg.state, 'ready');
    const d = server.createDevice({ name: pkg.name + '插件验证', packageId: pkg.id, fingerprintId: fingerprint.id, direct: true });
    const result = { appid, name: pkg.name, integrity: pkg.integrity, plugins: [], browserErrors: [] };
    results.apps.push(result);
    const err = e => result.browserErrors.push(e.message);
    page.on('pageerror', err);
    await page.goto(base + '/?device=' + d.id);
    await page.getByRole('button', { name: '打开预览', exact: true }).click();
    await page.waitForTimeout(12000);
    const host = page.frames().find(f => f.url().includes('/__devices__/') && !f.name().startsWith('wxa-'));
    assert(host, 'device preview');
    result.home = await host.evaluate(() => ({
      ready: !!window.__wxa_test_api__?.currentPage(),
      page: window.__wxa_test_api__?.currentPage(),
      errors: window.__wxa_test_api__?.errors()
    }));
    assert(result.home.ready);
    result.homeText = (
      await Promise.all(
        page
          .frames()
          .filter(f => f.name().startsWith('wxa-webview-'))
          .map(f =>
            f
              .locator('body')
              .innerText()
              .catch(() => '')
          )
      )
    )
      .join('\n')
      .slice(0, 600);
    await page.screenshot({ path: 'logs/platform/embedded-' + appid + '-home.png', fullPage: true });
    for (const [route, provider] of targets) {
      if (route) {
        await host.evaluate(route => window.__wxa_test_api__.navigateTo('/' + route), route);
        await page.waitForTimeout(4000);
      }
      const plugin = await host.evaluate(
        ({ provider, route }) => {
          const win = window.__wxaHost.serviceWindow();
          let exported;
          try {
            const p = win.requirePlugin('plugin://' + provider);
            const api = typeof p === 'function' ? p() : p;
            exported = { type: typeof api, keys: api ? Object.keys(api) : [] };
          } catch (e) {
            exported = { error: e.message };
          }
          return {
            provider,
            route,
            exported,
            currentPage: window.__wxa_test_api__.currentPage(),
            loaded: [...(win.__wxaCompiledLoaded || [])],
            errors: window.__wxa_test_api__.errors(),
            registeredCode: Object.keys(win.__wxAppCode__ || {}).filter(k => k.includes(provider))
          };
        },
        { provider, route }
      );
      assert(!plugin.exported.error, plugin.exported.error);
      assert.equal(plugin.exported.type, 'object');
      if (route) assert.equal(plugin.currentPage.path, route);
      plugin.render = await page.frame({ name: plugin.currentPage.frameName }).evaluate(() => ({
        text: document.body.innerText.slice(0, 700),
        elements: [...document.querySelectorAll('*')]
          .filter(e => /invoice|cell|modal|region/.test(e.tagName.toLowerCase()))
          .map(e => ({ tag: e.tagName, defined: !!(e.__wxElement || e.$$) }))
      }));
      plugin.text = (
        await Promise.all(
          page
            .frames()
            .filter(f => f.name().startsWith('wxa-webview-'))
            .map(f =>
              f
                .locator('body')
                .innerText()
                .catch(() => '')
            )
        )
      )
        .join('\n')
        .slice(0, 900);
      result.plugins.push(plugin);
      console.log(
        JSON.stringify({
          name: pkg.name,
          provider,
          exported: plugin.exported,
          current: plugin.currentPage?.path,
          errors: plugin.errors?.slice(-3)
        })
      );
      await page.screenshot({ path: 'logs/platform/embedded-' + provider + '.png', fullPage: true });
    }
    assert.deepEqual(result.browserErrors, []);
    await server.stopDevice(d.id);
    page.off('pageerror', err);
  }
  fs.writeFileSync('logs/platform/embedded-plugins-check.json', JSON.stringify(results, null, 2));
  console.log(
    JSON.stringify({
      picker: results.picker,
      apps: results.apps.map(a => ({
        name: a.name,
        home: a.home,
        plugins: a.plugins.map(p => ({ provider: p.provider, exported: p.exported, current: p.currentPage?.path }))
      }))
    })
  );
} finally {
  await browser.close();
  await server.close();
  fs.rmSync(root, { recursive: true, force: true });
}
