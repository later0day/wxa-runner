import { compiledScriptScope } from './compiledScript';
/** 手机发布包已包含模板、样式和 define 模块，不能再交给源码编译器。 */
import fs from 'fs';
import path from 'path';
import { AppBuilder, BuildResult } from './AppBuilder';
import { MiniProgram } from './MiniProgram';
import { createWxConfig } from './wxConfig';
import type { PluginCode } from '../server/pluginCode';

export class CompiledAppBuilder extends AppBuilder {
  readonly localPlugins: PluginCode[];
  private readonly result: BuildResult;
  private readonly serviceFiles: string[];
  private readonly chunkGlobals: string[];

  constructor(project: MiniProgram) {
    super(project);
    const start = Date.now();
    const manifest = JSON.parse(project.readText('wxa.compiled.json'));
    if (manifest.format !== 1) throw new Error('不支持的发布包导入格式');
    this.serviceFiles = manifest.serviceFiles;
    // Phone webpack builds keep their chunk queue on wx. No appid or framework
    // global name is fixed; only explicit array initializations are discovered.
    this.chunkGlobals = [
      ...new Set([...project.readText('app-service.js').matchAll(/\bwx\.([\w$]+)\s*=\s*wx\.\1\s*\|\|\s*\[\]/g)].map(match => match[1]))
    ];
    const config = JSON.parse(project.readText('app-config.json'));
    // 手机包把整个 Worker 目录编译成 workers.js，app-config.json 可能不再保留 workers 字段。
    const workerModules = fs.existsSync(path.join(project.root, 'workers.js')) ? ['workers.js'] : [];
    const defaults = createWxConfig({
      app: { pages: config.pages },
      pages: config.pages,
      unitJson: new Map(),
      appid: project.appid,
      subPackages: []
    });
    // Skyline 依赖微信的原生渲染器。发布包同时带有 WebView 模板，用浏览器支持的渲染器运行。
    const wxConfig = {
      ...defaults,
      ...config,
      workers: config.workers || (workerModules.length ? 'workers' : ''),
      mainPlugins: Object.fromEntries(
        Object.entries<any>(config.plugins || {}).filter(([, value]) => !value.subpackage || value.subpackage === '__APP__')
      ),
      renderer: { allUsed: ['webview'], default: 'webview' },
      isLazyLoad: false,
      __wxaCompiled: { serviceFiles: manifest.serviceFiles, frameFiles: manifest.frameFiles }
    };
    for (const page of Object.values<any>(wxConfig.page)) {
      page.renderer = 'webview';
      page.window = { ...page.window, renderer: 'webview' };
    }
    this.localPlugins = (manifest.plugins || []).map((plugin: { alias: string; provider: string; version: string; files: string[] }) => {
      const files = new Map(
        plugin.files.map(file => ['/' + file, fs.readFileSync(path.join(project.root, '__plugin_cache__', plugin.provider, file))])
      );
      const json = JSON.parse(new TextDecoder().decode(files.get('/plugin.json')));
      return {
        alias: plugin.alias,
        provider: plugin.provider,
        version: plugin.version,
        files,
        pages: Object.values<string>(json.pages || {}),
        pageConfigs: json.page || {}
      };
    });
    this.result = {
      version: 1,
      wxConfig,
      modules: [],
      workerModules,
      serviceTemplates: '',
      serviceBootstrap: this.service('app-service.js'),
      pageFrame: '',
      pageTemplates: '',
      pageStyles: '',
      pages: config.pages.filter((page: string) => !/(?:^|\/)__plugin__\//.test(page)),
      components: [],
      durationMs: Date.now() - start
    };
  }

  override async build(): Promise<BuildResult> {
    return this.result;
  }

  override getModuleScript(id: string): string {
    // 包内已有 define，不能像源码模块那样再次包装。
    if (id === 'workers.js' && this.result.workerModules.includes(id)) return this.project.readText(id);
    return super.getModuleScript(id);
  }

  service(file: string): string {
    if (!this.serviceFiles.includes(file)) throw new Error('发布包逻辑入口不存在');
    return `globalThis.__wxaPrepareCompiled?.(${JSON.stringify(this.serviceFiles)},${JSON.stringify(this.chunkGlobals)});\nvar __wxaCompiledLoaded = globalThis.__wxaCompiledLoaded || (globalThis.__wxaCompiledLoaded = new Set());\nif (!__wxaCompiledLoaded.has(${JSON.stringify(file)})) {\n${compiledScriptScope(this.project.readText(file))}\n__wxaCompiledLoaded.add(${JSON.stringify(file)});\n}`;
  }

  page(pathname: string): { scripts: string[]; html: string } {
    const files: string[] = this.result.wxConfig.__wxaCompiled.frameFiles;
    return {
      scripts: files.filter(file => !file.includes('/') || pathname.startsWith(file.slice(0, file.lastIndexOf('/') + 1))),
      html: this.project.readText(pathname + '.html')
    };
  }
}
