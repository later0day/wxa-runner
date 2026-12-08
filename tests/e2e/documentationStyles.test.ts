import fs from 'fs';
import path from 'path';
import { chromium, type Browser, type Page } from 'playwright';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { DevServer } from '../../packages/core/src/server/DevServer';
import { createProject, REPO_ROOT } from '../helpers';
import { chromeLaunchOptions, e2eReady, expectText } from './runner';

describe.skipIf(!e2eReady)('文档场景：样式编译与热更新', () => {
  let browser: Browser;
  let server: DevServer;
  let page: Page;
  let project: string;
  beforeAll(async () => {
    browser = await chromium.launch(chromeLaunchOptions);
  });
  afterEach(async () => {
    await page?.close();
    await server?.close();
    if (project) fs.rmSync(project, { recursive: true, force: true });
  });
  afterAll(async () => {
    await browser?.close();
  });

  async function open(kind: string) {
    const sass = kind === 'sass';
    const less = kind === 'less';
    const common = less ? 'app.less' : 'global.' + kind;
    const variable = less ? '@brand: rgb(255, 0, 0);' : '$brand: rgb(255, 0, 0)' + (sass ? '' : ';');
    project = createProject({
      'project.config.json': { appid: 'wxtest0000000000', setting: { useCompilerPlugins: [less ? 'less' : 'sass'] } },
      'app.json': { pages: ['pages/index/index'] },
      'app.js': 'App({});',
      [common]: variable,
      ['pages/index/index.' + kind]: sass
        ? '#swatch\n  color: global.$brand\n'
        : `#swatch { color: ${less ? '@brand' : 'global.$brand'}; }`,
      'pages/index/index.wxss': '#swatch { color: rgb(0, 0, 0); }',
      'pages/index/index.wxml': '<view id="swatch">{{count}}</view><button id="add" bindtap="add">+1</button>',
      'pages/index/index.js': 'Page({data:{count:0},add(){this.setData({count:this.data.count+1});}});'
    });
    server = new DevServer({
      projectPath: project,
      port: 0,
      watch: true,
      runtimeDir: path.join(REPO_ROOT, 'packages/core/dist/runtime'),
      logger: { log() {}, warn() {}, error() {} }
    });
    page = await browser.newPage();
    await page.goto(await server.start());
    await page.waitForFunction(() => window.__wxa_test_api__);
    await page.evaluate(() => window.__wxa_test_api__.ready);
    const { frameName } = (await page.evaluate(() => window.__wxa_test_api__.currentPage()))!;
    const view = page.frame({ name: frameName })!;
    await view.waitForFunction(() => getComputedStyle(document.querySelector('#swatch')!).color === 'rgb(255, 0, 0)');
    return { view, common, variable };
  }

  it.each(['less', 'scss', 'sass'])('[styles.%s] 公共变量覆盖同名 WXSS，修改后原地替换且保留 data', async kind => {
    const { view, common, variable } = await open(kind);
    await page.evaluate(() => {
      (window as any).__docsMark = 'keep';
    });
    await view.click('#add');
    await expectText(view, '#swatch', '1');
    fs.writeFileSync(path.join(project, common), variable.replace('255, 0, 0', '0, 0, 255'));
    await view.waitForFunction(() => getComputedStyle(document.querySelector('#swatch')!).color === 'rgb(0, 0, 255)');
    expect(await page.evaluate(() => (window as any).__docsMark)).toBe('keep');
    await expectText(view, '#swatch', '1');
    expect(await page.evaluate(() => window.__wxa_test_api__.errors())).toEqual([]);
  });

  it('[styles.config] 修改 useCompilerPlugins 后同一服务器重新编译，关闭 less 后采用 WXSS', async () => {
    await open('less');
    fs.writeFileSync(
      path.join(project, 'project.config.json'),
      JSON.stringify({ appid: 'wxtest0000000000', setting: { useCompilerPlugins: [] } })
    );
    await page.waitForFunction(() => {
      const frame = document.querySelector<HTMLIFrameElement>('iframe[data-current]');
      const element = frame?.contentDocument?.querySelector('#swatch');
      return !!element && frame!.contentWindow!.getComputedStyle(element).color === 'rgb(0, 0, 0)';
    });
    expect(await page.evaluate(() => window.__wxa_test_api__.errors())).toEqual([]);
  });
});
