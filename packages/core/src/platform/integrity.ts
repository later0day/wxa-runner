import fs from 'node:fs';
import path from 'node:path';
import { embeddedPluginInspector } from './embeddedPlugins';
/** Structural integrity is independent of runner readiness, pixels or business correctness. */
export function packageIntegrity(root: string, kind: string = 'miniprogram') {
  const issues: string[] = [];
  const exists = (file: string) => {
    const target = path.resolve(root, file);
    return (target === root || target.startsWith(path.resolve(root) + path.sep)) && fs.existsSync(target);
  };
  const need = (file: string) => {
    if (!exists(file)) issues.push('缺少文件 ' + file);
  };
  try {
    if (kind === 'minigame') {
      const meta = JSON.parse(fs.readFileSync(path.join(root, 'wxa.game.json'), 'utf8'));
      need(meta.entry);
      for (const sub of meta.subpackages || [])
        if (!sub.present || !sub.entry || !exists(sub.entry)) issues.push('缺少小游戏分包 ' + sub.root);
      for (const plugin of meta.plugins || []) if (!plugin.cached) issues.push('缺少小游戏插件 ' + plugin.provider);
    } else {
      const compiled = exists('wxa.compiled.json');
      const config = JSON.parse(fs.readFileSync(path.join(root, compiled ? 'app-config.json' : 'app.json'), 'utf8'));
      if (!config.pages?.length) issues.push('缺少页面清单');
      if (compiled) {
        const meta = JSON.parse(fs.readFileSync(path.join(root, 'wxa.compiled.json'), 'utf8'));
        const embeddedPlugin = embeddedPluginInspector(root, meta);
        for (const name of [...(meta.serviceFiles || []), ...(meta.frameFiles || [])]) need(name);
        for (const page of config.pages || []) if (!/(?:^|\/)__plugin__\//.test(page)) need(page + '.html');
        for (const declaration of Object.values(config.plugins || {}) as any[]) {
          const plugin = meta.plugins?.find((p: any) => p.provider === declaration.provider);
          if (!plugin && !embeddedPlugin(declaration)) issues.push('缺少插件 ' + declaration.provider);
          else if (plugin) for (const file of plugin.files || []) need('__plugin_cache__/' + plugin.provider + '/' + file);
        }
      } else {
        need('app.js');
        for (const page of config.pages || []) {
          need(page + '.js');
          need(page + '.wxml');
        }
        for (const sub of config.subPackages || config.subpackages || [])
          for (const page of sub.pages || []) {
            need(sub.root + '/' + page + '.js');
            need(sub.root + '/' + page + '.wxml');
          }
        if (Object.keys(config.plugins || {}).length) issues.push('源码项目的线上插件依赖待导入本地缓存');
      }
    }
  } catch (error) {
    issues.push((error as Error).message);
  }
  return { state: issues.length ? 'incomplete' : 'complete', issues, checkedAt: new Date().toISOString() };
}
