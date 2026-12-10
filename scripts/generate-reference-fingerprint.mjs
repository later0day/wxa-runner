/** Reproducible baseline from the user's own CSV and researched public specs.
 * Does not generate coordinates, Wi-Fi IDs, local IPs, sensors or credentials. */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { withPlatformOperator } from './lib/platform-operator.mjs';
const [csvFile, output, install] = process.argv.slice(2);
if (!csvFile || !output || (install && install !== '--install'))
  throw Error('用法：node scripts/generate-reference-fingerprint.mjs <CSV> <输出目录> [--install]');
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'wxa-reference-fingerprint-'));
try {
  const { build } = createRequire(new URL('../packages/core/package.json', import.meta.url))('esbuild');
  const module = path.join(temp, 'fingerprints.mjs');
  await build({
    entryPoints: ['packages/core/src/platform/fingerprints.ts'],
    outfile: module,
    bundle: true,
    platform: 'node',
    format: 'esm',
    logLevel: 'silent'
  });
  const { fingerprintCsv, fingerprint } = await import(pathToFileURL(module).href);
  const csv = fs.readFileSync(csvFile, 'utf8');
  const parsed = fingerprintCsv(csv);
  const candidate = parsed.templates.find(row => {
    const s = row.systemInfo;
    return (
      s.model === 'iPhone 12<iPhone13,2>' &&
      s.system === 'iOS 18.6' &&
      s.version === '8.0.63' &&
      row.network === 'wifi' &&
      row.userAgent.includes('CPU iPhone OS 18_6 ') &&
      row.userAgent.includes('MicroMessenger/8.0.63(') &&
      s.screenWidth === 390 &&
      s.screenHeight === 844 &&
      s.pixelRatio === 3 &&
      s.statusBarHeight === 47 &&
      s.safeArea?.bottom === 810
    );
  });
  if (!candidate) throw Error('没有满足全部一致性条件的源记录；拒绝拼凑不同设备');
  const reference = {
    kind: 'public-reference',
    schemaVersion: 1,
    generatedAt: new Date().toISOString(),
    csvSHA256: createHash('sha256').update(csv).digest('hex'),
    sourceRowHash: candidate.hash,
    sources: [
      'https://support.apple.com/zh-cn/111876',
      'https://support.apple.com/en-eg/124147',
      'https://developer.apple.com/design/human-interface-guidelines/widgets',
      'https://raw.githubusercontent.com/wechat-miniprogram/api-typings/master/types/wx/lib.wx.api.d.ts'
    ],
    hardwareVerified: ['型号存在：iPhone 12', '物理分辨率：1170×2532', 'CSV 390×844 @3 与物理分辨率一致', 'iPhone 12 在 iOS 18.6 支持范围'],
    csvSnapshotFields: Object.keys(candidate.systemInfo),
    missingSources: [
      '采集时间与真机真实性证明',
      '当前定位：wgs84/gcj02',
      '当前 Wi-Fi SSID/BSSID/secure/signalStrength',
      '当前局域网 IP/netmask',
      '实时传感器与事件',
      '当前录屏/截屏/内存告警',
      '有效微信身份、会话和原生风险凭据',
      '当前电量、亮度、权限与网络状态'
    ],
    runtimeOverrides: ['SDKVersion 返回实际基础库版本', '窗口几何取当前运行窗口', '代理标志及业务 UA 根据设备配置应用']
  };
  const payload = {
    name: '通用参考 · iPhone 12 · iOS 18.6 · 微信 8.0.63（非真机采集）',
    userAgent: candidate.userAgent,
    systemInfo: candidate.systemInfo,
    network: candidate.network,
    memorySize: candidate.memorySize,
    reference
  };
  const normalized = fingerprint(payload);
  fs.mkdirSync(output, { recursive: true });
  fs.writeFileSync(path.join(output, 'fingerprint.json'), JSON.stringify(payload, null, 2) + '\n');
  const quote = value => '"' + String(value).replaceAll('"', '""') + '"';
  fs.writeFileSync(
    path.join(output, 'fingerprint.csv'),
    'user_agent,system_info,network,memory_size,reference\n' +
      [payload.userAgent, JSON.stringify(payload.systemInfo), payload.network, payload.memorySize, JSON.stringify(reference)]
        .map(quote)
        .join(',') +
      '\n'
  );
  const result = {
    templateHash: normalized.hash,
    sourceRowHash: candidate.hash,
    systemFields: Object.keys(candidate.systemInfo).length,
    physicalScreen: [390 * 3, 844 * 3],
    attestation: 'not-device-capture'
  };
  if (install)
    await withPlatformOperator(async ({ api }) => {
      const all = await api('fingerprints');
      const old = all.find(row => row.hash === normalized.hash && row.reference?.kind === 'public-reference');
      const saved = old || (await api('fingerprints', 'POST', payload));
      result.templateId = saved.id;
    });
  fs.writeFileSync(path.join(output, 'generation.json'), JSON.stringify(result, null, 2) + '\n');
  console.log(JSON.stringify(result));
} finally {
  fs.rmSync(temp, { recursive: true, force: true });
}
