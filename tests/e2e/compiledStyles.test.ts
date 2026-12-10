import fs from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createProject } from '../helpers';
import { e2eReady, expectText, Runner, startRunner } from './runner';

const MAIN = 'pages/index/index';
const CARD = 'part/card';
function template(route: string, card = false) {
  return `__wxCodeSpace__.setRuntimeGlobals(()=>({gdc:v=>v}));
    __wxCodeSpace__.addComponentStaticConfig(${JSON.stringify(route)},${JSON.stringify({
      component: card,
      glassEaselCompatible: true,
      usingComponents: card ? {} : { card: '/' + CARD },
      ...(card ? {} : { componentPlaceholder: { card: 'view' } })
    })});
    __wxCodeSpace__.batchAddCompiledTemplate(()=>{
      const entry=(render,create,data,update,bindings)=>({
        C:(create,text,element)=>element(${JSON.stringify(card ? 'view' : 'card')},{},(node,create)=>{
          if(create)render.r(node,'id',${JSON.stringify(card ? 'card' : 'slot')});
          ${card ? "if(create)render.c(node,'swatch');" : ''}
        },${card ? "(create,text)=>text('Styled subpackage')" : '()=>{}'}),B:bindings||{}
      });
      return {[${JSON.stringify(route)}]:Object.assign(name=>name===''?entry:undefined,{_:{'':entry}})};
    });`;
}

describe.skipIf(!e2eReady)('compiled Glass Easel asynchronous styles', () => {
  let runner: Runner;
  let root: string;
  beforeAll(async () => {
    const chunks = `__wxCodeSpace__.enableCodeChunk();__wxCodeSpace__.initializeCodeChunk('part/chunk_0',['${CARD}']);__wxCodeSpace__.initializeCodeChunk('chunk_1',['${MAIN}']);`;
    const cardTemplate = template(CARD, true);
    root = createProject({
      'project.config.json': { appid: 'wxtest0000000000' },
      'app.json': { pages: [MAIN], subPackages: [{ root: 'part', pages: [] }] },
      'wxa.compiled.json': {
        format: 1,
        version: '1',
        serviceFiles: ['app-service.js', 'part/app-service.js'],
        frameFiles: ['app-wxss.js', 'part/page-frame.js'],
        plugins: []
      },
      'app-config.json': {
        pages: [MAIN],
        entryPagePath: MAIN + '.html',
        subPackages: [{ root: 'part/', pages: [] }],
        componentFramework: { allUsed: ['glass-easel'], default: 'glass-easel' },
        page: { [MAIN + '.html']: { window: {} } }
      },
      'app-service.js':
        'App({});' +
        template(MAIN) +
        chunks +
        `__wxRoute='${MAIN}';__wxRouteBegin=true;__wxAppCurrentFile__='${MAIN}.js';Component().register();`,
      'part/app-service.js':
        cardTemplate + chunks + `__wxRoute='${CARD}';__wxRouteBegin=true;__wxAppCurrentFile__='${CARD}.js';Component().register();`,
      'app-wxss.js': template(MAIN) + chunks,
      'part/page-frame.js':
        cardTemplate +
        chunks +
        `globalThis.styleFrameLoads=(globalThis.styleFrameLoads||0)+1;
        __wxAppCode__['${CARD}.wxss']=suffix=>{
          const style=document.createElement('style');style.textContent='.'+suffix+'swatch{width:48px;height:24px;background-color:rgb(1,2,3)}';document.head.appendChild(style);
        };`,
      [MAIN + '.html']:
        `<script>document.dispatchEvent(new CustomEvent('generateFuncReady',{detail:{generateFunc:'./${MAIN}.wxml'}}));</script>`
    });
    runner = await startRunner(root, { baseLibVersion: '3.18.2' });
  });
  afterAll(async () => {
    await runner?.close();
    if (root) fs.rmSync(root, { recursive: true, force: true });
  });

  it('loads cross-package component styles before the SDK inserts its stylesheet', async () => {
    const frame = await runner.open('/');
    await expectText(frame, '#card', 'Styled subpackage');
    await frame.waitForFunction(() => getComputedStyle(document.querySelector('#card')!).backgroundColor === 'rgb(1, 2, 3)');
    expect(
      await frame.locator('#card').evaluate(e => ({ width: e.getBoundingClientRect().width, height: e.getBoundingClientRect().height }))
    ).toEqual({ width: 48, height: 24 });
    expect(await frame.evaluate(() => (window as any).styleFrameLoads)).toBe(1);
    await frame.evaluate(() => new Promise(resolve => (window as any).wx.loadJsFileToWebview(['part/chunk_0.webview.js'], resolve, true)));
    expect(await frame.evaluate(() => (window as any).styleFrameLoads)).toBe(1);
  });

  it('rejects undeclared scripts and traversal without executing another package', async () => {
    await runner.open('/');
    const results = await runner.page.evaluate(() => {
      const host = (window as any).__wxaHost;
      const win = host.currentPage().win;
      return Promise.all(
        ['missing/chunk_0.webview.js', 'part/../chunk_0.webview.js', 'part/unrelated.js'].map(
          path => new Promise(resolve => host.invoke('webview', win, 'loadJsFiles', { paths: [path] }, resolve))
        )
      );
    });
    for (const result of results as any[]) expect(result.errMsg).toMatch(/^loadJsFiles:fail/);
  });

  it('reproduces the missing styles when loadJsFiles acknowledges without executing', async () => {
    await runner.page.addInitScript(() => {
      let host: any;
      Object.defineProperty(window, '__wxaHost', {
        configurable: true,
        get: () => host,
        set(value) {
          host = value;
          host.api.mock('loadJsFiles', { errMsg: 'loadJsFiles:ok' });
        }
      });
    });
    const frame = await runner.open('/');
    await expectText(frame, '#card', 'Styled subpackage');
    expect(await frame.locator('#card').evaluate(e => getComputedStyle(e).backgroundColor)).toBe('rgba(0, 0, 0, 0)');
    expect(await frame.evaluate(() => (window as any).styleFrameLoads)).toBeUndefined();
  });
});
