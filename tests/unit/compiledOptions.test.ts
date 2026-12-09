import fs from 'node:fs';
import { afterAll, describe, expect, it } from 'vitest';
import { CompiledAppBuilder } from '../../packages/core/src/project/CompiledAppBuilder';
import { MiniProgram } from '../../packages/core/src/project/MiniProgram';
import { createProject } from '../helpers';

describe('versioned compiled build repairs', () => {
  const root = createProject({
    'project.config.json': { appid: 'wx0000000000000001' },
    'app.json': { pages: ['pages/index/index'] },
    'wxa.compiled.json': { format: 1, version: '1', serviceFiles: ['app-service.js', 'part/app-service.js'], frameFiles: [], plugins: [] },
    'app-config.json': { pages: ['pages/index/index'], page: {} },
    'app-service.js': 'define("shared/value.js",function(require,module){module.exports=42;});',
    'part/app-service.js': ''
  });
  afterAll(() => fs.rmSync(root, { recursive: true, force: true }));
  it('rejects a repair intended for another build version', () => {
    expect(() => new CompiledAppBuilder(new MiniProgram(root), { version: '2' })).toThrow('版本不匹配');
  });
  it('requires actual declared dependency packages', () => {
    expect(() => new CompiledAppBuilder(new MiniProgram(root), { dependencies: { part: ['absent'] } })).toThrow('未声明分包');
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
});
