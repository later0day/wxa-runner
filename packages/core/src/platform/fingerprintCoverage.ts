import catalog from './fingerprintCoverageCatalog.json';

export const coverageModes: Record<string, string> = {
  template: '模板映射',
  geometry: '模板参与 / 几何重算',
  conditional: '条件配置',
  runtime: '运行器 / 实际状态',
  simulation: '固定模拟',
  event: '实际事件依赖',
  identity: '真实身份依赖',
  business: '原业务 SDK / 上下文',
  unsupported: '原生能力不可用'
};
function at(value: any, path: string) {
  return path.split('.').reduce((v, key) => v?.[key], value);
}
function populated(value: any): boolean {
  if (value === undefined || value === null || value === '') return false;
  if (typeof value === 'object') return Object.values(value).some(populated);
  return true; // 0 and false are valid configured values.
}
function supplied(profile: any, id: string, paths: string[]) {
  if (id === 'wifi' || id === 'api.getConnectedWifi') {
    const wifi = profile.systemInfo?.wifi?.wifi || profile.systemInfo?.wifi;
    return typeof wifi?.SSID === 'string' && !!wifi.SSID && typeof wifi?.BSSID === 'string' && !!wifi.BSSID;
  }
  return paths.some(path => populated(at(profile, path)));
}
/** Read-only configuration inventory. No API call, business acceptance or secret values inferred. */
export function fingerprintCoverage(templates: any[], templateId?: string) {
  const selected = templateId ? templates.filter(t => t.id === templateId) : templates;
  if (templateId && !selected.length) throw new Error('模板不存在');
  const paths = new Map<string, { present: number; populated: number }>();
  const walk = (value: any, path: string, seen: Set<string>, filled: Set<string>, depth = 0) => {
    if (!value || typeof value !== 'object' || depth > 8) return;
    for (const [key, v] of Object.entries(value)) {
      const name = path ? path + '.' + key : key;
      seen.add(name);
      if (populated(v)) filled.add(name);
      if (!Array.isArray(v)) walk(v, name, seen, filled, depth + 1);
    }
  };
  for (const profile of selected) {
    const seen = new Set<string>(),
      filled = new Set<string>();
    walk(
      { userAgent: profile.userAgent, network: profile.network, memorySize: profile.memorySize, systemInfo: profile.systemInfo },
      '',
      seen,
      filled
    );
    for (const path of seen) {
      const row = paths.get(path) || { present: 0, populated: 0 };
      row.present++;
      if (filled.has(path)) row.populated++;
      paths.set(path, row);
    }
  }
  const items = catalog.items.map(item => ({
    ...item,
    modeLabel: coverageModes[item.mode],
    configured: selected.filter(t => supplied(t, item.id, item.paths)).length,
    verification: '配置/实现清单，非本次业务 E2E 验收'
  }));
  const fields = [...paths]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([path, count]) => {
      const provider = items.find(i => i.category !== 'wx API' && i.paths.includes(path));
      const parent = items.find(i => i.category !== 'wx API' && i.paths.some(p => path.startsWith(p + '.')));
      const policy = provider || parent;
      const metadata = path.endsWith('.errMsg');
      const pixelAlias = path === 'systemInfo.devicePixelRatio';
      const memoryAlias = path === 'systemInfo.memorySize';
      const proxyState = path === 'systemInfo.network.hasSystemProxy';
      return {
        path,
        ...count,
        mode: metadata ? 'metadata' : pixelAlias || memoryAlias ? 'alias' : proxyState ? 'runtime' : policy?.mode || 'aggregate',
        modeLabel: metadata
          ? '协议元数据 / 非指纹'
          : pixelAlias
            ? '来源别名 / pixelRatio 为公开字段'
            : memoryAlias
              ? '来源值 / 独立 memorySize 列优先'
              : proxyState
                ? '实际设备代理绑定覆盖模板'
                : policy?.modeLabel || '仅聚合透传 / 无专用 API 映射证明',
        note: policy?.note || (metadata ? '实际 errMsg 由当前 API 调用生成。' : '保留来源字段不等于专用 API 采用，需单独核对消费者。'),
        itemIds: items.filter(i => i.paths.includes(path)).map(i => i.id)
      };
    });
  return {
    schemaVersion: 1,
    evaluatedAt: new Date().toISOString(),
    sourceRevision: catalog.generatedAt,
    scope:
      '全量原文索引与当前模板配置盘点；静态实现、字段有值、模拟状态、事件及业务验收分别展示。配置数表示至少一个来源路径有值，不表示复合字段完整。',
    modes: coverageModes,
    summary: {
      reports: catalog.reports.length,
      ...catalog.counts,
      pddSlots: catalog.pddSlots.length,
      inventoryItems: items.length,
      reportLinkedItems: items.filter(i => i.references.length).length,
      totalTemplates: templates.length,
      selectedTemplates: selected.length,
      mappedFields: fields.filter(f => ['template', 'geometry', 'conditional'].includes(f.mode)).length,
      sourceFields: fields.length,
      businessAccepted: null
    },
    templates: templates.map(t => ({ id: t.id, name: t.name })),
    reports: catalog.reports,
    records: catalog.records,
    items,
    fields,
    pddSlots: catalog.pddSlots.map(s => ({
      ...s,
      modeLabel: coverageModes[s.mode],
      configured: selected.filter(t => supplied(t, s.provider, s.paths)).length,
      verification: '静态槽位与来源映射；原报文有效性需对应业务逐项取证'
    }))
  };
}
