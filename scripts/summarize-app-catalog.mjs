import fs from 'node:fs';
import path from 'node:path';
const catalogFile = path.resolve(process.argv[2] || 'config/app-catalog.json');
const catalog = JSON.parse(fs.readFileSync(catalogFile, 'utf8'));
const source = path.resolve(process.env.WXA_CATALOG_OUTPUT || 'logs/catalog/apps');
const destination = path.resolve(process.argv[3] || 'reports/catalog');
fs.mkdirSync(path.join(destination, 'apps'), { recursive: true });
const summary = [];
for (const app of catalog.apps) {
  const raw = JSON.parse(fs.readFileSync(path.join(source, app.appid + '.json'), 'utf8'));
  const project = path.resolve(path.dirname(catalogFile), app.projectPath);
  const report = { ...raw, archiveSHA256: app.archiveSHA256 };
  if (app.kind === 'minigame') {
    const game = path.join(source, '..', 'games', app.appid + '.json');
    if (fs.existsSync(game)) report.gameInventory = JSON.parse(fs.readFileSync(game, 'utf8'));
    report.error = app.error;
  }
  const missingIds = [
    ...new Set(
      raw.packages.flatMap(row =>
        [...(row.error || JSON.stringify(row.injection) || '').matchAll(/module '([^']+)' is not defined/g)].map(match => match[1])
      )
    )
  ];
  const definitions = Object.fromEntries(missingIds.map(id => [id, []]));
  if (missingIds.length) {
    const manifest = JSON.parse(fs.readFileSync(path.join(project, 'wxa.compiled.json'), 'utf8'));
    for (const file of manifest.serviceFiles) {
      const content = fs.readFileSync(path.join(project, file), 'utf8');
      for (const id of missingIds) {
        const escaped = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        if (new RegExp(`\\bdefine\\s*\\(\\s*['"]${escaped}['"]`).test(content)) definitions[id].push(file);
      }
    }
  }
  if (report.startup) report.startup.visibleText = report.startup.visibleText.slice(0, 500);
  report.packages = raw.packages.map(row => ({
    root: row.root,
    target: row.target,
    routes: row.routes,
    file: row.file,
    loadingPassed: row.passed,
    registeredCount: row.registered?.length,
    missingRegistrations: row.missingRegistrations,
    loaded: row.after?.loaded,
    navigation: row.navigation,
    injection: row.injection,
    error: row.error,
    pageErrors: row.pageErrors,
    runtimeErrors: row.after?.runtimeErrors,
    missingModuleDefinitions: Object.fromEntries(
      missingIds.filter(id => (row.error || JSON.stringify(row.injection) || '').includes(id)).map(id => [id, definitions[id]])
    )
  }));
  report.scope =
    'loadingPassed 只表示入口执行、加载集合和该包页面注册检查；运行时错误另列。每包只导航首个页面，不代表全部业务交互通过。真实登录尚未接入。';
  fs.writeFileSync(path.join(destination, 'apps', app.appid + '.json'), JSON.stringify(report, null, 2) + '\n');
  summary.push({
    appid: app.appid,
    name: app.name,
    version: app.version,
    kind: app.kind,
    state: raw.state,
    pages: app.pages,
    packages: raw.packages.length,
    passed: raw.packages.filter(row => row.passed).length,
    http: raw.http,
    failed: raw.packages
      .filter(row => !row.passed)
      .map(row => ({
        root: row.root,
        reason:
          row.error?.split('\n')[0] ||
          (row.missingRegistrations?.length
            ? `未注册 ${row.missingRegistrations.join(', ')}`
            : JSON.stringify(row.pageErrors?.length ? row.pageErrors : row.navigation || row.injection || '入口执行未完成'))
      })),
    startupErrors: raw.startup?.runtimeErrors,
    missingPlugins: raw.inventory?.plugins.filter(plugin => !plugin.cached) || [],
    archiveSHA256: app.archiveSHA256
  });
}
const programs = summary.filter(app => app.kind === 'miniprogram');
const stats = {
  apps: summary.length,
  imported: programs.length,
  games: summary.length - programs.length,
  pages: programs.reduce((n, app) => n + app.pages, 0),
  startupVisible: programs.filter(app => app.state === 'startup-visible').length,
  startupBlank: programs.filter(app => app.state === 'startup-blank').length,
  packages: programs.reduce((n, app) => n + app.packages, 0),
  passed: programs.reduce((n, app) => n + app.passed, 0),
  allPackagesPassed: programs.filter(app => app.packages === app.passed).length,
  http: programs.reduce((n, app) => n + app.http.total, 0),
  httpPassed: programs.reduce((n, app) => n + app.http.passed, 0)
};
fs.writeFileSync(
  path.join(destination, 'summary.json'),
  JSON.stringify({ generatedAt: new Date().toISOString(), stats, apps: summary }, null, 2) + '\n'
);
const clean = text =>
  String(text || '')
    .replace(/\|/g, '\\|')
    .replace(/\n/g, ' ');
