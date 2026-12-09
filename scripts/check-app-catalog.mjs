// Real-browser loading audit. Each subpackage gets a fresh main startup, then a cold route/injection.
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const origin = process.env.WXA_CATALOG_URL || 'http://localhost:3100';
const catalogFile = path.resolve(process.env.WXA_CATALOG_FILE || 'config/app-catalog.json');
const catalog = JSON.parse(fs.readFileSync(catalogFile, 'utf8'));
const output = path.resolve(process.env.WXA_CATALOG_OUTPUT || 'logs/catalog/apps');
const startupOnly = process.env.WXA_STARTUP_ONLY === '1';
const asyncStacks = process.env.WXA_ASYNC_STACKS === '1';
const observationMs = Number(process.env.WXA_OBSERVATION_MS ?? 3000);
if (!Number.isSafeInteger(observationMs) || observationMs < 250 || observationMs > 60000)
  throw new Error('WXA_OBSERVATION_MS 必须是 250–60000 毫秒的整数');
const packageFilter = process.env.WXA_PACKAGE_FILTER && new RegExp(process.env.WXA_PACKAGE_FILTER);
const selectionFile = process.env.WXA_FAILURES_FILE;
const selected = selectionFile && JSON.parse(fs.readFileSync(selectionFile, 'utf8')).failures;
const selectedRoot = (appid, root) =>
  (!selected || selected.some(row => row.appid === appid && row.root === root)) && (!packageFilter || packageFilter.test(root));
const filter = process.env.WXA_APP_FILTER && new RegExp(process.env.WXA_APP_FILTER);
fs.mkdirSync(output, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.WXA_CHROME || chromium.executablePath() });
const summary = [];
const redact = text =>
  String(text)
    .replace(/([?&](?:code|token|access_token|ticket|session_key)=)[^&\s"']+/gi, '$1[redacted]')
    .slice(0, 1400);
const browserStack = (trace, depth = 0) =>
  trace && depth < 8
    ? {
        description: trace.description,
        callFrames: trace.callFrames.slice(0, 12).map(frame => ({
          functionName: frame.functionName,
          url: redact(frame.url),
          line: frame.lineNumber + 1,
          column: frame.columnNumber + 1
        })),
        parent: browserStack(trace.parent, depth + 1)
      }
    : undefined;
const deadline = async (promise, ms, label) => {
  let timer;
  try {
    return await Promise.race([
      promise,
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error(label)), ms);
      })
    ]);
  } finally {
    clearTimeout(timer);
  }
};
const save = report => {
  const file = path.join(output, report.appid + '.json');
  fs.writeFileSync(file + '.tmp', JSON.stringify(report, null, 2) + '\n');
  fs.renameSync(file + '.tmp', file);
};
const inspect = page =>
  page.evaluate(() => {
    const host = window.__wxaHost;
    const win = host?.serviceWindow();
    const current = window.__wxa_test_api__?.currentPage();
    const frame = current && document.querySelector(`iframe[name="${current.frameName}"]`);
    const body = frame?.contentDocument?.body;
    const text = body?.innerText?.trim() || '';
    const media = body
      ? [...body.querySelectorAll('img,canvas,video')].filter(element => {
          const box = element.getBoundingClientRect();
          return box.width > 0 && box.height > 0 && getComputedStyle(element).visibility !== 'hidden';
        }).length
      : 0;
    return {
      current,
      componentFramework: current && win?.__appServiceEngine__?.getComponentFramework?.(current.webviewId),
      loaded: [...(win?.__wxaCompiledLoaded || [])],
      loaderInstalled: !!win?.__wxaCompiledDefineInstalled,
      visibleText: text.slice(0, 1600),
      visibleMedia: media,
      runtimeErrors:
        window.__wxa_test_api__
          ?.errors()
          .filter(error => !error.api)
          .map(error => error.message) || []
    };
  });
