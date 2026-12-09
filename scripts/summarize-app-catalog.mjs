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
    if (!report.gameInventory) {
      const game = path.join(source, '..', 'games', app.appid + '.json');
      if (fs.existsSync(game)) report.gameInventory = JSON.parse(fs.readFileSync(game, 'utf8'));
    }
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
  if (typeof report.startup?.visibleText === 'string') report.startup.visibleText = report.startup.visibleText.slice(0, 500);
  report.packages = raw.packages.map(row => ({
    root: row.root,
    checkedAt: row.checkedAt,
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
  report.scope ||=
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
    startupErrors: raw.startup?.runtimeErrors || raw.startup?.errors,
    missingPlugins: raw.inventory?.plugins.filter(plugin => !plugin.cached) || [],
    archiveSHA256: app.archiveSHA256,
    executed: raw.startup?.loaded?.length,
    draws: raw.startup?.draws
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
  '**当前没有达到“39 个业务全部跑通”。** 全部包下载完成，35 个小程序的主包和分包导入成功，4 个小游戏也已导入独立 WAGame 运行时。小游戏启动、实际画面和异常记录见逐项 JSON，不能把画出画面计作玩法已通过。',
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
      `| [${clean(app.name)}](apps/${app.appid}.json) | ${app.appid} | ${app.version} | ${app.kind === 'minigame' ? (app.state === 'startup-rendered' ? '绘制画面' : '启动异常，见详情') : app.state === 'startup-visible' ? '检测到内容' : '空白，待修复'} | ${app.kind === 'minigame' ? `实际执行 ${app.executed || 0} 个入口，绘制 ${app.draws || 0} 次` : app.passed + '/' + app.packages} | ${app.http ? app.http.passed + '/' + app.http.total : '未执行'} |`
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
        ? [`小游戏：真实浏览器已执行 ${app.executed || 0} 个入口，绘制 ${app.draws || 0} 次。具体异常见 JSON；完整玩法未验证。`, '']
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
  '本轮与上一轮结果并不完全一致：京东 116→121/130，七鲜 45→47/48，朴朴 26→27/27；唯品会 68→46/101，苏宁 54→52/56。后两者的页面错误保留为未通过。唯品会抽样错误来自业务子上下文中的 Promise 拒绝，reason 为 undefined；关闭本轮 console/NativeGlobal 兼容后，同一路径仍可复现，不能据此认定全体变化都已归因或已修复。',
  '',
  '已修复：旧 page-frame.html 内联模板入口；general/ 中遗漏的插件缓存；同一公共端口下逻辑层、页面、Worker、文件、代理、WebSocket 的 appid 路径隔离；开发者扩展及流量面板入口；统一 wx.login code API 适配；webpack 延迟入口在其他分包到达时丢失页面上下文；手机包写入只读 console；新基础库性能计时；小游戏独立启动、下载返回路径与引擎改写 XHR 导致的分包/文件读取失败。',
  '',
  '仍需修复：额外的递归组件注册依赖；部分同步依赖在导入代码中找不到定义；部分页面注册占位/旧路由、渲染层及业务初始化和接口错误。不能统一归因于缺少登录。朴朴的重复 Page 注册已修复，首屏显示真实商品和隐私提示，仍有运行时错误，具体见逐项结果。',
  '',
  '没有提前加载全部分包。只识别编译代码中明确初始化的 wx chunk 数组，保留 webpack 队列与 SDK require 缓存/异步流程，为 chunk 初始化及 runtime.O 的延迟入口保留调度时的页面上下文，并在执行后或抛错后恢复调用方上下文。相关真实业务全部重新冷启动巡检，另有真实 SDK 回归用例。',
  '',
  '已修正小游戏单文件分包识别：欢乐斗地主的 UnityBundleInfo.js 实际存在。小游戏使用官方 WAGame 的模块缓存和分包任务，Canvas、文件、下载和 code API 均接入宿主；完整玩法、开放数据域及部分原生插件能力仍需验证。',
  '',
  '运行、code API 配置与重测命令见 [多业务工作台文档](../../docs/app-catalog.md)。完整本地原始结果在 logs/catalog/apps/，本目录 JSON 保留每个加载单元的结果与失败原因。',
  ''
].join('\n');
fs.writeFileSync(path.join(destination, 'AUDIT.md'), text);
console.log(JSON.stringify(stats));

// Keep every failed loading unit actionable without mislabelling it as a login failure.
const failures = [];
for (const app of summary.filter(app => app.kind === 'miniprogram')) {
  const report = JSON.parse(fs.readFileSync(path.join(destination, 'apps', app.appid + '.json'), 'utf8'));
  for (const row of report.packages.filter(row => !row.loadingPassed)) {
    const evidence = [row.error, ...Object.values(row.injection || {}), ...(row.pageErrors || []), ...(row.runtimeErrors || [])]
      .filter(Boolean)
      .join('\n');
    const definitions = Object.entries(row.missingModuleDefinitions || {});
    let category, action;
    if (definitions.some(([, files]) => files.length === 0)) {
      category = '导入代码缺少模块定义';
      action =
        '按 missingModuleDefinitions 中的模块 ID 补齐对应版本代码包；不要用空模块顶替。若其他包中存在定义，核对 require.async 的依赖关系。';
    } else if (
      /__taroRegisterRecursiveComponent|reactCompHelper|mix is not defined|perf is not defined|Cat is not defined/.test(evidence)
    ) {
      category = '框架初始化依赖';
      action = '追踪完整堆栈和框架引导文件，核对依赖初始化与冷加载顺序；补宿主兼容或缺失引导代码，不能伪造全局对象。';
    } else if (/app is not defined/.test(evidence)) {
      category = '业务脚本的自由变量异常';
      action = '检查报错位置的 app 变量定义及其编译来源；当前备份代码直接引用未声明变量。需匹配完整构建或修复业务源码后重新打包。';
    } else if (/timeout|超时/i.test(evidence)) {
      category = '启动或导航超时';
      action = '查看该单元的错误堆栈和真实请求，确认依赖执行、死循环或未完成的初始化回调；修复后在全新上下文重测。';
    } else if (row.pageErrors?.length) {
      category = '页面执行或渲染异常';
      action = '按 pageErrors 的具体堆栈检查组件、引擎和原生 API；当前不能仅凭注册成功判定页面可用。';
    } else if (row.missingRegistrations?.length) {
      category = '配置页面未注册';
      action = '核对 missingRegistrations 对应源代码，区分条件注册、占位路由、遗漏文件和依赖时序；不自动添加假 Page。';
    } else {
      category = '入口执行或路由失败';
      action = '检查 error、navigation、injection 与加载集合，定位首次异常并补完整依赖，然后重测该冷加载单元。';
    }
    failures.push({
      appid: app.appid,
      name: app.name,
      root: row.root,
      target: row.target,
      category,
      evidence: evidence || JSON.stringify(row.missingRegistrations),
      missingModuleDefinitions: row.missingModuleDefinitions,
      action
    });
  }
}
fs.writeFileSync(
  path.join(destination, 'failures.json'),
  JSON.stringify(
    {
      generatedAt: new Date().toISOString(),
      scope: '仅列失败的加载单元。通过单元的 runtimeErrors 仍在逐业务 JSON 中；不代表完整业务 E2E 通过。',
      failures
    },
    null,
    2
  ) + '\n'
);
const categories = [...new Set(failures.map(row => row.category))];
const failureText = [
  '# 加载失败项与处理路径',
  '',
  ...(fs.existsSync(path.join(destination, 'REPAIR_PLAN.md'))
    ? [
        '逐项源码检索、精确定义与同名候选、处理步骤及验收路径见 [REPAIR_PLAN.md](REPAIR_PLAN.md)。下文保留该次快照的分类，方案不能视为已修复。',
        ''
      ]
    : []),
  `共 ${failures.length} 个未通过加载单元。以下是基于现有堆栈的分类和下一步，不能把分类当作修复完成。缺少登录、缺少代码、框架时序和原生能力分别处理。`,
  '',
  ...categories.flatMap(category => [
    `## ${category} · ${failures.filter(row => row.category === category).length} 项`,
    '',
    failures.find(row => row.category === category).action,
    '',
    '| 业务 | 分包 | 当前证据 |',
    '| --- | --- | --- |',
    ...failures
      .filter(row => row.category === category)
      .map(row => `| [${clean(row.name)}](apps/${row.appid}.json) | ${clean(row.root)} | ${clean(row.evidence).slice(0, 1000)} |`),
    ''
  ]),
  '完整原因、模块定义搜索结果和建议保存在 [failures.json](failures.json)。空白首屏、通过单元的运行时错误和缺失插件另见 [AUDIT.md](AUDIT.md)。小游戏的真实画面和剩余阻塞见 [GAMES.md](GAMES.md)。',
  ''
].join('\n');
fs.writeFileSync(path.join(destination, 'FAILURES.md'), failureText);
