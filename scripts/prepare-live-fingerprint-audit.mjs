/** Import explicitly supplied credentials, check proxies and create stopped audit devices. */
import fs from 'node:fs';
import path from 'node:path';
import { randomInt } from 'node:crypto';
import { withPlatformOperator } from './lib/platform-operator.mjs';

const output = path.resolve(process.env.WXA_LIVE_AUDIT_OUTPUT || 'logs/live-fingerprint-audit');
const input = process.env.WXA_PROXY_FILE;
if (!input) throw new Error('WXA_PROXY_FILE must name the private input file');
fs.mkdirSync(output, { recursive: true });
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
const planFile = path.join(output, 'plan.json');
await withPlatformOperator(async ({ api, store }) => {
  const supplied = fs
    .readFileSync(input, 'utf8')
    .split(/\r?\n/)
    .map(s => s.trim().replace(/\\([_@])/g, '$1'))
    .filter(Boolean);
  const proxies = [];
  for (const value of supplied) {
    const parsed = new URL(value);
    const existing = store.list('proxies').find(p => store.decrypt(p.secret) === parsed.href);
    proxies.push(
      existing ? await api('proxies/' + existing.id) : await api('proxies', 'POST', { name: 'SOCKS5 ' + parsed.host, url: parsed.href })
    );
  }
  const plan = {
    createdAt: new Date().toISOString(),
    scope: 'Production proxy-bound devices; read-only guest business audit',
    proxies: [],
    devices: []
  };
  const save = () => fs.writeFileSync(planFile, JSON.stringify(plan, null, 2) + '\n');
  save();
  console.log('Imported/reused ' + proxies.length + ' proxies; credentials stay encrypted server-side');
  // Bound concurrency leaves capacity for the existing periodic patrol.
  for (let offset = 0; offset < proxies.length; offset += 2) {
    await Promise.all(
      proxies.slice(offset, offset + 2).map(async p => {
        let record, check;
        for (let attempt = 0; attempt < 3; attempt++) {
          const job = await api('proxies/' + p.id + '/check', 'POST', {});
          const until = Date.now() + 25000;
          let done;
          while (Date.now() < until) {
            done = await api('jobs/' + job.id);
            if (['completed', 'failed'].includes(done.state)) break;
            await delay(250);
          }
          record = await api('proxies/' + p.id);
          if (!['completed', 'failed'].includes(done?.state)) throw new Error('Proxy check job did not finish: ' + p.id);
          if (done.state === 'completed' && typeof done.result?.ok === 'boolean') {
            check = done.result;
            break;
          }
          await delay(1000);
        }
        const row = {
          id: p.id,
          endpoint: p.url,
          health: record.health,
          ...(check || { ok: false, error: 'No fresh check result; proxy may already be under inspection' })
        };
        plan.proxies.push(row);
        save();
        console.log(JSON.stringify(row));
      })
    );
  }
  const available = plan.proxies.filter(p => p.ok);
  if (!available.length) throw new Error('No supplied proxy passed; no direct fallback or unproxied devices created');
  const fingerprints = await api('fingerprints');
  const packages = await api('packages');
  const chosenFingerprints = new Set();
  const chosenProxies = new Set();
  const pick = rows => rows[randomInt(rows.length)];
  const specs = [
    ['京东', 'wx91d27dbf599dff74', 'ios'],
    ['京东', 'wx91d27dbf599dff74', 'ios'],
    ['拼多多', 'wx32540bd863b27570', 'ios'],
    ['拼多多', 'wx32540bd863b27570', 'ios'],
    ['美团', 'wxde8ac0a21135c07d', 'ios'],
    ['小象', 'wx92916b3adca84096', 'ios']
  ];
  const previous = fs.existsSync(path.join(output, 'created-devices.json'))
    ? JSON.parse(fs.readFileSync(path.join(output, 'created-devices.json'), 'utf8'))
    : [];
  plan.devices = previous;
  for (const d of previous) {
    chosenFingerprints.add(d.fingerprintId);
    chosenProxies.add(d.proxyId);
  }
  save();
  for (const [index, [name, appid, platform]] of specs.entries()) {
    if (previous[index]) continue;
    const pkg = packages.find(p => p.appid === appid && p.state === 'ready');
    if (!pkg) throw new Error('Ready package missing: ' + name);
    const candidates = fingerprints.filter(f => String(f.systemInfo.platform).toLowerCase() === platform && !chosenFingerprints.has(f.id));
    if (!candidates.length) throw new Error('No unused template for ' + platform);
    const f = pick(candidates);
    chosenFingerprints.add(f.id);
    const pool = available.filter(p => !chosenProxies.has(p.id));
    const proxy = pick(pool.length ? pool : available);
    chosenProxies.add(proxy.id);
    const d = await api('devices', 'POST', {
      name: '指纹验收-' + name + '-' + platform + '-' + f.systemInfo.model,
      packageId: pkg.id,
      fingerprintId: f.id,
      proxyId: proxy.id,
      wxid: ''
    });
    plan.devices.push({
      id: d.id,
      name: d.name,
      appid,
      version: d.version,
      fingerprintId: f.id,
      model: f.systemInfo.model,
      platform,
      proxyId: proxy.id,
      proxyEndpoint: proxy.endpoint,
      state: d.state
    });
    save();
    fs.writeFileSync(path.join(output, 'created-devices.json'), JSON.stringify(plan.devices, null, 2) + '\n');
    console.log(JSON.stringify(plan.devices.at(-1)));
  }
});
