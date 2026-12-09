// 对当前导入的同程小程序做浏览器冒烟检查；仅访问展示页，不提交订单。
import fs from 'node:fs';
import { chromium } from 'playwright';

const origin = process.env.WXA_TARGET_URL || 'http://localhost:3000';
const browser = await chromium.launch({ executablePath: process.env.WXA_CHROME || chromium.executablePath() });
const page = await browser.newPage({ viewport: { width: 1100, height: 1000 } });
const pageErrors = [];
page.on('pageerror', error => pageErrors.push(error.message));
const checks = [];
const frame = async () => {
  const current = await page.evaluate(() => window.__wxa_test_api__.currentPage());
  return page.frame({ name: current.frameName });
};
try {
  const info = await (await page.request.get(origin + '/__wxa__/app-info.json')).json();
  if (info.appid !== 'wx336dcaf6a1ecf632' || info.buildError) throw new Error('当前服务未启动目标小程序');
  const entry = await page.goto(origin + '/?path=page%2Fhome%2Findex%2Findex');
  if (!entry?.ok()) throw new Error(`预览入口不可访问：${origin}，HTTP ${entry?.status()}`);
  await page.waitForFunction(() => !!window.__wxa_test_api__);
  await page.evaluate(() => window.__wxa_test_api__.ready);
  await (await frame()).getByText('火车票查询', { exact: true }).waitFor();
  // 业务启动后异步应用皮肤、导航布局；待首屏动画结束后再连续点击。
  await page.waitForTimeout(3000);
  checks.push({ scenario: '首页', path: 'page/home/index/index', passed: true });
  for (const [label, expected] of [
    ['机票', '飞机票查询'],
    ['酒店', '酒店查询'],
    ['火车票', '火车票查询']
  ]) {
    const current = await frame();
    await current.getByText(label, { exact: true }).first().click();
    await page.waitForTimeout(1500);
    await current.getByText(expected, { exact: true }).waitFor();
    checks.push({ scenario: label + '面板', passed: true });
  }
  for (const [label, path] of [
    ['我的', 'page/home/myinfonew/myinfonew'],
    ['首页', 'page/home/index/index'],
    ['订单', 'page/home/order/order'],
    ['首页', 'page/home/index/index']
  ]) {
    await (await frame()).getByText(label, { exact: true }).last().click();
    await page.evaluate(path => window.__wxa_test_api__.waitForPage(path), path);
    await page.waitForTimeout(1000);
    await (await frame()).locator('body').waitFor();
    checks.push({ scenario: '切换' + label, path, passed: true });
  }
  const runtime = await page.evaluate(() => ({
    unimplementedApis: [
      ...new Set(
        window.__wxa_test_api__
          .errors()
          .filter(error => error.api)
          .map(error => error.api)
      )
    ],
    runtimeErrors: window.__wxa_test_api__
      .errors()
      .filter(error => !error.api)
      .map(error => error.message),
    businessRequests: window.__wxa_test_api__.requests().length
  }));
  fs.mkdirSync('logs/miniapp', { recursive: true });
  await page.screenshot({ path: 'logs/miniapp/home.png' });
  const inspector = await page.request.get(origin + '/__wxa-inspector__/');
  if (!inspector.ok()) throw new Error('检查器入口不可访问');
  await page.goto(origin + '/__wxa-inspector__/');
  await page.waitForFunction(() => [...document.querySelectorAll('iframe')].some(element => element.contentWindow?.__wxa_test_api__));
  const hostFrame = page.frames().find(item => item.url().includes('/?'));
  if (hostFrame) await hostFrame.evaluate(() => window.__wxa_test_api__.ready);
  const flowButtons = (await Promise.all(page.frames().map(item => item.getByText('网络流量', { exact: true }).count()))).reduce(
    (a, b) => a + b,
    0
  );
  if (!flowButtons) throw new Error('网络流量按钮不存在');
  const report = {
    checkedAt: new Date().toISOString(),
    origin,
    entryStatus: entry.status(),
    appid: info.appid,
    baseLibVersion: info.baseLibVersion,
    pagesRegistered: info.pages.length,
    devtoolsLogin: info.devtoolsLogin,
    checks,
    pageErrors,
    ...runtime,
    inspector: { status: inspector.status(), flowButtons }
  };
  fs.writeFileSync('logs/miniapp/smoke.json', JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify(report, null, 2));
  if (pageErrors.length) process.exitCode = 1;
} catch (error) {
  fs.mkdirSync('logs/miniapp', { recursive: true });
  await page.screenshot({ path: 'logs/miniapp/failure.png' });
  throw error;
} finally {
  await browser.close();
}
