import { createHash } from 'node:crypto';
import { isIP } from 'node:net';

export interface RemotePreview {
  managerOrigin: string;
  domain: string;
}
export function validateRemotePreview(remote: RemotePreview) {
  const manager = new URL(remote.managerOrigin);
  const domain = remote.domain.toLowerCase();
  if (
    manager.protocol !== 'https:' ||
    manager.username ||
    manager.password ||
    manager.pathname !== '/' ||
    manager.search ||
    manager.hash ||
    !/^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/.test(domain) ||
    (!manager.hostname.endsWith('.' + domain) && !isIP(manager.hostname)) ||
    isPreviewHost(manager.host, domain) ||
    isH5PreviewHost(manager.host, domain)
  )
    throw Error('远程预览必须配置 HTTPS 管理台及独立设备子域名');
  return { managerOrigin: manager.origin, domain };
}
const escaped = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Device origins never equal the management origin. No same-origin fallback. */
export function previewIsolation(deviceId: string, epoch: string, manager: string, remote?: RemotePreview) {
  const url = new URL(manager);
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  const deployment = remote && validateRemotePreview(remote);
  if (
    !['http:', 'https:'].includes(url.protocol) ||
    url.username ||
    url.password ||
    (!local && (!deployment || deployment.managerOrigin !== url.origin))
  )
    throw new Error('隔离预览需要通过 localhost 访问管理台；远程部署须先配置独立预览站点，禁止回退到同源运行');
  const key = createHash('sha256')
    .update(deviceId + ':' + epoch)
    .digest('hex')
    .slice(0, 32);
  return {
    managerOrigin: url.origin,
    previewOrigin: `${url.protocol}//wxa-${key}.${local ? 'localhost' : deployment!.domain}${url.port ? ':' + url.port : ''}`
  };
}
export function isPreviewHost(host: string, domain?: string) {
  return (
    /^wxa-[0-9a-f]{32}\.localhost(?::\d+)?$/i.test(host) ||
    (!!domain && new RegExp('^wxa-[0-9a-f]{32}\\.' + escaped(domain) + '(?::\\d+)?$', 'i').test(host))
  );
}
export function isH5PreviewHost(host: string, domain?: string) {
  return (
    /^wxa-h5-[0-9a-f]{32}\.[0-9a-f]{32}\.localhost(?::\d+)?$/i.test(host) ||
    (!!domain && new RegExp('^wxa-h5-[0-9a-f]{32}\\.' + escaped(domain) + '(?::\\d+)?$', 'i').test(host))
  );
}
