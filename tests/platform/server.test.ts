import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import WebSocket from 'ws';
import { beforeEach, afterEach, describe, it, expect } from 'vitest';
import { PlatformServer } from '../../packages/core/src/platform/PlatformServer';
import { capabilities } from '../../packages/core/src/platform/capabilities';
import { captureFixture } from './deviceCapture.fixture';
import { createProject, REPO_ROOT } from '../helpers';
const appid = 'wx0123456789abcdef';
const template = {
  name: 'Phone',
  userAgent: 'Device UA',
  systemInfo: {
    brand: 'iPhone',
    model: 'iPhone 13',
    platform: 'ios',
    system: 'iOS 15',
    screenWidth: 390,
    screenHeight: 844,
    pixelRatio: 3,
    statusBarHeight: 47,
    version: '8.0.40'
  },
  network: '5g',
  memorySize: 6144
};
export function projectFiles() {
  return {
    'project.config.json': { appid },
    'app.json': { pages: ['pages/index/index'] },
    'app.js': 'App({})',
    'pages/index/index.json': {},
    'pages/index/index.js': 'Page({data:{title:"平台隔离测试"}})',
    'pages/index/index.wxml': '<view>{{title}}</view>',
    'pages/index/index.wxss': ''
  };
}
let server: PlatformServer,
  base: string,
  cookie: string,
  root: string,
  project: string,
  otherServers: http.Server[] = [];
