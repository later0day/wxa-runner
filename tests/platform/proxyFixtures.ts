import http from 'node:http';
import https from 'node:https';
import net from 'node:net';
import tls from 'node:tls';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { gzipSync, deflateSync, brotliCompressSync } from 'node:zlib';

export async function createProxyMatrix() {
  let root: string,
    plain: http.Server,
    secure: https.Server,
    servers: net.Server[] = [],
    ports: any = {},
    hits: any[] = [],
    socksTargets: string[] = [],
    caBefore: string[];
  const connections = new Set<net.Socket>();
  async function listen(server: net.Server) {
    servers.push(server);
    server.on('connection', s => {
      connections.add(s);
      s.on('close', () => connections.delete(s));
    });
    await new Promise<void>(r => server.listen(0, '127.0.0.1', r));
    return (server.address() as net.AddressInfo).port;
  }
  function target(req: http.IncomingMessage, res: http.ServerResponse) {
    let body = '';
    req.on('data', c => (body += c));
    req.on('end', () => {
      hits.push({ path: req.url, ip: req.socket.remoteAddress, port: req.socket.remotePort });
      if (req.url?.startsWith('/compressed/')) {
        const encoding = req.url.slice('/compressed/'.length);
        const encode = ({ gzip: gzipSync, deflate: deflateSync, br: brotliCompressSync } as const)[encoding as 'gzip' | 'deflate' | 'br'];
        const data = JSON.stringify({ text: '真实压缩资源'.repeat(1000), accepted: req.headers['accept-encoding'] });
        const bytes = encode(Buffer.from(data));
        res.writeHead(200, { 'content-type': 'application/json', 'content-encoding': encoding, 'content-length': bytes.length });
        res.end(bytes);
        return;
      }
      if (req.url === '/redirect') {
        res.writeHead(307, { location: '/echo' });
        res.end();
        return;
      }
      if (req.url === '/image') {
        res.setHeader('content-type', 'image/svg+xml');
        res.end('<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"><rect width="8" height="8" fill="red"/></svg>');
        return;
      }
      if (req.url === '/style') {
        res.setHeader('content-type', 'text/css');
        res.end('body { --proxy-test: accepted; }');
        return;
      }
      if (req.url === '/font') {
        const base = path.join(process.cwd(), 'node_modules/.pnpm');
        const vp = fs.readdirSync(base).find(n => n.startsWith('vitepress@'))!;
        res.setHeader('content-type', 'font/woff2');
        res.end(fs.readFileSync(path.join(base, vp, 'node_modules/vitepress/dist/client/theme-default/fonts/inter-roman-latin.woff2')));
        return;
      }
      if (req.url === '/range') {
        res.writeHead(206, { 'content-range': 'bytes 1-3/6', 'content-type': 'video/mp4' });
        res.end('bcd');
        return;
      }
      res.setHeader('content-type', 'application/json');
      res.end(
        JSON.stringify({
          ip: req.socket.remoteAddress,
          ua: req.headers['user-agent'],
          referer: req.headers.referer,
          range: req.headers.range,
          body
        })
      );
    });
  }
  function tunnel(server: http.Server, localAddress: string) {
    server.on('connect', (req, socket, head) => {
      if (req.headers['proxy-authorization'] !== 'Basic ' + Buffer.from('test:password').toString('base64')) {
        socket.end('HTTP/1.1 407 Proxy Authentication Required\r\n\r\n');
        return;
      }
      const u = new URL('http://' + req.url);
      const peer = net.connect({ host: u.hostname, port: Number(u.port), localAddress }, () => {
        socket.write('HTTP/1.1 200 Connection Established\r\n\r\n');
        if (head.length) peer.write(head);
        socket.pipe(peer).pipe(socket);
      });
      peer.on('error', () => socket.destroy());
      socket.on('error', () => peer.destroy());
      socket.on('close', () => peer.destroy());
    });
  }
  function forward(localAddress: string) {
    return (req: http.IncomingMessage, res: http.ServerResponse) => {
      if (req.headers['proxy-authorization'] !== 'Basic ' + Buffer.from('test:password').toString('base64')) {
        res.writeHead(407);
        res.end();
        return;
      }
      const u = new URL(req.url!);
      const headers = { ...req.headers };
      delete headers['proxy-authorization'];
      const request = http.request(u, { method: req.method, headers, localAddress }, response => {
        res.writeHead(response.statusCode!, response.headers);
        response.pipe(res);
      });
      request.on('error', () => {
        res.writeHead(502);
        res.end();
      });
      req.pipe(request);
    };
  }
  function upgradeProxy(server: http.Server, localAddress: string) {
    server.on('upgrade', (req, socket, head) => {
      if (req.headers['proxy-authorization'] !== 'Basic ' + Buffer.from('test:password').toString('base64')) {
        socket.end('HTTP/1.1 407 Proxy Authentication Required\r\n\r\n');
        return;
      }
      const u = new URL(req.url!);
      const headers = { ...req.headers };
      delete headers['proxy-authorization'];
      const upstream = http.request(u, { headers, localAddress });
      upstream.on('upgrade', (res, peer, first) => {
        socket.write(
          'HTTP/1.1 101 Switching Protocols\r\n' +
            Object.entries(res.headers)
              .map(([k, v]) => k + ': ' + v)
              .join('\r\n') +
            '\r\n\r\n'
        );
        if (first.length) socket.write(first);
        if (head.length) peer.write(head);
        socket.pipe(peer).pipe(socket);
        peer.on('error', () => socket.destroy());
        socket.on('error', () => peer.destroy());
        socket.on('close', () => peer.destroy());
      });
      upstream.on('error', () => socket.destroy());
      upstream.end();
    });
  }
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'wxa-proxy-tls-'));
  execFileSync(
    'openssl',
    [
      'req',
      '-x509',
      '-newkey',
      'rsa:2048',
      '-nodes',
      '-days',
      '1',
      '-subj',
      '/CN=localhost',
      '-addext',
      'subjectAltName=DNS:localhost,IP:127.0.0.1',
      '-keyout',
      path.join(root, 'key.pem'),
      '-out',
      path.join(root, 'cert.pem')
    ],
    { stdio: 'ignore' }
  );
  const cert = fs.readFileSync(path.join(root, 'cert.pem')),
    key = fs.readFileSync(path.join(root, 'key.pem'));
  caBefore = (tls as any).getCACertificates('default');
  (tls as any).setDefaultCACertificates([...caBefore, cert.toString()]);
  plain = http.createServer(target);
  secure = https.createServer({ key, cert }, target);
  ports.target = await listen(plain);
  ports.tlsTarget = await listen(secure);
  const httpProxy = http.createServer(forward('127.0.0.2'));
  tunnel(httpProxy, '127.0.0.2');
  upgradeProxy(httpProxy, '127.0.0.2');
  ports.http = await listen(httpProxy);
  const httpsProxy = https.createServer({ key, cert }, forward('127.0.0.3'));
  tunnel(httpsProxy, '127.0.0.3');
  upgradeProxy(httpsProxy, '127.0.0.3');
  ports.https = await listen(httpsProxy);
  const socks = net.createServer(socket => {
    let stage = 0,
      buffer = Buffer.alloc(0);
    const onData = (data: Buffer) => {
      buffer = Buffer.concat([buffer, data]);
      if (stage === 0) {
        if (buffer.length < 2 + buffer[1]) return;
        buffer = buffer.subarray(2 + buffer[1]);
        socket.write(Buffer.from([5, 2]));
        stage = 1;
      }
      if (stage === 1) {
        if (buffer.length < 2) return;
        const n = buffer[1];
        if (buffer.length < 3 + n) return;
        const p = buffer[2 + n];
        if (buffer.length < 3 + n + p) return;
        const username = buffer.subarray(2, 2 + n).toString(),
          password = buffer.subarray(3 + n, 3 + n + p).toString();
        buffer = buffer.subarray(3 + n + p);
        if (username !== 'test' || password !== 'password') {
          socket.end(Buffer.from([1, 1]));
          return;
        }
        socket.write(Buffer.from([1, 0]));
        stage = 2;
      }
      if (stage === 2) {
        if (buffer.length < 5) return;
        const type = buffer[3],
          size = type === 1 ? 4 : type === 3 ? 1 + buffer[4] : 16;
        if (buffer.length < 4 + size + 2) return;
        const host = type === 1 ? Array.from(buffer.subarray(4, 8)).join('.') : buffer.subarray(5, 4 + size).toString();
        socksTargets.push(host);
        const port = buffer.readUInt16BE(4 + size);
        buffer = buffer.subarray(6 + size);
        stage = 3;
        socket.removeListener('data', onData);
        const peer = net.connect({ host: host === 'proxy-only.invalid' ? '127.0.0.1' : host, port, localAddress: '127.0.0.4' }, () => {
          socket.write(Buffer.from([5, 0, 0, 1, 127, 0, 0, 1, 0, 0]));
          if (buffer.length) peer.write(buffer);
          socket.pipe(peer).pipe(socket);
        });
        peer.on('error', () => socket.destroy());
        socket.on('error', () => peer.destroy());
        socket.on('close', () => peer.destroy());
      }
    };
    socket.on('data', onData);
  });
  ports.socks5 = await listen(socks);

  return {
    ports,
    targets: { plain, secure },
    hits,
    socksTargets,
    close: async () => {
      for (const s of connections) s.destroy();
      for (const s of servers) await new Promise<void>(r => s.close(() => r()));
      if (caBefore) (tls as any).setDefaultCACertificates(caBefore);
      fs.rmSync(root, { recursive: true, force: true });
    }
  };
}
