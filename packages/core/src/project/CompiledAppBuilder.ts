import { compiledScriptScope } from './compiledScript';
import { deferCompiledRequires } from './compiledRequires';
import type { CompiledAppOptions } from './compiledOptions';
/** 手机发布包已包含模板、样式和 define 模块，不能再交给源码编译器。 */
import fs from 'fs';
import path from 'path';
import { createHash } from 'node:crypto';
import { AppBuilder, BuildResult } from './AppBuilder';
import { MiniProgram } from './MiniProgram';
import { createWxConfig } from './wxConfig';
import type { PluginCode } from '../server/pluginCode';
import { pluginScriptUrl } from '../server/pluginCode';
import { rewriteSafeAreaInsets } from './safeArea';

export class CompiledAppBuilder extends AppBuilder {
  readonly localPlugins: PluginCode[];
  private readonly result: BuildResult;
  private readonly serviceFiles: string[];
  private readonly chunkGlobals: string[];
  private readonly services = new Map<string, string>();
  private readonly patchedSources = new Map<string, string>();
  private readonly lazyPages: string[];
  private readonly frames = new Map<string, string>();

  constructor(
    project: MiniProgram,
    private readonly options: CompiledAppOptions = {}
  ) {
    super(project);
    const start = Date.now();
    const manifest = JSON.parse(project.readText('wxa.compiled.json'));
    if (manifest.format !== 1) throw new Error('不支持的发布包导入格式');
    if (options.version && String(manifest.version) !== options.version)
      throw new Error(`发布包修复配置版本不匹配：需要 ${options.version}，实际 ${manifest.version}`);
    this.serviceFiles = manifest.serviceFiles;
    for (const [patches, files] of [
      [options.servicePatches || [], this.serviceFiles],
      [options.framePatches || [], manifest.frameFiles as string[]]
    ] as const) {
      for (const patch of patches) {
        if (!options.version) throw new Error('发布包源码修补必须限定版本');
        if (!files.includes(patch.file) || this.patchedSources.has(patch.file))
          throw new Error(`发布包源码修补入口未声明或重复：${patch.file}`);
        let source = project.readText(patch.file);
        if (createHash('sha256').update(source).digest('hex') !== patch.sha256) throw new Error(`发布包源码修补哈希不匹配：${patch.file}`);
        if (!patch.replacements.length) throw new Error(`发布包源码修补没有替换项：${patch.file}`);
        for (const { from, to } of patch.replacements) {
          if (!from || source.split(from).length !== 2) throw new Error(`发布包源码修补必须精确匹配一次：${patch.file}`);
          source = source.replace(from, () => to);
        }
        this.patchedSources.set(patch.file, source);
      }
    }
    const roots = new Set(this.serviceFiles.map(file => (file.includes('/') ? file.slice(0, file.lastIndexOf('/')) : '__APP__')));
    for (const root of options.lazyPageEntries || []) {
      if (!roots.has(root)) throw new Error(`发布包按需页面配置包含未声明分包：${root}`);
    }
    for (const [root, dependencies] of Object.entries(options.dependencies || {})) {
      if (!roots.has(root) || dependencies.some(dependency => !roots.has(dependency)))
        throw new Error(`发布包依赖配置包含未声明分包：${root}`);
    }
    for (const target of Object.values(options.moduleAliases || {})) {
      const escaped = target.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const pattern = new RegExp(`\\bdefine\\s*\\(\\s*["']${escaped}["']`);
      if (!this.serviceFiles.some(file => pattern.test(project.readText(file))))
        throw new Error(`发布包别名目标没有真实模块定义：${target}`);
    }
    for (const [root, initializers] of Object.entries(options.initializers || {})) {
      const file = root === '__APP__' ? 'app-service.js' : root + '/app-service.js';
      if (!roots.has(root)) throw new Error(`发布包初始化配置包含未声明分包：${root}`);
      for (const id of initializers) {
        const escaped = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        if (!new RegExp(`\\bdefine\\s*\\(\\s*["']${escaped}["']`).test(project.readText(file)))
          throw new Error(`发布包初始化目标没有同包真实模块定义：${id}`);
      }
    }
    // Phone webpack builds keep their chunk queue on wx. No appid or framework
    // global name is fixed; only explicit array initializations are discovered.
    this.chunkGlobals = [
      ...new Set([...project.readText('app-service.js').matchAll(/\bwx\.([\w$]+)\s*=\s*wx\.\1\s*\|\|\s*\[\]/g)].map(match => match[1]))
    ];
    const config = JSON.parse(project.readText('app-config.json'));
    this.lazyPages = config.pages.filter((page: string) =>
      (options.lazyPageEntries || []).some(root =>
        root === '__APP__' ? ![...roots].some(other => other !== '__APP__' && page.startsWith(other + '/')) : page.startsWith(root + '/')
      )
    );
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
      // Imported phone packages are releases unless their metadata explicitly says otherwise.
      envVersion: ['develop', 'trial', 'release'].includes(config.envVersion ?? manifest.envVersion)
        ? (config.envVersion ?? manifest.envVersion)
        : 'release',
      workers: config.workers || (workerModules.length ? 'workers' : ''),
      mainPlugins: Object.fromEntries(
        Object.entries<any>(config.plugins || {}).filter(([, value]) => !value.subpackage || value.subpackage === '__APP__')
      ),
      renderer: { allUsed: ['webview'], default: 'webview' },
      isLazyLoad: false,
      __wxaCompiled: { serviceFiles: manifest.serviceFiles, frameFiles: manifest.frameFiles, frameAliases: {} as Record<string, string> }
    };
    for (const page of Object.values<any>(wxConfig.page)) {
      const renderer = page.renderer || page.window?.renderer || config.renderer?.default;
      const framework = page.componentFramework || page.window?.componentFramework || config.componentFramework?.default;
      page.renderer = 'webview';
      // Glass Easel builders have no exparser definition. Keep the component
      // framework when replacing the native Skyline renderer with WebView;
      // the SDK still checks glassEaselCompatible before selecting it.
      page.window = {
        ...page.window,
        renderer: 'webview',
        ...(renderer === 'skyline' || framework === 'glass-easel' ? { glassEaselWebview: true } : {})
      };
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
    // The SDK batches host chunks and plugin component chunks in one native
    // loadJsFiles call. Standalone phone plugins aggregate the latter in their
    // own pageframe.js; only component paths present in that archive may alias it.
    const frameAliases: Record<string, string> = {};
    for (const declaration of Object.values<any>(config.plugins || {})) {
      const plugin = this.localPlugins.find(item => item.provider === declaration.provider && item.version === declaration.version);
      if (!plugin?.files.has('/pageframe.js')) continue;
      const owner = (declaration.subpackage || '').replace(/^\/+|\/+$/g, '');
      const prefix = owner && owner !== '__APP__' ? owner + '/' : '';
      for (const file of plugin.files.keys()) {
        if (!file.endsWith('.html')) continue;
        const component = file.slice(1, -5);
        for (const suffix of ['common', 'webview'])
          frameAliases[`${prefix}__plugin__/${plugin.provider}/${component}.${suffix}.js`] = pluginScriptUrl(plugin, 'pageframe.js').slice(
            1
          );
      }
    }
    wxConfig.__wxaCompiled.frameAliases = frameAliases;
    this.result = {
      version: 1,
      wxConfig,
      modules: [],
      workerModules,
      serviceTemplates: this.prepare(),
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

  private prepare(): string {
    const runtimeOptions = { ...this.options };
    delete runtimeOptions.servicePatches;
    delete runtimeOptions.framePatches;
    return `globalThis.__wxaPrepareCompiled?.(${JSON.stringify(this.serviceFiles)},${JSON.stringify(this.chunkGlobals)},${JSON.stringify(runtimeOptions)});`;
  }

  service(file: string): string {
    if (!this.serviceFiles.includes(file)) throw new Error('发布包逻辑入口不存在');
    if (this.services.has(file)) return this.services.get(file)!;
    const source = this.patchedSources.get(file) ?? this.project.readText(file);
    const key = JSON.stringify(file);
    const script = `${this.prepare()}\nvar __wxaCompiledLoaded = globalThis.__wxaCompiledLoaded || (globalThis.__wxaCompiledLoaded = new Set());\nif (!__wxaCompiledLoaded.has(${key})) {\nconst loading=globalThis.__wxaCompiledLoading || (globalThis.__wxaCompiledLoading=new Set());const alreadyLoading=loading.has(${key});loading.add(${key});\ntry {\nglobalThis.__wxaLoadCompiledDependencies?.(${key});\n${compiledScriptScope(deferCompiledRequires(source, this.options.initializers?.[file.includes('/') ? file.slice(0, file.lastIndexOf('/')) : '__APP__'], this.lazyPages))}\n__wxaCompiledLoaded.add(${key});\n} finally {if(!alreadyLoading)loading.delete(${key});}\n}`;
    this.services.set(file, script);
    return script;
  }

  page(pathname: string): { scripts: string[]; html: string } {
    const files: string[] = this.result.wxConfig.__wxaCompiled.frameFiles;
    return {
      scripts: files.filter(file => !file.includes('/') || pathname.startsWith(file.slice(0, file.lastIndexOf('/') + 1))),
      html: this.project.readText(pathname + '.html')
    };
  }

  frame(file: string): string {
    if (!this.frames.has(file)) this.frames.set(file, rewriteSafeAreaInsets(this.patchedSources.get(file) ?? this.project.readText(file)));
    return this.frames.get(file)!;
  }
}
