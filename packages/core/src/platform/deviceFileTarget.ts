import { isPreviewHost } from './previewIsolation';
/** Resolve only this device's persisted file URLs. Never make a network request to their obsolete preview host/port. */
export function deviceFileTarget(
  url: URL,
  device: { id: string; fileSession: string; previewDomain?: string; legacyDomains?: string[]; legacyOrigins?: string[] }
) {
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) return;
  if (
    !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) &&
    !isPreviewHost(url.host, device.previewDomain) &&
    !device.legacyDomains?.some(domain => isPreviewHost(url.host, domain)) &&
    !device.legacyOrigins?.includes(url.origin)
  )
    return;
  const match = /^\/__devices__\/([\da-f-]+)\/session\/[\da-f-]+(\/__wxa__\/(?:usr|tmp)\/([\da-f-]+)\/.+)$/.exec(url.pathname);
  if (match?.[1] !== device.id || match[3] !== device.fileSession) return;
  try {
    if (
      match[2].split('/').some(part => {
        const decoded = decodeURIComponent(part);
        return decoded === '.' || decoded === '..' || /[/\\]/.test(decoded) || decoded.includes(String.fromCharCode(0));
      })
    )
      return;
  } catch {
    return;
  }
  return match[2] + url.search;
}
