import express from 'express';
import http from 'http';
import { AddressInfo } from 'net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { codeApiRouter, CodeApiOptions } from '../../packages/core/src/server/codeApi';

describe('统一 code API 服务适配', () => {
  const servers: http.Server[] = [];
  let provider: string;
  const calls: { url: string; method?: string; authorization?: string; body: string }[] = [];
  const listen = async (server: http.Server) => {
    servers.push(server);
    await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
    return `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  };
  const router = async (options: CodeApiOptions) => {
    const app = express();
    app.use(codeApiRouter('wx0000000000000001', options));
    return (await listen(http.createServer(app))) + '/code-login';
  };
  beforeAll(async () => {
    provider = await listen(
      http.createServer((req, res) => {
        let body = '';
        req.on('data', chunk => (body += chunk));
        req.on('end', () => {
          calls.push({ url: req.url!, method: req.method, authorization: req.headers.authorization, body });
          if (req.url?.startsWith('/slow')) return;
          res.setHeader('Content-Type', 'application/json');
          if (req.url?.startsWith('/http-error')) {
            res.writeHead(403).end('{"secret":"provider-secret"}');
            return;
          }
          if (req.url?.startsWith('/invalid')) {
            res.end('{"code":403,"secret":"provider-secret"}');
            return;
          }
          res.end('{"result":{"loginCode":"fixture-only"}}');
        });
      })
    );
  });
  afterAll(async () => {
    await Promise.all(
      servers.map(
        server =>
          new Promise<void>(resolve => {
            server.closeAllConnections();
            server.close(() => resolve());
          })
      )
    );
  });
  const request = (url: string, data: any = {}) =>
    fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });

  it('GET 使用服务端默认 wxid、自定义返回路径和鉴权；浏览器不能替换 appid', async () => {
    const url = await router({
      url: provider + '/code?existing=1',
      method: 'GET',
      wxid: 'fixture-wxid',
      headers: { Authorization: 'server-secret' },
      codePath: 'result.loginCode'
    });
    const response = await request(url, { appid: 'wxffffffffffffffff' });
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(await response.json()).toEqual({ code: 'fixture-only' });
    const call = calls.at(-1)!;
    expect(call.method).toBe('GET');
    expect(call.authorization).toBe('server-secret');
    expect(Object.fromEntries(new URL(call.url, provider).searchParams)).toEqual({
      existing: '1',
      wxid: 'fixture-wxid',
      appid: 'wx0000000000000001'
    });
  });

  it.each(['/invalid', '/http-error', '/slow'])('上游错误或超时返回失败，不转发服务内容：%s', async endpoint => {
    const url = await router({ url: provider + endpoint, wxid: 'fixture-wxid', timeoutMs: 100 });
    const response = await request(url);
    expect(response.status).toBe(502);
    const text = await response.text();
    expect(text).not.toContain('provider-secret');
    expect(text).not.toContain('fixture-only');
  });

  it('未配置 URL 时不调用上游、不生成假 code', async () => {
    const url = await router({ url: '' });
    const count = calls.length;
    const response = await request(url, { wxid: 'fixture-wxid' });
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ error: '尚未配置 code API 服务地址' });
    expect(calls.length).toBe(count);
  });
});
