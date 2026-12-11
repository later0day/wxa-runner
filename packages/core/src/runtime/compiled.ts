import { diagnosticResourcePath } from './scriptSource';
/** 发布包按需注入。白名单来自导入时的文件索引；每个 JS 上下文只执行一次。 */
import { compiledScriptScope } from '../project/compiledScript';
import { readSync, runScript } from './syncScript';

/** Webpack can register a Page after its module factory returned, when another
 * chunk arrives. The SDK require stack no longer carries that module's route. */
export function compiledChunkRoutes(win: Window, names: string[]) {
  const scope = win as any;
  const wx = scope.wx;
  if (!wx) return;
  const runtimes = new WeakSet<object>();
  const arrays = new WeakMap<object, any>();
  const snapshot = () => ({
    __wxRoute: scope.__wxRoute,
    __wxRouteBegin: scope.__wxRouteBegin,
    __wxAppCurrentFile__: scope.__wxAppCurrentFile__
  });
  const wrapRuntime = (runtime: any) => {
    if (!runtime || typeof runtime.O !== 'function' || runtimes.has(runtime)) return;
    runtimes.add(runtime);
    runtime.O = new Proxy(runtime.O, {
      apply(target, receiver, args) {
        if (typeof args[2] === 'function') {
          const callback = args[2];
          const route = snapshot();
          args[2] = function (this: unknown, ...values: unknown[]) {
            const caller = snapshot();
            Object.assign(scope, route);
            try {
              return Reflect.apply(callback, this, values);
            } finally {
              Object.assign(scope, caller);
            }
          };
        }
        return Reflect.apply(target, receiver, args);
      }
    });
  };
  const wrapArray = (value: any) => {
    if (!Array.isArray(value)) return value;
    if (arrays.has(value)) return arrays.get(value);
    const proxy = new Proxy(value, {
      get(target, key, receiver) {
        const push = Reflect.get(target, key, receiver);
        if (key !== 'push' || typeof push !== 'function') return push;
        return function (this: unknown, ...chunks: any[]) {
          for (const chunk of chunks)
            if (Array.isArray(chunk) && typeof chunk[2] === 'function') {
              const initialize = chunk[2];
              const route = snapshot();
              chunk[2] = function (this: unknown, runtime: unknown, ...values: unknown[]) {
                const caller = snapshot();
                Object.assign(scope, route);
                try {
                  wrapRuntime(runtime);
                  return Reflect.apply(initialize, this, [runtime, ...values]);
                } finally {
                  Object.assign(scope, caller);
                }
              };
            }
          return Reflect.apply(push, this, chunks);
        };
      }
    });
    arrays.set(value, proxy);
    arrays.set(proxy, proxy);
    return proxy;
  };
  for (const name of names) {
    const descriptor = Object.getOwnPropertyDescriptor(wx, name);
    if (descriptor && (!descriptor.configurable || descriptor.writable === false || descriptor.get || descriptor.set)) continue;
    let value = wrapArray(wx[name]);
    Object.defineProperty(wx, name, {
      configurable: true,
      enumerable: true,
      get: () => value,
      set: next => {
        value = wrapArray(next);
      }
    });
  }
}

