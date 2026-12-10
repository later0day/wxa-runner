/** Replays a copied device in an isolated platform. Production records are read only. */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { chromium } from 'playwright';
const core = path.resolve(process.env.WXA_CHECK_CORE_DIR || 'packages/core/dist');
const { PlatformServer } = await import(path.join(core, 'index.mjs'));
const database = new DatabaseSync(process.env.WXA_PLATFORM_DATABASE || '/root/wxa/platform-data/platform.sqlite', { readOnly: true });
const list = kind =>
  database
    .prepare('SELECT data FROM records WHERE kind=?')
    .all(kind)
    .map(row => JSON.parse(row.data));
const device = list('devices').find(d => d.appid === 'wx336dcaf6a1ecf632');
assert(device, 'A local Tongcheng device is required');
const pkg = list('packages').find(p => p.id === device.packageId);
const saved = Object.fromEntries(['storage', 'cookies'].map(kind => [kind, list(kind).find(row => row.id === device.id)]));
database.close();
const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'wxa-tongcheng-layout-'));
const config = JSON.parse(fs.readFileSync('config/catalog-preview.json', 'utf8'));
const server = new PlatformServer({
  ...config,
  catalog: { format: 1, apps: [pkg] },
  dataDirectory: directory,
  baseLibVersion: '3.18.2',
  runtimeDir: path.join(core, 'runtime'),
  importerRoot: process.cwd(),
  host: '127.0.0.1',
  port: 0,
  logger: { log() {}, warn() {}, error() {} }
});
const base = await server.start();
const browser = await chromium.launch({
  executablePath: process.env.WXA_CHROME || '/root/.cache/ms-playwright/chromium-1248/chrome-linux64/chrome',
  args: ['--no-sandbox']
});
const errors = [],
  nativeLoads = [];
