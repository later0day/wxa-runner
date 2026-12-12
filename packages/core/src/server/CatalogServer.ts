import fs from 'fs';
import http from 'http';
import path from 'path';
import { createGzip } from 'zlib';
import express from 'express';
import { WebSocket, WebSocketServer } from 'ws';
import { DevServer, DevServerOptions, listen } from './DevServer';
import type { CodeApiOptions } from './codeApi';
import { GameServer } from './GameServer';
import { catalogHtml } from './catalogUi';
import { prefixRuntimePaths } from './html';

export interface CatalogApp {
  appid: string;
  name: string;
  version?: string;
  projectPath: string;
  state: 'ready' | 'blocked';
  kind?: string;
  error?: string;
  pages?: number;
  subpackages?: number;
  cachedPlugins?: number;
  declaredPlugins?: number;
}
export interface AppCatalog {
  format: 1;
  apps: CatalogApp[];
}
export interface CatalogServerOptions {
  catalog: AppCatalog;
  publicPrefix?: string;
  backendToken?: string;
  device?: DevServerOptions['device'];
  deviceSession?: DevServerOptions['deviceSession'];
  port?: number;
  host?: string;
  baseLibVersion?: string;
  runtimeDir?: string;
  codeApi?: CodeApiOptions;
  networkTransport?: DevServerOptions['networkTransport'];
  compiledByApp?: Record<string, DevServerOptions['compiled']>;
  setupByApp?: Record<string, string>;
  extensions?: DevServerOptions['extensions'];
  reportDirectory?: string;
  logger?: DevServerOptions['logger'];
}

/** One public port, isolated project servers and URL spaces. Switching never replaces another tab's project. */
export class CatalogServer {
  private readonly instances = new Map<string, Promise<DevServer | GameServer>>();
  private server: http.Server | null = null;
  private readonly sockets = new WebSocketServer({ noServer: true });
  private address = '';
  private readonly runtimeRevision = Date.now().toString(36);
  readonly apps: CatalogApp[];

  constructor(private readonly options: CatalogServerOptions) {
    if (options.catalog.format !== 1 || !Array.isArray(options.catalog.apps)) throw new Error('无效的应用目录');
    const ids = new Set<string>();
    this.apps = options.catalog.apps.map(app => {
      if (!/^wx[\da-f]{16}$/.test(app.appid) || ids.has(app.appid)) throw new Error('appid 无效或重复');
      ids.add(app.appid);
      return { ...app, projectPath: path.resolve(app.projectPath) };
    });
  }

  get url() {
    return this.address;
  }