async function open(app) {
  const context = await browser.newContext();
  const page = await context.newPage();
  page.setDefaultTimeout(12000);
  const errors = [];
  const browserExceptions = asyncStacks ? [] : undefined;
  if (asyncStacks) {
    // Chromium's async stacks observe native Promise failures without replacing
    // Promise.then, changing SDK feature detection, or consuming rejections.
    const session = await context.newCDPSession(page);
    await session.send('Runtime.enable');
    await session.send('Debugger.enable');
    await session.send('Debugger.setAsyncCallStackDepth', { maxDepth: 16 });
    session.on('Runtime.exceptionThrown', ({ exceptionDetails: error }) => {
      browserExceptions.push({
        message: redact(error.exception?.description || error.text),
        valueType: error.exception?.type,
        url: redact(error.url || ''),
        line: error.lineNumber + 1,
        column: error.columnNumber + 1,
        stack: browserStack(error.stackTrace)
      });
    });
  }
  page.on('pageerror', error => errors.push(redact(error.message)));
  try {
    await page.goto(origin + '/__apps__/' + app.appid + '/', { timeout: 20000, waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => !!window.__wxa_test_api__, undefined, { timeout: 12000 });
    await deadline(
      page.evaluate(() => window.__wxa_test_api__.ready),
      15000,
      '主包启动超时'
    );
    return { context, page, errors, browserExceptions };
  } catch (error) {
    error.pageErrors = errors;
    error.browserExceptions = browserExceptions;
    await context.close();
    throw error;
  }
}
try {
  for (const app of catalog.apps.filter(
    app =>
      app.kind !== 'minigame' &&
      (!filter || filter.test(app.appid + ' ' + app.name)) &&
      (!selected || selected.some(row => row.appid === app.appid))
  )) {
    const report = {
      checkedAt: new Date().toISOString(),
      appid: app.appid,
      name: app.name,
      version: app.version,
      method:
        '每个分包在全新浏览器上下文启动主包后，自动导航到该包首个非插件页面；无页面包调用原生注入。分别核对执行、已加载集合、全部页面注册和展示。未接真实 code 时不视为账号业务通过。',
      packageFilter: process.env.WXA_PACKAGE_FILTER || null,
      selectionFile: selectionFile || null,
      observationMs,
      packages: []
    };
    if (app.state !== 'ready') {
      report.state = 'unsupported';
      report.error = app.error;
      save(report);
      summary.push(report);
      continue;
    }
    const project = path.resolve(path.dirname(catalogFile), app.projectPath);
    const manifest = JSON.parse(fs.readFileSync(path.join(project, 'wxa.compiled.json'), 'utf8'));
    const config = JSON.parse(fs.readFileSync(path.join(project, 'app-config.json'), 'utf8'));
    const roots = (config.subPackages || []).map(pkg => pkg.root.replace(/^\/+|\/+$/g, '') + '/');
    const rootOf = route => roots.filter(root => route.startsWith(root)).sort((a, b) => b.length - a.length)[0] || '__APP__';
    report.inventory = {
      pages: config.pages.length,
      subpackages: roots.length,
      serviceFiles: manifest.serviceFiles.length,
      frameFiles: manifest.frameFiles.length,
      missingTemplates: config.pages.filter(route => !route.includes('__plugin__/') && !fs.existsSync(path.join(project, route + '.html'))),
      plugins: Object.entries(config.plugins || {}).map(([alias, item]) => ({
        alias,
        provider: item.provider,
        version: item.version,
        cached: manifest.plugins.some(plugin => plugin.provider === item.provider)
      }))
    };
    try {
      const { context, page, errors, browserExceptions } = await open(app);
      try {
        await page.waitForTimeout(1500);
        report.startup = { ...(await inspect(page)), pageErrors: errors, browserExceptions };
        report.state = report.startup.visibleText || report.startup.visibleMedia ? 'startup-visible' : 'startup-blank';
        await page.screenshot({ path: path.join(output, app.appid + '.png') });
      } finally {
        await context.close();
      }
    } catch (error) {
      report.state = 'startup-failed';
      report.error = redact(error.message);
      report.pageErrors = error.pageErrors;
      report.browserExceptions = error.browserExceptions;
      report.unexecutedPackages = ['__APP__', ...roots];
      save(report);
      summary.push({ appid: app.appid, name: app.name, state: report.state, error: report.error });
      console.log(JSON.stringify(summary.at(-1)));
      continue;
    }
    save(report);
    console.log(JSON.stringify({ appid: app.appid, name: app.name, state: report.state, packages: roots.length + 1 }));
    if (!startupOnly) {
      const requests = [
        ...manifest.serviceFiles.map(file => '/__wxa__/compiled-service/' + file),
        ...manifest.frameFiles.map(file => '/' + file),
        ...config.pages.map(route => '/__wxa__/webview/' + route + '.html?id=1'),
        ...manifest.plugins.flatMap(plugin =>
          ['appservice.js', 'pageframe.js'].map(file => `/__wxa__/plugin/${plugin.provider}/${plugin.version}/${file}`)
        )
      ];
      report.http = { total: requests.length, checked: 0, passed: 0, failed: [] };
      const httpContext = await browser.newContext();
      let httpIndex = 0;
      try {
        await Promise.all(
          Array.from({ length: 6 }, async () => {
            while (httpIndex < requests.length) {
              const url = requests[httpIndex++];
              try {
                const response = await httpContext.request.head(origin + '/__apps__/' + app.appid + url, { timeout: 15000 });
                if (response.status() === 200) report.http.passed++;
                else report.http.failed.push({ url, status: response.status() });
              } catch (error) {
                report.http.failed.push({ url, error: redact(error.message) });
              }
              report.http.checked++;
            }
          })
        );
      } finally {
        await httpContext.close();
      }
      const packages = ['__APP__', ...roots].filter(root => selectedRoot(app.appid, root));
      let index = 0;
      await Promise.all(
        Array.from({ length: Number(process.env.WXA_LOADING_JOBS || 4) }, async () => {
          while (index < packages.length) {
            const root = packages[index++];
            const routes = config.pages.filter(route => rootOf(route) === root && !route.includes('__plugin__/'));
            const file = root === '__APP__' ? 'app-service.js' : root + 'app-service.js';
            const row = { root, checkedAt: new Date().toISOString(), routes: routes.length, target: routes[0], file };
            let context, opened;
            try {
              opened = await open(app);
              context = opened.context;
              const page = opened.page;
              row.before = await inspect(page);
              if (root !== '__APP__') {
                if (row.target)
                  row.navigation = await deadline(
                    page.evaluate(target => window.__wxa_test_api__.navigateTo('/' + target), row.target),
                    12000,
                    '导航超时'
                  );
                else
                  row.injection = await page.evaluate(
                    root =>
                      window.__wxaHost.api.invoke(
                        'injectSubPackages',
                        { subPackages: [root] },
                        { api: 'injectSubPackages', from: 'service', webviewId: 0 }
                      ),
                    root
                  );
              }
              row.observationStartedAt = new Date().toISOString();
              await page.waitForTimeout(observationMs);
              row.observationCompletedAt = new Date().toISOString();
              row.after = await inspect(page);
              const registration = await page.evaluate(
                ({ routes, target, root }) => {
                  const win = window.__wxaHost.serviceWindow();
                  const sdk = win?.__virtualDOM__;
                  const glass = win?.__glassEaselAdapter__?.getEnv().getCodeSpace('/').getComponentSpace('webview');
                  const frameworks = {};
                  const registered = routes.filter(route => {
                    try {
                      const exparser = !!sdk?.componentExists(route);
                      const builder = !!glass?.getComponentByUrlWithoutDefault(route, '');
                      frameworks[route] = exparser ? 'exparser' : builder ? 'glass-easel' : null;
                      return exparser || builder;
                    } catch {
                      return false;
                    }
                  });
                  const current = window.__wxa_test_api__.currentPage();
                  const components = Object.entries(win.__wxAppCode__ || {})
                    .filter(([id, config]) => id.startsWith(root) && id.endsWith('.json') && config?.component === true)
                    .map(([id]) => id.slice(0, -5));
                  const registeredComponents = components.filter(
                    id => sdk?.componentExists(id) || glass?.getComponentByUrlWithoutDefault(id, '')
                  );
                  return {
                    registered,
                    frameworks,
                    deferred: routes.filter(route => win.__wxaCompiledPageEntries?.has(route)),
                    components: {
                      expected: components,
                      registered: registeredComponents,
                      missing: components.filter(id => !registeredComponents.includes(id))
                    },
                    targetFrameworkMatches:
                      frameworks[target] !== 'glass-easel' ||
                      current?.path !== target ||
                      win.__appServiceEngine__.getComponentFramework(current.webviewId) === 'glass-easel'
                  };
                },
                { routes, target: row.target, root: root === '__APP__' ? '' : root }
              );
              row.registered = registration.registered;
              row.deferredRegistrations = registration.deferred;
              row.components = registration.components;
              row.registrationFrameworks = registration.frameworks;
              row.targetFrameworkMatches = registration.targetFrameworkMatches;
              row.missingRegistrations = routes.filter(route => !row.registered.includes(route));
              row.pageErrors = [...opened.errors];
              row.browserExceptions = opened.browserExceptions && [...opened.browserExceptions];
              row.passed =
                row.after.loaded.includes(file) &&
                row.targetFrameworkMatches &&
                !row.missingRegistrations.length &&
                !row.navigation?.errMsg?.includes(':fail') &&
                !row.injection?.errMsg?.includes(':fail') &&
                !row.pageErrors.length &&
                !row.after.runtimeErrors.length;
            } catch (error) {
              row.error = redact(error.message);
              row.pageErrors = error.pageErrors || (opened && [...opened.errors]);
              row.browserExceptions = error.browserExceptions || (opened?.browserExceptions && [...opened.browserExceptions]);
              if (opened) row.after = await inspect(opened.page).catch(() => undefined);
              row.passed = false;
            } finally {
              await context?.close();
            }
            report.packages.push(row);
            save(report);
            if (report.packages.length % 10 === 0 || report.packages.length === packages.length)
              console.log(
                JSON.stringify({
                  appid: app.appid,
                  checked: report.packages.length,
                  total: packages.length,
                  passed: report.packages.filter(row => row.passed).length
                })
              );
          }
        })
      );
    }
    report.completedAt = new Date().toISOString();
    save(report);
    summary.push({
      appid: app.appid,
      name: app.name,
      state: report.state,
      packages: report.packages.length,
      passed: report.packages.filter(row => row.passed).length,
      total: ['__APP__', ...roots].filter(root => selectedRoot(app.appid, root)).length,
      http: report.http
    });
    fs.writeFileSync(path.join(output, 'summary.json'), JSON.stringify(summary, null, 2) + '\n');
  }
} finally {
  await browser.close();
  fs.writeFileSync(path.join(output, 'summary.json'), JSON.stringify(summary, null, 2) + '\n');
}
if (summary.some(row => row.state !== 'startup-visible' || (!startupOnly && row.passed !== row.total) || row.http?.failed.length))
  process.exitCode = 1;
