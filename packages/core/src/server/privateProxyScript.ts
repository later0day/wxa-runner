import { labelScriptSource } from '../runtime/scriptSource';

/** Only executable browser loads get a source name. API bodies, SRI and streams stay intact. */
export async function privateProxyScript(response: Response, target: string, destination: string, integrity: boolean): Promise<Response> {
  const mime = response.headers.get('content-type') || '';
  const charset = /charset\s*=\s*["']?([^;\s"']+)/i.exec(mime)?.[1];
  if (
    destination !== 'script' ||
    integrity ||
    response.status !== 200 ||
    !/^(?:text|application)\/(?:java|ecma)script\b/i.test(mime) ||
    (!!charset && !/^(?:utf-?8|us-ascii)$/i.test(charset))
  )
    return response;
  const source = new URL(target);
  source.username = source.password = source.search = source.hash = '';
  const headers = new Headers(response.headers);
  for (const header of ['content-length', 'content-encoding', 'etag', 'content-md5', 'digest']) headers.delete(header);
  headers.set('cache-control', 'no-store');
  return new Response(labelScriptSource(await response.text(), source.href), { status: response.status, headers });
}
