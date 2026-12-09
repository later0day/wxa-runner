// 真实点击首页酒店城市入口、选城返回、再次进入；只操作展示页，不提交订单。
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { chromium } from 'playwright';

const origin = process.env.WXA_TARGET_URL || 'http://localhost:3000';
const HOME = 'page/home/index/index';
const CITY = 'page/hotel/pages/sky/sugs/index';
const browser = await chromium.launch({ executablePath: process.env.WXA_CHROME || chromium.executablePath() });
const page = await browser.newPage({ viewport: { width: 1100, height: 1000 } });
const renderErrors = [];
const pageErrors = [];
page.on('console', message => {
  if (message.type() === 'error' && /vdSyncBatch|setChanges|not found|渲染层.*没有加载完成/.test(message.text())) {
    renderErrors.push(message.text().slice(0, 1200));
  }
});
page.on('pageerror', error => pageErrors.push(error.message));
const currentFrame = async () => {
  const current = await page.evaluate(() => window.__wxa_test_api__.currentPage());
  return page.frame({ name: current.frameName });
};
const checks = [];
fs.mkdirSync('logs/miniapp', { recursive: true });
try {
  const info = await (await page.request.get(origin + '/__wxa__/app-info.json')).json();
  assert.equal(info.appid, 'wx336dcaf6a1ecf632');
  const response = await page.goto(origin + '/');
  assert.equal(response.status(), 200);
  await page.waitForFunction(() => !!window.__wxa_test_api__);
  await page.evaluate(() => window.__wxa_test_api__.ready);
  let frame = await currentFrame();
  await frame.getByText('火车票查询', { exact: true }).waitFor();
  await page.waitForTimeout(3000);
  await frame.getByText('酒店', { exact: true }).filter({ visible: true }).first().click();
  await frame.getByText('酒店查询', { exact: true }).filter({ visible: true }).waitFor();
  // 切换业务面板后，城市入口的事件绑定与布局动画也要完成。
  await page.waitForTimeout(1200);
  let selected = '北京';
  for (const next of ['上海', '深圳']) {
    frame = await currentFrame();
    await frame
      .getByText(new RegExp('^' + selected))
      .filter({ visible: true })
      .first()
      .click();
    await page.evaluate(path => window.__wxa_test_api__.waitForPage(path), CITY);
    frame = await currentFrame();
    await frame.getByText('热门城市', { exact: true }).filter({ visible: true }).first().waitFor({ state: 'visible', timeout: 10000 });
    const city = frame.getByText(next, { exact: true }).filter({ visible: true }).first();
    await city.waitFor({ state: 'visible' });
    const box = await city.boundingBox();
    assert.ok(box && box.width > 0 && box.height > 0, '城市选项没有可见布局');
    await page.waitForTimeout(1500);
    const current = await page.evaluate(() => window.__wxa_test_api__.currentPage());
    checks.push({
      scenario: selected === '北京' ? '首页点击进入城市分包' : '选城返回后再次进入',
      path: current.path,
      query: current.query,
      passed: true
    });
    await page.screenshot({ path: `logs/miniapp/city-navigation-${selected}.png` });
    await city.click();
    await page.evaluate(path => window.__wxa_test_api__.waitForPage(path), HOME);
    frame = await currentFrame();
    await frame
      .getByText(new RegExp('^' + next))
      .filter({ visible: true })
      .first()
      .waitFor({ state: 'visible' });
    checks.push({ scenario: '选择' + next + '并返回酒店面板', path: HOME, passed: true });
    selected = next;
  }
  const runtimeErrors = await page.evaluate(() =>
    window.__wxa_test_api__
      .errors()
      .filter(error => !error.api)
      .map(error => error.message)
  );
  assert.deepEqual(renderErrors, []);
  assert.deepEqual(pageErrors, []);
  assert.deepEqual(runtimeErrors, []);
  const report = {
    checkedAt: new Date().toISOString(),
    origin,
    appid: info.appid,
    baseLibVersion: info.baseLibVersion,
    checks,
    renderErrors,
    pageErrors,
    runtimeErrors
  };
  fs.writeFileSync('logs/miniapp/navigation.json', JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify(report, null, 2));
} catch (error) {
  await page.screenshot({ path: 'logs/miniapp/navigation-failure.png' });
  fs.writeFileSync(
    'logs/miniapp/navigation-failure.json',
    JSON.stringify(
      {
        checkedAt: new Date().toISOString(),
        checks,
        current: await page.evaluate(() => window.__wxa_test_api__?.currentPage()),
        message: error.message
      },
      null,
      2
    ) + '\n'
  );
  throw error;
} finally {
  await browser.close();
}
