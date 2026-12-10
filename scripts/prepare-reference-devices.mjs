/** Creates stopped, independently isolated audit devices; never edits the originals. */
import fs from 'node:fs';
import path from 'node:path';
import { withPlatformOperator } from './lib/platform-operator.mjs';
const [output] = process.argv.slice(2);
if (!output) throw Error('用法：node scripts/prepare-reference-devices.mjs <输出目录>');
const reference = JSON.parse(fs.readFileSync('config/fingerprints/iphone12-reference/generation.json', 'utf8'));
if (!reference.templateId) throw Error('参考模板尚未安装');
const source = JSON.parse(fs.readFileSync('reports/platform/app-fingerprint-chains-2026-12-10/plan.json', 'utf8'));
const plan = {
  createdAt: new Date().toISOString(),
  scope: 'Four original apps, public reference profile, guest read-only verification; not hardware attestation',
  devices: []
};
await withPlatformOperator(async ({ api }) => {
  const all = await api('devices');
  for (const target of source.devices) {
    const original = await api('devices/' + target.id);
    const name = '参考指纹全验-' + target.name.replace('Diff专项-', '');
    let saved = all.find(d => d.name === name && d.fingerprintId === reference.templateId && d.packageId === original.packageId);
    if (!saved)
      saved = await api('devices', 'POST', {
        name,
        packageId: original.packageId,
        fingerprintId: reference.templateId,
        proxyId: original.proxyId,
        direct: !original.proxyId,
        wxid: ''
      });
    plan.devices.push({
      id: saved.id,
      name: saved.name,
      appid: saved.appid,
      version: saved.version,
      report: target.report,
      model: saved.fingerprint.systemInfo.model,
      platform: saved.fingerprint.systemInfo.platform,
      fingerprintId: reference.templateId,
      proxyId: saved.proxyId,
      state: saved.state
    });
  }
});
fs.mkdirSync(output, { recursive: true });
fs.writeFileSync(path.join(output, 'plan.json'), JSON.stringify(plan, null, 2) + '\n');
console.log(JSON.stringify(plan.devices.map(d => ({ id: d.id, name: d.name, state: d.state }))));