  async start() {
    const app = express();
    app.use((req, res, next) => {
      if (this.options.backendToken && req.get('x-wxa-backend-token') !== this.options.backendToken) {
        res.status(403).json({ error: 'Private runner endpoint' });
        return;
      }
      next();
    });
    app.get('/', (req, res) => {
      // Legacy developer extensions embed '/' in an iframe. Keep that iframe
      // inside its referring app; top-level '/' remains the catalog workbench.
      if (req.get('sec-fetch-dest') === 'iframe') {
        try {
          const id = /^\/__apps__\/(wx[\da-f]{16})\//.exec(new URL(req.get('referer') || '').pathname)?.[1];
          if (id && this.apps.some(app => app.appid === id)) {
            res.redirect(307, `/__apps__/${id}/${req.url.slice(1)}`);
            return;
          }
        } catch {
          /* A malformed Referer does not select an app. */
        }
      }
      res.set('Cache-Control', 'no-store').type('html').send(catalogHtml());
    });
    app.get('/favicon.ico', (_req, res) => res.status(204).end());
    app.get('/__catalog__/apps', (_req, res) => {
      res.set('Cache-Control', 'no-store').json({
        apps: this.apps.map(({ appid, name, version, state, kind, error, pages, subpackages, cachedPlugins, declaredPlugins }) => {
          let validation;
          try {
            const report = JSON.parse(fs.readFileSync(path.join(this.options.reportDirectory!, appid + '.json'), 'utf8'));
            validation = {
              state: report.state,
              draws: report.startup?.draws,
              errors: report.startup?.errors?.length,
              checkedAt: report.checkedAt,
              completedAt: report.completedAt,
              checked: report.packages.length,
              passed: report.packages.filter((row: any) => row.passed).length,
              total: report.inventory?.serviceFiles
            };
          } catch {
            /* Validation is optional and never makes a preview unavailable. */
          }
          return { appid, name, version, state, kind, error, pages, subpackages, cachedPlugins, declaredPlugins, validation };
        }),
        login: { method: 'code-api', configured: !!this.options.codeApi?.url, defaultWxid: this.options.codeApi?.wxid || '' }
      });
    });
    app.get('/__catalog__/reports/:appid', (req, res) => {
      if (!this.apps.some(item => item.appid === req.params.appid)) return res.status(404).json({ error: '业务不存在' });
      const file = this.options.reportDirectory && path.join(this.options.reportDirectory, req.params.appid + '.json');
      if (!file || !fs.existsSync(file)) return res.status(404).json({ error: '尚未生成验证结果' });
      return res.type('json').send(fs.readFileSync(file));
    });
    app.use(async (req, res) => {
      const match = /^\/__apps__\/(wx[\da-f]{16})(\/.*|\?.*|$)/.exec(req.url);
      if (!match) {
        // Old SDKs and third-party inspector assets sometimes use absolute URLs.
        // Redirect to the referring app's namespace instead of selecting global mutable state.
        const referer = req.get('referer');
        let from: RegExpExecArray | null = null;
        try {
          from = referer ? /^\/__apps__\/(wx[\da-f]{16})\//.exec(new URL(referer).pathname) : null;
        } catch {
          /* Ignore malformed Referer. */
        }
        if (from && this.apps.some(item => item.appid === from[1])) {
          res.set('Cache-Control', 'no-store').redirect(307, `/__apps__/${from[1]}${req.url}`);
          return;
        }
        res.status(404).type('text').send('请选择业务，或使用 /__apps__/<appid>/ 入口');
        return;
      }
      const item = this.apps.find(item => item.appid === match![1]);
      if (!item) {
        res.status(404).json({ error: '业务不存在' });
        return;
      }
      if (item.state !== 'ready') {
        res.status(422).json({ error: item.error || '当前业务包尚未就绪' });
        return;
      }
      if (!match[2] || match[2].startsWith('?')) {
        res.redirect(307, `/__apps__/${item.appid}/${match[2] || ''}`);
        return;
      }
      try {
        const upstream = await this.instance(item);
        // Private instances bind IPv4 loopback. Avoid DNS/IPv6 attempts and stale
        // pooled sockets after a synchronous SDK/file operation blocks this process.
        const destination = new URL(upstream.url + match[2]);
        destination.hostname = '127.0.0.1';
        const request = http.request(destination, { method: req.method, headers: req.headers, agent: false }, response => {
          if (String(response.headers['content-type']).includes('text/html') && !response.headers['content-encoding']) {
            const chunks: Buffer[] = [];
            response.on('data', chunk => chunks.push(Buffer.from(chunk)));
            response.on('end', () => {
              let body = Buffer.concat(chunks).toString();
              if (upstream.extensionEntries.some(entry => match[2].startsWith(entry.path)))
                body = prefixRuntimePaths(body, this.options.publicPrefix || `/__apps__/${item.appid}`);
              // 构建版本可能仍为 v=1；服务重启后不能继续复用浏览器里旧的宿主和桥。
              body = body.replace(/(\/__wxa__\/runtime\/(?:host|frame|game)\.js)(?=["'])/g, `$1?runtime=${this.runtimeRevision}`);
              const headers = { ...response.headers };
              delete headers['content-length'];
              delete headers['transfer-encoding'];
              delete headers.etag;
              if (
                !match[2].startsWith('/__wxa__/proxy/') &&
                req.method === 'GET' &&
                response.statusCode === 200 &&
                !req.get('range') &&
                req.get('accept-encoding') &&
                req.acceptsEncodings('gzip')
              ) {
                headers['content-encoding'] = 'gzip';
                headers.vary = headers.vary ? headers.vary + ', Accept-Encoding' : 'Accept-Encoding';
                res.writeHead(response.statusCode, headers);
                const gzip = createGzip({ level: 6 });
                gzip.on('error', () => res.destroy());
                res.on('close', () => gzip.destroy());
                gzip.pipe(res);
                gzip.end(body);
                return;
              }
              headers.vary = headers.vary ? headers.vary + ', Accept-Encoding' : 'Accept-Encoding';
              res.writeHead(response.statusCode || 200, headers);
              res.end(body);
            });
            response.on('error', () => res.destroy());
            res.on('close', () => response.destroy());
            return;
          }
          if (match[2].startsWith('/__wxa__/runtime/')) response.headers['cache-control'] = 'no-cache';
          // 编译包的 app-wxss.js、分包 page-frame.js 和大体积配置也在首屏关键路径。
          // 业务 API 代理响应、文件接口和 Range 请求保持原协议。
          const script =
            (!match[2].startsWith('/__wxa__/') && /\.(?:js|css)(?:\?|$)/.test(match[2])) ||
            /^\/(?:__baselib__\/|__plugin__\/|__wxa__\/(?:app-info\.json|runtime\/|service-|page-|compiled-service\/|module\/|plugin\/))/.test(
              match[2]
            );
          if (script) res.vary('Accept-Encoding');
          // 编译产物有 ETag；每次校验内容，未变化时复用缓存，避免再次传输整份 JS。
          if (
            script &&
            (response.statusCode === 304 || /(?:javascript|text\/css)/i.test(String(response.headers['content-type']))) &&
            !match[2].startsWith('/__wxa__/app-info.json') &&
            !match[2].startsWith('/__baselib__/')
          )
            response.headers['cache-control'] = 'no-cache';
          const compress =
            script &&
            req.method === 'GET' &&
            response.statusCode === 200 &&
            /(?:javascript|text\/css|application\/json)/i.test(String(response.headers['content-type'])) &&
            !response.headers['content-encoding'] &&
            !req.get('range') &&
            !!req.get('accept-encoding') &&
            !!req.acceptsEncodings('gzip');
          if (compress) {
            const headers = { ...response.headers, 'content-encoding': 'gzip' };
            delete headers['content-length'];
            res.vary('Accept-Encoding');
            if (headers.vary) headers.vary += ', Accept-Encoding';
            else headers.vary = 'Accept-Encoding';
            res.writeHead(response.statusCode!, headers);
            const gzip = createGzip({ level: 6 });
            gzip.on('error', () => res.destroy());
            response.on('error', () => gzip.destroy());
            res.on('close', () => {
              gzip.destroy();
              response.destroy();
            });
            response.pipe(gzip).pipe(res);
          } else {
            res.writeHead(response.statusCode || 502, response.headers);
            response.on('error', () => res.destroy());
            response.pipe(res);
          }
        });
        request.on('error', error => {
          this.options.logger?.warn(
            `[catalog relay] ${req.method} ${match[2].split('?')[0]}: ${(error as NodeJS.ErrnoException).code || error.name}`
          );
          if (!res.headersSent) res.status(502).end('业务预览连接失败');
          else res.end();
        });
        req.on('aborted', () => request.destroy());
        req.pipe(request);
      } catch (error) {
        res.status(500).json({ error: (error as Error).message });
      }
    });
    this.server = http.createServer(app);
    this.server.on('upgrade', async (req, socket, head) => {
      if (this.options.backendToken && req.headers['x-wxa-backend-token'] !== this.options.backendToken) {
        socket.destroy();
        return;
      }
      const match = /^\/__apps__\/(wx[\da-f]{16})(\/__wxa__\/ws.*)$/.exec(req.url || '');
      const item = match && this.apps.find(item => item.appid === match[1] && item.state === 'ready');
      if (!match || !item) {
        socket.destroy();
        return;
      }
      try {
        const upstream = await this.instance(item);
        this.sockets.handleUpgrade(req, socket, head, client => {
          const remote = new WebSocket(upstream.url.replace(/^http/, 'ws') + match[2], {
            headers: this.options.backendToken ? { 'x-wxa-backend-token': this.options.backendToken } : {}
          });
          const pending: Buffer[] = [];
          client.on('message', data =>
            remote.readyState === WebSocket.OPEN ? remote.send(data) : pending.push(Buffer.from(data as Buffer))
          );
          remote.on('open', () => pending.splice(0).forEach(data => remote.send(data)));
          remote.on('message', data => {
            if (client.readyState === WebSocket.OPEN) client.send(data);
          });
          client.on('close', () => remote.close());
          remote.on('close', () => client.close());
          client.on('error', () => remote.close());
          remote.on('error', () => client.close());
        });
      } catch {
        socket.destroy();
      }
    });
    const port = await listen(this.server, this.options.port, this.options.host || 'localhost', this.options.logger || console);
    this.address = `http://localhost:${port}`;
    return this.address;
  }

  private instance(item: CatalogApp): Promise<DevServer | GameServer> {
    let running = this.instances.get(item.appid);
    if (!running) {
      running = (async () => {
        const Server = item.kind === 'minigame' ? GameServer : DevServer;
        const server = new Server({
          projectPath: item.projectPath,
          publicPath: this.options.publicPrefix || `/__apps__/${item.appid}`,
          device: this.options.device,
          deviceSession: this.options.deviceSession,
          backendToken: this.options.backendToken,
          port: 0,
          host: '127.0.0.1',
          watch: false,
          trafficPanel: true,
          networkTransport: this.options.networkTransport,
          compiled: this.options.compiledByApp?.[item.appid],
          baseLibVersion: this.options.baseLibVersion,
          runtimeDir: this.options.runtimeDir,
          setup: this.options.setupByApp?.[item.appid],
          extensions: this.options.extensions,
          codeApi: this.options.codeApi || { url: '' },
          logger: this.options.logger
        });
        try {
          await server.start();
          return server;
        } catch (error) {
          await server.close();
          throw error;
        }
      })();
      this.instances.set(item.appid, running);
      running.catch(() => this.instances.delete(item.appid));
    }
    return running;
  }

  async close() {
    this.sockets.clients.forEach(socket => socket.terminate());
    this.sockets.close();
    if (this.server) {
      this.server.closeAllConnections();
      await new Promise<void>(resolve => this.server!.close(() => resolve()));
      this.server = null;
    }
    await Promise.allSettled([...this.instances.values()].map(async server => (await server).close()));
    this.instances.clear();
  }
}
