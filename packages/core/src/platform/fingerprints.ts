import { createHash } from 'node:crypto';
import { parse } from 'csv-parse/sync';

function canonical(value: any): string {
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
  if (value && typeof value === 'object')
    return (
      '{' +
      Object.keys(value)
        .sort()
        .map(k => JSON.stringify(k) + ':' + canonical(value[k]))
        .join(',') +
      '}'
    );
  return JSON.stringify(value);
}
export function fingerprint(input: any) {
  let info = input.systemInfo ?? input.system_info ?? {};
  if (typeof info === 'string') {
    let text = info;
    for (let depth = 0; depth < 4; depth++) {
      try {
        info = JSON.parse(text);
        if (typeof info === 'string') {
          text = info;
          continue;
        }
        break;
      } catch {
        text = text.replace(/\\\\"/g, '"').replace(/\\"/g, '"');
      }
    }
  }
  if (!info || typeof info !== 'object' || Array.isArray(info)) throw new Error('system_info 不是有效 JSON 对象');
  const ua = String(input.userAgent ?? input.user_agent ?? '').trim();
  if (!ua || /[\r\n]/.test(ua)) throw new Error('user_agent 必填且不能换行');
  for (const key of ['screenWidth', 'screenHeight', 'pixelRatio']) if (!(Number(info[key]) > 0)) throw new Error(key + ' 必须为正数');
  const rawNetwork = input.network && input.network !== 'null' ? input.network : (info.networkType ?? info.network?.networkType);
  const network = rawNetwork == null || rawNetwork === 'null' ? 'unknown' : String(rawNetwork).toLowerCase();
  if (!['wifi', '2g', '3g', '4g', '5g', 'none', 'unknown'].includes(network)) throw new Error('无效网络类型');
  const memory = Number(
    (input.memorySize !== '' ? input.memorySize : undefined) ??
      (input.memory_size !== '' ? input.memory_size : undefined) ??
      info.memorySize ??
      0
  );
  if (!Number.isFinite(memory) || memory < 0) throw new Error('无效内存');
  const normalized = { userAgent: ua, systemInfo: info, network, memorySize: memory };
  return {
    ...normalized,
    name: String(input.name || [info.model, info.system, info.version].filter(Boolean).join(' · ')),
    hash: createHash('sha256').update(canonical(normalized)).digest('hex'),
    raw: input.raw ?? input
  };
}
/** Some captured profiles report a zero status bar alongside a positive safe
 * area. Keep the source snapshot, but reserve that inset in runtime geometry. */
export function fingerprintWindowInsets(info: Record<string, any>) {
  const height = Number(info.screenHeight);
  const inset = (value: unknown) => {
    const n = Number(value);
    return Number.isFinite(n) && n >= 0 && n < height ? n : 0;
  };
  const statusBarHeight = inset(info.statusBarHeight) || inset(info.safeArea?.top);
  const bottom = Number(info.safeArea?.bottom);
  return {
    statusBarHeight,
    safeAreaBottom: Number.isFinite(bottom) && bottom > statusBarHeight && bottom <= height ? height - bottom : 0
  };
}

export function fingerprintCsv(text: string) {
  const valid: any[] = [],
    errors: any[] = [];
  const rows = parse(text, {
    columns: true,
    bom: true,
    skip_empty_lines: true,
    info: true,
    relax_column_count: true,
    skip_records_with_error: true,
    on_skip: (error: any) => errors.push({ line: error.lines, error: error.message })
  });
  rows.forEach(({ record: row, info }: any) => {
    try {
      if (info.error) throw info.error;
      valid.push({ line: info.lines, ...fingerprint(row) });
    } catch (error) {
      errors.push({ line: info.lines, error: (error as Error).message });
    }
  });
  const unique = new Map<string, any>();
  for (const row of valid) if (!unique.has(row.hash)) unique.set(row.hash, row);
  return {
    total: valid.length + errors.length,
    valid: valid.length,
    duplicates: valid.length - unique.size,
    errors,
    templates: [...unique.values()]
  };
}
