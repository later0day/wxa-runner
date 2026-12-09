import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { afterEach, describe, expect, it } from 'vitest';
import { createProject, packWxvpkg, REPO_ROOT } from '../helpers';
const roots: string[] = [];
afterEach(() => roots.splice(0).forEach(root => fs.rmSync(root, { recursive: true, force: true })));
function fixture(extra: Record<string, string> = {}) {
  const appid = 'wx0000000000000004';
  const root = createProject({});
  roots.push(root);
  const source = path.join(root, 'source', appid);
  fs.mkdirSync(path.join(source, 'general'), { recursive: true });
  const entries = {
    '/game.js': 'define("game.js",function(){});require("game.js");',
    '/app-config.json': JSON.stringify({ subPackages: [{ name: 'single', root: 'single.js' }] }),
    ...extra
  };
  fs.writeFileSync(path.join(source, 'general/main_1.wxapkg'), packWxvpkg(entries));
  fs.writeFileSync(path.join(source, 'general/single_1.wxapkg'), packWxvpkg({ '/single.js': 'globalThis.loaded=true;' }));
  fs.writeFileSync(
    path.join(source, 'archive.json'),
    JSON.stringify({
      name: 'test game',
      version: '1',
      pageIndexes: [],
      directory: source,
      packages: [{ name: 'general/main_1.wxapkg' }, { name: 'general/single_1.wxapkg' }]
    })
  );
  const catalog = path.join(root, 'catalog.json');
  fs.writeFileSync(
    catalog,
    JSON.stringify({ format: 1, apps: [{ appid, name: 'test game', version: '1', kind: 'minigame', state: 'blocked' }] })
  );
  return { root, appid, source, catalog };
}
const run = (x: ReturnType<typeof fixture>) =>
  execFileSync(
    process.execPath,
    [path.join(REPO_ROOT, 'scripts/import-game-catalog.mjs'), x.catalog, path.dirname(x.source), path.join(x.root, 'apps')],
    { stdio: 'pipe' }
  );
describe('小游戏导入：保持原始代码并验证独立协议', () => {
  it('单文件分包完整导入，不要求伪造 app.json 或 game.js 目录', () => {
    const x = fixture();
    run(x);
    const output = path.join(x.root, 'apps', x.appid);
    const manifest = JSON.parse(fs.readFileSync(path.join(output, 'wxa.game.json'), 'utf8'));
    expect(manifest.subpackages).toEqual([{ name: 'single', root: 'single.js/', entry: 'single.js', present: true }]);
    expect(fs.readFileSync(path.join(output, 'single.js'), 'utf8')).toBe('globalThis.loaded=true;');
    expect(fs.existsSync(path.join(output, 'app.json'))).toBe(false);
    expect(JSON.parse(fs.readFileSync(x.catalog, 'utf8')).apps[0].state).toBe('ready');
  });
  it('总导入器自动分派小游戏，重建目录后仍然可启动', () => {
    const x = fixture();
    execFileSync(process.execPath, ['scripts/import-app-catalog.mjs', path.dirname(x.source), path.join(x.root, 'apps'), x.catalog], {
      cwd: REPO_ROOT,
      stdio: 'pipe'
    });
    const app = JSON.parse(fs.readFileSync(x.catalog, 'utf8')).apps[0];
    expect(app).toMatchObject({ appid: x.appid, kind: 'minigame', state: 'ready' });
    expect(fs.existsSync(path.join(path.dirname(x.catalog), app.projectPath, 'wxa.game.json'))).toBe(true);
  });
  it('不完整分包拒绝导入，保留目录和清单', () => {
    const x = fixture();
    fs.writeFileSync(path.join(x.source, 'general/single_1.wxapkg'), packWxvpkg({ '/other.js': ';' }));
    expect(() => run(x)).toThrow();
    expect(fs.existsSync(path.join(x.root, 'apps', x.appid))).toBe(false);
    expect(JSON.parse(fs.readFileSync(x.catalog, 'utf8')).apps[0].state).toBe('blocked');
  });
  it('包内路径越界被拒绝，不写入目标目录之外', () => {
    const x = fixture({ '/../../outside.js': 'bad' });
    expect(() => run(x)).toThrow();
    expect(fs.existsSync(path.join(x.root, 'outside.js'))).toBe(false);
    expect(fs.existsSync(path.join(x.root, 'apps', x.appid))).toBe(false);
  });
});