/** 手机包有同步跨包 require；模块缺失时先注入其所属分包，再继续原来的 require。 */
function compiledRetry(win: Window, files: string[]) {
  const loadDependency = (id: string): string | null => {
    const alias = (win as any).__wxaCompiledOptions?.moduleAliases?.[id];
    const resolved = alias || id;
    const owner = files
      .filter(file => {
        const prefix = file.slice(0, file.lastIndexOf('/') + 1);
        return prefix && resolved.startsWith(prefix);
      })
      .sort((a, b) => b.length - a.length)[0];
    if (owner && !(win as any).__wxaCompiledLoaded?.has(owner) && !(win as any).__wxaCompiledLoading?.has(owner)) {
      injectCompiledPackages(win, [owner.slice(0, owner.lastIndexOf('/'))], files, true, resolved);
      return alias || '';
    }
    return alias || null;
  };
  const retry = (require: Function, context: unknown, values: unknown[], error: unknown, moduleId: string) => {
    const id = /module '([^']+)' is not defined/.exec((error as any)?.message || '')?.[1];
    const alias = id ? loadDependency(id) : null;
    if (alias === null) throw error;
    if (!alias) return Reflect.apply(require, context, values);
    // SDK's bound require treats even '/foo' as module-relative. Express the
    // explicit target relative to the calling module, retaining that SDK scope.
    const from = moduleId.replace(/^\//, '').split('/');
    from.pop();
    const to = alias.replace(/^\//, '').split('/');
    while (from.length && to.length && from[0] === to[0]) {
      from.shift();
      to.shift();
    }
    const relative = '../'.repeat(from.length) + to.join('/');
    return Reflect.apply(require, context, [relative.startsWith('.') ? relative : './' + relative, ...values.slice(1)]);
  };
  return retry;
}

/** Plugins use a separate SDK resolver to import their host application's code. */
export function compiledPluginDefine(win: Window, definePlugin: Function, files: string[]): Function {
  const retry = compiledRetry(win, files);
  return new Proxy(definePlugin, {
    apply(target, receiver, args) {
      if (typeof args[1] === 'function') {
        args[1] = new Proxy(args[1], {
          apply(factory, context, params) {
            if (typeof params[13] === 'function') {
              params[13] = new Proxy(params[13], {
                apply(require, self, values) {
                  try {
                    return Reflect.apply(require, self, values);
                  } catch (error) {
                    return retry(require, self, values, error, '');
                  }
                }
              });
            }
            return Reflect.apply(factory, context, params);
          }
        });
      }
      return Reflect.apply(target, receiver, args);
    }
  });
}

export function compiledDefine(win: Window, define: Function, files: string[]): Function {
  const retry = compiledRetry(win, files);
  return new Proxy(define, {
    apply(target, receiver, args) {
      const moduleId = String(args[0]);
      const ownsComponent = args[2]?.isComponent || args[2]?.isPage;
      if (typeof args[1] === 'function') {
        args[1] = new Proxy(args[1], {
          apply(factory, self, params) {
            if (typeof params[0] === 'function') {
              // Proxy 保留 require.async 等属性，不替换 SDK 的模块缓存、相对路径或循环依赖处理。
              params[0] = new Proxy(params[0], {
                apply(require, context, values) {
                  try {
                    return Reflect.apply(require, context, values);
                  } catch (error) {
                    return retry(require, context, values, error, moduleId);
                  }
                },
                get(require, key, receiver) {
                  const value = Reflect.get(require, key, receiver);
                  const descriptor = Reflect.getOwnPropertyDescriptor(require, key);
                  if (
                    key !== 'async' ||
                    typeof value !== 'function' ||
                    (descriptor?.configurable === false && descriptor.writable === false)
                  )
                    return value;
                  return function (this: unknown, ...values: unknown[]) {
                    let result;
                    try {
                      result = Reflect.apply(value, this, values);
                    } catch (error) {
                      return retry(value, this, values, error, moduleId);
                    }
                    return result?.then ? result.then(undefined, (error: unknown) => retry(value, this, values, error, moduleId)) : result;
                  };
                }
              });
            }
            if (!ownsComponent) return Reflect.apply(factory, self, params);
            // A component can be required by another component before its own
            // eager entry. Register it under its declared file, not the caller.
            const scope = win as any;
            const previous = {
              __wxRoute: scope.__wxRoute,
              __wxRouteBegin: scope.__wxRouteBegin,
              __wxAppCurrentFile__: scope.__wxAppCurrentFile__
            };
            Object.assign(scope, { __wxRoute: moduleId.replace(/\.js$/, ''), __wxRouteBegin: true, __wxAppCurrentFile__: moduleId });
            try {
              return Reflect.apply(factory, self, params);
            } finally {
              Object.assign(scope, previous);
            }
          }
        });
      }
      return Reflect.apply(target, receiver, args);
    }
  });
}

