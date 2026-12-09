// Inventory the separate game protocol without reporting a browser App/Page boot as a game pass.
import fs from 'node:fs';
import path from 'node:path';
import { readWxvpkgFile, readWxvpkgIndex } from '../packages/extractor/dist/index.js';
const root = path.resolve(process.argv[2] || '/root/wxa/downloads/catalog');
const catalog = JSON.parse(fs.readFileSync(process.argv[3] || 'config/app-catalog.json', 'utf8'));
const output = path.resolve(process.env.WXA_CATALOG_OUTPUT || 'logs/catalog/games');
fs.mkdirSync(output, { recursive: true });
for (const app of catalog.apps.filter(app => app.kind === 'minigame')) {
  const metadata = JSON.parse(fs.readFileSync(path.join(root, app.appid, 'archive.json'), 'utf8'));
  const packages = metadata.packages
    .filter(pkg => pkg.name.startsWith('general/') && pkg.name.endsWith(`_${app.version}.wxapkg`))
    .map(pkg => {
      const bytes = fs.readFileSync(path.join(metadata.directory, pkg.name));
      const index = readWxvpkgIndex(bytes);
      const config = index.find(entry => entry.name === '/app-config.json');
      const game = index.find(entry => entry.name === '/game.js');
      return {
        name: pkg.name,
        bytes: bytes.length,
        entries: index.map(entry => entry.name),
        config: config && JSON.parse(readWxvpkgFile(bytes, config)),
        gameEntry: !!game,
        engine: game
          ? [
              ...new Set(
                readWxvpkgFile(bytes, game)
                  .toString()
                  .match(/Cocos|Unity|GameGlobal|WXWebAssembly/g) || []
              )
            ]
          : []
      };
    });
  const main = packages.find(pkg => pkg.gameEntry && pkg.config);
  const roots = (main?.config?.subPackages || main?.config?.subpackages || []).map(pkg => pkg.root.replace(/^\/+|\/+$/g, '') + '/');
  const report = {
    checkedAt: new Date().toISOString(),
    appid: app.appid,
    name: app.name,
    version: app.version,
    state: 'unsupported',
    reason: app.error,
    archiveSHA256: metadata.archiveSHA256,
    main: main?.name,
    orientation: main?.config?.deviceOrientation,
    requiredGamePlugins: main?.config?.gamePlugins || {},
    engine: main?.engine,
    codePackages: packages.map(({ config: _config, entries, ...pkg }) => ({
      ...pkg,
      entries: entries.length,
      gameScripts: entries.filter(name => name.endsWith('/game.js'))
    })),
    subpackages: roots.map(root => ({ root, present: packages.some(pkg => pkg.entries.includes('/' + root + 'game.js')) })),
    validation: '已核对真实包的主入口、分包入口及引擎/插件配置。没有可用的 WAGame 原生宿主适配，未执行游戏 E2E，不计作启动通过。'
  };
  fs.writeFileSync(path.join(output, app.appid + '.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(
    JSON.stringify({
      name: app.name,
      main: report.main,
      packages: packages.length,
      missingSubpackages: report.subpackages.filter(pkg => !pkg.present).length,
      state: report.state
    })
  );
}
