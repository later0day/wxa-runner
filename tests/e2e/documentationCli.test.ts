import { spawn, type ChildProcess } from 'child_process';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { chromium, type Browser } from 'playwright';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createProject, REPO_ROOT } from '../helpers';
import { chromeLaunchOptions, e2eReady, expectText } from './runner';

describe.skipIf(!e2eReady)('文档场景：命令行启动与环境变量', () => {
  let project: string;
  let child: ChildProcess | undefined;
  let browser: Browser | undefined;
  let occupied: http.Server | undefined;
  afterEach(async () => {
    await browser?.close();
    child?.kill();
    if (occupied?.listening) await new Promise<void>(resolve => occupied!.close(() => resolve()));
    occupied = undefined;
    if (project) fs.rmSync(project, { recursive: true, force: true });
  });

  async function start(args: string[], port: number | null = 0) {
    project = createProject({
      'project.config.json': { appid: 'wxdocs0000000000', compileType: 'miniprogram' },
      'app.json': { pages: ['pages/index/index', 'pages/detail/detail'] },
      'app.js': 'App({});',
      'pages/index/index.wxml': '<view>index</view>',
      'pages/index/index.js': 'Page({});',
      'pages/detail/detail.wxml': '<view id="value">{{value}}</view>',
      'pages/detail/detail.js': 'Page({data:{value:""},onLoad(q){this.setData({value:q.id+":"+(wx.getStorageSync("token")||"empty")});}});',
      'wxa.setup.ts': `export default ({env})=>({storage:{token:env.WXA_DOCS_TOKEN||'default'}});`,
      'custom.setup.ts': 'export default {storage:{token:"custom"}};'
    });
    child = spawn(
      process.execPath,
      [
        path.join(REPO_ROOT, 'packages/cli/bin/wxa-runner.js'),
        'dev',
        '.',
        '--host',
        '127.0.0.1',
        ...(port === null ? [] : ['--port', String(port)]),
        '--no-watch',
        ...args
      ],
      {
        cwd: project,
        env: { ...process.env, WXA_BASELIB: '3.7.0', WXA_DOCS_TOKEN: 'from-env', DOCS_PRIVATE: 'must-not-export' }
      }
    );
    let output = '';
    child.stdout!.on('data', chunk => {
      output += chunk;
    });
    child.stderr!.on('data', chunk => {
      output += chunk;
    });
    await vi.waitFor(
      () => {
        if (child!.exitCode !== null) throw new Error(output);
        expect(output).toMatch(/http:\/\/127\.0\.0\.1:\d+/);
      },
      { timeout: 20000 }
    );
    const url = output.match(/http:\/\/127\.0\.0\.1:\d+/)![0];
    browser = await chromium.launch(chromeLaunchOptions);
    const page = await browser.newPage();
    await page.goto(url + '/?path=pages/detail/detail&id=a%3Fb');
    await page.waitForFunction(() => window.__wxa_test_api__);
    await page.evaluate(() => window.__wxa_test_api__.ready);
    const current = (await page.evaluate(() => window.__wxa_test_api__.currentPage()))!;
    return { page, frame: page.frame({ name: current.frameName })!, url, output };
  }

  it.each([
    [[], 'from-env'],
    [['--setup', './custom.setup.ts'], 'custom'],
    [['--no-setup'], 'empty']
  ])('[cli.setup] %j 在新进程中生效，直接 URL 的 path/query 正确渲染', async (args, token) => {
    const { frame, url, page, output } = await start(args);
    await expectText(frame, '#value', `a?b:${token}`);
    const info = await (await fetch(url + '/__wxa__/app-info.json')).json();
    expect(info.setup?.env?.DOCS_PRIVATE).toBeUndefined();
    if (args.includes('--no-setup')) expect(info.setup).toBeUndefined();
    else expect(info.setup.env.WXA_DOCS_TOKEN).toBe('from-env');
    expect(output).toContain('3.7.0');
    expect(await page.locator('.wxa-traffic-toggle').count()).toBe(0);
    expect(await page.evaluate(() => window.__wxa_test_api__.errors())).toEqual([]);
  });

  it('[cli.port] 目标端口被其他进程监听时换端口，浏览器仍可运行', async () => {
    occupied = http.createServer((_req, res) => res.end('occupied'));
    await new Promise<void>((resolve, reject) => {
      occupied!.once('error', error => ((error as NodeJS.ErrnoException).code === 'EADDRINUSE' ? resolve() : reject(error)));
      occupied!.listen(3000, '0.0.0.0', resolve);
    });
    const { frame, url } = await start([], null);
    expect(Number(new URL(url).port)).not.toBe(3000);
    await expectText(frame, '#value', 'a?b:from-env');
  });
});