async function call(p: string, method = 'GET', body?: any, auth = true) {
  const init: RequestInit = { method, headers: { ...(auth ? { cookie } : {}), ...(body ? { 'content-type': 'application/json' } : {}) } };
  if (body !== undefined) init.body = JSON.stringify(body);
  const r = await fetch(base + '/api/platform/v1/' + p, init);
  return { status: r.status, data: await r.json(), headers: r.headers };
}
async function job(job: any) {
  for (let i = 0; i < 500; i++) {
    const r = await call('jobs/' + job.id);
    if (['failed', 'completed'].includes(r.data.state)) return r.data;
    await new Promise(r => setTimeout(r, 20));
  }
  throw new Error('job timeout');
}
async function device() {
  const pkg = (await call('packages')).data[0],
    fp = (await call('fingerprints', 'POST', template)).data;
  return (await call('devices', 'POST', { name: '测试设备', packageId: pkg.id, fingerprintId: fp.id, direct: true, wxid: 'wxid_A' })).data;
}
function options() {
  return {
    dataDirectory: root,
    importerRoot: REPO_ROOT,
    catalog: {
      format: 1 as const,
      apps: [{ appid, name: '测试应用', state: 'ready' as const, kind: 'miniprogram' as const, version: '1', projectPath: project }]
    },
    port: 0,
    host: '127.0.0.1',
    baseLibVersion: '3.18.2',
    runtimeDir: process.env.WXA_RUNTIME_DIR || path.join(REPO_ROOT, 'packages/core/dist/runtime'),
    logger: { log: () => {}, warn: () => {}, error: () => {} }
  };
}
beforeEach(async () => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'wxa-platform-'));
  project = createProject(projectFiles());
  server = new PlatformServer(options());
  base = await server.start();
  const r = await call('auth/setup', 'POST', { username: 'admin', password: 'test-platform-strong-password' }, false);
  cookie = r.headers.get('set-cookie')!.split(';')[0];
});
afterEach(async () => {
  await server.close();
  for (const s of otherServers) {
    s.closeAllConnections();
    await new Promise(r => s.close(r));
  }
  otherServers = [];
  fs.rmSync(root, { recursive: true, force: true });
  fs.rmSync(project, { recursive: true, force: true });
});
describe('platform management', () => {
  it('stores appid-only code configuration encrypted and hides Authorization in settings responses', async () => {
    const codeApi = {
      url: 'https://127.0.0.1:5002/code',
      method: 'GET',
      timeoutMs: 70000,
      requireWxid: false,
      allowInsecureTls: true,
      headers: { Authorization: 'Bearer fixture-server-secret' }
    };
    const saved = await call('settings', 'PUT', { codeApi });
    expect(saved.status).toBe(200);
    const settings = (await call('settings')).data;
    expect(settings.codeApi).toMatchObject({
      url: codeApi.url,
      method: 'GET',
      timeoutMs: 70000,
      requireWxid: false,
      allowInsecureTls: true,
      hasHeaders: true
    });
    expect(JSON.stringify(settings)).not.toContain('fixture-server-secret');
    expect(settings).not.toHaveProperty('codeApiEncrypted');
    expect(server.settings().codeApiEncrypted).not.toContain('fixture-server-secret');
    expect((await call('settings', 'PUT', { codeApi: { timeoutMs: 120001 } })).status).toBe(400);
    expect((await call('settings', 'PUT', { codeApi: { allowInsecureTls: 'true' } })).status).toBe(400);
    // UI saves a masked public URL and omits secret headers; the stored secret is retained.
    expect((await call('settings', 'PUT', { codeApi: { ...settings.codeApi, codePath: 'code' } })).status).toBe(200);
    const stored = JSON.parse(server.store.decrypt(server.settings().codeApiEncrypted));
    expect(stored.headers.Authorization).toBe('Bearer fixture-server-secret');
  });
  it('authenticates the independent heartbeat socket by admin, origin, live lease and claimed controller', async () => {
    const d = await device();
    const started = (await call('devices/' + d.id + '/start', 'POST', { owner: 'heartbeat-owner' })).data;
    const client = '12345678-1234-1234-1234-123456789abc';
    await fetch(base + started.url + '__platform__/claim', {
      method: 'POST',
      headers: { cookie, 'content-type': 'application/json' },
      body: JSON.stringify({ client })
    });
    const url = base.replace('http:', 'ws:') + started.url + '__platform__/heartbeat-ws?client=' + client;
    const rejected = (target: string, headers: Record<string, string>) =>
      new Promise(resolve => {
        const ws = new WebSocket(target, { headers });
        ws.on('error', () => resolve(true));
        ws.on('open', () => {
          ws.close();
          resolve(false);
        });
      });
    expect(await rejected(url, { origin: base })).toBe(true);
    expect(await rejected(url, { cookie, origin: 'https://attacker.invalid' })).toBe(true);
    expect(await rejected(url.replace(client, '12345678-1234-1234-1234-123456789abd'), { cookie, origin: base })).toBe(true);
    const ws = new WebSocket(url, { headers: { cookie, origin: base } });
    await new Promise<void>((resolve, reject) => {
      ws.once('open', resolve);
      ws.once('error', reject);
    });
    const live = (server as any).runners.get(d.id);
    for (const owner of live.owners.values()) owner.seen = Date.now() - 20000;
    for (const client of live.clients.values()) client.seen = Date.now() - 20000;
    live.seen = Date.now() - 20000;
    const ping = new Promise(resolve => ws.once('ping', resolve));
    await (server as any).tick();
    await ping;
    for (let i = 0; i < 50 && Date.now() - live.seen > 1000; i++) await new Promise(resolve => setTimeout(resolve, 10));
    expect(Date.now() - live.seen).toBeLessThan(1000);
    const ack = new Promise(resolve => ws.once('message', data => resolve(data.toString())));
    ws.send('heartbeat');
    expect(await ack).toBe('ok');
    const write = (id: number, body: any) =>
      new Promise<any>(resolve => {
        const onMessage = (data: any) => {
          const message = JSON.parse(data.toString());
          if (message.type === 'storage-ack' && message.id === id) {
            ws.off('message', onMessage);
            resolve(message);
          }
        };
        ws.on('message', onMessage);
        ws.send(JSON.stringify({ type: 'storage', id, snapshot: JSON.stringify(body) }));
      });
    expect(await write(1, { __wxaSnapshot: true, sequence: 1, values: { key: 'confirmed-control-value' } })).toMatchObject({
      ok: true,
      id: 1
    });
    expect(server.store.get('storage', d.id)?.values).toEqual({ key: 'confirmed-control-value' });
    expect(await write(2, { __wxaSnapshot: true, sequence: 1, values: { key: 'stale' } })).toMatchObject({ ok: false });
    expect(await write(3, { __wxaSnapshot: true, sequence: 2, values: { key: { invalid: true } } })).toMatchObject({ ok: false });
    expect(server.store.get('storage', d.id)?.values).toEqual({ key: 'confirmed-control-value' });
    expect(await write(4, { __wxaSnapshot: true, sequence: 2, values: { key: 'x'.repeat(4096) } })).toMatchObject({ ok: true });

    const closed = new Promise(resolve => ws.once('close', resolve));
    await call('devices/' + d.id + '/stop', 'POST', {});
    expect(await closed).toBe(4001);
    expect(await rejected(url, { cookie, origin: base })).toBe(true);
  });
  it('allows startup and reconnect grace, but reclaims a genuinely abandoned claimed lease', async () => {
    const d = await device();
    const started = (await call('devices/' + d.id + '/start', 'POST', { owner: 'slow-start-owner' })).data;
    const live = (server as any).runners.get(d.id);
    for (const owner of live.owners.values()) owner.seen = Date.now() - 20000;
    for (const client of live.clients.values()) client.seen = Date.now() - 20000;
    live.seen = Date.now() - 20000;
    await (server as any).tick();
    expect((await call('devices/' + d.id)).data.state).toBe('previewing');
    await fetch(base + started.url + '__platform__/claim', {
      method: 'POST',
      headers: { cookie, 'content-type': 'application/json' },
      body: JSON.stringify({ client: 'slow-start-client' })
    });
    for (const owner of live.owners.values()) owner.seen = Date.now() - 20000;
    for (const client of live.clients.values()) client.seen = Date.now() - 20000;
    live.seen = Date.now() - 20000;
    await (server as any).tick();
    expect((await call('devices/' + d.id)).data.state).toBe('previewing');
    for (const owner of live.owners.values()) owner.seen = Date.now() - 46000;
    for (const client of live.clients.values()) client.seen = Date.now() - 46000;
    await (server as any).tick();
    expect((await call('devices/' + d.id)).data).toMatchObject({ state: 'stopped', lastStopReason: 'heartbeat-timeout' });
  });
  it('shares a lease, merges per-client storage, releases only its owner and expires abandoned participants independently', async () => {
    const d = await device();
    const [startA, startB] = await Promise.all([
      call('devices/' + d.id + '/start', 'POST', { owner: 'shared-owner-A' }),
      call('devices/' + d.id + '/start', 'POST', { owner: 'shared-owner-B' })
    ]);
    expect([startA.status, startB.status]).toEqual([200, 200]);
    const first = startA.data,
      second = startB.data;
    expect(second.lease).toBe(first.lease);
    expect(second.isolatedUrl).toContain('__wxa_participant=shared-owner-B');
    expect((await call('devices/' + d.id)).data.previewParticipants).toBe(2);
    const request = async (tail: string, body: any) => {
      const response = await fetch(base + first.url + '__platform__/' + tail, {
        method: 'POST',
        headers: { cookie, 'content-type': 'application/json' },
        body: JSON.stringify(body)
      });
      return { status: response.status, data: await response.json() };
    };
    const A = '12345678-1234-1234-1234-123456789aaa',
      B = '12345678-1234-1234-1234-123456789bbb';
    expect((await request('claim', { client: A, owner: 'shared-owner-A' })).status).toBe(200);
    expect((await request('claim', { client: B, owner: 'shared-owner-B' })).status).toBe(200);
    expect((await request('claim', { client: 'unknown-client', owner: 'unknown-owner' })).status).toBe(400);
    const patch = (client: string, sequence: number, changes: any) => request('storage', { __wxaPatch: true, client, sequence, changes });
    expect((await patch(A, 1, { a: 'A', same: 'first' })).status).toBe(200);
    expect((await patch(B, 1, { b: 'B', same: 'second' })).status).toBe(200);
    expect(server.store.get('storage', d.id)?.values).toEqual({ a: 'A', b: 'B', same: 'second' });
    expect((await patch(B, 1, { b: 'B', same: 'second' })).status).toBe(200); // lost acknowledgement retry
    expect((await patch(A, 1, { a: 'obsolete' })).status).toBe(400);
    expect((await request('storage', { __wxaSnapshot: true, sequence: 99, values: {} })).status).toBe(400);
    expect((await patch(B, 2, { a: null })).status).toBe(200);
    expect((await patch(A, 2, { invalid: {} })).status).toBe(400);
    expect((await patch(A, 2, JSON.parse('{"__proto__":"safe-value"}'))).status).toBe(200);
    expect(server.store.get('storage', d.id)?.values).toEqual(JSON.parse('{"b":"B","same":"second","__proto__":"safe-value"}'));
    await call('devices/' + d.id + '/release', 'POST', { owner: 'shared-owner-A', lease: first.lease });
    expect((await call('devices/' + d.id)).data.state).toBe('previewing');
    expect((await patch(A, 3, { revoked: 'no' })).status).toBe(400);
    expect((await patch(B, 3, { continued: 'yes' })).status).toBe(200);
    await call('devices/' + d.id + '/start', 'POST', { owner: 'abandoned-owner' });
    await request('claim', { client: 'abandoned-client', owner: 'abandoned-owner' });
    const live = (server as any).runners.get(d.id);
    live.clients.get('abandoned-client').seen = Date.now() - 46000;
    live.owners.get('abandoned-owner').seen = Date.now() - 46000;
    await (server as any).tick();
    expect(live.owners.has('abandoned-owner')).toBe(false);
    expect(live.owners.has('shared-owner-B')).toBe(true);
    expect((await call('devices/' + d.id)).data.state).toBe('previewing');
    await call('devices/' + d.id + '/release', 'POST', { owner: 'shared-owner-B', lease: second.lease });
    expect((await call('devices/' + d.id)).data.state).toBe('stopped');
  });
  it('allows joined localhost manager aliases without removing the first manager origin', async () => {
    const d = await device();
    const first = await server.startDevice(d.id, 'alias-owner-A', false, base);
    const alias = base.replace('127.0.0.1', 'localhost');
    const second = await server.startDevice(d.id, 'alias-owner-B', false, alias);
    expect(second.lease).toBe(first.lease);
    const request = (manager: string) =>
      new Promise<{ status: number; csp: string }>((resolve, reject) => {
        const req = http.get(
          base + first.url,
          {
            headers: {
              host: new URL(first.isolatedUrl).host,
              'sec-fetch-site': 'same-site',
              'sec-fetch-dest': 'iframe',
              referer: manager + '/'
            }
          },
          response => {
            response.resume();
            response.on('end', () => resolve({ status: response.statusCode!, csp: String(response.headers['content-security-policy']) }));
          }
        );
        req.on('error', reject);
      });
    for (const manager of [base, alias]) {
      const response = await request(manager);
      expect(response.status).toBe(200);
      expect(response.csp).toContain(base);
      expect(response.csp).toContain(alias);
    }
    expect((await request('http://attacker.invalid')).status).toBe(403);
  });
  it('waits for the last participant shutdown before admitting a new preview', async () => {
    const d = await device();
    const first = await server.startDevice(d.id, 'shutdown-owner-A');
    const live = (server as any).runners.get(d.id);
    const close = live.server.close.bind(live.server);
    let unblock!: () => void;
    const barrier = new Promise<void>(resolve => {
      unblock = resolve;
    });
    live.server.close = async () => {
      await barrier;
      await close();
    };
    const stopping = server.stopDevice(d.id);
    let joined = false;
    const start = server.startDevice(d.id, 'shutdown-owner-B').then(result => {
      joined = true;
      return result;
    });
    await new Promise(resolve => setTimeout(resolve, 20));
    expect(joined).toBe(false);
    unblock();
    await stopping;
    expect((await start).lease).not.toBe(first.lease);
    expect((await call('devices/' + d.id)).data.state).toBe('previewing');
  });
  it('protects coverage and computes it from actual templates without starting a device', async () => {
    expect((await call('fingerprint-coverage', 'GET', undefined, false)).status).toBe(401);
    const fp = (await call('fingerprints', 'POST', template)).data;
    const c = await call('fingerprint-coverage?templateId=' + fp.id);
    expect(c.status).toBe(200);
    expect(c.data.summary.tableRows).toBe(541);
    expect(c.data.summary.selectedTemplates).toBe(1);
    expect(c.data.pddSlots).toHaveLength(46);
    expect((await call('devices')).data).toHaveLength(0);
  });
  it('keeps public reference provenance through CRUD and copy without marking it as a device capture', async () => {
    const reference = JSON.parse(fs.readFileSync(path.resolve('config/fingerprints/iphone12-reference/fingerprint.json'), 'utf8'));
    const saved = (await call('fingerprints', 'POST', reference)).data;
    expect(saved.reference.attestation).toBe('not-device-capture');
    expect(saved.capture).toBeUndefined();
    const copy = (await call('fingerprints/' + saved.id + '/copy', 'POST', {})).data;
    expect(copy.reference).toEqual(saved.reference);
    const edited = (await call('fingerprints/' + saved.id, 'PUT', { systemInfo: { ...saved.systemInfo, fontSizeSetting: 22 } })).data;
    expect(edited.reference.editedAfterImport).toBe(true);
    expect((await call('fingerprints')).data.find((r: any) => r.id === saved.id).reference.csvSHA256).toBe(reference.reference.csvSHA256);
  });
  it('persists explicitly selected environment simulation per device and refuses proxy location on direct devices', async () => {
    const d = await device();
    expect(
      (await call('devices/' + d.id + '/environment', 'POST', { proxyLocation: true, randomLocalIP: true, randomRecording: true })).status
    ).toBe(400);
    const first = await call('devices/' + d.id + '/environment', 'POST', {
      proxyLocation: false,
      randomLocalIP: true,
      randomRecording: true
    });
    expect(first.status).toBe(200);
    expect(first.data.fingerprint).toEqual(d.fingerprint);
    const second = await call('devices/' + d.id + '/environment', 'POST', {
      proxyLocation: false,
      randomLocalIP: true,
      randomRecording: true
    });
    expect(second.data.environment).toEqual(first.data.environment);
    const active = await call('devices/' + d.id + '/start', 'POST', { owner: 'environment-test' });
    expect(active.status).toBe(200);
    expect(
      (await call('devices/' + d.id + '/environment', 'POST', { proxyLocation: false, randomLocalIP: false, randomRecording: false }))
        .status
    ).toBe(400);
  });
  it('protects snapshot ingestion, validates before writing and binds only explicitly selected stopped devices', async () => {
    const capture = captureFixture();
    const d = await device();
    const before = (await call('fingerprints')).data.length;
    expect((await call('fingerprints/capture/import', 'POST', { capture }, false)).status).toBe(401);
    const bad = structuredClone(capture);
    bad.results.getLocalIPAddress.value.localip = 'invalid';
    expect((await call('fingerprints/capture/import', 'POST', { capture: bad })).status).toBe(400);
    expect((await call('fingerprints/capture/preview', 'POST', { capture })).status).toBe(200);
    expect((await call('fingerprints')).data.length).toBe(before);
    const imported = (await call('fingerprints/capture/import', 'POST', { capture, name: 'Controlled capture' })).data;
    expect(imported.capture.attestation).toBe('client-declared');
    expect((await call('devices/' + d.id)).data.fingerprintId).toBe(d.fingerprintId);
    expect((await call('devices/' + d.id, 'PUT', { fingerprintId: imported.id })).status).toBe(200);
    expect((await call('devices/' + d.id)).data.fingerprint.systemInfo.localIPAddress.localip).toBe('192.0.2.2');
    await call('fingerprints/' + imported.id, 'PUT', { memorySize: 1024 });
    expect((await call('fingerprints/' + imported.id)).data.capture.editedAfterImport).toBe(true);
    expect((await call('devices/' + d.id)).data.fingerprint.memorySize).toBe(6144);
    await call('devices/' + d.id + '/start', 'POST', { owner: 'capture-owner' });
    expect((await call('devices/' + d.id, 'PUT', { fingerprintId: d.fingerprintId })).status).toBe(400);
    await call('devices/' + d.id + '/stop', 'POST', {});
  });
  it('previews CSV duplicates against saved templates and retains source metadata', async () => {
    const csv =
      'user_agent,system_info,network,memory_size\n' + 'UA,"' + JSON.stringify(template.systemInfo).replaceAll('"', '""') + '",wifi,4096\n';
    const preview = await call('fingerprints/preview', 'POST', { csv });
    expect(preview.data).toMatchObject({ valid: 1, duplicates: 0, newTemplates: 1 });
    expect((await call('fingerprints/import', 'POST', { csv, source: 'acceptance.csv' })).data.imported).toBe(1);
    expect((await call('fingerprints/preview', 'POST', { csv })).data).toMatchObject({
      valid: 1,
      duplicates: 1,
      newTemplates: 0,
      existingTemplates: 1
    });
    const rows = (await call('fingerprints')).data;
    expect((await call('fingerprints/' + rows[0].id)).data.raw.user_agent).toBe('UA');
    expect((await call('batches')).data[0].source).toBe('acceptance.csv');
  });

  it('protects management and preview entry, rejects CSRF, keeps directory honest', async () => {
    expect((await call('devices', 'GET', undefined, false)).status).toBe(401);
    expect((await call('auth/setup', 'POST', { password: 'test-platform-strong-password' }, false)).status).toBe(400);
    const r = await fetch(base + '/api/platform/v1/settings', {
      method: 'PUT',
      headers: { cookie, origin: 'https://attacker.invalid', 'content-type': 'application/json' },
      body: '{}'
    });
    expect(r.status).toBe(403);
    const tools = (await call('tools')).data;
    expect(tools.mcpAvailable).toBe(false);
    expect(tools.tools).toEqual(capabilities);
    for (const tool of capabilities) {
      const methods = (server as any).server
        .listeners('request')[0]
        ._router.stack.find((l: any) => l.regexp?.toString().includes('api\\/platform')).handle.stack;
      expect(
        methods.some((l: any) => l.route?.path === tool.path.replace('/api/platform/v1', '') && l.route.methods[tool.method.toLowerCase()]),
        tool.name
      ).toBe(true);
    }
  });
  it('copies fingerprint snapshots, fixes appid and requires explicit direct connection', async () => {
    const pkg = (await call('packages')).data[0],
      fp = (await call('fingerprints', 'POST', template)).data;
    expect((await call('devices', 'POST', { packageId: pkg.id, fingerprintId: fp.id })).status).toBe(400);
    const d = await device();
    await call('fingerprints/' + d.fingerprintId, 'PUT', { name: 'changed', memorySize: 32 });
    expect((await call('devices/' + d.id)).data.fingerprint.memorySize).toBe(6144);
    expect((await call('devices/' + d.id, 'PUT', { appid: 'wxaaaaaaaaaaaaaaaa' })).status).toBe(400);
    expect((await call('packages/' + d.packageId, 'DELETE')).status).toBe(400);
  });
  it('leases previews, locks running edits, scopes app info and rejects stale control', async () => {
    const d = await device(),
      start = (await call('devices/' + d.id + '/start', 'POST', { owner: 'owner-aaaa' })).data;
    expect(start.url).toContain('/__devices__/' + d.id + '/');
    const info = await (await fetch(base + start.url + '__wxa__/app-info.json?appid=wxaaaaaaaaaaaaaaaa', { headers: { cookie } })).json();
    expect(info.appid, JSON.stringify(info)).toBe(appid);
    expect(info.deviceSession.id).toBe(d.id);
    expect(info.device.fingerprint.userAgent).toBe('Device UA');
    expect((await call('devices/' + d.id, 'PUT', { name: 'no' })).status).toBe(400);
    const joined = (await call('devices/' + d.id + '/start', 'POST', { owner: 'owner-bbbb', takeover: true })).data;
    expect(joined.lease).toBe(start.lease);
    const second = (await call('devices/' + d.id + '/restart', 'POST', { owner: 'owner-bbbb' })).data;
    expect(second.lease).not.toBe(start.lease);
    expect((await fetch(base + start.url + '__platform__/storage', { headers: { cookie } })).status).toBe(409);
    await call('devices/' + d.id + '/stop', 'POST', {});
    expect((await call('devices/' + d.id)).data.state).toBe('stopped');
  });
  it('returns usable public-origin temporary files and rejects another device file session', async () => {
    const d = await device();
    const start = (await call('devices/' + d.id + '/start', 'POST', { owner: 'public-temp-test' })).data;
    const created = await fetch(base + start.url + '__wxa__/tmp/' + d.fileSession + '?type=png', {
      method: 'POST',
      headers: { cookie, 'content-type': 'image/png' },
      body: Buffer.from('temporary-file-fixture')
    });
    expect(created.status).toBe(200);
    const saved = await created.json();
    expect(new URL(saved.url).origin).toBe(new URL(base).origin);
    const read = await fetch(saved.url, { headers: { cookie } });
    expect(read.status).toBe(200);
    expect(await read.text()).toBe('temporary-file-fixture');
    const other = await device();
    const second = (await call('devices/' + other.id + '/start', 'POST', { owner: 'public-temp-other' })).data;
    const cross = await fetch(base + second.url + '__wxa__/tmp/' + d.fileSession + '/' + new URL(saved.url).pathname.split('/').pop(), {
      headers: { cookie }
    });
    expect(cross.ok).toBe(false);
  });
  it('closes an open inspector WebSocket before waiting for HTTP shutdown', async () => {
    const d = await device();
    const start = (await call('devices/' + d.id + '/start', 'POST', { owner: 'shutdown-websocket' })).data;
    const socket = new WebSocket(base.replace(/^http/, 'ws') + start.url + '__wxa__/ws', { headers: { cookie } });
    await new Promise<void>((resolve, reject) => {
      socket.once('open', resolve);
      socket.once('error', reject);
    });
    const closing = server.close();
    let timer: ReturnType<typeof setTimeout>;
    const timedOut = await Promise.race([
      closing.then(() => false),
      new Promise<boolean>(resolve => {
        timer = setTimeout(() => resolve(true), 3000);
      })
    ]);
    clearTimeout(timer!);
    socket.terminate();
    await closing;
    expect(timedOut).toBe(false);
    server = new PlatformServer(options());
    base = await server.start();
    expect((await call('devices/' + d.id)).data.state).toBe('stopped');
  });
  it('backs up before upgrade/reset and restores across server restart', async () => {
    const d = await device(),
      start = (await call('devices/' + d.id + '/start', 'POST', { owner: 'owner-aaaa' })).data;
    await fetch(base + start.url + '__platform__/storage', {
      method: 'POST',
      headers: { cookie },
      body: JSON.stringify({ key: 'value-A' })
    });
    await call('devices/' + d.id + '/stop', 'POST', {});
    const pkg = server.store.get('packages', d.packageId)!;
    const newer = server.store.put('packages', { ...pkg, id: undefined, version: '2' });
    const upgraded = (await call('devices/' + d.id + '/upgrade', 'POST', { packageId: newer.id })).data;
    expect(upgraded.version).toBe('2');
    await call('devices/' + d.id + '/reset-storage', 'POST', {});
    expect((await call('devices/' + d.id + '/storage')).data).toEqual({});
    await call('devices/' + d.id + '/restore', 'POST', { backupId: upgraded.backupId });
    expect((await call('devices/' + d.id)).data.version).toBe('1');
    await server.close();
    server = new PlatformServer(options());
    base = await server.start();
    expect((await call('devices')).data).toHaveLength(1);
    expect((await call('devices/' + d.id + '/storage')).data).toEqual({ key: 'value-A' });
    expect((await call('packages')).data).toHaveLength(2);
  });
  it('imports a source project, deduplicates hashes, reports conflicts and leaves failures out of package repository', async () => {
    const args = { projectPath: project, appid, name: 'Imported', version: '2' };
    const first = await job((await call('packages/import', 'POST', args)).data);
    expect(first.state, first.error).toBe('completed');
    const duplicate = await job((await call('packages/import', 'POST', args)).data);
    expect(duplicate.result).toMatchObject({ duplicate: true, packageId: first.result.id });
    const nextVersion = await job((await call('packages/import', 'POST', { ...args, version: '3' })).data);
    expect(nextVersion.result.version).toBe('3');
    expect(server.store.get('packages', nextVersion.result.id)!.projectPath).toBe(
      server.store.get('packages', first.result.id)!.projectPath
    );
    await call('packages/' + nextVersion.result.id, 'DELETE');
    expect(fs.existsSync(server.store.get('packages', first.result.id)!.projectPath)).toBe(true);
    fs.appendFileSync(path.join(project, 'app.js'), '\n// new content');
    const conflict = await job((await call('packages/import', 'POST', args)).data);
    expect(conflict.result.versionConflict).toBe(true);
    const bad = await job(
      (
        await call('packages/import', 'POST', {
          appid,
          version: '9',
          files: [{ name: 'app.json', data: Buffer.from('{}').toString('base64') }]
        })
      ).data
    );
    expect(bad.state).toBe('failed');
    expect((await call('packages')).data).toHaveLength(3);
    expect(fs.readdirSync(path.join(root, 'imports'))).toEqual([]);
    const backup = (await call('settings/backup', 'POST', {})).data;
    await call('packages/' + first.result.id, 'DELETE');
    await call('settings/restore', 'POST', { backupId: backup.id });
    expect(fs.existsSync(server.store.get('packages', first.result.id)!.projectPath)).toBe(true);
  });
  it('keeps proxy credentials server-side and records failed checks without claiming success', async () => {
    const proxy = (await call('proxies', 'POST', { url: 'http://private-user:private-password@127.0.0.1:1' })).data;
    expect(JSON.stringify(proxy)).not.toContain('private-user');
    expect(JSON.stringify((await call('proxies')).data)).not.toContain('private-password');
    const result = await job((await call('proxies/' + proxy.id + '/check', 'POST', {})).data);
    expect(result.result.ok).toBe(false);
    expect(JSON.stringify(result)).not.toContain('private-password');
    for (let i = 0; i < 2; i++) await job((await call('proxies/' + proxy.id + '/check', 'POST', {})).data);
    expect((await call('proxies/' + proxy.id)).data).toMatchObject({ health: 'unhealthy', failures: 3 });
  });
});

