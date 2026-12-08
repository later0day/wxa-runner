import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = file => JSON.parse(fs.readFileSync(path.join(root, file), 'utf8'));
const relative = file => path.relative(root, file).split(path.sep).join('/');
const assertions = report => report.testResults.flatMap(suite => suite.assertionResults.map(test => ({
  file: relative(suite.name), title: test.fullName, status: test.status, durationMs: test.duration
})));
const counts = rows => rows.reduce((result, row) => {
  result[row.status] = (result[row.status] ?? 0) + 1;
  return result;
}, {});

const vitest = read('logs/docs-e2e/vitest.json');
const tests = assertions(vitest);
const finalSetup = assertions(read('logs/docs-e2e/setup-final.json'));
const finalUni = assertions(read('logs/docs-e2e/uni-final.json'));
const onlineMap = assertions(read('logs/docs-e2e/map-online.json'));
const playwright = read('logs/docs-e2e/playwright.json');
const site = read('logs/docs-e2e/site.json');
const fixtureTests = [];
function visit(suites) {
  for (const suite of suites) {
    for (const spec of suite.specs ?? []) {
      for (const test of spec.tests ?? []) fixtureTests.push({
        file: spec.file, title: spec.title, outcome: test.status,
        expectedStatus: test.expectedStatus, actualStatus: test.results.at(-1)?.status
      });
    }
    visit(suite.suites ?? []);
  }
}
visit(playwright.suites);

const chapters = ['getting-started', 'setup', 'devtools-login', 'hot-reload', 'viewer', 'testing', 'uni-app', 'ci', 'test-api', 'cli', 'features', 'vs-miniprogram-automator', 'faq'];
const sources = [
  'package.json', 'pnpm-lock.yaml', '.github/workflows/ci.yml', 'scripts/release.mjs',
  'packages/core/src/runtime/host/Host.ts', 'packages/core/src/runtime/host/api/misc.ts',
  ...tests.filter(test => /(?:documentation|uniAppDocs|viewerStatic)/.test(test.file)).map(test => test.file),
  'tests/playwright/uni-app.spec.ts', 'tests/fixtures/uni-app/package-lock.json',
  'tests/e2e/runner.ts', 'scripts/prepare-docs-fixtures.mjs', 'vendor/unplugin-wxa-runner-0.1.1.tgz',
  ...fs.readdirSync(path.join(root, 'tests/fixtures/uni-app/src'), { recursive: true }).map(String)
    .map(file => `tests/fixtures/uni-app/src/${file}`).filter(file => fs.statSync(path.join(root, file)).isFile()),
  'tests/fixtures/uni-app/package.json', 'tests/fixtures/uni-app/vite.config.js', 'tests/fixtures/uni-app/wxa.setup.ts',
  ...chapters.map(chapter => `docs/${chapter}.md`)
];
const report = {
  generatedAt: new Date().toISOString(),
  baseCommit: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim(),
  branch: execFileSync('git', ['branch', '--show-current'], { cwd: root, encoding: 'utf8' }).trim(),
  environment: { platform: process.platform, arch: process.arch, node: process.version, baseLibrary: '3.7.0', chrome: process.env.WXA_CHROME },
  counting: '按 assertionResults 逐项计数。完整回归、补充回归和在线地图不重复相加；Playwright 预期失败独立标记。',
  summary: {
    fullVitest: counts(tests),
    browserE2E: counts(tests.filter(test => test.file.startsWith('tests/e2e/'))),
    newDocumentationE2E: counts(tests.filter(test => /(?:documentation|uniAppDocs|viewerStatic)/.test(test.file))),
    finalSetupSupplement: counts(finalSetup), finalUniSupplement: counts(finalUni), onlineMap: counts(onlineMap),
    playwright: { ...playwright.stats, expectedFailures: fixtureTests.filter(test => test.expectedStatus === 'failed').length },
    documentationPages: { total: site.results.length, successful: site.results.filter(page => page.status === 200).length, errors: site.errors }
  },
  pendingLiveVerification: [
    { capability: '真实微信 code、手机号、服务市场和线上插件下载', reason: '用户确认没有 Windows/macOS 已登录开发者工具及有权限的 appid，要求标记待实测', userAcknowledged: true },
    { capability: '官方旧基础库 2.32.3、3.3.4、3.5.8', reason: '本机没有这些版本；对应 78 项自动跳过' },
    { capability: '新版真实基础库的服务市场', reason: '基础库 3.7.0 不支持；3 项自动跳过。合成基础库的协议测试不能代替官方新版实测' },
    { capability: '地区选择器数据', reason: 'Linux 无开发者工具数据；2 个 E2E 和 1 个集成用例自动跳过' },
    { capability: 'Taro 实际项目、Windows/macOS、真机和外网部署', reason: '本轮未运行这些环境；比较章节和限制说明不能视为外部产品的 E2E' },
    { capability: '远端 GitHub Actions 工作流运行', reason: '本轮在 Linux 本地执行同类流水线，未触发远端 Actions' }
  ],
  sourceSha256: Object.fromEntries([...new Set(sources)].map(file => [file, createHash('sha256').update(fs.readFileSync(path.join(root, file))).digest('hex')])),
  tests, finalSetupSupplement: finalSetup, finalUniSupplement: finalUni, onlineMap, fixtureTests, documentationPages: site.results
};

fs.mkdirSync(path.join(root, 'reports/docs-e2e'), { recursive: true });
const date = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const output = `reports/docs-e2e/${date}.json`;
fs.writeFileSync(path.join(root, output), JSON.stringify(report, null, 2) + '\n');
console.log(output);
console.log(JSON.stringify(report.summary, null, 2));
if (tests.some(test => test.status === 'failed') || [...finalSetup, ...finalUni, ...onlineMap].some(test => test.status !== 'passed') || fixtureTests.some(test => test.outcome !== 'expected') || site.errors.length || site.results.some(page => page.status !== 200)) process.exitCode = 1;
