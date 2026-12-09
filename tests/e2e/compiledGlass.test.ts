import fs from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createProject } from '../helpers';
import { e2eReady, expectText, Runner, startRunner } from './runner';

const MAIN = 'pages/index/index';
const DETAIL = 'part/pages/detail/index';

// A small compiled Glass Easel template using the SDK's real template interface.
// Both layers receive it, as in phone builds; no app package is copied here.
function template(route: string) {
  return `__wxCodeSpace__.setRuntimeGlobals(()=>({gdc:v=>v}));
    __wxCodeSpace__.addComponentStaticConfig(${JSON.stringify(route)},{glassEaselCompatible:true,usingComponents:{}});
    __wxCodeSpace__.batchAddCompiledTemplate(()=>{
      const entry=(render,create,data,update,bindings)=>({
        C:(create,text,element)=>element('view',{},(node,create)=>{
          if(create)render.r(node,'id','glass');
        },(create,text)=>text(data.label)),B:bindings||{}
      });
      return {[${JSON.stringify(route)}]:Object.assign(name=>name===''?entry:undefined,{_:{'':entry}})};
    });`;
}
const fragment = (route: string) =>
  `<script>document.dispatchEvent(new CustomEvent('generateFuncReady',{detail:{generateFunc:${JSON.stringify('./' + route + '.wxml')}}}));</script>`;
const entry = (route: string, label: string) =>
  `${template(route)}__wxRoute=${JSON.stringify(route)};__wxAppCurrentFile__=${JSON.stringify(route + '.js')};__wxRouteBegin=true;
   Component().data(()=>({label:${JSON.stringify(label)}})).register();`;

describe.skipIf(!e2eReady)('compiled Glass Easel routing on the real SDK', () => {
  let runner: Runner;
  let root: string;
  beforeAll(async () => {
    root = createProject({
      'project.config.json': { appid: 'wxtest0000000000' },
      'app.json': { pages: [MAIN], subPackages: [{ root: 'part', pages: ['pages/detail/index'] }] },
      'wxa.compiled.json': {
        format: 1,
        version: '1',
        serviceFiles: ['app-service.js', 'part/app-service.js'],
        frameFiles: ['app-wxss.js', 'part/page-frame.js'],
        plugins: []
      },
      'app-config.json': {
        pages: [MAIN, DETAIL],
        entryPagePath: MAIN + '.html',
        subPackages: [{ root: 'part/', pages: ['pages/detail/index'] }],
        componentFramework: { allUsed: ['glass-easel'], default: 'glass-easel' },
        renderer: { allUsed: ['skyline'], default: 'skyline' },
        page: { [MAIN + '.html']: { window: { renderer: 'skyline' } }, [DETAIL + '.html']: { window: { renderer: 'skyline' } } }
      },
      'app-service.js': 'App({});' + entry(MAIN, 'Glass main'),
      'part/app-service.js': entry(DETAIL, 'Glass subpackage'),
      'app-wxss.js': template(MAIN),
      'part/page-frame.js': template(DETAIL),
      [MAIN + '.html']: fragment(MAIN),
      [DETAIL + '.html']: fragment(DETAIL)
    });
    runner = await startRunner(root, { baseLibVersion: '3.18.2' });
  });
  afterAll(async () => {
    await runner?.close();
    if (root) fs.rmSync(root, { recursive: true, force: true });
  });
  it('renders a builder-only component on cold launch and direct subpackage entry', async () => {
    for (const [route, label] of [
      [MAIN, 'Glass main'],
      [DETAIL, 'Glass subpackage']
    ]) {
      const frame = await runner.open('/?path=' + route);
      await expectText(frame, '#glass', label);
      const result = await runner.page.evaluate(() => {
        const host = (window as any).__wxaHost;
        const win = host.serviceWindow();
        const page = (window as any).__wxa_test_api__.currentPage();
        return {
          framework: win.__appServiceEngine__.getComponentFramework(page.webviewId),
          exparser: !!win.__virtualDOM__.componentExists(page.path),
          glass: !!win.__glassEaselAdapter__
            .getEnv()
            .getCodeSpace('/')
            .getComponentSpace('webview')
            .getComponentByUrlWithoutDefault(page.path, ''),
          errors: (window as any).__wxa_test_api__.errors().filter((error: any) => !error.api)
        };
      });
      expect(result).toEqual({ framework: 'glass-easel', exparser: false, glass: true, errors: [] });
    }
  });
  it('loads a Glass Easel subpackage on navigation and restores the main page', async () => {
    const main = await runner.open('/?path=' + MAIN);
    await expectText(main, '#glass', 'Glass main');
    await runner.page.evaluate(route => (window as any).__wxa_test_api__.navigateTo('/' + route), DETAIL);
    const detail = runner.page.frame({ name: 'wxa-webview-2' })!;
    await expectText(detail, '#glass', 'Glass subpackage');
    await runner.page.evaluate(() => (window as any).__wxa_test_api__.navigateBack());
    await expectText(main, '#glass', 'Glass main');
  });
});
