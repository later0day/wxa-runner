import express from 'express';

export interface CodeApiOptions {
  url: string;
  lockedWxid?: boolean;
  wxid?: string;
  method?: 'GET' | 'POST';
  headers?: Record<string, string>;
  /** Dot-separated JSON path; defaults to code, then data.code. */
  codePath?: string;
  timeoutMs?: number;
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
    if (!options.url || !wxid) {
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
        url.searchParams.set('wxid', wxid);
        url.searchParams.set('appid', appid);
      } else {
        init.headers = { 'Content-Type': 'application/json', ...options.headers };
        init.body = JSON.stringify({ wxid, appid });
      }
      const response = await fetch(url, init);
      if (!response.ok) throw new Error('upstream HTTP ' + response.status);
      const body = await response.json();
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
