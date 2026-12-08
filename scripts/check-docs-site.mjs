import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { chromium } from 'playwright';

const root = fileURLToPath(new URL('../', import.meta.url));
const site = path.join(root, 'docs/.vitepress/dist');
if (!fs.existsSync(path.join(site, 'index.html'))) throw new Error('先运行 pnpm docs:build');
if (!process.env.WXA_CHROME) throw new Error('设置 WXA_CHROME 为 Chrome 可执行文件后重试');
const app = express();
app.use('/wxa-runner', express.static(site, { extensions: ['html'] }));
const server = app.listen(0, '127.0.0.1');
await new Promise((resolve, reject) => { server.once('listening', resolve); server.once('error', reject); });
let browser;
const results = [];
const errors = [];
try {
  browser = await chromium.launch({ executablePath: process.env.WXA_CHROME });
  const page = await browser.newPage();
  page.on('pageerror', error => errors.push(error.message));
  // 只检查本地构建的站点，外部脚本和资源不属于这个检查。
  await page.route('https://**', route => route.abort());
  for (const chapter of ['getting-started', 'setup', 'devtools-login', 'hot-reload', 'viewer', 'testing', 'uni-app', 'ci', 'test-api', 'cli', 'features', 'vs-miniprogram-automator', 'faq']) {
    const response = await page.goto(`http://127.0.0.1:${server.address().port}/wxa-runner/${chapter}`);
    await page.locator('h1').waitFor();
    results.push({ chapter, status: response.status(), title: await page.locator('h1').innerText(), headings: await page.locator('main h2').count() });
  }
  fs.mkdirSync(path.join(root, 'logs/docs-e2e'), { recursive: true });
  fs.writeFileSync(path.join(root, 'logs/docs-e2e/site.json'), JSON.stringify({ results, errors }, null, 2) + '\n');
  console.log(JSON.stringify({ pages: results.length, all200: results.every(result => result.status === 200), errors }));
  if (errors.length || results.some(result => result.status !== 200)) process.exitCode = 1;
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}
