import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, describe, it, expect } from 'vitest';
import * as tar from '../../packages/core/node_modules/tar';
import { prepareImportedProject } from '../../packages/core/src/platform/importer';
import { packWxvpkg, REPO_ROOT } from '../helpers';
const roots: string[] = [];
function fixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'wxa-raw-import-'));
  roots.push(root);
  const raw = path.join(root, 'payload');
  fs.mkdirSync(raw);
  const appid = 'wx0123456789abcdef',
    pages = ['pages/index/index', 'part/detail'];
  fs.writeFileSync(
    path.join(raw, appid + '_main_1.wxapkg'),
    packWxvpkg({
      '/app-config.json': JSON.stringify({ pages, subPackages: [{ root: 'part', pages: ['detail'] }] }),
      '/app-service.js': 'define("app.js",function(){});',
      '/page-frame.js': '/* compiled templates */',
      '/pages/index/index.html': '<body></body>'
    })
  );
  fs.writeFileSync(
    path.join(raw, appid + '_part_1.wxapkg'),
    packWxvpkg({
      '/part/app-service.js': '/* compiled part */',
      '/part/page-frame.js': '/* compiled templates */',
      '/part/detail.html': '<body></body>'
    })
  );
  fs.writeFileSync(path.join(raw, appid + '_1.idx'), JSON.stringify(pages));
  return { root, raw, appid };
}
afterAll(() => roots.forEach(root => fs.rmSync(root, { recursive: true, force: true })));
describe('existing importer adapter', () => {
  it('imports main + subpackage + pagesidx through the existing catalog importer', async () => {
    const f = fixture(),
      project = await prepareImportedProject(f.root, { appid: f.appid, version: '1' }, REPO_ROOT, f.raw);
    const meta = JSON.parse(fs.readFileSync(path.join(project, 'wxa.compiled.json'), 'utf8'));
    expect(meta.serviceFiles).toEqual(['app-service.js', 'part/app-service.js']);
    expect(fs.existsSync(path.join(project, 'part/detail.html'))).toBe(true);
  });
  it('imports a backup archive and rejects missing subpackages with a concrete reason', async () => {
    const f = fixture(),
      archive = path.join(f.root, 'backup.tar.gz');
    await tar.c({ gzip: true, file: archive, cwd: f.raw }, fs.readdirSync(f.raw));
    const project = await prepareImportedProject(path.join(f.root, 'work'), { appid: f.appid, version: '1' }, REPO_ROOT, archive);
    expect(fs.existsSync(path.join(project, 'wxa.compiled.json'))).toBe(true);
    fs.rmSync(path.join(f.raw, f.appid + '_part_1.wxapkg'));
    await expect(prepareImportedProject(path.join(f.root, 'bad'), { appid: f.appid, version: '1' }, REPO_ROOT, f.raw)).rejects.toThrow(
      /分包不完整/
    );
  });
});
