import express from 'express';
import http from 'http';
import https from 'node:https';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { AddressInfo } from 'net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { codeApiRouter, CodeApiOptions } from '../../packages/core/src/server/codeApi';

describe('统一 code API 服务适配', () => {
  const servers: http.Server[] = [];
  let provider: string, secureProvider: string, certificateRoot: string;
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
          if (req.url?.startsWith('/redirect')) {
            res.writeHead(302, { location: provider + '/must-not-receive-auth' }).end();
            return;
          }
          res.setHeader('Content-Type', 'application/json');
          if (req.url?.startsWith('/http-error')) {
            res.writeHead(403).end('{"secret":"provider-secret"}');
            return;
          }
          if (req.url?.startsWith('/invalid')) {
            res.end('{"code":403,"secret":"provider-secret"}');
            return;
          }
          if (req.url?.startsWith('/missing-material')) {
            res.writeHead(502, { 'content-type': 'application/json' });
            res.end(
              JSON.stringify({
                status: 'failed',
                error: 'wmpfcode: load materials cache: open C:/private/collector/mat.qn: missing',
                task_id: 'private-task'
              })
            );
            return;
          }
          if (req.url?.startsWith('/no-device')) {
            res.writeHead(400, { 'content-type': 'application/json' });
            res.end(JSON.stringify({ detail: '没有在线且支持取码的设备', secret: 'provider-secret' }));
            return;
          }
          if (req.url?.startsWith('/wmpf')) {
            const url = new URL(req.url, provider);
            res.end(
              JSON.stringify({
                code: 'fixture-appid-only',
                appid: url.pathname.endsWith('/mismatch') ? 'wxffffffffffffffff' : url.searchParams.get('appid'),
                status: url.pathname.endsWith('/pending') ? 'pending' : 'done'
              })
            );
            return;
          }
          res.end('{"result":{"loginCode":"fixture-only"}}');
        });
      })
    );
    certificateRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'wxa-code-api-tls-'));
    execFileSync(
      'openssl',
      [
        'req',
        '-x509',
        '-newkey',
        'rsa:2048',
        '-nodes',
        '-keyout',
        certificateRoot + '/key.pem',
        '-out',
        certificateRoot + '/cert.pem',
        '-subj',
        '/CN=localhost',
        '-days',
        '1'
      ],
      { stdio: 'ignore' }
    );
    secureProvider = (
      await listen(
        https.createServer(
          { key: fs.readFileSync(certificateRoot + '/key.pem'), cert: fs.readFileSync(certificateRoot + '/cert.pem') },
          (req, res) => {
            calls.push({ url: req.url!, method: req.method, authorization: req.headers.authorization, body: '' });
            if (req.url?.startsWith('/redirect')) return res.writeHead(302, { location: provider + '/must-not-receive-auth' }).end();
            res.setHeader('content-type', 'application/json');
            res.end(
              JSON.stringify({ code: 'fixture-tls-code', appid: new URL(req.url!, provider).searchParams.get('appid'), status: 'done' })
            );
          }
        )
      )
    ).replace('http:', 'https:');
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
    fs.rmSync(certificateRoot, { recursive: true, force: true });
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

  it('明确区分取码设备离线，同时不转发任意服务响应或密钥', async () => {
    const url = await router({ url: provider + '/no-device', requireWxid: false });
    const response = await request(url);
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ error: 'code API 没有在线且支持取码的设备，请先恢复取码设备' });
  });

  it('取码材料缺失显示安全的运维原因，不泄漏提供方机器路径或任务标识', async () => {
    const url = await router({ url: provider + '/missing-material', requireWxid: false });
    const response = await request(url);
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ error: 'code API 取码设备缺少微信材料缓存，请先修复取码设备' });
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
  it('仅 appid 模式允许空 wxid，覆盖上游 URL 的 appid，每次重新调用，不透出凭据或任务信息', async () => {
    const url = await router({
      url: provider + '/wmpf?appid=wxffffffffffffffff&wxid=old',
      method: 'GET',
      requireWxid: false,
      lockedWxid: true,
      headers: { Authorization: 'server-only' }
    });
    const before = calls.length;
    for (let i = 0; i < 2; i++) {
      const response = await request(url, { appid: 'wxffffffffffffffff', wxid: 'injected' });
      expect(await response.json()).toEqual({ code: 'fixture-appid-only' });
      const call = calls.at(-1)!;
      expect(Object.fromEntries(new URL(call.url, provider).searchParams)).toEqual({ appid: 'wx0000000000000001' });
      expect(call.authorization).toBe('server-only');
    }
    expect(calls.length).toBe(before + 2);
  });
  it('默认仍要求 wxid，不调用上游', async () => {
    const url = await router({ url: provider + '/wmpf', method: 'GET' });
    const count = calls.length;
    expect((await request(url)).status).toBe(503);
    expect(calls.length).toBe(count);
  });
  it.each(['/wmpf/mismatch', '/wmpf/pending'])('拒绝错 appid 或未完成的任务：%s', async endpoint => {
    const url = await router({ url: provider + endpoint, method: 'GET', requireWxid: false });
    expect((await request(url)).status).toBe(502);
  });
  it('默认校验证书；仅显式配置的 code 服务接受未受信任证书，不改变全局验证', async () => {
    const options: CodeApiOptions = { url: secureProvider + '/code', method: 'GET', requireWxid: false };
    expect((await request(await router(options))).status).toBe(502);
    const response = await request(await router({ ...options, allowInsecureTls: true }));
    expect(await response.json()).toEqual({ code: 'fixture-tls-code' });
    expect((await request(await router(options))).status).toBe(502);
  });
  it.each([false, true])('拒绝上游重定向，鉴权不发到跳转目标；自签名兼容=%s', async insecure => {
    const url = await router({
      url: (insecure ? secureProvider : provider) + '/redirect',
      method: 'GET',
      requireWxid: false,
      allowInsecureTls: insecure,
      headers: { Authorization: 'server-only' }
    });
    const before = calls.length;
    expect((await request(url)).status).toBe(502);
    expect(calls.length).toBe(before + 1);
    expect(calls.at(-1)!.url).toContain('/redirect');
  });
});
