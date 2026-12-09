import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppBuilder } from '../../packages/core/src/project/AppBuilder';
import { MiniProgram } from '../../packages/core/src/project/MiniProgram';
import { createProject } from '../helpers';
import { e2eReady, expectText, Runner, startRunner } from './runner';

const MAIN = 'pages/index/index';
const ALIAS = 'part/pages/alias/index';
const PROVIDER = 'part/pages/provider/index';

describe.skipIf(!e2eReady)('compiled pages sharing a registration factory', () => {
  let runner: Runner;
  let root: string;
  beforeAll(async () => {
    const source = createProject({
      'project.config.json': { appid: 'wxtest0000000000' },
      'app.json': { pages: [MAIN], subPackages: [{ root: 'part', pages: ['pages/alias/index', 'pages/provider/index'] }] },
      'app.js': 'App({});',
      [MAIN + '.js']: 'Page({});',
      [MAIN + '.wxml']: '<view id="home">home</view>',
      [ALIAS + '.wxml']: '<view id="shared">{{label}}</view>',
      [PROVIDER + '.wxml']: '<view id="shared">{{label}}</view>',
      [ALIAS + '.js']: 'require("../provider/index.js");',
      [PROVIDER + '.js']: 'globalThis.sharedPageRuns=(globalThis.sharedPageRuns||0)+1;Page({data:{label:"real shared page"}});'
    });
    const builder = new AppBuilder(new MiniProgram(source));
    const build = await builder.build();
    const entry = (id: string) =>
      `__wxRoute=${JSON.stringify(id)};__wxRouteBegin=true;__wxAppCurrentFile__=${JSON.stringify(id + '.js')};require(${JSON.stringify(id + '.js')});`;
    // Match phone output: the alias executes before the provider is defined.
    const moduleScript = (id: string) =>
      builder
        .getModuleScript(id + '.js')
        .replace(/\}\);\s*$/, `},{isPage:true,isComponent:true,currentFile:${JSON.stringify(id + '.js')}});`);
    const sub = moduleScript(ALIAS) + entry(ALIAS) + moduleScript(PROVIDER) + entry(PROVIDER);
    const fragment = (id: string) =>
      `<script>document.dispatchEvent(new CustomEvent('generateFuncReady',{detail:{generateFunc:$gwx('./${id}.wxml')}}));</script>`;
    root = createProject({
      'project.config.json': { appid: 'wxtest0000000000' },
      'app.json': { pages: [MAIN], subPackages: [{ root: 'part', pages: ['pages/alias/index', 'pages/provider/index'] }] },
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
      'part/app-service.js': sub,
      'app-wxss.js': build.pageFrame,
      'part/page-frame.js': ';',
      [MAIN + '.html']: fragment(MAIN),
      [ALIAS + '.html']: fragment(ALIAS),
      [PROVIDER + '.html']: fragment(PROVIDER)
    });
    const from = 'require("../provider/index.js");';
    const providerBody = 'globalThis.sharedPageRuns=(globalThis.sharedPageRuns||0)+1;Page({data:{label:"real shared page"}});';
    const registrationEntry = PROVIDER + '/__entry__.js';
    expect(sub.split(from)).toHaveLength(2);
    runner = await startRunner(root, {
      baseLibVersion: '3.18.2',
      compiled: {
        version: '1',
        servicePatches: [
          {
            file: 'part/app-service.js',
            sha256: createHash('sha256').update(sub).digest('hex'),
            replacements: [
              { from, to: 'require("../provider/index.js")();' },
              { from: providerBody, to: 'module.exports=function(){' + providerBody + '};' },
              {
                from: entry(PROVIDER),
                to: `__wxRoute=${JSON.stringify(PROVIDER)};__wxRouteBegin=true;__wxAppCurrentFile__=${JSON.stringify(PROVIDER + '.js')};define(${JSON.stringify(registrationEntry)},function(require){require('../index.js')();});require(${JSON.stringify(registrationEntry)});`
              }
            ]
          }
        ]
      }
    });
    fs.rmSync(source, { recursive: true, force: true });
    builder.dispose();
  });
  afterAll(async () => {
    await runner?.close();
    if (root) fs.rmSync(root, { recursive: true, force: true });
  });
  it('registers and renders both original pages on navigation without reloading the package', async () => {
    await runner.open('/');
    for (const [id, frameName] of [
      [ALIAS, 'wxa-webview-2'],
      [PROVIDER, 'wxa-webview-3']
    ]) {
      const result = await runner.page.evaluate(id => window.__wxa_test_api__.navigateTo('/' + id), id);
      expect(result.errMsg).toBe('navigateTo:ok');
      await expectText(runner.page.frame({ name: frameName })!, '#shared', 'real shared page');
    }
    expect(await runner.page.evaluate(() => (window as any).__wxaHost.serviceWindow().sharedPageRuns)).toBe(2);
    expect(await runner.page.evaluate(() => window.__wxa_test_api__.errors().filter(error => !error.api))).toEqual([]);
  });
  it('renders either page on direct cold launch', async () => {
    for (const id of [ALIAS, PROVIDER]) {
      const frame = await runner.open('/?path=' + id);
      await expectText(frame, '#shared', 'real shared page');
      expect(await runner.page.evaluate(() => window.__wxa_test_api__.errors().filter(error => !error.api))).toEqual([]);
    }
  });
});
