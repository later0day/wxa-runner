import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';

const read = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const sha256 = file => createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const full = read('logs/full-sdk-complete.json');
if (!full.success || full.numFailedTests || full.numPendingTests) throw new Error('完整测试仍有失败或跳过，不能生成通过报告');
const tests = full.testResults.flatMap(suite => suite.assertionResults.map(test => ({
  file: path.relative(process.cwd(), suite.name), title: test.fullName.trim(),
  leafTitle: test.title, status: test.status, durationMs: test.duration
})));
const original = read('reports/docs-e2e/2026-12-09.json').tests.filter(test => test.status !== 'passed');
const resolvedSkips = original.map(old => {
  const version = /基础库 (\d+\.\d+\.\d+)/.exec(old.title)?.[1];
  const matches = tests.filter(test => test.file === old.file && old.title.trim().endsWith(test.leafTitle)
    && (!version || test.title.includes(`基础库 ${version}`)));
  if (!matches.length || matches.some(test => test.status !== 'passed')) throw new Error(`旧跳过项尚未验证：${old.title}`);
  return { ...old, status: 'passed', verifiedBy: matches.map(test => test.title) };
});
if (resolvedSkips.length !== 84) throw new Error(`旧跳过项应为 84，实际为 ${resolvedSkips.length}`);
const versions = ['2.32.3', '3.3.4', '3.5.8', '3.7.0', '3.7.1', '3.8.8', '3.18.2'];
const baseLibs = versions.map(version => {
  const file = path.join(os.homedir(), '.wxa-runner/WeappVendor', `${version}.wxvpkg`);
  const metadata = read(`${file}.json`);
  if (!metadata.signatureVerified || metadata.sha256 !== sha256(file)) throw new Error(`${version} 下载校验记录不匹配`);
  return { version, url: metadata.url, sha256: metadata.sha256, bytes: fs.statSync(file).size, officialSignatureVerified: true };
});
const fixtureText = fs.readFileSync('logs/playwright-sdk-final.json', 'utf8');
const fixture = JSON.parse(fixtureText.slice(fixtureText.indexOf('{')));
if (fixture.stats.unexpected || fixture.stats.skipped || fixture.stats.flaky) throw new Error('Playwright 有异常结果');
const regionSource = read('packages/extractor/resources/region/source.json');
for (const [file, expected] of Object.entries(regionSource.sha256)) {
  if (sha256(`packages/extractor/resources/region/${file}`) !== expected) throw new Error(`地区数据校验失败：${file}`);
}
const sourceSha256 = {};
function hashTree(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) hashTree(file);
    else sourceSha256[file] = sha256(file);
  }
}
for (const pkg of ['core', 'extractor', 'compiler', 'viewer', 'playwright']) hashTree(`packages/${pkg}/src`);
for (const dir of ['tests/e2e', 'tests/unit', 'tests/integration']) hashTree(dir);
for (const file of ['scripts/provision-baselibs.mjs', 'packages/cli/bin/wxa-runner.js', 'tests/helpers.ts', 'tests/fakePlugin.ts']) sourceSha256[file] = sha256(file);
const report = {
  generatedAt: new Date().toISOString(),
  baseCommit: execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
  runnerVersion: '0.11.0', defaultBaseLib: '3.18.2',
  environment: { platform: process.platform, arch: process.arch, node: process.version, chrome: process.env.WXA_CHROME },
  summary: {
    vitest: { files: full.testResults.length, passed: full.numPassedTests, skipped: full.numPendingTests, failed: full.numFailedTests },
    browserE2E: { passed: tests.filter(test => test.file.startsWith('tests/e2e/')).length },
    originalSkipsResolved: resolvedSkips.length, playwright: fixture.stats
  },
  baseLibs, regionSource,
  authentication: read('logs/wechat-doctor-wx336dcaf6a1ecf632.json'),
  livePreview: read('logs/live-sdk-preview.json'),
  liveVerification: {
    login: 'blocked: missing developer ticket', phoneNumber: 'pending live user authorization',
    serviceMarket: 'pending live app entitlement and developer ticket', onlinePlugins: 'pending live plugin permission and developer ticket',
    note: 'SDK contract E2E uses controlled WeChat responses; it is not proof of live WeChat authorization.'
  },
  resolvedSkips, sourceSha256, tests
};
fs.mkdirSync('reports/sdk-e2e', { recursive: true });
fs.writeFileSync('reports/sdk-e2e/2026-12-09.json', JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report.summary, null, 2));