it('serves configured remote origins with host-only secure auth and refuses direct devices', async () => {
  const remoteFetch = (url: string, init: RequestInit = {}) =>
    new Promise<Response>((resolve, reject) => {
      const request = http.request(url, { method: init.method || 'GET', headers: init.headers as any }, response => {
        const chunks: Buffer[] = [];
        response.on('data', chunk => chunks.push(chunk));
        response.on('end', () =>
          resolve(
            new Response(response.statusCode === 204 ? null : Buffer.concat(chunks), {
              status: response.statusCode,
              headers: response.headers as any
            })
          )
        );
      });
      request.on('error', reject);
      request.end(init.body as any);
    });
  const d = await device();
  const proxy = (await call('proxies', 'POST', { name: 'unavailable proxy', url: 'socks5://127.0.0.1:1' })).data;
  await call('devices/' + d.id, 'PUT', { proxyId: proxy.id });
  await server.close();
  const remotePreview = { managerOrigin: 'https://manager.preview.example.com', domain: 'preview.example.com' };
  server = new PlatformServer({ ...options(), remotePreview, requireDeviceProxy: true });
  base = await server.start();
  const headers = {
    host: 'manager.preview.example.com',
    'x-forwarded-proto': 'https',
    cookie: cookie.replace('wxa_admin=', '__Host-wxa_admin=')
  };
  const login = await remoteFetch(base + '/api/platform/v1/auth/login', {
    method: 'POST',
    headers: { ...headers, 'content-type': 'application/json' },
    body: JSON.stringify({ username: 'admin', password: 'test-platform-strong-password' })
  });
  expect(login.status).toBe(200);
  expect(login.headers.get('set-cookie')).toMatch(/^__Host-wxa_admin=/);
  expect(login.headers.get('set-cookie')).toContain('Secure');
  expect(login.headers.get('set-cookie')).not.toContain('Domain=');
  const settings = await remoteFetch(base + '/api/platform/v1/settings', { headers });
  expect((await settings.json()).requireDeviceProxy).toBe(true);
  const denied = await remoteFetch(base + '/api/platform/v1/devices/' + d.id, {
    method: 'PUT',
    headers: { ...headers, 'content-type': 'application/json' },
    body: JSON.stringify({ direct: true, proxyId: null })
  });
  expect(denied.status).toBeGreaterThanOrEqual(400);
  expect(await denied.text()).toContain('禁止业务直连');
  const savedProxy = server.store.get('proxies', proxy.id)!;
  server.store.put('proxies', { ...savedProxy, secret: server.store.encrypt('') });
  const invalidProxyStart = await remoteFetch(base + '/api/platform/v1/devices/' + d.id + '/start', {
    method: 'POST',
    headers: { ...headers, 'content-type': 'application/json' },
    body: JSON.stringify({ owner: 'invalid-proxy-owner' })
  });
  expect(invalidProxyStart.status).toBeGreaterThanOrEqual(400);
  expect(server.store.get('devices', d.id)!.state).toBe('stopped');
  server.store.put('proxies', savedProxy);
  expect((await remoteFetch(base + '/__platform_tls__/allowed?domain=manager.preview.example.com')).status).toBe(204);
  expect((await remoteFetch(base + '/__platform_tls__/allowed?domain=evil.preview.example.com')).status).toBe(403);
  const { previewIsolation } = await import('../../packages/core/src/platform/previewIsolation');
  const stored = server.store.get('devices', d.id)!;
  const origin = previewIsolation(d.id, stored.browserEpoch, remotePreview.managerOrigin, remotePreview).previewOrigin;
  expect((await remoteFetch(base + '/__platform_tls__/allowed?domain=' + new URL(origin).hostname)).status).toBe(204);
  const rootPage = await remoteFetch(base, { headers });
  expect(rootPage.headers.get('content-security-policy')).toContain('https://*.preview.example.com');
  const forbidden = await remoteFetch(base + '/api/platform/v1/settings', { headers: { ...headers, host: new URL(origin).host } });
  expect(forbidden.status).toBe(403);
  const redirect = await remoteFetch(base, { headers: { host: '47.242.209.41:3000' }, redirect: 'manual' });
  expect(redirect.headers.get('location')).toBe(remotePreview.managerOrigin + '/');
});
