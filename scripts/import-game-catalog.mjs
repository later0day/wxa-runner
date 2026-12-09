// Import the game protocol separately; never synthesize an App/Page project.
import fs from 'node:fs';
import path from 'node:path';
import { readWxvpkgIndex, readWxvpkgFile } from '../packages/extractor/dist/index.js';
const catalogFile = path.resolve(process.argv[2] || 'config/app-catalog.json');
const sourceRoot = path.resolve(process.argv[3] || '/root/wxa/downloads/catalog');
const targetRoot = path.resolve(process.argv[4] || '/root/wxa/apps/catalog');
const catalog = JSON.parse(fs.readFileSync(catalogFile, 'utf8'));
for (const app of catalog.apps.filter(app => app.kind === 'minigame')) {
  const metadata = JSON.parse(fs.readFileSync(path.join(sourceRoot, app.appid, 'archive.json'), 'utf8'));
  const candidates = metadata.packages
    .filter(pkg => pkg.name.startsWith('general/'))
    .map(pkg => {
      const bytes = fs.readFileSync(path.join(metadata.directory, pkg.name));
      return { ...pkg, bytes, index: readWxvpkgIndex(bytes) };
    });
  const main = candidates.find(
    pkg =>
      pkg.name.endsWith(`_${app.version}.wxapkg`) &&
      pkg.index.some(e => e.name === '/app-config.json') &&
      pkg.index.some(e => e.name === '/game.js')
  );
  if (!main) throw new Error(`${app.appid}: game main package missing`);
  const config = JSON.parse(
    readWxvpkgFile(
      main.bytes,
      main.index.find(e => e.name === '/app-config.json')
    )
  );
  const roots = (config.subPackages || config.subpackages || []).map(pkg => ({ ...pkg, root: pkg.root.replace(/^\/+|\/+$/g, '') + '/' }));
  const packages = candidates.filter(
    pkg =>
      pkg === main ||
      (pkg.name.endsWith(`_${app.version}.wxapkg`) &&
        roots.some(root => pkg.index.some(e => e.name === '/' + root.root.slice(0, -1) || e.name.startsWith('/' + root.root))))
  );
  const target = path.join(targetRoot, app.appid);
  const staging = target + '.import-' + Date.now();
  fs.mkdirSync(staging, { recursive: true });
  function write(name, bytes) {
    const relative = name.replace(/^\//, '');
    if (!relative || relative.split('/').some(part => !part || part === '..' || part === '.') || relative.includes('\\'))
      throw new Error('Unsafe package path: ' + name);
    const output = path.join(staging, relative);
    if (fs.existsSync(output)) {
      if (!fs.readFileSync(output).equals(bytes)) throw new Error('Conflicting game files: ' + name);
      return;
    }
    fs.mkdirSync(path.dirname(output), { recursive: true });
    fs.writeFileSync(output, bytes);
  }
  try {
    for (const pkg of packages) for (const entry of pkg.index) write(entry.name, readWxvpkgFile(pkg.bytes, entry));
    const plugins = [];
    for (const [alias, declared] of Object.entries(config.gamePlugins || {})) {
      const matches = candidates.filter(pkg => {
        const entry = pkg.index.find(e => e.name === '/plugin.js');
        return (
          entry &&
          readWxvpkgFile(pkg.bytes, entry)
            .toString()
            .includes('__plugin__/' + declared.provider)
        );
      });
      const found = matches.sort((a, b) => Number(/_(\d+)\.wxapkg$/.exec(b.name)?.[1]) - Number(/_(\d+)\.wxapkg$/.exec(a.name)?.[1]))[0];
      const plugin = { alias, provider: declared.provider, requestedVersion: declared.version, cached: !!found };
      if (found) {
        plugin.package = found.name;
        for (const entry of found.index) write('/__plugin__/' + declared.provider + entry.name, readWxvpkgFile(found.bytes, entry));
        const source = readWxvpkgFile(
          found.bytes,
          found.index.find(e => e.name === '/plugin.js')
        ).toString();
        plugin.engineVersion = /(?:ENGINE_VERSION\s*=|CocosEngine\s*=)[^;\n]{0,30}?["']([\d.]+)["']/.exec(source)?.[1];
      }
      plugins.push(plugin);
    }
    const subpackages = roots.map(pkg => {
      const single = pkg.root.slice(0, -1);
      return {
        ...pkg,
        entry: fs.existsSync(path.join(staging, pkg.root, 'game.js'))
          ? pkg.root + 'game.js'
          : fs.existsSync(path.join(staging, single)) && fs.statSync(path.join(staging, single)).isFile()
            ? single
            : null,
        present: fs.existsSync(path.join(staging, single))
      };
    });
    if (subpackages.some(pkg => !pkg.present))
      throw new Error('Missing declared game packages: ' + subpackages.filter(pkg => !pkg.present).map(pkg => pkg.root));
    const manifest = {
      format: 1,
      kind: 'minigame',
      appid: app.appid,
      version: app.version,
      entry: 'game.js',
      config,
      subpackages,
      plugins,
      packages: packages.map(pkg => pkg.name),
      archiveSHA256: metadata.archiveSHA256
    };
    fs.writeFileSync(path.join(staging, 'wxa.game.json'), JSON.stringify(manifest, null, 2));
    if (fs.existsSync(target)) fs.renameSync(target, target + '.before-game-' + Date.now());
    fs.renameSync(staging, target);
    Object.assign(app, {
      state: 'ready',
      projectPath: path.relative(path.dirname(catalogFile), target),
      pages: 0,
      subpackages: subpackages.length,
      cachedPlugins: plugins.filter(p => p.cached).length,
      declaredPlugins: plugins.length
    });
    delete app.error;
    console.log(JSON.stringify({ appid: app.appid, name: app.name, packages: packages.length, subpackages: subpackages.length, plugins }));
  } catch (error) {
    fs.rmSync(staging, { recursive: true, force: true });
    throw error;
  }
}
fs.writeFileSync(catalogFile, JSON.stringify(catalog, null, 2) + '\n');
