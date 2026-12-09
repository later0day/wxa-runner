// Select each app's own version and declared packages from the downloaded backup.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { readWxvpkgFile, readWxvpkgIndex } from '../packages/extractor/dist/index.js';

const sourceRoot = path.resolve(process.argv[2] || '/root/wxa/downloads/catalog');
const projectRoot = path.resolve(process.argv[3] || '/root/wxa/apps/catalog');
const output = path.resolve(process.argv[4] || 'config/app-catalog.json');
const apps = [];
for (const appid of fs.readdirSync(sourceRoot).filter(name => /^wx[\da-f]{16}$/.test(name))) {
  const metadataFile = path.join(sourceRoot, appid, 'archive.json');
  if (!fs.existsSync(metadataFile)) continue;
  const metadata = JSON.parse(fs.readFileSync(metadataFile, 'utf8'));
  const row = {
    appid,
    name: metadata.name,
    version: metadata.version,
    projectPath: path.join(projectRoot, appid),
    archiveSHA256: metadata.archiveSHA256
  };
  try {
    const source = metadata.directory;
    const candidates = [];
    for (const pkg of metadata.packages.filter(
      pkg => pkg.name.startsWith('general/') && pkg.name.endsWith(`_${metadata.version}.wxapkg`)
    )) {
      const bytes = fs.readFileSync(path.join(source, pkg.name));
      const index = readWxvpkgIndex(bytes);
      const configEntry = index.find(entry => entry.name === '/app-config.json');
      const gameEntry = index.find(entry => entry.name === '/game.json' || entry.name === '/game.js');
      candidates.push({ ...pkg, index, config: configEntry && JSON.parse(readWxvpkgFile(bytes, configEntry)), game: !!gameEntry });
    }
    const pageIndexFile = metadata.pageIndexes[0];
    const indexedPages = pageIndexFile ? JSON.parse(fs.readFileSync(path.join(source, pageIndexFile), 'utf8')) : null;
    const mains = candidates.filter(
      pkg => pkg.config?.pages?.length && (!indexedPages || JSON.stringify(pkg.config.pages) === JSON.stringify(indexedPages))
    );
    if (mains.length !== 1) {
      if (!mains.length && candidates.some(pkg => pkg.game)) {
        row.kind = 'minigame';
        row.state = 'pending-game-import';
        row.projectPath = path.relative(path.dirname(output), row.projectPath);
        apps.push(row);
        continue;
      }
      throw new Error(`无法唯一定位主包（候选 ${mains.length}；pagesidx ${indexedPages ? '存在' : '缺失'}）`);
    }
    const main = mains[0];
    row.kind = 'miniprogram';
    const roots = ['', ...(main.config.subPackages || []).map(pkg => pkg.root.replace(/^\/+|\/+$/g, '') + '/')];
    const packages = candidates
      .filter(pkg => pkg === main || roots.some(root => pkg.index.some(entry => entry.name === '/' + root + 'app-service.js')))
      .map(pkg => ({ name: pkg.name, kind: 'code', version: metadata.version }));
    // Plugin cache versions differ from the app version, and phone backups also
    // place plugins in general/. Do not restrict them to firstParty/ or appVersion.
    const pluginCandidates = new Map();
    for (const pkg of metadata.packages) {
      if (!pkg.name.startsWith('general/') && !pkg.name.startsWith('firstParty/')) continue;
      const bytes = fs.readFileSync(path.join(source, pkg.name));
      const index = readWxvpkgIndex(bytes);
      const service = index.find(entry => entry.name === '/appservice.js');
      if (!service || !index.some(entry => entry.name === '/plugin.json')) continue;
      const provider = /definePlugin\s*\(\s*['"]plugin:\/\/(wx[\da-f]{16})['"]/.exec(readWxvpkgFile(bytes, service).toString())?.[1];
      if (!provider || !Object.values(main.config.plugins || {}).some(item => item.provider === provider)) continue;
      const version = Number(/_(\d+)\.wxapkg$/.exec(pkg.name)?.[1] || 0);
      const previous = pluginCandidates.get(provider);
      if (
        !previous ||
        (pkg.name.startsWith('general/') && !previous.name.startsWith('general/')) ||
        (pkg.name.startsWith('general/') === previous.name.startsWith('general/') && version > previous.version)
      )
        pluginCandidates.set(provider, { name: pkg.name, kind: 'plugin', version, provider });
    }
    packages.push(...pluginCandidates.values());
    fs.writeFileSync(path.join(source, 'manifest.json'), JSON.stringify({ appid, version: metadata.version, packages }, null, 2));
    const oldManifest = path.join(row.projectPath, 'wxa.compiled.json');
    const needsPlugins =
      fs.existsSync(oldManifest) &&
      [...pluginCandidates.keys()].some(
        provider => !JSON.parse(fs.readFileSync(oldManifest, 'utf8')).plugins.some(plugin => plugin.provider === provider)
      );
    if (!fs.existsSync(oldManifest) || needsPlugins) {
      const target = needsPlugins ? row.projectPath + '.with-plugins-' + Date.now() : row.projectPath;
      const result = execFileSync(
        process.execPath,
        [
          'scripts/import-wxapkg.mjs',
          path.join(source, 'manifest.json'),
          '--plugins-dir',
          path.join(source, 'firstParty'),
          '--out',
          target
        ],
        { encoding: 'utf8', maxBuffer: 1024 * 1024 }
      );
      if (needsPlugins) {
        fs.renameSync(row.projectPath, row.projectPath + '.before-plugins-' + Date.now());
        fs.renameSync(target, row.projectPath);
      }
      JSON.parse(result); // Reject an incomplete importer response before accepting the project.
    }
    const manifest = JSON.parse(fs.readFileSync(path.join(row.projectPath, 'wxa.compiled.json'), 'utf8'));
    row.state = 'ready';
    row.pages = main.config.pages.length;
    row.subpackages = roots.length - 1;
    row.cachedPlugins = manifest.plugins.length;
    row.declaredPlugins = Object.keys(main.config.plugins || {}).length;
    row.archiveSHA256 = metadata.archiveSHA256;
  } catch (error) {
    row.state = 'blocked';
    row.error = String(error.stderr || error.message).slice(-3000);
  }
  row.projectPath = path.relative(path.dirname(output), row.projectPath);
  apps.push(row);
  console.log(JSON.stringify({ appid, name: row.name, state: row.state, pages: row.pages, error: row.error }));
}
fs.mkdirSync(path.dirname(output), { recursive: true });
fs.writeFileSync(output, JSON.stringify({ format: 1, apps }, null, 2) + '\n');

if (apps.some(app => app.kind === 'minigame'))
  execFileSync(process.execPath, ['scripts/import-game-catalog.mjs', output, sourceRoot, projectRoot], { stdio: 'inherit' });
