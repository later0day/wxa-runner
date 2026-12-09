// 真实首页入口巡检：只点击展示入口，不查询订单、不提交表单、不确认购买或授权。
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const origin = process.env.WXA_TARGET_URL || 'http://localhost:3000';
const output = process.env.WXA_SECTIONS_OUTPUT || 'logs/loading-audit/sections.json';
const only = process.env.WXA_SECTION_FILTER;
const HOME = 'page/home/index/index';
const labelPattern = label => (label === '汽车船票' ? /^(汽车船票|汽车票|汽车)$/ : label === '船票游船' ? /^(船票游船|船票)$/ : label);
const panels = [
  ['火车票', '火车票查询'],
  ['机票', '飞机票查询'],
  ['酒店', '酒店查询'],
  ['汽车船票', '汽车票查询'],
  ['打车租车', '用车查询'],
  ['门票', '城市/景点/关键字']
];
const cityEntries = ['上海', '上海', /^北京/, /^(选择出发|北京)$/, '请选择航站楼', '北京'];
const portals = [
  '程心AI',
  '低价打车',
  '借钱',
  '船票游船',
  '钟点房',
  '旅游度假',
  '签证办理',
  '公交地铁',
  '一日游',
  '跟团游',
  '周边游',
  '免押租车',
  '演出赛事',
  '电影票',
  '港澳酒店',
  '保险服务',
  '旅途好物',
  '短租',
  '企业商旅'
];
const cases = [
  ...panels.map(([label, expected]) => ({ kind: 'panel', label, expected })),
  ...panels.map(([panel], i) => ({ kind: 'selector', label: panel + '选择器', panel, entry: cityEntries[i] })),
  ...['首页', '订单', '我的', '目的地'].map(label => ({ kind: 'tab', label })),
  ...portals.map(label => ({ kind: 'portal', label }))
];
const report = {
  checkedAt: new Date().toISOString(),
  origin,
  method: '每个入口使用全新上下文，从首页可见控件点击；记录实际路由、页面实例、可见文本、加载集合与异常。未执行账号授权、订单或支付操作。',
  cases: []
};
fs.mkdirSync(path.dirname(output), { recursive: true });
const save = () => fs.writeFileSync(output, JSON.stringify(report, null, 2) + '\n');
const browser = await chromium.launch({ executablePath: process.env.WXA_CHROME || chromium.executablePath() });
try {
  let index = 0;
  await Promise.all(
    Array.from({ length: 2 }, async () => {
      while (index < cases.length) {
        const test = cases[index++];
        if (only && !new RegExp(only).test(test.kind + ':' + test.label)) continue;
        const context = await browser.newContext({ viewport: { width: 1100, height: 1100 } });
        const page = await context.newPage();
        page.setDefaultTimeout(8000);
        page.setDefaultNavigationTimeout(15000);
        console.log(JSON.stringify({ starting: test.kind + ':' + test.label }));
        const pageErrors = [],
          consoleErrors = [],
          failedResources = [];
        page.on('pageerror', error => pageErrors.push(error.message));
        page.on('console', message => {
          if (message.type() === 'error') consoleErrors.push(message.text().slice(0, 1500));
        });
        page.on('response', response => {
          if (response.status() >= 400) failedResources.push({ url: response.url().split('?')[0], status: response.status() });
        });
        const row = { checkedAt: new Date().toISOString(), kind: test.kind, label: test.label, pageErrors, consoleErrors, failedResources };
        try {
          await page.goto(origin + '/', { timeout: 20000 });
          await page.waitForFunction(() => !!window.__wxa_test_api__, undefined, { timeout: 20000 });
          await page.evaluate(() =>
            Promise.race([
              window.__wxa_test_api__.ready,
              new Promise((_, reject) => setTimeout(() => reject(new Error('小程序启动超时')), 15000))
            ])
          );
          const frame = async () => page.frame({ name: (await page.evaluate(() => window.__wxa_test_api__.currentPage())).frameName });
          await (await frame()).getByText('火车票查询', { exact: true }).waitFor({ timeout: 10000 });
          await page.waitForTimeout(3000);
          await page.evaluate(() => {
            const host = window.__wxaHost;
            window.__auditNativeCalls = [];
            const invoke = host.api.invoke.bind(host.api);
            host.api.invoke = (name, args, context) => {
              if (/navigateToMiniProgram|openEmbeddedMiniProgram|openCustomerServiceChat|openUrl|requestPayment/.test(name)) {
                window.__auditNativeCalls.push({ api: name, appId: args.appId, path: args.path });
              }
              return invoke(name, args, context);
            };
          });
          const before = await page.evaluate(() => ({
            loaded: [...window.__wxaHost.serviceWindow().__wxaCompiledLoaded],
            errorCount: window.__wxa_test_api__.errors().length
          }));
          if (test.kind === 'selector') {
            await (await frame()).getByText(labelPattern(test.panel), { exact: true }).filter({ visible: true }).first().click();
            await page.waitForTimeout(1200);
            const entry = (await frame())
              .getByText(test.entry, { exact: typeof test.entry === 'string' })
              .filter({ visible: true })
              .first();
            row.entry = String(test.entry);
            await entry.click({ timeout: 7000 });
          } else {
            const entry = (await frame()).getByText(labelPattern(test.label), { exact: true }).filter({ visible: true });
            await (test.kind === 'tab' ? entry.last() : entry.first()).click({ timeout: 7000 });
          }
          await page.waitForTimeout(test.kind === 'portal' ? 6000 : 2500);
          const current = await page.evaluate(() => window.__wxa_test_api__.currentPage());
          row.current = current;
          row.state = await page.evaluate(() => {
            const host = window.__wxaHost,
              api = window.__wxa_test_api__,
              win = host.serviceWindow();
            return {
              pageInstance: api.pageData() !== null,
              compiledLoaderInstalled: !!win.__wxaCompiledDefineInstalled,
              registered: !!win.__virtualDOM__.componentExists(api.currentPage().path),
              loaded: [...win.__wxaCompiledLoaded],
              runtimeErrors: api
                .errors()
                .filter(error => !error.api)
                .map(error => error.message),
              unimplementedApis: api
                .errors()
                .filter(error => error.api)
                .map(error => error.api),
              nativeCalls: window.__auditNativeCalls
            };
          });
          row.state.newlyLoaded = row.state.loaded.filter(file => !before.loaded.includes(file));
          const currentFrame = await frame();
          row.visibleText = (await currentFrame.locator('body').innerText()).trim().slice(0, 1500);
          row.embedded = [];
          const descendants = frame => frame.childFrames().flatMap(child => [child, ...descendants(child)]);
          for (const child of descendants(currentFrame)) {
            try {
              if (!(await (await child.frameElement()).isVisible())) continue;
              const text = (await child.locator('body').innerText({ timeout: 2000 })).trim();
              row.embedded.push({ url: child.url().split('?')[0], text: text.slice(0, 1000) });
            } catch (error) {
              row.embedded.push({ url: child.url().split('?')[0], error: error.message.slice(0, 200) });
            }
          }
          const displayed = [row.visibleText, ...row.embedded.map(item => item.text || '')].join('\n').trim();
          row.renderErrors = consoleErrors.filter(message => /vdSyncBatch|setChanges|\.wxml not found|渲染层.*没有加载完成/.test(message));
          if (test.kind === 'panel') {
            row.expectedVisible = await currentFrame
              .getByText(test.expected, { exact: true })
              .filter({ visible: true })
              .first()
              .isVisible();
            row.status = row.expectedVisible && !row.renderErrors.length ? 'panel-rendered' : 'panel-failed';
          } else if (row.state.nativeCalls.some(call => /MiniProgram/.test(call.api))) {
            row.status = 'external-miniapp';
          } else if (current.path !== HOME && /账号异常|请.{0,6}登录|登录后|用户未登录/.test(displayed)) {
            row.status = 'authentication-required';
          } else if (/Oops! Something went wrong|您的账号异常|Access Denied|ERR_/.test(displayed)) {
            row.status = 'embedded-service-error';
          } else if (!displayed || row.renderErrors.length || !row.state.pageInstance) {
            row.status = 'blank-or-render-failed';
          } else if (current.path !== HOME || test.label === '首页') {
            row.status = row.state.runtimeErrors.length || pageErrors.length ? 'rendered-with-errors' : 'rendered';
          } else {
            row.status = 'no-page-transition';
          }
          row.screenshot = `logs/loading-audit/section-${test.kind}-${test.label}.png`;
          await page.screenshot({ path: row.screenshot });
        } catch (error) {
          row.error = error.message;
          row.status = 'check-failed';
          row.screenshot = `logs/loading-audit/section-${test.kind}-${test.label}-failure.png`;
          await page.screenshot({ path: row.screenshot }).catch(() => {});
        } finally {
          await context.close();
        }
        report.cases.push(row);
        save();
        console.log(
          JSON.stringify({
            n: report.cases.length,
            label: row.label,
            kind: row.kind,
            status: row.status,
            path: row.current?.path,
            error: row.error
          })
        );
      }
    })
  );
  report.summary = Object.fromEntries(
    [...new Set(report.cases.map(row => row.status))].map(status => [status, report.cases.filter(row => row.status === status).length])
  );
  save();
  console.log(JSON.stringify(report.summary));
  if (report.cases.some(row => !['rendered', 'panel-rendered'].includes(row.status))) process.exitCode = 1;
} finally {
  await browser.close();
}
