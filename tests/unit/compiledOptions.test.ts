import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { afterAll, describe, expect, it } from 'vitest';
import { CompiledAppBuilder } from '../../packages/core/src/project/CompiledAppBuilder';
import { MiniProgram } from '../../packages/core/src/project/MiniProgram';
import { createProject } from '../helpers';

describe('versioned compiled build repairs', () => {
  const root = createProject({
    'project.config.json': { appid: 'wx0000000000000001' },
    'app.json': { pages: ['pages/index/index'] },
    'wxa.compiled.json': {
      format: 1,
      version: '1',
      serviceFiles: ['app-service.js', 'part/app-service.js'],
      frameFiles: ['app-wxss.js'],
      plugins: []
    },
    'app-config.json': { pages: ['pages/index/index'], page: {} },
    'app-service.js': 'define("shared/value.js",function(require,module){module.exports=42;});',
    'part/app-service.js': '',
    'app-wxss.js': 'globalThis.viewLabel="original view";'
  });
  afterAll(() => fs.rmSync(root, { recursive: true, force: true }));
  it('rejects a repair intended for another build version', () => {
    expect(() => new CompiledAppBuilder(new MiniProgram(root), { version: '2' })).toThrow('版本不匹配');
  });
  it('requires actual declared dependency packages', () => {
    expect(() => new CompiledAppBuilder(new MiniProgram(root), { dependencies: { part: ['absent'] } })).toThrow('未声明分包');
  });
  it('rejects unknown packages for lazy page entries', () => {
    expect(() => new CompiledAppBuilder(new MiniProgram(root), { lazyPageEntries: ['absent'] })).toThrow('未声明分包');
  });
  it('requires real module definitions for alias targets, not similar basenames', () => {
    expect(() => new CompiledAppBuilder(new MiniProgram(root), { moduleAliases: { 'old.js': 'missing/value.js' } })).toThrow(
      '没有真实模块定义'
    );
    const builder = new CompiledAppBuilder(new MiniProgram(root), { version: '1', moduleAliases: { 'old.js': 'shared/value.js' } });
    expect(builder.service('app-service.js')).toContain('shared/value.js');
    builder.dispose();
  });
  it('initializers must belong to their declared package and really exist', () => {
    expect(() => new CompiledAppBuilder(new MiniProgram(root), { initializers: { absent: ['shared/value.js'] } })).toThrow('未声明分包');
    expect(() => new CompiledAppBuilder(new MiniProgram(root), { initializers: { part: ['shared/value.js'] } })).toThrow(
      '没有同包真实模块定义'
    );
    const builder = new CompiledAppBuilder(new MiniProgram(root), { initializers: { __APP__: ['shared/value.js'] } });
    expect(builder.service('app-service.js')).toContain('shared/value.js');
    builder.dispose();
  });
  it('only repairs an exact build and keeps original imported files intact', () => {
    const original = fs.readFileSync(root + '/app-service.js', 'utf8');
    const patch = {
      file: 'app-service.js',
      sha256: createHash('sha256').update(original).digest('hex'),
      replacements: [{ from: 'module.exports=42', to: 'module.exports="$&42"' }]
    };
    expect(() => new CompiledAppBuilder(new MiniProgram(root), { servicePatches: [patch] })).toThrow('限定版本');
    expect(() => new CompiledAppBuilder(new MiniProgram(root), { version: '1', servicePatches: [{ ...patch, sha256: 'wrong' }] })).toThrow(
      '哈希不匹配'
    );
    expect(
      () => new CompiledAppBuilder(new MiniProgram(root), { version: '1', servicePatches: [{ ...patch, file: '../app-service.js' }] })
    ).toThrow('未声明');
    expect(() => new CompiledAppBuilder(new MiniProgram(root), { version: '1', servicePatches: [patch, patch] })).toThrow('重复');
    const builder = new CompiledAppBuilder(new MiniProgram(root), { version: '1', servicePatches: [patch] });
    expect(builder.service(patch.file)).toContain('module.exports="$&42"');
    expect(builder.service(patch.file)).not.toContain(patch.sha256);
    expect(fs.readFileSync(root + '/app-service.js', 'utf8')).toBe(original);
    builder.dispose();
  });
  it('guards compiled view repairs and preserves the original view file', () => {
    const original = fs.readFileSync(root + '/app-wxss.js', 'utf8');
    const patch = {
      file: 'app-wxss.js',
      sha256: createHash('sha256').update(original).digest('hex'),
      replacements: [{ from: 'original view', to: 'repaired view' }]
    };
    expect(() => new CompiledAppBuilder(new MiniProgram(root), { framePatches: [patch] })).toThrow('限定版本');
    for (const invalid of [
      { ...patch, sha256: 'wrong' },
      { ...patch, file: 'app-service.js' },
      { ...patch, replacements: [{ from: 'absent', to: '' }] }
    ])
      expect(() => new CompiledAppBuilder(new MiniProgram(root), { version: '1', framePatches: [invalid] })).toThrow();
    expect(() => new CompiledAppBuilder(new MiniProgram(root), { version: '1', framePatches: [patch, patch] })).toThrow('重复');
    const builder = new CompiledAppBuilder(new MiniProgram(root), { version: '1', framePatches: [patch] });
    expect(builder.frame('app-wxss.js')).toContain('repaired view');
    expect(fs.readFileSync(root + '/app-wxss.js', 'utf8')).toBe(original);
    expect(builder.service('app-service.js')).not.toContain('framePatches');
    builder.dispose();
  });
  it('rejects absent, empty and ambiguous source matches', () => {
    const original = fs.readFileSync(root + '/app-service.js', 'utf8');
    const patch = { file: 'app-service.js', sha256: createHash('sha256').update(original).digest('hex') };
    for (const from of ['', 'missing source', 'e']) {
      expect(
        () =>
          new CompiledAppBuilder(new MiniProgram(root), { version: '1', servicePatches: [{ ...patch, replacements: [{ from, to: '' }] }] })
      ).toThrow('精确匹配一次');
    }
    expect(() => new CompiledAppBuilder(new MiniProgram(root), { version: '1', servicePatches: [{ ...patch, replacements: [] }] })).toThrow(
      '没有替换项'
    );
  });
});
