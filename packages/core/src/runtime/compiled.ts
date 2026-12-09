/** 发布包按需注入。白名单来自导入时的文件索引；每个 JS 上下文只执行一次。 */
import { readSync, runScript } from './syncScript';

/** 手机包有同步跨包 require；模块缺失时先注入其所属分包，再继续原来的 require。 */
export function compiledDefine(win: Window, define: Function, files: string[]): Function {
  return new Proxy(define, {
    apply(target, receiver, args) {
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
                    const id = /module '([^']+)' is not defined/.exec((error as any)?.message || '')?.[1];
                    const owner =
                      id &&
                      files
                        .filter(file => {
                          const prefix = file.slice(0, file.lastIndexOf('/') + 1);
                          return prefix && id.startsWith(prefix);
                        })
                        .sort((a, b) => b.length - a.length)[0];
                    // 未声明的模块或已经执行过的包不能靠重试修复；保留真正的缺失错误。
                    if (!owner || (win as any).__wxaCompiledLoaded?.has(owner)) throw error;
                    injectCompiledPackages(win, [owner.slice(0, owner.lastIndexOf('/'))], files);
                    return Reflect.apply(require, context, values);
                  }
                }
              });
            }
            return Reflect.apply(factory, self, params);
          }
        });
      }
      return Reflect.apply(target, receiver, args);
    }
  });
}

export function injectCompiledPackages(win: Window, roots: string[], files: string[]) {
  const loaded: Set<string> = ((win as any).__wxaCompiledLoaded ??= new Set());
  for (const root of roots) {
    const prefix = root === '__APP__' ? '' : root.replace(/^\/+|\/+$/g, '') + '/';
    const file = files.find(file => file.slice(0, file.lastIndexOf('/') + 1) === prefix);
    if (!file) throw new Error(`发布包缺少 ${root} 的入口脚本`);
    if (loaded.has(file)) continue;
    loaded.add(file);
    // 内联 script 抛错会触发目标窗口的 error 事件，appendChild 本身并不会抛错。
    // 显式收集同步执行异常，避免分包只执行了一半却返回加载成功、以后也无法重试。
    let executionError: Error | undefined;
    const onError = (event: ErrorEvent) => {
      executionError ??= new Error(event.message);
    };
    win.addEventListener('error', onError);
    try {
      runScript(win, '/' + file, readSync('/' + file));
      if (executionError) throw executionError;
    } catch (error) {
      loaded.delete(file);
      throw error;
    } finally {
      win.removeEventListener('error', onError);
    }
  }
}
