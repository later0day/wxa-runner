// 导入已解压的手机小程序备份（manifest.json + wxapkg）；保留编译代码，不尝试反编译源码。
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { readWxvpkgFile, readWxvpkgIndex } from '../packages/extractor/dist/index.js';

const { values, positionals } = parseArgs({
  options: { out: { type: 'string' }, 'plugins-dir': { type: 'string' } },
  allowPositionals: true
});
if (positionals.length !== 1 || !values.out) throw new Error('用法：node scripts/import-wxapkg.mjs <manifest.json> --out <新目录>');
const manifestFile = path.resolve(positionals[0]);
const source = JSON.parse(fs.readFileSync(manifestFile, 'utf8'));
if (!/^wx[\da-f]{16}$/.test(source.appid) || !Array.isArray(source.packages)) throw new Error('无效的备份 manifest');
const destination = path.resolve(values.out);
if (fs.existsSync(destination)) throw new Error(`输出目录已经存在：${destination}，请选择新目录`);
fs.mkdirSync(path.dirname(destination), { recursive: true });
const staging = fs.mkdtempSync(destination + '.import-');

function safePath(root, name) {
  const relative = name.replace(/^\/+/, '');
  if (!relative || relative.includes('\\') || relative.includes('\0') || relative.split('/').includes('..'))
    throw new Error(`不安全的包路径：${name}`);
  const resolved = path.resolve(root, relative);
  if (!resolved.startsWith(root + path.sep)) throw new Error(`包路径越界：${name}`);
  return resolved;
}

