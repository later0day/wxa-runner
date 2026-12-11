/** Local maintenance only: requires the platform database/key, never resets an admin password. */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { createHash, randomBytes } from 'node:crypto';
import { pathToFileURL } from 'node:url';

export async function withPlatformOperator(run, options = {}) {
  const directory = path.resolve(options.directory || process.env.WXA_PLATFORM_DATA_DIR || '/root/wxa/platform-data');
  const base = new URL(options.base || process.env.WXA_PLATFORM_URL || 'http://127.0.0.1:13000/');
  if (!['127.0.0.1', 'localhost', '[::1]'].includes(base.hostname) || !['http:', 'https:'].includes(base.protocol))
    throw new Error('Local maintenance requires a loopback platform URL');
  for (const name of ['platform.sqlite', 'secret.key'])
    if (!fs.existsSync(path.join(directory, name))) throw new Error('Existing platform data/key required');
  const temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'wxa-platform-operator-'));
  const modulePath = path.join(temporary, 'store.mjs');
  const { build } = createRequire(new URL('../../packages/core/package.json', import.meta.url))('esbuild');
  await build({
    entryPoints: [path.resolve('packages/core/src/platform/store.ts')],
    outfile: modulePath,
    bundle: true,
    platform: 'node',
    format: 'esm',
    logLevel: 'silent'
  });
  const { PlatformStore } = await import(pathToFileURL(modulePath).href);
  const store = new PlatformStore(directory);
  store.db.exec('PRAGMA busy_timeout=5000');
  const token = randomBytes(32).toString('hex');
  const sessionId = createHash('sha256').update(token).digest('hex');
  store.put('sessions', { id: sessionId, expires: Date.now() + 3600000, source: 'local-authorized-maintenance' });
  const api = async (route, method = 'GET', body) => {
    const response = await fetch(new URL('/api/platform/v1/' + route, base), {
      method,
      headers: { cookie: 'wxa_admin=' + token, ...(body === undefined ? {} : { 'content-type': 'application/json' }) },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      signal: AbortSignal.timeout(60000)
    });
    const result = await response.json();
    if (!response.ok) throw new Error('Platform API ' + route + ': ' + (result.error || response.status));
    return result;
  };
  try {
    if (!(await api('auth')).authenticated) throw new Error('Maintenance session not accepted');
    return await run({ api, store, token, base: base.origin });
  } finally {
    store.remove('sessions', sessionId);
    store.close();
    fs.rmSync(temporary, { recursive: true, force: true });
  }
}
