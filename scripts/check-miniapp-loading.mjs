// 发布包逐包加载审计：文件/HTTP、独立执行、SDK 注册分别记录，不把路由成功当作业务通过。
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const origin = process.env.WXA_TARGET_URL || 'http://localhost:3000';
const project = process.env.WXA_COMPILED_PROJECT || '/root/wxa/apps/wx336dcaf6a1ecf632-full';
const output = process.env.WXA_AUDIT_OUTPUT || 'logs/loading-audit/packages.json';
const config = JSON.parse(fs.readFileSync(path.join(project, 'app-config.json'), 'utf8'));
const manifest = JSON.parse(fs.readFileSync(path.join(project, 'wxa.compiled.json'), 'utf8'));
const roots = config.subPackages.map(pkg => pkg.root.replace(/^\/+|\/+$/g, '') + '/');
const rootOf = page => roots.filter(root => page.startsWith(root)).sort((a, b) => b.length - a.length)[0] || '__APP__';
const moduleOwners = new Map();
for (const file of manifest.serviceFiles) {
  const code = fs.readFileSync(path.join(project, file), 'utf8');
  for (const [, id] of code.matchAll(/\bdefine\(["']([^"']+)/g)) {
    const owners = moduleOwners.get(id) || [];
    if (!owners.includes(file)) owners.push(file);
    moduleOwners.set(id, owners);
  }
}
const pages = config.pages.map(route => {
  const root = rootOf(route);
  const pluginMatch = route.match(/(?:^|\/)__plugin__\/([^/]+)\/(.+)/);
  const template = pluginMatch ? `__plugin_cache__/${pluginMatch[1]}/${pluginMatch[2]}.html` : route + '.html';
  return { route, root, plugin: pluginMatch?.[1], templateExists: fs.existsSync(path.join(project, template)) };
});
const report = {
  checkedAt: new Date().toISOString(),
  origin,
  appid: manifest.appid,
  appVersion: manifest.version,
  method:
    '每个分包在全新浏览器上下文中，从主包启动后执行原生 injectSubPackages；核对脚本异常、加载集合、SDK 页面注册。页面生命周期和业务操作另做 UI 检查。',
  inventory: {
    pages: pages.length,
    subpackages: roots.length,
    independent: config.subPackages.filter(pkg => pkg.independent).length,
    serviceFiles: manifest.serviceFiles.length,
    frameFiles: manifest.frameFiles.length,
    moduleIds: moduleOwners.size,
    plugins: Object.entries(config.plugins).map(([alias, declaration]) => ({
      alias,
      provider: declaration.provider,
      root: declaration.subpackage,
      cached: manifest.plugins.some(plugin => plugin.provider === declaration.provider)
    })),
    worker: { configured: config.workers || null, compiledBundleExists: fs.existsSync(path.join(project, 'workers.js')) }
  },
  pages,
  packages: [],
  http: []
};
fs.mkdirSync(path.dirname(output), { recursive: true });
const save = () => fs.writeFileSync(output, JSON.stringify(report, null, 2) + '\n');
const browser = await chromium.launch({ executablePath: process.env.WXA_CHROME || chromium.executablePath() });
try {
  const request = await browser.newContext();
  const info = await (await request.request.get(origin + '/__wxa__/app-info.json')).json();
  if (info.appid !== manifest.appid || info.buildError) throw new Error('当前服务与审计发布包不一致');
  report.baseLibVersion = info.baseLibVersion;
  const urls = [
    ...manifest.serviceFiles.map(file => '/__wxa__/compiled-service/' + file),
    ...manifest.frameFiles.map(file => '/' + file),
    ...pages.map(page => '/__wxa__/webview/' + page.route + '.html?id=1'),
    ...manifest.plugins.flatMap(plugin =>
      ['appservice.js', 'pageframe.js'].map(file => `/__wxa__/plugin/${plugin.provider}/${plugin.version}/${file}`)
    )
  ];
  let httpIndex = 0;
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      while (httpIndex < urls.length) {
        const url = urls[httpIndex++];
        try {
          const response = await request.request.head(origin + url, { timeout: 15000 });
          report.http.push({ path: url, status: response.status() });
        } catch (error) {
          report.http.push({ path: url, error: error.message });
        }
      }
    })
  );
  await request.close();
  save();
  const packages = [{ root: '__APP__' }, ...config.subPackages];
  let index = 0;
  await Promise.all(
    Array.from({ length: 2 }, async () => {
      while (index < packages.length) {
        const pkg = packages[index++];
        const root = pkg.root === '__APP__' ? pkg.root : pkg.root.replace(/^\/+|\/+$/g, '') + '/';
        const routes = pages.filter(page => page.root === root && !page.plugin).map(page => page.route);
        const context = await browser.newContext();
        const page = await context.newPage();
        const pageErrors = [];
        page.on('pageerror', error => pageErrors.push(error.message));
        const row = { root, independent: !!pkg.independent, routes, pageErrors };
        try {
          await page.goto(origin + '/', { timeout: 20000 });
          await page.waitForFunction(() => !!window.__wxa_test_api__, undefined, { timeout: 20000 });
          await page.evaluate(() =>
            Promise.race([
              window.__wxa_test_api__.ready,
              new Promise((_, reject) => setTimeout(() => reject(new Error('主包启动超时')), 20000))
            ])
          );
          row.load = await page.evaluate(
            ({ root, routes }) => {
              const host = window.__wxaHost;
              const win = host.serviceWindow();
              const errors = [];
              const listener = event => errors.push(event.message);
              win.addEventListener('error', listener);
              const before = [...win.__wxaCompiledLoaded];
              let result;
              try {
                result = host.api.invoke(
                  'injectSubPackages',
                  { subPackages: [root] },
                  { api: 'injectSubPackages', from: 'service', webviewId: 0 }
                );
              } finally {
                win.removeEventListener('error', listener);
              }
              const registered = routes.filter(route => !!win.__virtualDOM__.componentExists(route));
              return {
                result,
                executionErrors: errors,
                loaded: [...win.__wxaCompiledLoaded],
                newlyLoaded: [...win.__wxaCompiledLoaded].filter(file => !before.includes(file)),
                markedLoaded: win.__wxaCompiledLoaded.has(root === '__APP__' ? 'app-service.js' : root + 'app-service.js'),
                registeredRoutes: registered,
                unregisteredRoutes: routes.filter(route => !registered.includes(route))
              };
            },
            { root, routes }
          );
          const messages = [...row.load.executionErrors, row.load.result.errMsg];
          row.missingModules = [
            ...new Set(messages.flatMap(message => [...message.matchAll(/module '([^']+)' is not defined/g)].map(match => match[1])))
          ].map(id => ({
            id,
            owners: moduleOwners.get(id) || []
          }));
          row.passed =
            row.load.result.errMsg === 'injectSubPackages:ok' &&
            row.load.markedLoaded &&
            !row.load.executionErrors.length &&
            !row.load.unregisteredRoutes.length &&
            !pageErrors.length;
        } catch (error) {
          row.error = error.message;
          row.passed = false;
        } finally {
          await context.close();
        }
        report.packages.push(row);
        save();
        console.log(
          JSON.stringify({
            n: report.packages.length,
            root,
            passed: row.passed,
            unregistered: row.load?.unregisteredRoutes.length,
            missingModules: row.missingModules,
            error: row.error
          })
        );
      }
    })
  );
  report.packages.sort(
    (a, b) =>
      packages.findIndex(pkg => pkg.root.replace(/^\/+|\/+$/g, '') === a.root.replace(/\/$/, '')) -
      packages.findIndex(pkg => pkg.root.replace(/^\/+|\/+$/g, '') === b.root.replace(/\/$/, ''))
  );
  report.summary = {
    packagesPassed: report.packages.filter(pkg => pkg.passed).length,
    packagesFailed: report.packages.filter(pkg => !pkg.passed).length,
    httpPassed: report.http.filter(item => item.status === 200).length,
    httpFailed: report.http.filter(item => item.status !== 200).length,
    unregisteredRoutes: report.packages.flatMap(pkg => pkg.load?.unregisteredRoutes || [])
  };
  save();
  console.log(JSON.stringify(report.summary));
  if (report.summary.packagesFailed || report.summary.httpFailed || pages.some(page => !page.templateExists)) process.exitCode = 1;
} finally {
  await browser.close();
}