try {
  const codeFiles = new Set();
  const plugins = [];
  let entries = 0;
  for (const pkg of source.packages) {
    if (!['code', 'plugin'].includes(pkg.kind)) throw new Error(`未知的包类型：${pkg.kind}`);
    if (pkg.kind === 'plugin' && !/^wx[\da-f]{16}$/.test(pkg.provider)) throw new Error('无效的插件 provider');
    const root = pkg.kind === 'plugin' ? path.join(staging, '__plugin_cache__', pkg.provider) : staging;
    const bytes = fs.readFileSync(safePath(path.dirname(manifestFile), pkg.name));
    const files = [];
    for (const entry of readWxvpkgIndex(bytes)) {
      const file = safePath(root, entry.name);
      const data = readWxvpkgFile(bytes, entry);
      if (fs.existsSync(file) && !fs.readFileSync(file).equals(data)) throw new Error(`包内文件冲突：${entry.name}`);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, data);
      files.push(path.relative(root, file).split(path.sep).join('/'));
      if (pkg.kind === 'code') codeFiles.add(files.at(-1));
      entries++;
    }
    if (pkg.kind === 'plugin') plugins.push({ provider: pkg.provider, files, cacheVersion: pkg.version });
  }
  const config = JSON.parse(fs.readFileSync(path.join(staging, 'app-config.json'), 'utf8'));
  if (!Array.isArray(config.pages) || !config.pages.length || !codeFiles.has('app-service.js')) throw new Error('缺少主包配置或逻辑入口');
  // 完整备份可能还在 firstParty 目录缓存了主备份 manifest 没列出的公共插件。
  // 只导入当前 app-config 已声明的 provider，绝不混入其他小程序的业务包。
  if (values['plugins-dir']) {
    const directory = path.resolve(values['plugins-dir']);
    const candidates = new Map();
    for (const name of fs.readdirSync(directory).filter(name => name.endsWith('.wxapkg'))) {
      const bytes = fs.readFileSync(path.join(directory, name));
      const index = readWxvpkgIndex(bytes);
      if (!index.some(entry => entry.name === '/plugin.json')) continue;
      const service = index.find(entry => entry.name === '/appservice.js');
      if (!service) continue;
      const provider = /definePlugin\s*\(\s*['"]plugin:\/\/(wx[\da-f]{16})['"]/.exec(readWxvpkgFile(bytes, service).toString())?.[1];
      if (
        !provider ||
        !Object.values(config.plugins || {}).some(item => item.provider === provider) ||
        plugins.some(item => item.provider === provider)
      )
        continue;
      const cacheVersion = Number(/_(\d+)\.wxapkg$/.exec(name)?.[1] || 0);
      if (!candidates.has(provider) || candidates.get(provider).cacheVersion < cacheVersion)
        candidates.set(provider, { bytes, index, cacheVersion });
    }
    for (const [provider, { bytes, index, cacheVersion }] of candidates) {
      const root = path.join(staging, '__plugin_cache__', provider);
      const files = [];
      for (const entry of index) {
        const file = safePath(root, entry.name);
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.writeFileSync(file, readWxvpkgFile(bytes, entry));
        files.push(path.relative(root, file).split(path.sep).join('/'));
        entries++;
      }
      plugins.push({ provider, files, cacheVersion });
    }
  }
  for (const plugin of plugins) {
    const declaration = Object.entries(config.plugins || {}).find(([, item]) => item.provider === plugin.provider);
    if (!declaration) throw new Error(`插件未在当前小程序中声明：${plugin.provider}`);
    plugin.alias = declaration[0];
    plugin.version = declaration[1].version;
  }
  // Older phone releases store the compiled WXML/WXSS runtime as inline scripts
  // in page-frame.html rather than page-frame.js. Preserve that code verbatim.
  const legacyFrames = [];
  for (const file of [...codeFiles].filter(file => /(?:^|\/)page-frame\.html$/.test(file))) {
    const target = file.replace(/\.html$/, '.js');
    if (codeFiles.has(target)) continue;
    const html = fs.readFileSync(path.join(staging, file), 'utf8');
    const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)];
    if (!scripts.length || scripts.some(script => /\bsrc\s*=/.test(script[1]))) throw new Error(`无法导入外链模板入口：${file}`);
    fs.writeFileSync(path.join(staging, target), scripts.map(script => script[2]).join('\n;\n'));
    codeFiles.add(target);
    legacyFrames.push(file);
  }
  const frameFile = root =>
    ['app-wxss.js', 'page-frame.js']
      .map(file => root + file)
      .find(file => codeFiles.has(file) && fs.statSync(path.join(staging, file)).size > 0);
  const roots = ['', ...(config.subPackages || []).map(pkg => pkg.root.replace(/^\/+|\/+$/g, '') + '/')];
  const serviceFiles = roots.map(root => root + 'app-service.js');
  const frameFiles = roots.map(frameFile);
  for (let i = 0; i < roots.length; i++) {
    if (!codeFiles.has(serviceFiles[i]) || !frameFiles[i]) throw new Error(`分包不完整：${roots[i] || '主包'}`);
  }
  for (const page of config.pages)
    if (!/(?:^|\/)__plugin__\//.test(page) && !codeFiles.has(page + '.html')) throw new Error(`缺少页面：${page}`);
  fs.writeFileSync(path.join(staging, 'project.config.json'), JSON.stringify({ appid: source.appid, compileType: 'miniprogram' }, null, 2));
  fs.writeFileSync(path.join(staging, 'app.json'), JSON.stringify({ pages: config.pages }, null, 2));
  fs.writeFileSync(
    path.join(staging, 'wxa.compiled.json'),
    JSON.stringify({ format: 1, appid: source.appid, version: source.version, serviceFiles, frameFiles, plugins, legacyFrames }, null, 2)
  );
  fs.renameSync(staging, destination);
  console.log(
    JSON.stringify(
      {
        project: destination,
        appid: source.appid,
        version: source.version,
        packages: source.packages.length,
        entries,
        pages: config.pages.length,
        subpackages: roots.length - 1,
        localPlugins: plugins.map(plugin => plugin.provider)
      },
      null,
      2
    )
  );
} catch (error) {
  fs.rmSync(staging, { recursive: true, force: true });
  throw error;
}
