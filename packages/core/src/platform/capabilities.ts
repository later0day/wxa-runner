/** Shared names, HTTP binding, and future MCP metadata. No MCP transport is exposed. */
const entries: Array<[string, string, string, string, string, Record<string, string>]> = [
  [
    'fingerprints.coverage',
    '四报告指纹来源与模板覆盖清单（不等于业务验收）',
    'read',
    'GET',
    '/fingerprint-coverage',
    { templateId: 'string?' }
  ],
  ['devices.list', '列出设备', 'read', 'GET', '/devices', {}],
  ['devices.get', '设备详情', 'read', 'GET', '/devices/:id', { id: 'string' }],
  [
    'devices.create',
    '创建设备',
    'write',
    'POST',
    '/devices',
    {
      packageId: 'string',
      fingerprintId: 'string',
      name: 'string',
      wxid: 'string?',
      proxyId: 'string|null',
      direct: 'boolean',
      networkTransport: 'http-only|http-ws-proxy?'
    }
  ],
  [
    'devices.update',
    '编辑停止的设备',
    'write',
    'PUT',
    '/devices/:id',
    {
      id: 'string',
      name: 'string?',
      wxid: 'string?',
      fingerprintId: 'string?',
      proxyId: 'string|null',
      direct: 'boolean?',
      networkTransport: 'http-only|http-ws-proxy?'
    }
  ],
  ['devices.delete', '删除停止的设备', 'write', 'DELETE', '/devices/:id', { id: 'string' }],
  [
    'devices.environment',
    '配置停止设备的代理定位及随机 LAN；录屏固定 off（randomRecording 为兼容参数）',
    'write',
    'POST',
    '/devices/:id/environment',
    { id: 'string', proxyLocation: 'boolean', randomLocalIP: 'boolean', randomRecording: 'boolean' }
  ],
  ...['start', 'stop', 'restart', 'upgrade', 'reset-storage', 'restore'].map(
    action =>
      [
        'devices.' + action,
        action === 'start'
          ? '加入设备共享预览'
          : action === 'stop'
            ? '停止设备的所有预览'
            : action === 'restart'
              ? '重启设备的所有预览'
              : '设备操作 ' + action,
        'write',
        'POST',
        '/devices/:id/' + action,
        {
          id: 'string',
          ...(action === 'start' || action === 'restart' ? { owner: 'string' } : {}),
          ...(action === 'upgrade' ? { packageId: 'string' } : {}),
          ...(action === 'restore' ? { backupId: 'string' } : {})
        }
      ] as [string, string, string, string, string, Record<string, string>]
  ),
  ['devices.traffic', '设备业务流量', 'read', 'GET', '/devices/:id/traffic', { id: 'string' }],
  ['devices.errors', '设备运行错误', 'read', 'GET', '/devices/:id/errors', { id: 'string' }],
  ['devices.storage', '读取设备存储', 'read', 'GET', '/devices/:id/storage', { id: 'string' }],
  ...['fingerprints', 'packages', 'proxies', 'jobs', 'checks', 'batches', 'backups'].flatMap(
    kind =>
      [
        [kind + '.list', '列出 ' + kind, 'read', 'GET', '/' + kind, {}],
        [kind + '.get', '读取 ' + kind, 'read', 'GET', '/' + kind + '/:id', { id: 'string' }]
      ] as Array<[string, string, string, string, string, Record<string, string>]>
  ),
  ...['fingerprints', 'proxies'].flatMap(
    kind =>
      [
        [
          kind + '.create',
          '创建 ' + kind,
          'write',
          'POST',
          '/' + kind,
          kind === 'fingerprints'
            ? { name: 'string?', userAgent: 'string', systemInfo: 'object', network: 'string', memorySize: 'number' }
            : { name: 'string?', url: 'string', username: 'string?', password: 'string?' }
        ],
        [
          kind + '.update',
          '编辑 ' + kind,
          'write',
          'PUT',
          '/' + kind + '/:id',
          kind === 'fingerprints'
            ? { id: 'string', name: 'string?', userAgent: 'string?', systemInfo: 'object?', network: 'string?', memorySize: 'number?' }
            : { id: 'string', name: 'string?', url: 'string?', username: 'string?', password: 'string?' }
        ]
      ] as Array<[string, string, string, string, string, Record<string, string>]>
  ),
  ...['fingerprints', 'packages', 'proxies'].map(
    kind =>
      [kind + '.delete', '删除 ' + kind, 'write', 'DELETE', '/' + kind + '/:id', { id: 'string' }] as [
        string,
        string,
        string,
        string,
        string,
        Record<string, string>
      ]
  ),
  ['fingerprints.preview', 'CSV 全量预检', 'read', 'POST', '/fingerprints/preview', { csv: 'string' }],
  ['fingerprints.import', '导入 CSV', 'write', 'POST', '/fingerprints/import', { csv: 'string', source: 'string?' }],
  [
    'fingerprints.capture.preview',
    '预检真机采集快照（客户端声明来源）',
    'read',
    'POST',
    '/fingerprints/capture/preview',
    { capture: 'object', name: 'string?' }
  ],
  [
    'fingerprints.capture.import',
    '导入真机采集为独立模板',
    'write',
    'POST',
    '/fingerprints/capture/import',
    { capture: 'object', name: 'string?' }
  ],
  ['fingerprints.copy', '复制模板', 'write', 'POST', '/fingerprints/:id/copy', { id: 'string' }],
  [
    'packages.import',
    '导入包后台任务',
    'write',
    'POST',
    '/packages/import',
    { appid: 'string', version: 'string', projectPath: 'string?', files: 'array?', manifest: 'object?' }
  ],
  ['packages.versions', '查看 appid 所有版本', 'read', 'GET', '/package-versions/:appid', { appid: 'string' }],
  ['proxies.import', '逐行导入代理 URL', 'write', 'POST', '/proxies/import', { text: 'string' }],
  ['proxies.check', '立即巡检后台任务', 'write', 'POST', '/proxies/:id/check', { id: 'string' }],
  ['settings.get', '读取脱敏设置', 'read', 'GET', '/settings', {}],
  [
    'settings.update',
    '修改设置',
    'write',
    'PUT',
    '/settings',
    {
      baseLibVersion: 'string?',
      importDirectory: 'string?',
      codeApi: 'object?',
      checkUrl: 'string?',
      checkIntervalMs: 'number?',
      checkTimeoutMs: 'number?',
      checkConcurrency: 'number?',
      maxPreviews: 'number?',
      logRetentionDays: 'number?',
      username: 'string?',
      password: 'string?'
    }
  ],
  ['settings.backup', '平台备份', 'write', 'POST', '/settings/backup', {}],
  ['settings.restore', '恢复平台备份', 'write', 'POST', '/settings/restore', { backupId: 'string' }]
];
const examples: Record<string, unknown> = {
  id: 'record-id',
  appid: 'wx0123456789abcdef',
  packageId: 'package-id',
  fingerprintId: 'fingerprint-id',
  backupId: 'backup-id',
  name: '我的设备',
  owner: 'browser-controller-id',
  wxid: 'wxid_example',
  proxyId: null,
  direct: true,
  proxyLocation: false,
  randomLocalIP: true,
  randomRecording: false,
  userAgent: 'MicroMessenger/8.0.40',
  systemInfo: { screenWidth: 390, screenHeight: 844, pixelRatio: 3, model: 'iPhone 13', system: 'iOS 15' },
  network: 'wifi',
  memorySize: 4096,
  url: 'socks5://127.0.0.1:1080',
  username: 'admin',
  password: '<仅请求时提供>',
  text: 'http://127.0.0.1:8080',
  csv: 'user_agent,system_info,network,memory_size\n',
  source: 'templates.csv',
  version: '1',
  projectPath: '/srv/miniapp',
  files: [{ name: 'main.wxapkg', data: '<base64>' }],
  manifest: { main: 'main.wxapkg' },
  codeApi: { url: 'https://code.example/api', method: 'POST' },
  baseLibVersion: '3.18.2',
  importDirectory: '/srv/imports',
  checkUrl: 'https://api.ipify.org?format=json',
  checkIntervalMs: 300000,
  checkTimeoutMs: 10000,
  checkConcurrency: 5,
  maxPreviews: 2,
  logRetentionDays: 30
};
export const capabilities = entries.map(([name, description, access, method, path, parameters]) => ({
  name,
  description,
  access,
  method,
  path: '/api/platform/v1' + path,
  parameters,
  example: {
    method,
    path: '/api/platform/v1' + path,
    arguments: Object.fromEntries(Object.keys(parameters).map(k => [k, examples[k] ?? '<' + k + '>']))
  },
  mcpAvailable: false
}));
