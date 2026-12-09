import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';
import { afterEach, describe, expect, it } from 'vitest';
import { createProject, packWxvpkg, REPO_ROOT } from '../helpers';

const directories: string[] = [];
afterEach(() => {
  for (const directory of directories.splice(0)) fs.rmSync(directory, { recursive: true, force: true });
});

function fixture(extra: Record<string, string> = {}, packageName = 'main.wxapkg') {
  const root = createProject({
    'main.wxapkg': packWxvpkg({
      '/app-config.json': JSON.stringify({ pages: ['pages/index'], subPackages: [] }),
      '/app-service.js': 'App({});',
      '/app-wxss.js': 'var template=true;',
      '/pages/index.html': '<script></script>',
      ...extra
    }),
    'manifest.json': { appid: 'wx0000000000000001', version: '1', packages: [{ name: packageName, kind: 'code' }] }
  });
  directories.push(root);
  const output = path.join(root, 'output');
  const run = () =>
    spawnSync(process.execPath, [path.join(REPO_ROOT, 'scripts/import-wxapkg.mjs'), path.join(root, 'manifest.json'), '--out', output], {
      encoding: 'utf8'
    });
  return { root, output, run };
}

describe('发布包导入的边界', () => {
  it('旧版 page-frame.html 内联脚本转为模板入口，拒绝缺失的外链脚本', () => {
    const { root, output, run } = fixture();
    const write = (html: string) =>
      fs.writeFileSync(
        path.join(root, 'main.wxapkg'),
        packWxvpkg({
          '/app-config.json': JSON.stringify({ pages: ['pages/index'] }),
          '/app-service.js': 'App({});',
          '/page-frame.html': html,
          '/pages/index.html': ''
        })
      );
    write('<script src="missing.js"></script>');
    expect(run().status).toBe(1);
    expect(fs.existsSync(output)).toBe(false);
    write('<script>var value=1</script><script>value++</script>');
    expect(run().status).toBe(0);
    expect(fs.readFileSync(path.join(output, 'page-frame.js'), 'utf8')).toBe('var value=1\n;\nvalue++');
    expect(JSON.parse(fs.readFileSync(path.join(output, 'wxa.compiled.json'), 'utf8'))).toMatchObject({
      frameFiles: ['page-frame.js'],
      legacyFrames: ['page-frame.html']
    });
  });
  it('生成可重启的项目与编译入口清单，拒绝覆盖已有目录', () => {
    const { output, run } = fixture();
    expect(run().status).toBe(0);
    expect(JSON.parse(fs.readFileSync(path.join(output, 'wxa.compiled.json'), 'utf8'))).toMatchObject({
      format: 1,
      serviceFiles: ['app-service.js'],
      frameFiles: ['app-wxss.js']
    });
    expect(run().status).toBe(1);
    expect(fs.readFileSync(path.join(output, 'app-service.js'), 'utf8')).toBe('App({});');
  });

  it.each(['../escape.js', '/../../escape.js', '/bad\\file.js'])('拒绝包内越界路径，失败时清理中间目录：%s', name => {
    const { root, output, run } = fixture({ [name]: 'bad' });
    expect(run().status).toBe(1);
    expect(fs.existsSync(output)).toBe(false);
    expect(fs.readdirSync(root).filter(file => file.includes('.import-'))).toEqual([]);
    expect(fs.existsSync(path.join(root, 'escape.js'))).toBe(false);
  });

  it('备份 manifest 的包路径也不能越过备份目录', () => {
    const { output, run } = fixture({}, '../main.wxapkg');
    expect(run().status).toBe(1);
    expect(fs.existsSync(output)).toBe(false);
  });

  it('缺失的业务页面明确失败，在线插件页面可留待后续获取', () => {
    const { root, output, run } = fixture({ '/app-config.json': JSON.stringify({ pages: ['pages/missing'] }) });
    expect(run().stderr).toContain('缺少页面');
    expect(fs.existsSync(output)).toBe(false);
    fs.writeFileSync(
      path.join(root, 'main.wxapkg'),
      packWxvpkg({
        '/app-config.json': JSON.stringify({ pages: ['pages/index', 'part/__plugin__/wx0000000000000002/page'] }),
        '/app-service.js': 'App({});',
        '/app-wxss.js': 'var template=true;',
        '/pages/index.html': ''
      })
    );
    expect(run().status).toBe(0);
  });
});
