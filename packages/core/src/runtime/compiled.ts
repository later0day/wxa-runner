/** 发布包按需注入。白名单来自导入时的文件索引；每个 JS 上下文只执行一次。 */
import { readSync, runScript } from './syncScript';

export function injectCompiledPackages(win: Window, roots: string[], files: string[]) {
  const loaded: Set<string> = ((win as any).__wxaCompiledLoaded ??= new Set());
  for (const root of roots) {
    const prefix = root === '__APP__' ? '' : root.replace(/^\/+|\/+$/g, '') + '/';
    const file = files.find(file => file.slice(0, file.lastIndexOf('/') + 1) === prefix);
    if (!file) throw new Error(`发布包缺少 ${root} 的入口脚本`);
    if (loaded.has(file)) continue;
    loaded.add(file);
    try {
      runScript(win, '/' + file, readSync('/' + file));
    } catch (error) {
      loaded.delete(file);
      throw error;
    }
  }
}