const text = [
  '# 39 个业务包的真实加载巡检',
  '',
  `生成时间：${new Date().toISOString()}。wxa-runner 0.11.0，本机基础库 3.18.2。`,
  '',
  '**当前没有达到“39 个业务全部跑通”。** 全部包下载完成，35 个小程序的主包和分包导入成功，另 4 个是当前运行时未支持的微信小游戏。',
  '',
  `35 个小程序共 ${stats.pages} 个配置页面。对 ${stats.packages} 个主包/分包逐一新建浏览器上下文冷启动，${stats.passed} 个通过入口执行/页面注册检查，${stats.packages - stats.passed} 个失败；${stats.allPackagesPassed} 个应用的全部加载单元通过。${stats.httpPassed}/${stats.http} 个资源地址检查返回 200。`,
  '',
  `首屏检查中，${stats.startupVisible} 个检测到文本或媒体元素，${stats.startupBlank} 个为空。可见内容可能是隐私弹窗、城市选择或登录页，不表示账号业务完成。真实 code API 尚未提供地址/请求格式/wxid，所有真实登录与账号业务均待联调。`,
  '',
  '## 检查方法和边界',
  '',
  '- 下载：断点续传，记录每份完整备份 SHA-256；按 appid、版本与 pagesidx 选择主包。未导入手机账号资料。',
  '- 导入：校验所有声明的分包入口、模板和业务页面；从 general/、firstParty/ 发现声明的插件。缓存版本不等于经线上核验的插件语义版本。',
  '- 加载：每个主包/分包独立启动浏览器上下文，经普通 navigateTo 自动加载首个非插件页面；纯组件包调用原生注入，检查该包全部页面是否注册。没有人为预加载全项目掩盖按需加载问题。',
  '- HTTP：逻辑入口、模板、页面与缓存插件地址；200 仅证明资源能返回。',
  '- loadingPassed 不要求业务生命周期没有错误；JSON 中 runtimeErrors 单列。未逐页完成全部 UI 交互、真实账号、支付、手机号及设备能力 E2E。',
  '- 快切和 code API 使用两个独立测试项目完成浏览器 E2E，code 服务为测试夹具；不能据此宣称微信真实登录通过。39 项真实 UI 快切及开发者面板验证记录另附。',
  '',
  '## 逐业务结果',
  '',
  '| 业务 | appid | 版本 | 首屏检查 | 加载/注册 | 资源 HTTP |',
  '| --- | --- | --- | --- | ---: | ---: |',
  ...summary.map(
    app =>
      `| [${clean(app.name)}](apps/${app.appid}.json) | ${app.appid} | ${app.version} | ${app.kind === 'minigame' ? '小游戏协议未支持' : app.state === 'startup-visible' ? '检测到内容' : '空白，待修复'} | ${app.kind === 'minigame' ? '未执行' : app.passed + '/' + app.packages} | ${app.http ? app.http.passed + '/' + app.http.total : '未执行'} |`
  ),
  '',
  '## 未通过项',
  '',
  '### 缺失的插件代码',
  '',
  ...summary.flatMap(app => app.missingPlugins.map(plugin => `- ${app.name}：${plugin.alias} / ${plugin.provider}@${plugin.version}。`)),
  '',
  '以上 4 个声明版本未在本应用的备份中找到。全部 39 份备份交叉检查后，WechatSI 和 contactPlugin 仅找到其他版本，不能冒充所需版本；另两个 provider 没有缓存。登录 code API 不会自动补齐插件文件或线上授权。',
  '',
  ...summary
    .filter(app => app.failed.length || app.state !== 'startup-visible' || app.startupErrors?.length)
    .flatMap(app => [
      `### ${clean(app.name)} · ${app.appid}`,
      '',
      ...(app.kind === 'minigame'
        ? [app.kind + '：入口为 game.js，见对应 JSON 中 gameInventory；需要 WAGame 原生宿主及引擎/插件适配，未执行游戏 E2E。', '']
        : []),
      ...(app.state === 'startup-blank' ? ['首屏为空，不能计作业务已跑通。', ''] : []),
      ...(app.startupErrors?.length
        ? ['首屏运行时错误：' + app.startupErrors.map(value => '`' + value.replace(/`/g, "'") + '`').join('；'), '']
        : []),
      ...app.failed.map(row => '- `' + row.root + '`：' + row.reason.replace(/\n/g, ' ')),
      ''
    ]),
  '## 本轮修复及待修复',
  '',
  '已修复：旧 page-frame.html 内联模板入口；general/ 中遗漏的插件缓存；同一公共端口下逻辑层、页面、Worker、文件、代理、WebSocket 的 appid 路径隔离；开发者扩展及流量面板入口；统一 wx.login code API 适配；webpack 延迟入口在其他分包到达时丢失页面上下文。',
  '',
  '仍需修复：部分业务依赖 NativeGlobal 或额外的递归组件注册能力；部分同步依赖在导入代码中找不到定义；部分页面注册占位/旧路由、渲染层及业务初始化和接口错误。不能统一归因于缺少登录。朴朴的重复 Page 注册已修复，首屏显示真实商品和隐私提示，仍有运行时错误，具体见逐项结果。',
  '',
  '没有提前加载全部分包。只识别编译代码中明确初始化的 wx chunk 数组，保留 webpack 队列与 SDK require 缓存/异步流程，为 chunk 初始化及 runtime.O 的延迟入口保留调度时的页面上下文，并在执行后或抛错后恢复调用方上下文。相关真实业务全部重新冷启动巡检，另有真实 SDK 回归用例。',
  '',
  '小游戏中欢乐斗地主还发现 1 个声明分包无对应 game.js；其余游戏入口齐全也不代表浏览器已经能执行。',
  '',
  '运行、code API 配置与重测命令见 [多业务工作台文档](../../docs/app-catalog.md)。完整本地原始结果在 logs/catalog/apps/，本目录 JSON 保留每个加载单元的结果与失败原因。',
  ''
].join('\n');
fs.writeFileSync(path.join(destination, 'AUDIT.md'), text);
console.log(JSON.stringify(stats));
