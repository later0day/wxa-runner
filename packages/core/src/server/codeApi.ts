import express from 'express';
import https from 'node:https';

export interface CodeApiOptions {
  url: string;
  lockedWxid?: boolean;
  wxid?: string;
  method?: 'GET' | 'POST';
  headers?: Record<string, string>;
  /** Dot-separated JSON path; defaults to code, then data.code. */
  codePath?: string;
  timeoutMs?: number;
  /** Some providers assign their own account and accept only appid. Defaults to true. */
  requireWxid?: boolean;
  /** Explicit per-provider compatibility option; never changes global TLS validation. */
  allowInsecureTls?: boolean;
}

async function fetchCodeProvider(url: URL, init: RequestInit, allowInsecureTls: boolean) {
  if (url.protocol !== 'https:' || !allowInsecureTls) return fetch(url, { ...init, redirect: 'error' });
  // No redirects: a provider must never relay its Authorization to another host.
  return new Promise<Response>((resolve, reject) => {
    const requestHeaders: Record<string, string> = {};
    new Headers(init.headers).forEach((value, key) => {
      requestHeaders[key] = value;
    });
    const request = https.request(
      url,
      {
        method: init.method,
        headers: requestHeaders,
        rejectUnauthorized: false,
        signal: init.signal || undefined
      },
      response => {
        const chunks: Buffer[] = [];
        let size = 0;
        response.on('data', chunk => {
          size += chunk.length;
          if (size > 1024 * 1024) response.destroy(new Error('code provider response too large'));
          else chunks.push(Buffer.from(chunk));
        });
        response.on('error', reject);
        response.on('aborted', () => reject(new Error('code provider response aborted')));
        response.on('end', () => {
          if (response.statusCode && response.statusCode >= 300 && response.statusCode < 400) {
            reject(new Error('code provider redirect refused'));
            return;
          }
          const headers = new Headers();
          if (response.headers['content-type']) headers.set('content-type', response.headers['content-type']);
          try {
            resolve(new Response(Buffer.concat(chunks), { status: response.statusCode || 502, headers }));
          } catch (error) {
            reject(error);
          }
        });
      }
    );
    request.on('error', reject);
    if (typeof init.body === 'string') request.write(init.body);
    request.end();
  });
}

export function codeApiRouter(appid: string, options: CodeApiOptions): express.Router {
  const router = express.Router();
  router.post('/code-login', express.json({ limit: '8kb' }), async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const wxid = options.lockedWxid
      ? options.wxid?.trim()
      : typeof req.body?.wxid === 'string'
        ? req.body.wxid.trim()
        : options.wxid?.trim();
    if (!options.url || (options.requireWxid !== false && !wxid)) {
      res.status(503).json({ error: !options.url ? '尚未配置 code API 服务地址' : '请先设置用于 code API 的 wxid' });
      return;
    }
    try {
      // Appid is bound to the running project, never accepted from the browser.
      const url = new URL(options.url);
      if (!['https:', 'http:'].includes(url.protocol)) throw new Error('invalid protocol');
      const init: RequestInit = {
        method: options.method || 'POST',
        headers: options.headers,
        signal: AbortSignal.timeout(options.timeoutMs || 15000)
      };
      if (init.method === 'GET') {
        if (wxid) url.searchParams.set('wxid', wxid);
        else url.searchParams.delete('wxid');
        url.searchParams.set('appid', appid);
      } else {
        init.headers = { 'Content-Type': 'application/json', ...options.headers };
        init.body = JSON.stringify({ ...(wxid ? { wxid } : {}), appid });
      }
      const response = await fetchCodeProvider(url, init, options.allowInsecureTls === true);
      if (!response.ok) {
        // Only translate an exact known operational condition. Never forward
        // arbitrary provider messages, response bodies or credentials to business code.
        if (response.status === 400 || response.status === 502) {
          const failure = await response.json().catch(() => undefined);
          if (failure?.detail === '没有在线且支持取码的设备') {
            res.status(503).json({ error: 'code API 没有在线且支持取码的设备，请先恢复取码设备' });
            return;
          }
          if (
            failure?.status === 'failed' &&
            typeof failure.error === 'string' &&
            failure.error.startsWith('wmpfcode: load materials cache:') &&
            failure.error.includes('mat.qn')
          ) {
            res.status(503).json({ error: 'code API 取码设备缺少微信材料缓存，请先修复取码设备' });
            return;
          }
        }
        throw new Error('upstream HTTP ' + response.status);
      }
      const body = await response.json();
      if (body.appid !== undefined && body.appid !== appid) throw new Error('provider appid mismatch');
      if (body.status !== undefined && body.status !== 'done' && body.status !== 'success') throw new Error('provider code not ready');
      const code = options.codePath
        ? options.codePath.split('.').reduce((value, key) => value?.[key], body)
        : (body.code ?? body.data?.code);
      if (typeof code !== 'string' || !code.trim()) {
        res.status(502).json({ error: 'code API 没有返回有效的 code，请检查服务结果和 codePath 配置' });
        return;
      }
      res.json({ code: code.trim() });
    } catch {
      // Provider bodies, URL query strings and auth headers can contain credentials.
      res.status(502).json({ error: 'code API 请求失败或超时，请检查服务连接和鉴权配置' });
    }
  });
  return router;
}