export function injectCompiledPackages(win: Window, roots: string[], files: string[], service = true, requestedModule?: string) {
  const loaded: Set<string> = ((win as any).__wxaCompiledLoaded ??= new Set());
  const loading: Set<string> = ((win as any).__wxaCompiledLoading ??= new Set());
  for (const root of roots) {
    const prefix = root === '__APP__' ? '' : root.replace(/^\/+|\/+$/g, '') + '/';
    const file = files.find(file => file.slice(0, file.lastIndexOf('/') + 1) === prefix);
    if (!file) throw new Error(`发布包缺少 ${root} 的入口脚本`);
    if (loaded.has(file) || loading.has(file)) continue;
    loading.add(file);
    const scope = win as any;
    const previousRequestedModule = scope.__wxaCompiledRequestedModule;
    const route = { __wxRoute: scope.__wxRoute, __wxRouteBegin: scope.__wxRouteBegin, __wxAppCurrentFile__: scope.__wxAppCurrentFile__ };
    // 内联 script 抛错会触发目标窗口的 error 事件，appendChild 本身并不会抛错。
    // 显式收集同步执行异常，避免分包只执行了一半却返回加载成功、以后也无法重试。
    let executionError: Error | undefined;
    const onError = (event: ErrorEvent) => {
      executionError ??= new Error(event.message);
    };
    win.addEventListener('error', onError);
    try {
      const dependencies = (win as any).__wxaCompiledOptions?.dependencies?.[root.replace(/\/$/, '')] || [];
      if (service && dependencies.length) injectCompiledPackages(win, dependencies, files);
      scope.__wxaCompiledRequestedModule = requestedModule;
      const code = readSync(
        service ? '/__wxa__/compiled-service/' + file : file.startsWith('__wxa__/plugin/') ? '/' + file : '/__wxa__/compiled-frame/' + file
      );
      runScript(win, '/' + file, service ? code : compiledScriptScope(code));
      if (executionError) throw executionError;
      loaded.add(file);
    } catch (error) {
      loaded.delete(file);
      throw error;
    } finally {
      loading.delete(file);
      Object.assign(scope, route);
      scope.__wxaCompiledRequestedModule = previousRequestedModule;
      win.removeEventListener('error', onError);
    }
  }
}

/** Glass Easel loads style chunks through loadJsFiles, independently of the
 * service's injectSubPackages. Imported phone frames already contain those
 * chunks; execute their declared frame entry in the requesting webview. */
export function injectCompiledScriptFiles(
  win: Window,
  paths: string[],
  files: string[],
  service = false,
  aliases: Record<string, string> = {}
) {
  const roots = new Set<string>();
  for (const path of paths) {
    const file = path.replace(/^\//, '');
    if (file.split('/').some(part => !part || part === '.' || part === '..'))
      throw new Error(`非法的发布包脚本路径：${diagnosticResourcePath(path)}`);
    if (!service && Object.hasOwn(aliases, file)) {
      const entry = aliases[file];
      roots.add(entry.slice(0, entry.lastIndexOf('/')));
      continue;
    }
    const prefix = file.slice(0, file.lastIndexOf('/') + 1);
    const name = file.slice(prefix.length);
    const entry = files.find(entry => entry.slice(0, entry.lastIndexOf('/') + 1) === prefix);
    const pattern = service
      ? /^(?:common\.app|appservice\.app|chunk_\d+\.(?:common|appservice))\.js$/
      : /^(?:common\.app|webview\.app|chunk_\d+\.(?:common|webview))\.js$/;
    if (!entry || (file !== entry && !pattern.test(name)))
      throw new Error(`发布包缺少${service ? '逻辑' : '渲染'}脚本：${diagnosticResourcePath(path)}`);
    roots.add(prefix ? prefix.slice(0, -1) : '__APP__');
  }
  injectCompiledPackages(win, [...roots], service ? files : [...files, ...new Set(Object.values(aliases))], service);
}
