import fs from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppBuilder } from '../../packages/core/src/project/AppBuilder';
import { MiniProgram } from '../../packages/core/src/project/MiniProgram';
import { createProject } from '../helpers';
import { e2eReady, expectText, Runner, startRunner } from './runner';

const MAIN = 'pages/index/index';
const GOOD = 'part/pages/good/index';
const OTHER = 'part/pages/other/index';
const BROKEN = 'part/pages/broken/index';
const COUNTER = 'part/components/counter';
const NESTED = 'part/components/nested';

describe.skipIf(!e2eReady)('compiled page entries on demand', () => {
  let runner: Runner;
  let root: string;
  beforeAll(async () => {
    const source = createProject({
      'project.config.json': { appid: 'wxtest0000000000' },
      'app.json': {
        pages: [MAIN],
        subPackages: [{ root: 'part', pages: ['pages/broken/index', 'pages/good/index', 'pages/other/index'] }]
      },
      'app.js': 'App({});',
      [MAIN + '.js']: 'Page({});',
      [MAIN + '.wxml']: '<view>home</view>',
      [BROKEN + '.js']: 'require("../../runtime.js")();',
      // Webpack-style runtimes retain partial exports when an entry throws,
      // even if the SDK retries the outer factory.
      'part/runtime.js':
        'const cache={};module.exports=()=>{if(cache.entry)return cache.entry.exports;cache.entry={exports:{}};throw new Error("original broken page")};',
      [BROKEN + '.wxml']: '<view>broken</view>',
      [GOOD + '.js']:
        'globalThis.goodRegistrations=(globalThis.goodRegistrations||0)+1;Page({data:{label:"good"},onLoad(){this.setData({label:"good loaded"})}});',
      [GOOD + '.json']: { usingComponents: { counter: '../../components/counter' } },
      [GOOD + '.wxml']: '<view id="label">{{label}}</view><counter/>',
      [OTHER + '.js']: 'Page({data:{label:"other loaded"}});',
      [OTHER + '.wxml']: '<view id="label">{{label}}</view>',
      [COUNTER + '.js']:
        'const kind=require("./nested.js").kind;Component({data:{count:0,kind},methods:{increment(){this.setData({count:this.data.count+1})}}});',
      [COUNTER + '.json']: { component: true, usingComponents: { nested: './nested' } },
      [COUNTER + '.wxml']: '<view id="counter" bindtap="increment">count {{count}}</view><nested/>',
      [NESTED + '.js']: 'exports.kind="native child";Component({data:{label:"nested real component"}});',
      [NESTED + '.json']: { component: true },
      [NESTED + '.wxml']: '<view>{{label}}</view>'
    });
    const builder = new AppBuilder(new MiniProgram(source));
    const build = await builder.build();
    const entry = (id: string) =>
      `__wxRoute=${JSON.stringify(id)};__wxRouteBegin=true;__wxAppCurrentFile__=${JSON.stringify(id + '.js')};require(${JSON.stringify(id + '.js')});`;
    const fragment = (id: string) =>
      `<script>document.dispatchEvent(new CustomEvent('generateFuncReady',{detail:{generateFunc:$gwx('./${id}.wxml')}}));</script>`;
    root = createProject({
      'project.config.json': { appid: 'wxtest0000000000' },
      'app.json': {
        pages: [MAIN],
        subPackages: [{ root: 'part', pages: ['pages/broken/index', 'pages/good/index', 'pages/other/index'] }]
      },
      'app-config.json': { ...build.wxConfig, pages: build.pages },
      'wxa.compiled.json': {
        format: 1,
        version: '1',
        serviceFiles: ['app-service.js', 'part/app-service.js'],
        frameFiles: ['app-wxss.js', 'part/page-frame.js'],
        plugins: []
      },
      'app-service.js':
        build.serviceTemplates +
        builder.getModuleScript('app.js') +
        builder.getModuleScript(MAIN + '.js') +
        "require('app.js');" +
        entry(MAIN),
      'part/app-service.js':
        builder.getModuleScript('part/runtime.js') +
        [BROKEN, GOOD, OTHER, COUNTER, NESTED]
          .map(id => {
            let script = builder.getModuleScript(id + '.js');
            if ([COUNTER, NESTED].includes(id))
              script = script.replace(/\}\);\s*$/, `},{isComponent:true,currentFile:${JSON.stringify(id + '.js')}});`);
            return script + entry(id);
          })
          .join('\n'),
      'app-wxss.js': build.pageFrame,
      'part/page-frame.js': ';',
      ...Object.fromEntries([MAIN, GOOD, OTHER, BROKEN].map(id => [id + '.html', fragment(id)]))
    });
    runner = await startRunner(root, { baseLibVersion: '3.18.2', compiled: { lazyPageEntries: ['part'] } });
    fs.rmSync(source, { recursive: true, force: true });
    builder.dispose();
  });
  afterAll(async () => {
    await runner?.close();
    if (root) fs.rmSync(root, { recursive: true, force: true });
  });
  it('renders a healthy page and its real component despite an earlier broken entry', async () => {
    await runner.open('/');
    expect((await runner.page.evaluate(id => window.__wxa_test_api__.navigateTo('/' + id), GOOD)).errMsg).toBe('navigateTo:ok');
    const frame = runner.page.frame({ name: 'wxa-webview-2' })!;
    await expectText(frame, '#label', 'good loaded');
    await frame.getByText('nested real component', { exact: true }).waitFor({ timeout: 5000 });
    await frame.getByText('count 0', { exact: true }).click({ timeout: 5000 });
    await frame.getByText('count 1', { exact: true }).waitFor({ timeout: 5000 });
    expect(await runner.page.evaluate(() => window.__wxa_test_api__.errors().filter(error => !error.api))).toEqual([]);
    await runner.page.evaluate(() => window.__wxa_test_api__.navigateBack());
    await runner.page.evaluate(id => window.__wxa_test_api__.navigateTo('/' + id), GOOD);
    expect(await runner.page.evaluate(() => (window as any).__wxaHost.serviceWindow().goodRegistrations)).toBe(1);
  });
  it('preserves each page route on cold launch and later navigation', async () => {
    const frame = await runner.open('/?path=' + OTHER);
    await expectText(frame, '#label', 'other loaded');
    await runner.page.evaluate(id => window.__wxa_test_api__.navigateTo('/' + id), GOOD);
    await expectText(runner.page.frame({ name: 'wxa-webview-2' })!, '#label', 'good loaded');
    expect(await runner.page.evaluate(() => window.__wxa_test_api__.errors().filter(error => !error.api))).toEqual([]);
  });
  it('returns the original error when the broken page is actually requested', async () => {
    await runner.open('/');
    for (let attempt = 0; attempt < 2; attempt++)
      await expect(runner.page.evaluate(id => window.__wxa_test_api__.navigateTo('/' + id), BROKEN)).rejects.toThrow(
        'original broken page'
      );
    expect((await runner.page.evaluate(() => window.__wxa_test_api__.currentPage()))?.path).toBe(MAIN);
    expect((await runner.page.evaluate(id => window.__wxa_test_api__.navigateTo('/' + id), GOOD)).errMsg).toBe('navigateTo:ok');
  });
});
