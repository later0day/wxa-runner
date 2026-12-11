import { createHash } from 'node:crypto';

/** Local preview hosts are separate sites: browsers reject Domain=localhost cookies. */
export function previewIsolation(deviceId: string, epoch: string, manager: string) {
  const url = new URL(manager);
  if (
    !['http:', 'https:'].includes(url.protocol) ||
    url.username ||
    url.password ||
    !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
  )
    throw new Error('隔离预览需要通过 localhost 访问管理台；远程部署须先配置独立预览站点，禁止回退到同源运行');
  const key = createHash('sha256')
    .update(deviceId + ':' + epoch)
    .digest('hex')
    .slice(0, 32);
  return { managerOrigin: url.origin, previewOrigin: `${url.protocol}//wxa-${key}.localhost${url.port ? ':' + url.port : ''}` };
}
export function isPreviewHost(host: string) {
  return /^wxa-[0-9a-f]{32}\.localhost(?::\d+)?$/i.test(host);
}
