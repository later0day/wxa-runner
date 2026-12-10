/** Offline report rendering only. Does not start a production preview or log in. */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
const { CASES, STATUSES } = createRequire(import.meta.url)('../examples/device-capture/verify.js');
const cell = value =>
  String(value ?? '')
    .replaceAll('|', '\\|')
    .replace(/[\r\n]/g, ' ');
export function verifyReport(input) {
  if (input?.kind !== 'wxa-device-verification' || input.schemaVersion !== 1 || !Array.isArray(input.checks))
    throw new Error('不是受支持的通用验证报告');
  if (input.checks.length !== CASES.length || new Set(input.checks.map(c => c.id)).size !== CASES.length)
    throw new Error('检查项缺失或重复');
  const checks = CASES.map(([id, api]) => {
    const c = input.checks.find(c => c.id === id);
    if (!c || c.api !== api || !STATUSES.includes(c.status)) throw new Error('无效的检查项：' + id);
    // Rebuild the public result rather than copying arbitrary credential payloads.
    return { id, api, status: c.status };
  });
  const rows = CASES.flatMap(([id, api, apps]) => apps.map(app => ({ app, api, id, status: checks.find(c => c.id === id).status })));
  return {
    kind: 'wxa-device-verification-summary',
    schemaVersion: 1,
    environment: ['wechat-device', 'devtools', 'runner', 'controlled-fixture'].includes(input.environment) ? input.environment : 'unknown',
    source: 'client-declared; not hardware attestation',
    checks,
    applicationChecks: rows,
    counts: Object.fromEntries(STATUSES.map(status => [status, checks.filter(c => c.status === status).length])),
    apiContractsComplete: checks.every(c => c.status === 'PASS'),
    businessVerified: false
  };
}
export function markdown(report) {
  return (
    '# 通用设备验证结果\n\n' +
    `环境：${cell(report.environment)}；客户端声明，非硬件认证。11 类检查 / 22 个应用检查项。\n\n` +
    '| 应用 | API | 状态 |\n| --- | --- | --- |\n' +
    report.applicationChecks.map(c => `| ${cell(c.app)} | ${cell(c.api)} | ${c.status} |`).join('\n') +
    '\n\nAPI 契约完整：' +
    (report.apiContractsComplete ? '是' : '否') +
    '。业务身份、PDD 原 46 槽位及小象签约须另附原业务证据，未判通过。\n'
  );
}
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const args = process.argv.slice(2);
  if (args.length !== 2) {
    console.error('用法：node scripts/verify-device-capabilities.mjs <report.json> <输出目录>');
    process.exitCode = 1;
  } else {
    const report = verifyReport(JSON.parse(fs.readFileSync(args[0], 'utf8')));
    fs.mkdirSync(args[1], { recursive: true, mode: 0o700 });
    fs.writeFileSync(path.join(args[1], 'summary.json'), JSON.stringify(report, null, 2) + '\n', { mode: 0o600 });
    fs.writeFileSync(path.join(args[1], 'report.md'), markdown(report), { mode: 0o600 });
    console.log(
      JSON.stringify({ output: args[1], counts: report.counts, apiContractsComplete: report.apiContractsComplete, businessVerified: false })
    );
    if (!report.apiContractsComplete) process.exitCode = 2;
  }
}