try {
  const context = await browser.newContext({ viewport: { width: 1280, height: 1500 } });
  await context.addInitScript(() => {
    window.__layoutLoads = [];
    let host;
    Object.defineProperty(window, '__wxaHost', {
      configurable: true,
      get: () => host,
      set(value) {
        host = value;
        const invoke = value.invoke;
        value.invoke = function (kind, win, api, args, callback) {
          const done =
            api === 'loadJsFiles' && callback
              ? result => {
                  window.__layoutLoads.push({ paths: args.paths, result: result.errMsg });
                  callback(result);
                }
              : callback;
          return invoke.call(this, kind, win, api, args, done);
        };
      }
    });
  });
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  await page.request.post(base + '/api/platform/v1/auth/setup', {
    data: { username: 'layout-check', password: randomBytes(20).toString('hex') }
  });
  const local = server.store.put('devices', {
    ...device,
    packageId: server.store.list('packages')[0].id,
    name: '同程布局验证',
    state: 'stopped'
  });
  if (!process.env.WXA_FRESH_STATE)
    for (const [kind, record] of Object.entries(saved)) if (record) server.store.put(kind, { ...record, id: local.id });
  await page.goto(base + '/?device=' + local.id);
  await page.getByRole('button', { name: '打开预览', exact: true }).click();
  await page.addStyleTag({ content: 'iframe.preview{height:1200px!important}' });
  const host = await (async () => {
    await page.locator('iframe.preview').waitFor();
    return page
      .locator('iframe.preview')
      .elementHandle()
      .then(handle => handle.contentFrame());
  })();
  await host.waitForFunction(() => window.__wxa_test_api__?.currentPage(), null, { timeout: 30000 });
  // Allow live business responses to populate the cards before measuring.
  await page.waitForTimeout(14000);
  const current = await host.evaluate(() => window.__wxa_test_api__.currentPage());
  const view = page.frame({ name: current.frameName });
  const layout = await view.evaluate(() => {
    const geometry = element => {
      const css = getComputedStyle(element),
        rect = element.getBoundingClientRect();
      return {
        className: element.className,
        width: rect.width,
        height: rect.height,
        x: rect.x,
        y: rect.y,
        position: css.position,
        display: css.display,
        paddingBottom: css.paddingBottom
      };
    };
    return {
      viewport: { width: innerWidth, height: innerHeight },
      loaded: [...window.__wxaCompiledLoaded],
      styles: document.styleSheets.length,
      discountImages: [...document.querySelectorAll('[class$="--train-discount-icon"]')].map(geometry),
      couponCloseImages: [...document.querySelectorAll('wx-image')]
        .filter(e => /\/close(?:_white)?\.png|icon_cancel\.png/.test(e.getAttribute('src') || ''))
        .map(geometry),
      oversizedImages: [...document.querySelectorAll('wx-image')].filter(
        e => e.getBoundingClientRect().width === 320 && e.getBoundingClientRect().height === 240
      ).length,
      tabBar: [...document.querySelectorAll('[class$="--tab-bar"]')].map(geometry),
      text: document.body.innerText.slice(0, 200)
    };
  });
  fs.mkdirSync('logs/platform', { recursive: true });
  fs.writeFileSync('logs/platform/tongcheng-layout-attempt.json', JSON.stringify({layout, loads: await host.evaluate(() => window.__layoutLoads)}, null, 2));
  await host.locator('.wxa-device').screenshot({path:'logs/platform/tongcheng-layout-attempt.png'});
  assert(layout.loaded.includes('page/home/subPackages/finger/page-frame.js'));
  assert(layout.loaded.some(file => file.includes('/plugin/wxf3f436ba9bd4be7b/')));
  assert.equal(layout.oversizedImages, 0);
  assert(layout.discountImages.length > 0);
  assert(
    layout.discountImages.every(
      image => image.width > 0 && image.width < layout.viewport.width / 2 && image.height < 100 && image.position === 'absolute'
    )
  );
  assert(layout.couponCloseImages.every(image => image.width <= 60 && image.height <= 60));
  const bottom = device.fingerprint.systemInfo.screenHeight - device.fingerprint.systemInfo.safeArea.bottom;
  assert(layout.tabBar.some(bar => parseFloat(bar.paddingBottom) === bottom));
  nativeLoads.push(...(await host.evaluate(() => window.__layoutLoads)));
  assert(nativeLoads.length > 0);
  assert(nativeLoads.every(load => load.result === 'loadJsFiles:ok'));
  fs.mkdirSync('logs/platform', { recursive: true });
  const mode = process.env.WXA_FRESH_STATE ? 'fresh' : 'saved';
  await host.locator('.wxa-device').screenshot({ path: `logs/platform/tongcheng-layout-${mode}.png` });
  // Tap actual business controls, then return to train without submitting a booking.
  const hotel = view.getByText('酒店', { exact: true }).first();
  await hotel.click();
  await page.waitForTimeout(2000);
  const hotelText = await view.locator('body').innerText();
  assert.match(hotelText, /酒店查询|查酒店|查询酒店|关键词|入住|离店/);
  await view.getByText('火车票', { exact: true }).first().click();
  await page.waitForTimeout(1000);
  assert.match(await view.locator('body').innerText(), /火车票查询/);
  nativeLoads.splice(0, nativeLoads.length, ...(await host.evaluate(() => window.__layoutLoads)));
  assert(nativeLoads.every(load => load.result === 'loadJsFiles:ok'));
  assert.deepEqual(errors, []);
  const report = {
    checkedAt: new Date().toISOString(),
    mode,
    appid: device.appid,
    version: pkg.version,
    layout,
    nativeLoads,
    businessControls: { hotelTab: true, returnToTrain: true },
    browserErrors: errors,
    limitations: ['No login, payment, booking or invoice authorization was submitted.']
  };
  fs.writeFileSync(`logs/platform/tongcheng-layout-${mode}.json`, JSON.stringify(report, null, 2));
  console.log(
    JSON.stringify({
      mode,
      styles: layout.styles,
      loaded: layout.loaded,
      bottom,
      oversizedImages: layout.oversizedImages,
      tabs: report.businessControls
    })
  );
} finally {
  await browser.close();
  await server.close();
  fs.rmSync(directory, { recursive: true, force: true });
}
