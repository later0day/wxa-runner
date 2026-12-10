/** Explicit destructive maintenance requested by the administrator. Backs up before deleting. */
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync, backup } from 'node:sqlite';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { withPlatformOperator } from './lib/platform-operator.mjs';
const output = path.resolve(process.env.WXA_LIVE_AUDIT_OUTPUT || 'logs/full-diff-business-2026-12-11');
if (!process.argv.includes('--delete-all-existing-devices')) throw Error('Requires explicit --delete-all-existing-devices');
fs.mkdirSync(output, { recursive: true });
if (fs.existsSync(path.join(output, 'reset.json'))) throw Error('Reset already journaled; use the existing plan');
const journal = { startedAt: new Date().toISOString(), deleted: [], devices: [], proxyPreflight: [] };
const save = () => fs.writeFileSync(path.join(output, 'reset.json'), JSON.stringify(journal, null, 2) + '\n');
const targets = [
  ['jd', '京东', 'wx91d27dbf599dff74', '900', 'fc096a59-c7f0-4370-ba12-0843b6955a7e'],
  ['pdd', '拼多多', 'wx32540bd863b27570', '1878', 'c289806e-1151-4bcf-928f-a293a8a56ca7'],
  ['meituan', '美团', 'wxde8ac0a21135c07d', '1599', 'b1305237-1275-48f1-9a4e-0084dc0b8661'],
  ['xiaoxiang', '小象', 'wx92916b3adca84096', '704', '0ed15ff1-aa9b-4fb7-a105-139adca64b20']
];
const { build } = createRequire(new URL('../packages/core/package.json', import.meta.url))('esbuild');
const proxyBundle = path.join(output, 'proxy-check.cjs');
await build({
  entryPoints: [path.resolve('packages/core/src/platform/proxy.ts')],
  outfile: proxyBundle,
  bundle: true,
  platform: 'node',
  format: 'cjs',
  logLevel: 'silent'
});
const { outboundFetch } = await import(pathToFileURL(proxyBundle));
await withPlatformOperator(async ({ api, store }) => {
  const fps = await api('fingerprints'),
    pkgs = await api('packages');
  const fp = fps.find(f => f.id === '855e9c5e-95ad-4022-b4fc-83dc1cb12765');
  if (!fp?.reference) throw Error('Latest public-reference fingerprint is missing');
  for (const [, , appid, version] of targets)
    if (!pkgs.find(p => p.appid === appid && String(p.version) === version && p.state === 'ready'))
      throw Error('Required ready package missing');
  // Check each prospective proxy once before binding; never replace a running device proxy.
  for (const t of targets) {
    const p = store.get('proxies', t[4]);
    if (!p) throw Error('Required proxy missing');
    const send = outboundFetch(store.decrypt(p.secret), fp.userAgent);
    try {
      const geo = await (await send('https://ipwho.is/', { signal: AbortSignal.timeout(10000) })).json();
      const echo = await (await send('https://httpbin.org/ip', { signal: AbortSignal.timeout(10000) })).json();
      const row = {
        report: t[0],
        proxyId: p.id,
        geoIP: geo.ip,
        echoIP: echo.origin,
        stable: geo.success === true && geo.ip === echo.origin
      };
      journal.proxyPreflight.push(row);
      save();
      if (!row.stable) throw Error('Prospective proxy exit is not stable: ' + t[0]);
    } finally {
      send.close();
    }
  }
  const previous = await api('devices');
  for (const d of previous) {
    if (d.state === 'starting') throw Error('A device is starting; retry after it settles');
    if (d.state !== 'stopped') await api('devices/' + d.id + '/stop', 'POST', {});
  }
  const backupDir = path.join(output, 'private-device-backup');
  fs.mkdirSync(backupDir, { mode: 0o700 });
  const db = new DatabaseSync(path.join(store.directory, 'platform.sqlite'));
  try {
    await backup(db, path.join(backupDir, 'platform.sqlite'));
  } finally {
    db.close();
  }
  fs.copyFileSync(path.join(store.directory, 'secret.key'), path.join(backupDir, 'secret.key'));
  fs.chmodSync(path.join(backupDir, 'secret.key'), 0o600);
  const files = path.join(store.directory, 'devices');
  if (fs.existsSync(files)) fs.cpSync(files, path.join(backupDir, 'devices'), { recursive: true });
  journal.previousCount = previous.length;
  journal.backupCompletedAt = new Date().toISOString();
  save();
  for (const d of previous) {
    await api('devices/' + d.id, 'DELETE');
    journal.deleted.push({ id: d.id, name: d.name, appid: d.appid });
    save();
  }
  if ((await api('devices')).length) throw Error('Deletion not complete');
  for (const [report, name, appid, version, proxyId] of targets) {
    const pkg = pkgs.find(p => p.appid === appid && String(p.version) === version && p.state === 'ready');
    const d = await api('devices', 'POST', {
      name: 'Diff全项验证-' + name + '-' + version,
      packageId: pkg.id,
      fingerprintId: fp.id,
      proxyId,
      direct: false,
      wxid: ''
    });
    await api('devices/' + d.id + '/environment', 'POST', { proxyLocation: true, randomLocalIP: true, randomRecording: true });
    journal.devices.push({
      id: d.id,
      name: d.name,
      appid,
      version,
      report,
      proxyId,
      fingerprintId: fp.id,
      model: d.fingerprint.systemInfo.model,
      platform: d.fingerprint.systemInfo.platform,
      state: 'stopped'
    });
    save();
  }
  journal.remainingCount = (await api('devices')).length;
  journal.completedAt = new Date().toISOString();
  save();
  fs.writeFileSync(
    path.join(output, 'plan.json'),
    JSON.stringify(
      {
        createdAt: journal.completedAt,
        scope: 'Fresh four-app exhaustive report audit; generated state explicitly marked; no identity attestation',
        devices: journal.devices
      },
      null,
      2
    ) + '\n'
  );
  console.log(
    JSON.stringify({
      deleted: journal.deleted.length,
      remaining: journal.remainingCount,
      devices: journal.devices.map(d => ({ id: d.id, name: d.name }))
    })
  );
});
