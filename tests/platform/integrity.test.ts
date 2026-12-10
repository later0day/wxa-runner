import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { afterEach, describe, expect, it } from 'vitest';
import { packageIntegrity } from '../../packages/core/src/platform/integrity';
import { PlatformServer } from '../../packages/core/src/platform/PlatformServer';

const provider = 'wx1234567890abcdef';
const factory = `definePlugin('plugin://${provider}', function(define, require, module) {
  define('index.js', function(require, module) { module.exports = { embedded: true }; });
  module.exports = function() { return require('index.js'); };
});`;
const directories: string[] = [];
const temporary = () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wxa-integrity-'));
  directories.push(dir);
  return dir;
};
afterEach(() => directories.splice(0).forEach(dir => fs.rmSync(dir, { recursive: true, force: true })));
function compiled(owner = '') {
  const root = temporary(),
    prefix = owner ? owner + '/' : '';
  const write = (name: string, content: any) => {
    const file = path.join(root, name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, typeof content === 'string' ? content : JSON.stringify(content));
  };
  const meta = { serviceFiles: [prefix + 'app-service.js'], frameFiles: [prefix + 'page-frame.js'] };
  write('wxa.compiled.json', meta);
  write('app-config.json', {
    pages: ['index'],
    plugins: { hello: { provider, version: '1.0.0', subpackage: owner ? '/' + owner + '/' : '__APP__' } }
  });
  write('index.html', 'page');
  write(prefix + 'app-service.js', factory);
  write(prefix + 'page-frame.js', `var templates = '${provider}';`);
  write(prefix + '__plugin__/' + provider + '/plugin.json', { pages: {} });
  return { root, write, meta, prefix };
}
describe('compiled embedded plugin integrity', () => {
  it.each(['', 'sub/nested'])('accepts original registration and frame in owner %s', owner => {
    expect(packageIntegrity(compiled(owner).root)).toMatchObject({ state: 'complete', issues: [] });
  });
  it.each([
    'comment',
    'string',
    'empty',
    'missing-export',
    'wrong-provider',
    'wrong-owner',
    'missing-manifest',
    'missing-frame',
    'invalid-manifest'
  ])('rejects incomplete or misleading evidence: %s', kind => {
    const f = compiled('sub');
    if (kind === 'missing-export')
      f.write('sub/app-service.js', factory.replace("module.exports = function() { return require('index.js'); };", ''));
    if (kind === 'comment') f.write('sub/app-service.js', '/*' + factory + '*/');
    if (kind === 'string') f.write('sub/app-service.js', JSON.stringify(factory));
    if (kind === 'empty') f.write('sub/app-service.js', `definePlugin('plugin://${provider}', function() {});`);
    if (kind === 'wrong-provider') f.write('sub/app-service.js', factory.replace(provider, 'wx0000000000000000'));
    if (kind === 'wrong-owner')
      f.write('app-config.json', { pages: ['index'], plugins: { hello: { provider, subpackage: '../outside' } } });
    if (kind === 'missing-manifest') fs.unlinkSync(path.join(f.root, `sub/__plugin__/${provider}/plugin.json`));
    if (kind === 'missing-frame') fs.unlinkSync(path.join(f.root, 'sub/page-frame.js'));
    if (kind === 'invalid-manifest') f.write(`sub/__plugin__/${provider}/plugin.json`, '{broken');
    expect(packageIntegrity(f.root).issues).toContain('缺少插件 ' + provider);
  });
  it('retains standalone plugin cache checks', () => {
    const f = compiled();
    f.write('app-service.js', '');
    f.write('wxa.compiled.json', { ...f.meta, plugins: [{ provider, files: ['plugin.js'] }] });
    expect(packageIntegrity(f.root).issues).toContain(`缺少文件 __plugin_cache__/${provider}/plugin.js`);
    f.write(`__plugin_cache__/${provider}/plugin.js`, 'original plugin');
    expect(packageIntegrity(f.root).state).toBe('complete');
  });
  it('migrates only obsolete plugin diagnoses and preserves identities and business reports across restarts', async () => {
    const f = compiled('sub'),
      dataDirectory = temporary();
    const options = { dataDirectory, catalog: { format: 1 as const, apps: [] }, port: 0 };
    let server = new PlatformServer(options);
    const historical = { business: 'failed', errors: ['existing compatibility problem'] };
    const old = {
      projectPath: f.root,
      kind: 'miniprogram',
      state: 'blocked',
      integrity: { state: 'incomplete', issues: ['缺少插件 ' + provider] },
      error: '缺少插件 ' + provider,
      validation: historical,
      compatibility: { business: '未确认' }
    };
    server.store.put('packages', { ...old, id: 'correctable' });
    server.store.put('packages', { ...old, id: 'independent', error: '下载失败' });
    server.store.remove('migrations', 'embedded-plugins-v1');
    await server.close();
    server = new PlatformServer(options);
    try {
      expect(server.store.get('packages', 'correctable')).toMatchObject({
        id: 'correctable',
        state: 'ready',
        error: '',
        validation: historical,
        compatibility: old.compatibility
      });
      expect(server.store.get('packages', 'independent')).toMatchObject({ state: 'blocked', error: '下载失败', validation: historical });
      expect(server.store.get('migrations', 'embedded-plugins-v1')).toBeTruthy();
    } finally {
      await server.close();
    }
  });
});
