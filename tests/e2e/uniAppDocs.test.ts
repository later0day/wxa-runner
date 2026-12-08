import { execFile, spawn, type ChildProcess } from 'child_process';
import fs from 'fs';
import path from 'path';
import { createHash } from 'crypto';
import { promisify } from 'util';
import { chromium, type Browser, type Page } from 'playwright';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { REPO_ROOT } from '../helpers';
import { chromeLaunchOptions, e2eReady, expectText, type Runner, startRunner } from './runner';

const fixture = path.join(REPO_ROOT, 'tests/fixtures/uni-app');
const run = promisify(execFile);

describe.skipIf(!e2eReady)('文档场景：真实 uni-app Vue 3 编译产物与 Vite 插件', () => {
  let project: string;
  let runner: Runner | undefined;
  let child: ChildProcess | undefined;
  let browser: Browser | undefined;
  let output = '';
  const browserLogs: string[] = [];
  function compiledFiles() {
    const root = path.join(project, 'dist/dev/mp-weixin');
    return Object.fromEntries(
      fs
        .readdirSync(root, { recursive: true })
        .map(String)
        .filter(file => fs.statSync(path.join(root, file)).isFile())
        .map(file => [
          file,
          createHash('sha256')
            .update(fs.readFileSync(path.join(root, file)))
            .digest('hex')
        ])
    );
  }

  beforeAll(async () => {
    if (!fs.existsSync(path.join(fixture, 'node_modules/@dcloudio/uni-app/package.json'))) {
      throw new Error('先运行 pnpm test:docs:prepare 安装并编译真实 uni-app 测试项目');
    }
    fs.mkdirSync(path.join(REPO_ROOT, 'tmp'), { recursive: true });
    project = fs.mkdtempSync(path.join(REPO_ROOT, 'tmp/uni-docs-'));
    fs.cpSync(fixture, project, { recursive: true, filter: source => !['node_modules', 'dist'].includes(path.basename(source)) });
    fs.symlinkSync(path.join(fixture, 'node_modules'), path.join(project, 'node_modules'), 'junction');
    await run('npm', ['run', 'build:mp-weixin'], { cwd: project, timeout: 90000 });
  }, 120000);

  afterAll(async () => {
    await runner?.close();
    await browser?.close();
    fs.mkdirSync(path.join(REPO_ROOT, 'test-results/uni-app-docs'), { recursive: true });
    fs.writeFileSync(path.join(REPO_ROOT, 'test-results/uni-app-docs/build.log'), output + '\nBROWSER\n' + browserLogs.join('\n'));
    if (child?.pid && child.exitCode === null) {
      if (process.platform === 'win32') child.kill();
      else process.kill(-child.pid, 'SIGTERM');
      await Promise.race([new Promise(resolve => child!.once('exit', resolve)), new Promise(resolve => setTimeout(resolve, 2000))]);
    }
    if (project) fs.rmSync(project, { recursive: true, force: true });
  });

  async function current(page: Page) {
    const current = await page.evaluate(() => window.__wxa_test_api__.currentPage());
    return page.frame({ name: current!.frameName })!;
  }

  it('[uni.production] 编译 Vue SFC，渲染、setup、订单请求、query、Pinia 和返回状态均可用', async () => {
    runner = await startRunner(path.join(project, 'dist/build/mp-weixin'), { setup: path.join(project, 'wxa.setup.ts') });
    const view = await runner.open('/');
    await expectText(view, '#title', '真实 uni-app Vue 3');
    await expectText(view, '#token', 'uni-docs-token');
    await view.locator('#add').click();
    await view.locator('#add').click();
    await expectText(view, '#count', 'count=2');
    await expectText(view, '#global', 'pinia=2');
    await view.locator('#order').click();
    await expectText(view, '#result', '提交成功：docs-order');
    const requests = await runner.page.evaluate(() => window.__wxa_test_api__.requests());
    const order = requests.find(request => request.method === 'POST' && request.url.endsWith('/api/orders'))!;
    expect(JSON.parse(String(order.data))).toEqual({ skuId: 1, count: 2 });
    expect(order.routedBy).toBe('POST **/api/orders');
    await view.locator('#detail').click();
    await vi.waitFor(async () =>
      expect(await runner!.page.evaluate(() => window.__wxa_test_api__.currentPage()?.path)).toBe('pages/detail/detail')
    );
    const detail = await current(runner.page);
    await expectText(detail, '#id', 'id=42');
    await expectText(detail, '#global', 'pinia=2');
    await runner.page.evaluate(() => window.__wxa_test_api__.navigateBack());
    await expectText(await current(runner.page), '#count', 'count=2');
    expect(await runner.page.evaluate(() => window.__wxa_test_api__.errors())).toEqual([]);
    await runner.close();
    runner = undefined;
  });

  it('[uni.plugin-hmr] Vite 插件自动启动，改 Vue 模板和函数后更新，页面栈和 Pinia 保留', async () => {
    child = spawn('npm', ['run', 'dev:mp-weixin'], {
      cwd: project,
      env: { ...process.env, WXA_DOCS_PLUGIN: '1' },
      detached: process.platform !== 'win32'
    });
    const collect = (chunk: Buffer) => {
      output += chunk.toString();
    };
    child.stdout!.on('data', collect);
    child.stderr!.on('data', collect);
    await vi.waitFor(
      () => {
        if (child!.exitCode !== null) throw new Error(output);
        expect(output).toMatch(/http:\/\/127\.0\.0\.1:\d+/);
        expect(output).toContain('Build complete');
      },
      { timeout: 60000 }
    );
    const url = output.match(/http:\/\/127\.0\.0\.1:\d+/)![0];
    browser = await chromium.launch(chromeLaunchOptions);
    const page = await browser.newPage();
    page.on('console', message => browserLogs.push(message.text()));
    await page.goto(url);
    await page.waitForFunction(() => window.__wxa_test_api__);
    await page.evaluate(() => window.__wxa_test_api__.ready);
    await page.evaluate(() => window.__wxa_test_api__.navigateTo('/pages/index/index'));
    await (await current(page)).locator('#add').click();
    await expectText(await current(page), '#global', 'pinia=1');
    const stack = await page.evaluate(() => window.__wxa_test_api__.pageStack().map(item => item.path));
    await page.evaluate(() => {
      (window as any).__docsReloadMarker = 'same-host';
    });
    const source = path.join(project, 'src/pages/index/index.vue');
    const before = compiledFiles();
    const templateUpdated = page.waitForEvent('console', { predicate: message => message.text().includes('[wxa-runner] 热更新完成'), timeout: 20000 });
    fs.writeFileSync(source, fs.readFileSync(source, 'utf8').replace('真实 uni-app Vue 3', 'Vue 模板已热更新'));
    await templateUpdated;
    await vi.waitFor(async () => expect(await (await current(page)).textContent('#title')).toBe('Vue 模板已热更新'), { timeout: 20000 });
    const after = compiledFiles();
    output +=
      '\nCHANGED ' +
      Object.keys(after)
        .filter(file => before[file] !== after[file])
        .join(', ') +
      '\n';
    expect(await page.evaluate(() => (window as any).__docsReloadMarker), output + '\n' + browserLogs.join('\n')).toBe('same-host');
    await expectText(await current(page), '#global', 'pinia=1');
    const scriptUpdated = page.waitForEvent('console', { predicate: message => message.text().includes('[wxa-runner] 热更新完成'), timeout: 20000 });
    fs.writeFileSync(
      source,
      fs
        .readFileSync(source, 'utf8')
        .replace('const count = ref(0)', 'const count = ref(10)')
        .replace('count.value += 1', 'count.value += 2')
    );
    await scriptUpdated;
    await vi.waitFor(() => expect(output.match(/Build complete/g)?.length).toBeGreaterThanOrEqual(3), { timeout: 20000 });
    // 等重新挂载的页面就绪，再验证新函数而非只检查构建日志。
    await vi.waitFor(async () => expect(await (await current(page)).textContent('#count')).toBe('count=10'), { timeout: 20000 });
    await (await current(page)).locator('#add').click();
    await expectText(await current(page), '#count', 'count=12');
    await expectText(await current(page), '#global', 'pinia=2');
    expect(await page.evaluate(() => (window as any).__docsReloadMarker)).toBe('same-host');
    expect(await page.evaluate(() => window.__wxa_test_api__.pageStack().map(item => item.path))).toEqual(stack);
    expect(await page.evaluate(() => window.__wxa_test_api__.errors())).toEqual([]);
  }, 90000);
});
