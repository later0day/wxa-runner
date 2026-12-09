// Source-backed repair queue for the saved loading audit; does not turn failures green.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
const directory = path.resolve(process.argv[2] || 'reports/catalog');
const catalogFile = path.resolve('config/app-catalog.json');
const catalog = JSON.parse(fs.readFileSync(catalogFile, 'utf8'));
const baseline = JSON.parse(fs.readFileSync(path.join(directory, 'failures.json'), 'utf8'));
const cache = new Map();
const sourceFor = appid => {
  if (cache.has(appid)) return cache.get(appid);
  const app = catalog.apps.find(app => app.appid === appid);
  const root = path.resolve(path.dirname(catalogFile), app.projectPath);
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'wxa.compiled.json'), 'utf8'));
  const definitions = new Map();
  const files = manifest.serviceFiles.map(file => {
    const content = fs.readFileSync(path.join(root, file), 'utf8');
    const lines = [0];
    for (let p = content.indexOf('\n'); p >= 0; p = content.indexOf('\n', p + 1)) lines.push(p + 1);
    const anchor = (pos, symbol) => {
      let low = 0,
        high = lines.length;
      while (low + 1 < high) {
        const mid = (low + high) >> 1;
        if (lines[mid] <= pos) low = mid;
        else high = mid;
      }
      return { file, line: low + 1, column: pos - lines[low] + 1, symbol };
    };
    for (const match of content.matchAll(/\bdefine\s*\(\s*["']([^"']+)["']/g)) {
      if (!definitions.has(match[1])) definitions.set(match[1], []);
      definitions.get(match[1]).push(anchor(match.index, match[1]));
    }
    return { file, content, anchor };
  });
  const source = { root, files, definitions };
  cache.set(appid, source);
  return source;
};
const specific = [
  {
    match: /__taroRegisterRecursiveComponent/,
    code: 'taro-bootstrap',
    priority: 'P1',
    symbols: ['__taroRegisterRecursiveComponent=function'],
    action:
      '京东 order_center/index 包包含真实 Taro 递归组件初始化函数。追踪 detail/list 的引导依赖；把该初始化提取为可复用的依赖入口，或按原包声明加载 index 引导后再执行消费者。不得添加空函数绕过组件注册。',
    validate:
      '分别从首页直接冷开 detail/list，检查递归组件实际创建、内容渲染；再走 index→detail 和返回路径，确认初始化一次且不重复 onLaunch。'
  },
  {
    match: /reactCompHelper/,
    code: 'meituan-react-bootstrap',
    priority: 'P1',
    symbols: ['reactCompHelper'],
    action:
      '核对 gnc/gc/mc-one-base 引用对象所属的 React 引导模块和初始化返回值。先执行真实框架入口再注册依赖组件；检查跨分包公共运行时是否被隔离或遗漏。',
    validate: '对三个分包逐个全新上下文打开，验证组件树与点击响应，不能只检查 Page 已注册。'
  },
  {
    match: /mix is not defined/,
    code: 'meituan-mix-bootstrap',
    priority: 'P1',
    symbols: ['mix'],
    action:
      '定位 mix 的调用和赋值上下文，确认原生插件/公共包注入契约。若完整包有初始化，补确定的依赖顺序；若没有，需匹配版本构建，不能把 mix 伪造成全局空对象。',
    validate: 'waimai-mt-sub-1/101、fkmp 冷开无自由变量错误，真实网络回调和页面渲染均完成。'
  },
  {
    match: /reading 'perf'/,
    code: 'meituan-perf-bootstrap',
    priority: 'P1',
    symbols: ['perf'],
    action: '追踪榛果公共运行时提供 perf 的对象；区分宿主原生性能 API 与业务依赖未初始化。仅实现已确认的宿主契约，或者补真实公共包入口。',
    validate: 'zhenguo 及过滤、商品组件冷开；记录首次异常与公共运行时初始化顺序。'
  },
  {
    match: /Cat is not defined/,
    code: 'meituan-cat-bootstrap',
    priority: 'P1',
    symbols: ['Cat'],
    action: '定位美团监控 Cat 的真实导出与首次引用；核对 sgmsc 系列分包共享引导代码是否先执行。不能把业务监控全局缺失误当作微信登录失败。',
    validate: 'sgmsc 各失败分包冷开，保留真实监控失败回调并验证页面实际展示。'
  },
  {
    match: /REC_UNIVERSAL_SRC/,
    code: 'kuaituantuan-build-constant',
    priority: 'P1',
    symbols: ['REC_UNIVERSAL_SRC'],
    action:
      '包中引用了未定义的构建常量 REC_UNIVERSAL_SRC。检查原始编译产物和打包注入；只有能从同版本配置确认值时才补构建定义，否则重新提供匹配版本包。',
    validate: 'packageActivity 冷开，追踪实际使用该常量的跳转/资源地址；禁止随意填空字符串。'
  },
  {
    match: /reading 'mobx'/,
    code: 'pdd-mobx-bootstrap',
    priority: 'P1',
    symbols: ['mobx'],
    action: '核对 garden 公共状态库的导出对象和初始化时序；检查主包/分包公共 vendor 是否同版本。补真实模块而不是空 mobx 对象。',
    validate: 'garden 冷开后触发一次状态变化并观察 UI 更新，同时验证失败网络分支。'
  },
  {
    match: /app is not defined/,
    code: 'smzdm-free-variable',
    priority: 'P1',
    symbols: ['app'],
    action:
      'focus_service/help_home 在业务工厂中引用自由变量 app。追踪是否缺少 getApp 绑定或构建注入；需修正业务源码/匹配完整构建。运行器不应为所有业务写入同名全局变量。',
    validate: '两个路由独立冷开；验证 getApp 身份、页面初始化、请求参数以及切换应用后的隔离。'
  },
  {
    match: /reading 'setChanges'/,
    code: 'tongcheng-state-owner',
    priority: 'P1',
    symbols: ['setChanges'],
    action:
      '定位 setChanges 接收者及其 store/组件创建过程，核对 flight 公共初始化与页面 lifetimes 的执行顺序。不能用空 setChanges 掩盖缺失状态树。',
    validate: '五个受影响分包独立冷开并改变一次业务状态，验证绑定组件实际更新。'
  },
  {
    match: /typeCheck.*not a function/,
    code: 'zhuanzhuan-export',
    priority: 'P1',
    symbols: ['typeCheck'],
    action:
      '核对 subPages/post 导入模块的 typeCheck 导出形式，检查 CJS/ESM 默认导出互操作和包版本一致性。按实际导出修复适配，不能把判断函数强制返回 true。',
    validate: '发布页冷开，并用合法/非法输入验证判断分支和 UI 提示。'
  },
  {
    match: /reading '__moduleCache__'/,
    code: 'taobao-module-runtime',
    priority: 'P1',
    symbols: ['__moduleCache__'],
    action:
      '核对闪购框架运行时的模块缓存所属对象与引导入口，定位跨包加载前后首次变为 undefined 的位置。补真实运行时依赖，不能创建空缓存冒充初始化完成。',
    validate: 'ele-order-detail/ele-cmp 独立冷开以及跨包跳转，模块工厂只运行一次。'
  },
  {
    match: /reading 'toLowerCase'/,
    code: 'taobao-component-name',
    priority: 'P1',
    symbols: ['toLowerCase'],
    action:
      '追踪拼团组件向注册/渲染器传入的名称或类型，确定哪个参数为 undefined；核对组件映射与框架引导，不能靠 String(undefined) 继续渲染。',
    validate: 'pintuan-order/pages-pintuan 冷开并验证相关组件有内容、事件可触发。'
  },
  {
    match: /reading 'params'/,
    code: 'taobao-route-context',
    priority: 'P1',
    symbols: ['params'],
    action:
      '核对闪购页面框架读取 params 的路由对象，以及 onLaunch/onLoad 前宿主注入的 query/path。对照原始构建确认契约后修复生命周期或适配。',
    validate: '首页和 elecheck 冷开；带 query 直接链接、navigateTo、返回三种路径都应获得正确参数。'
  },
  {
    match: /reading 'call'/,
    code: 'dingdong-webpack-module',
    priority: 'P1',
    symbols: ['.call('],
    action:
      '定位叮咚 webpack 中访问未定义模块工厂的 ID；对照 chunk 清单检查依赖注册顺序、缺失 chunk 和版本。先补真实模块工厂，再执行页面入口。',
    validate: 'sizeAlertComp 组件包在新上下文加载成功，并检查组件实际渲染及重复加载不重复执行。'
  }
];
const output = [];
for (const failure of baseline.failures) {
  const source = sourceFor(failure.appid);
  const report = JSON.parse(fs.readFileSync(path.join(directory, 'apps', failure.appid + '.json'), 'utf8'));
  const row = report.packages.find(row => row.root === failure.root);
  const original = path.resolve('logs/catalog/apps', failure.appid + '.json');
  const raw = fs.existsSync(original)
    ? JSON.parse(fs.readFileSync(original, 'utf8')).packages.find(r => r.root === failure.root)
    : undefined;
  const inherited = raw?.before?.runtimeErrors || [];
  const newRuntimeErrors = (row.runtimeErrors || []).filter(error => !inherited.includes(error));
  const primary = [row.error, JSON.stringify(row.injection || {}), ...(row.pageErrors || []), ...newRuntimeErrors]
    .filter(Boolean)
    .join('\n');
  const allErrors = primary + '\n' + (row.runtimeErrors || []).join('\n');
  const missingIds = [...new Set([...allErrors.matchAll(/module '([^']+)' is not defined/g)].map(match => match[1]))];
  const modules = missingIds.map(id => ({
    id,
    definitions: source.definitions.get(id) || [],
    // Similar names are evidence for investigation, never a safe alias automatically.
    sameBasenameCandidates: source.definitions.has(id)
      ? []
      : [...source.definitions.keys()]
          .filter(other => path.posix.basename(other) === path.posix.basename(id))
          .slice(0, 12)
          .flatMap(other => source.definitions.get(other)),
    appearsInPrimaryFailure: primary.includes(id)
  }));
  let plan = specific.find(item => item.match.test(primary));
  const relevantModules = modules.filter(module => module.appearsInPrimaryFailure);
  if (relevantModules.length) {
    const exists = relevantModules.every(module => module.definitions.length);
    const alternate = relevantModules.some(module => !module.definitions.length && module.sameBasenameCandidates.length);
    plan = {
      code: exists ? 'module-present-order-or-realm' : alternate ? 'module-path-or-version-mismatch' : 'module-absent-from-service-index',
      priority: 'P1',
      symbols: [],
      action: exists
        ? '缺失 ID 在本地 serviceFiles 中有精确定义。核对首次 require 与 define 的先后、定义所属上下文和跨包 require.async；小象 9e6c 同包先 require 后 define，京东 pluginModule 则在 union 包。设计分阶段定义/启动或确定的依赖注入，保留 SDK 模块缓存和页面路由上下文，不需重复下载已有文件。'
        : alternate
          ? '当前 ID 无精确定义，但同名模块存在其他目录。逐调用点核对相对路径、真实模块签名和原始包版本；确认语义相同后修正打包/解析。不能按 basename 自动建立别名，否则可能引用不同业务模块。'
          : '当前导入 serviceFiles 没有该 ID 的定义。检查原备份同版本主包/分包和导入清单是否遗漏；若原包也缺失，需匹配版本的构建包。不得返回空模块。',
      validate:
        '全新上下文直接打开该目标；记录该 ID 的 define/require 顺序和上下文，验证入口只执行一次、相关组件渲染且无模块异常；再验证正常跨包跳转。'
    };
  }
  if (failure.root === '__wx__/')
    plan = {
      code: 'wechat-native-built-in-route',
      priority: 'P2',
      symbols: [],
      action:
        '这些是微信客户端内置功能页（例如 open-api-redirecting-page/choose-wifi-credential-page），并非普通业务源码页面。区分平台能力与用户页面，明确支持的能力适配；不伪造 Page 注册以消除失败数。',
      validate: '从实际业务入口触发对应原生能力，支持时验证完整回调，不支持时明确 fail 并回到可操作页面。'
    };
  plan ||= row.pageErrors?.length
    ? {
        code: 'page-error-needs-first-rejection',
        priority: 'P1',
        symbols: [],
        action:
          '页面级异常仍是真实失败。若 Promise 拒绝 reason 为 undefined（唯品会等），需在业务子上下文记录拒绝创建堆栈、首个失败请求与页面生命周期；不能从 undefined 推断为缺登录或缺包，也不能全局吞异常。',
        validate: '重复三次独立冷开并保存页面、异常和真实响应；只有定位到首个因果错误后再确定补宿主、补代码或业务回退方案。'
      }
    : {
        code: failure.appid === 'wx404dde55fb12df78' ? 'drama-page-registration' : 'configured-route-not-registered',
        priority: 'P1',
        symbols: [],
        action:
          failure.appid === 'wx404dde55fb12df78'
            ? '绿泡泡主包/三个业务分包代码可读，但配置路由没有进入 SDK 注册表。沿各路由工厂和公共 Page 包装器追踪条件注册、版本配置与初始化；先核对真实工厂是否执行，避免加假页面。'
            : '配置存在但该轮 SDK 注册表中缺页面。按下面路由的精确定义定位工厂，核对条件注册、组件/页面类型、模板与延迟 chunk；若依赖此前已报错，先修首个错误再复测。',
        validate: '对 missingRegistrations 中每个路由逐一冷开；核对 Page 注册、onLoad/onReady、内容和事件，然后验证重复导航与跨包返回。'
      };
  const entry = source.files.find(file => file.file === row.file);
  const anchors = [];
  for (const route of row.missingRegistrations || []) anchors.push(...(source.definitions.get(route + '.js') || []));
  for (const symbol of plan.symbols || []) {
    const local = source.files.filter(file => file.file === row.file);
    for (const file of [...local, ...source.files.filter(file => file.file !== row.file)]) {
      const pos = file.content.indexOf(symbol);
      if (pos >= 0) anchors.push(file.anchor(pos, symbol));
      if (anchors.length >= 8) break;
    }
  }
  output.push({
    index: output.length + 1,
    appid: failure.appid,
    name: failure.name,
    root: failure.root,
    target: failure.target || null,
    baselinePassed: false,
    repairStatus: '方案待实施与复测',
    priority: plan.priority,
    causeGroup: plan.code,
    sourceEntry: row.file,
    sourceSHA256: entry && createHash('sha256').update(entry.content).digest('hex'),
    primaryEvidence: primary,
    startupInheritedErrors: inherited,
    newRuntimeErrors,
    missingRegistrations: row.missingRegistrations || [],
    modules,
    sourceAnchors: anchors.slice(0, 8),
    action: plan.action,
    validation: plan.validate,
    boundary:
      '源码位置证明符号/定义存在；除明确的缺失定义和顺序证据外，方案仍需运行时因果验证。HTTP-only 只改变传输，不会补业务模块或完成微信授权。'
  });
}
const groups = [...new Set(output.map(row => row.causeGroup))].map(code => ({
  code,
  count: output.filter(row => row.causeGroup === code).length
}));
fs.writeFileSync(
  path.join(directory, 'repair-plan.json'),
  JSON.stringify(
    {
      generatedAt: new Date().toISOString(),
      baselineGeneratedAt: baseline.generatedAt,
      scope: '保存的 128 个失败单元逐项源码分析；不是新的 1512 项执行结果，不把方案视为修复或 E2E 通过。',
      sourceSearch: '仅索引 manifest.serviceFiles 的 define ID；无定义指当前导入索引无定义，不声称原始手机备份或线上不存在。',
      groups,
      failures: output
    },
    null,
    2
  ) + '\n'
);
const clean = text =>
  String(text || '')
    .replace(/\|/g, '\\|')
    .replace(/\n/g, ' ');
const markdown = [
  '# 128 个失败加载单元：逐项修复方案',
  '',
  `基于 ${baseline.generatedAt} 的失败快照逐项分析，生成于 ${new Date().toISOString()}。**以下全部为待实施/待复测方案，不是 128 项已修复。**`,
  '',
  'HTTP-only 策略独立处理 TCP/UDP/QUIC/业务 WebSocket；它不能修复模块定义、页面注册、框架状态、登录权限。Promise 的 undefined 拒绝保留为未归因，不能统称为缺少票据。',
  '',
  '模块 ID 在整个导入 serviceFiles 范围重新检索，包括 runtimeErrors。精确定义、同名候选分别列出；同名候选不自动建立别名。源码锚点包含文件、行和列，便于处理压缩后的单行代码。完整错误、继承自主包的异常与源码 SHA256 见 [repair-plan.json](repair-plan.json)。',
  '',
  '| 原因/调查组 | 项数 |',
  '| --- | ---: |',
  ...groups.map(g => `| ${g.code} | ${g.count} |`),
  '',
  ...output.flatMap(row => [
    `## ${row.index}. ${row.name} · ${row.root}`,
    '',
    `- appid：\`${row.appid}\`；目标：\`${row.target || '无页面：原生注入'}\`；${row.priority}；状态：${row.repairStatus}。`,
    `- 入口：\`${row.sourceEntry}\`。`,
    ...(row.sourceAnchors.length
      ? [
          `- 源码检索锚点（符号/定义位置，尚非因果堆栈）：${row.sourceAnchors.map(a => `\`${a.file}:${a.line}:${a.column}\`（${clean(a.symbol)}）`).join('；')}。`
        ]
      : ['- 当前快照缺少精确业务堆栈；不得编造报错行。']),
    ...row.modules.map(
      m =>
        `- 模块 \`${m.id}\`：${m.definitions.length ? m.definitions.map(a => `精确定义 \`${a.file}:${a.line}:${a.column}\``).join('；') : '当前导入索引无精确定义'}${m.sameBasenameCandidates.length ? '；同名候选 ' + m.sameBasenameCandidates.map(a => `\`${a.symbol}\` @ \`${a.file}:${a.line}:${a.column}\``).join('；') : ''}${m.appearsInPrimaryFailure ? '' : '。此错误是背景证据，不足以单独认定本单元的直接原因'}。`
    ),
    `- 处理：${row.action}`,
    `- 验收：${row.validation}`,
    ''
  ])
].join('\n');
fs.writeFileSync(path.join(directory, 'REPAIR_PLAN.md'), markdown);
console.log(JSON.stringify({ failures: output.length, groups }));
