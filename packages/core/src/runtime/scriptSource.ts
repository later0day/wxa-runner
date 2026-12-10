/** Diagnostic names are independent of the HTTP host and device preview lease.
 * These are virtual sources, not claims that code is running inside WeChat.
 */
export function scriptSourceUrl(url: string): string {
  const pathname = new URL(url, 'http://runtime.invalid').pathname;
  const businessPath = pathname.replace(/^\/__devices__\/[^/]+\/session\/[^/]+(?=\/)/, '').replace(/^\/__apps__\/[^/]+(?=\/)/, '');
  const runtime = /\/(__(?:wxa|baselib|plugin)__)(\/.*)$/.exec(pathname);
  if (!runtime) return /^(?:https?:)?\/\//.test(url) && businessPath === pathname ? url : 'app:///' + businessPath.replace(/^\/+/, '');
  const [, kind, tail] = runtime;
  if (kind === '__baselib__') return 'app-runtime:///baselib' + tail;
  if (kind === '__plugin__') return 'app-plugin://' + tail;
  if (tail.startsWith('/module/')) return 'app:///' + tail.slice('/module/'.length);
  if (tail.startsWith('/compiled-service/')) return 'app:///' + tail.slice('/compiled-service/'.length);
  if (tail.startsWith('/compiled-frame/')) return 'app:///' + tail.slice('/compiled-frame/'.length);
  if (tail.startsWith('/plugin/')) return 'app-plugin:///' + tail.slice('/plugin/'.length);
  if (tail === '/service-bootstrap.js') return 'app:///app-service.js';
  return 'app-runtime://' + tail;
}

/** Append only: original line/column positions and source maps stay intact. */
export function labelScriptSource(code: string, url: string): string {
  return `${code}\n//# sourceURL=${scriptSourceUrl(url)}\n`;
}
