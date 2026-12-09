// 对真实发布包停留 30 秒，检查未登录预览是否产生请求循环；不记录请求数据、身份或票据。
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { chromium } from 'playwright';

const origin = process.env.WXA_TARGET_URL || 'http://localhost:3000';
const path = 'page/hotel/pages/sky/sugs/index';
const query = new URLSearchParams({
  path,
  __method__: 'push',
  __preloadType__: '1',
  __referer__: encodeURIComponent('page/home/index/index'),
  __routeIndex__: '2',
  ch: 'city',
  cityId: '0101',
  cityName: encodeURIComponent('北京'),
  isListV2: '1',
  isOutLand: '0',
  isSkyline: 'true',
  isgat: '0',
  showTab: 'true',
  sourceType: 'city',
  type: '0'
});
const browser = await chromium.launch({ executablePath: process.env.WXA_CHROME || chromium.executablePath() });
const page = await browser.newPage({ viewport: { width: 1100, height: 1000 } });
const consoleErrors = new Set();
const pageErrors = [];
const resourceErrors = [];
page.on('console', message => {
  if (message.type() === 'error') consoleErrors.add(message.text().split('\n')[0].slice(0, 220));
});
page.on('pageerror', error => pageErrors.push(error.message));
page.on('response', response => {
  if (response.status() < 400) return;
  const url = new URL(response.url());
  resourceErrors.push({ url: url.origin + url.pathname, status: response.status() });
});
try {
  const info = await (await page.request.get(origin + '/__wxa__/app-info.json')).json();
  assert.equal(info.appid, 'wx336dcaf6a1ecf632');
  assert.ok(!info.buildError, info.buildError);
  await page.addInitScript(() => {
    if (parent !== window) return;
    window.__stabilityCounts = {};
    window.addEventListener('wxa:traffic', event => {
      const request = event.detail;
      if (request.state !== 'pending') return;
      const url = new URL(request.url);
      const key = url.origin + url.pathname;
      window.__stabilityCounts[key] = (window.__stabilityCounts[key] || 0) + 1;
    });
  });
  const entry = await page.goto(origin + '/?' + query);
  assert.ok(entry?.ok(), `预览入口不可访问：${origin}，HTTP ${entry?.status()}`);
  await page.waitForFunction(() => !!window.__wxa_test_api__);
  await page.evaluate(() => window.__wxa_test_api__.ready);
  const samples = [];
  for (let elapsed = 5; elapsed <= 30; elapsed += 5) {
    await page.waitForTimeout(5000);
    samples.push(await page.evaluate(seconds => ({ seconds, counts: { ...window.__stabilityCounts } }), elapsed));
  }
  const current = await page.evaluate(() => window.__wxa_test_api__.currentPage());
  assert.equal(current.path, path);
  const frame = page.frame({ name: current.frameName });
  await frame.getByText('热门城市', { exact: true }).filter({ visible: true }).first().waitFor({ state: 'visible' });
  await frame.getByText('北京', { exact: true }).filter({ visible: true }).first().waitFor({ state: 'visible' });

  // 调用包内真实压缩 Worker，与业务页面走同一套基础库和 Worker 入口。
  const worker = await page.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const service = window.__wxaHost.serviceWindow();
        const instance = service.wx.createWorker('workers/hotel/compress/index.js');
        const timer = setTimeout(() => {
          instance.terminate();
          reject(new Error('发布包 Worker 超时'));
        }, 5000);
        instance.onError(error => {
          clearTimeout(timer);
          instance.terminate();
          reject(new Error(error.message));
        });
        instance.onMessage(reply => {
          clearTimeout(timer);
          instance.terminate();
          resolve(reply);
        });
        instance.postMessage({ data: { preview: 'worker' }, key: 'stability-test', hash: 'fixture' });
      })
  );
  assert.equal(worker.key, 'stability-test');
  assert.equal(worker.hash, 'fixture');
  assert.equal(worker.stat.dataLen, JSON.stringify({ preview: 'worker' }).length);
  assert.equal(worker.stat.compressedDataLen, worker.data.length);
  assert.match(worker.data, /^[A-Za-z0-9+/]+={0,3}$/);

  const final = samples.at(-1).counts;
  assert.equal(final['https://wx.17u.cn/wechatappapi/wxUser/login'] || 0, 0, '不应向业务后台发送模拟 code');
  assert.equal(final['https://wx.17u.cn/appapi/wxuser/getuserunionidnew'] || 0, 0, '不应反复查询空的 unionid');
  const total = counts => Object.values(counts).reduce((sum, count) => sum + count, 0);
  const lateRequests = total(final) - total(samples[2].counts);
  assert.ok(lateRequests <= 5, `后 15 秒仍发出 ${lateRequests} 次请求，可能存在重试循环`);
  assert.deepEqual(pageErrors, []);
  const runtimeErrors = await page.evaluate(() =>
    window.__wxa_test_api__
      .errors()
      .filter(error => !error.api)
      .map(error => error.message)
  );
  assert.ok(!runtimeErrors.some(error => error.includes('Worker')), '发布包 Worker 仍有运行时错误');
  const report = {
    checkedAt: new Date().toISOString(),
    origin,
    entryStatus: entry.status(),
    appid: info.appid,
    baseLibVersion: info.baseLibVersion,
    path,
    observationSeconds: 30,
    samples: samples.map(sample => ({ seconds: sample.seconds, requests: total(sample.counts) })),
    requestsByEndpoint: final,
    lateRequests,
    worker: { passed: true, dataLen: worker.stat.dataLen, compressedDataLen: worker.stat.compressedDataLen },
    pageErrors,
    runtimeErrors,
    resourceErrors,
    consoleErrors: [...consoleErrors]
  };
  fs.mkdirSync('logs/miniapp', { recursive: true });
  fs.writeFileSync('logs/miniapp/stability.json', JSON.stringify(report, null, 2) + '\n');
  await page.screenshot({ path: 'logs/miniapp/stability.png' });
  console.log(JSON.stringify(report, null, 2));
} finally {
  await browser.close();
}
