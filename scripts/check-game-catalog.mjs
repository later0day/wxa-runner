// Main game boot is executed in Chromium; script availability is checked separately
// and must not be described as gameplay or per-subpackage execution coverage.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { chromium } from 'playwright';
const file = path.resolve(process.argv[2] || 'config/app-catalog.json');
const catalog = JSON.parse(fs.readFileSync(file, 'utf8'));
const origin = process.env.WXA_CATALOG_URL || 'http://localhost:3000';
const output = path.resolve(process.env.WXA_CATALOG_OUTPUT || 'logs/catalog/apps');
fs.mkdirSync(output, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.WXA_CHROME || chromium.executablePath(),
  args: ['--enable-unsafe-swiftshader']
});
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const redact = value => String(value).replace(/([?&](?:code|token|access_token|ticket|session_key)=)[^&\s"']+/gi, '$1[redacted]');
let failed = false;
try {
  for (const app of catalog.apps.filter(app => app.kind === 'minigame')) {
    const project = path.resolve(path.dirname(file), app.projectPath);
    const manifest = JSON.parse(fs.readFileSync(path.join(project, 'wxa.game.json'), 'utf8'));
    const entryFiles = [
      manifest.entry,
      ...manifest.subpackages.map(pkg => pkg.entry).filter(Boolean),
      ...manifest.plugins.filter(pkg => pkg.cached).map(pkg => `__plugin__/${pkg.provider}/plugin.js`)
    ];
    const http = [];
    for (const entry of entryFiles) {
      const response = await fetch(`${origin}/__apps__/${app.appid}/${entry}`);
      const actual = sha(Buffer.from(await response.arrayBuffer()));
      const expected = sha(fs.readFileSync(path.join(project, entry)));
      http.push({ file: entry, status: response.status, sha256: expected, passed: response.ok && expected === actual });
    }
    const context = await browser.newContext();
    const page = await context.newPage();
    const pageErrors = [],
      consoleErrors = [];
    page.on('pageerror', error => pageErrors.push(redact(error.stack || error.message)));
    page.on('console', message => {
      if (message.type() === 'error') consoleErrors.push(redact(message.text()).slice(0, 1800));
    });
    const report = {
      appid: app.appid,
      name: app.name,
      version: app.version,
      kind: 'minigame',
      checkedAt: new Date().toISOString(),
      packages: [],
      http: { total: http.length, passed: http.filter(row => row.passed).length, failed: http.filter(row => !row.passed) },
      gameInventory: {
        main: manifest.packages[0],
        codePackages: manifest.packages.length,
        subpackages: manifest.subpackages,
        requiredGamePlugins: manifest.plugins
      },
      scriptAvailability: http,
      scope:
        '真实浏览器启动主入口并观察 20 秒，保存画面和实际执行集合。HTTP SHA256 仅验证所有声明入口原样可访问，不等于全部分包执行通过；未接真实 code API，不计作登录和玩法通过。'
    };
    try {
      await page.goto(`${origin}/__apps__/${app.appid}/`, { waitUntil: 'domcontentloaded', timeout: 25000 });
      await page.waitForFunction(() => !!window.__wxa_game__ && window.__wxa_game__.phase !== 'loading', undefined, { timeout: 20000 });
      await page.waitForTimeout(Number(process.env.WXA_GAME_OBSERVE_MS || 20000));
      const startup = await page.evaluate(() => {
        const game = window.__wxa_game__;
        return {
          phase: game.phase,
          entryExecuted: game.entryExecuted,
          draws: game.draws,
          loaded: game.loaded,
          errors: game.errors,
          errorDetails: game.errorDetails,
          missingApis: game.missingApis,
          requestCount: game.requests.length,
          requestUrls: game.requests.map(row => row.url),
          canvases: document.querySelectorAll('canvas').length
        };
      });
      report.startup = JSON.parse(redact(JSON.stringify(startup)));
      report.state =
        startup.errors.length || consoleErrors.length || pageErrors.length
          ? 'startup-errors'
          : startup.draws > 0
            ? 'startup-rendered'
            : 'startup-no-frame';
      await page.locator('.wxa-traffic-toggle').click();
      report.traffic = {
        visible: await page.locator('.wxa-traffic').isVisible(),
        rows: await page.locator('.wxa-traffic-row').count(),
        toggle: await page.locator('.wxa-traffic-toggle').innerText()
      };
      await page.locator('.wxa-traffic-toggle').click();
      const image = path.join(output, app.appid + '-game.png');
      await page.screenshot({ path: image });
      report.screenshot = path.basename(image);
    } catch (error) {
      report.state = 'startup-failed';
      report.error = redact(error.stack || error.message);
    }
    report.pageErrors = pageErrors;
    report.consoleErrors = [...new Set(consoleErrors)];
    report.completedAt = new Date().toISOString();
    fs.writeFileSync(path.join(output, app.appid + '.json'), JSON.stringify(report, null, 2) + '\n');
    if (
      report.state !== 'startup-rendered' ||
      report.http.total !== report.http.passed ||
      !report.traffic?.visible ||
      (report.startup?.requestCount && !report.traffic?.rows)
    )
      failed = true;
    console.log(
      JSON.stringify({
        name: app.name,
        state: report.state,
        http: report.http,
        draws: report.startup?.draws,
        executed: report.startup?.loaded,
        errors: report.startup?.errors,
        traffic: report.traffic
      })
    );
    await context.close();
  }
} finally {
  await browser.close();
}
if (failed) process.exitCode = 1;
