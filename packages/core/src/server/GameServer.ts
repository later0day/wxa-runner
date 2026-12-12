import { saveFileStore, restoreFileStore, fileOperationWrites } from './filePersistence';
import fs from 'fs';
import path from 'path';
import http from 'http';
import os from 'os';
import { randomUUID } from 'crypto';
import { brotliDecompressSync } from 'zlib';
import express from 'express';
import { resolveBaseLib } from '@open-wxa/wxa-runner-extractor';
import { listen, findRuntimeDir, DEFAULT_DEVICE, type DevServerOptions } from './DevServer';
import { FileStore } from './FileStore';
import { handleProxy } from './proxy';
import { codeApiRouter } from './codeApi';
import { prefixRuntimePaths } from './html';
import { createWxConfig } from '../project/wxConfig';
import { privateScriptSources } from './privateScriptSources';

/** Canvas games have their own WAGame lifecycle, not App/Page or WXML. */
export class GameServer {
  readonly extensionEntries = [{ path: '/?diagnostics=1', label: '小游戏诊断' }];
  readonly setupFile = null;
  readonly baseLib;
  readonly project;
  private server: http.Server | null = null;
  private address = '';
  constructor(private readonly options: DevServerOptions) {
    this.baseLib = resolveBaseLib({ version: options.baseLibVersion, cacheDir: options.baseLibCacheDir });
    this.project = { root: path.resolve(options.projectPath) };
  }
  get networkUrls(): string[] {
    if (!this.address || !['0.0.0.0', '::'].includes(this.options.host || 'localhost')) return [];
    return Object.values(os.networkInterfaces())
      .flat()
      .filter(net => net && net.family === 'IPv4' && !net.internal)
      .map(net => `http://${net!.address}:${new URL(this.address).port}`);
  }
  get url() {
    return this.address;
  }
  async start() {
    const root = fs.realpathSync(this.options.projectPath);
    const manifest = JSON.parse(fs.readFileSync(path.join(root, 'wxa.game.json'), 'utf8'));
    if (manifest.kind !== 'minigame' || !/^wx[\da-f]{16}$/.test(manifest.appid)) throw new Error('无效的小游戏清单');
    const baseLib = this.baseLib;
    if (!fs.existsSync(path.join(baseLib.dir, 'WAGame.js'))) throw new Error('基础库缺少 WAGame.js');
    const config = manifest.config;
    const device = { ...DEFAULT_DEVICE, platform: 'android', system: 'Android 14', model: 'Browser Android', ...this.options.device };
    if (config.deviceOrientation === 'landscape') [device.screenWidth, device.screenHeight] = [device.screenHeight, device.screenWidth];
    const wxConfig = {
      ...createWxConfig({
        app: { ...config, pages: [] },
        pages: [],
        unitJson: new Map(),
        appid: manifest.appid,
        subPackages: config.subPackages || config.subpackages || []
      }),
      ...config,
      envVersion: ['develop', 'trial', 'release'].includes(config.envVersion ?? manifest.envVersion)
        ? (config.envVersion ?? manifest.envVersion)
        : 'release',
      platform: 'devtools',
      appConfig: config,
      screenWidth: device.screenWidth,
      screenHeight: device.screenHeight,
      pixelRatio: device.pixelRatio,
      isGame: true
    };
    const prefix = this.options.publicPath || '';
    const app = express();
    app.use((req, res, next) => {
      if (this.options.backendToken && req.get('x-wxa-backend-token') !== this.options.backendToken) {
        res.status(403).json({ error: 'Private runner endpoint' });
        return;
      }
      next();
    });
    app.disable('x-powered-by');
    app.use((_req, res, next) => {
      res.set('Cache-Control', 'no-store');
      next();
    });
    const info = {
      deviceSession: this.options.deviceSession
        ? {
            id: this.options.deviceSession.id,
            fileSession: this.options.deviceSession.fileSession,
            managerOrigin: this.options.deviceSession.managerOrigin
          }
        : undefined,
      externalServiceWorker: !!this.options.deviceSession,
      appid: manifest.appid,
      kind: 'minigame',
      version: manifest.version,
      pages: [],
      device,
      baseLibVersion: baseLib.version,
      wxConfig,
      game: { entry: manifest.entry, subpackages: manifest.subpackages, plugins: manifest.plugins },
      networkTransport: this.options.networkTransport || 'browser',
      codeApiLogin: true
    };
    app.get('/__wxa__/app-info.json', (_req, res) => res.json(info));
    app.get('/', (_req, res) =>
      res
        .type('html')
        .send(
          prefixRuntimePaths(
            `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>wxa-runner · 小游戏</title></head><body><script src="/__wxa__/runtime/game.js"></script></body></html>`,
            prefix
          )
        )
    );
    app.get('/__wxa-inspector__/', (_req, res) => res.redirect(307, prefix + '/?diagnostics=1'));
    app.use(
      '/__wxa__/runtime',
      privateScriptSources(findRuntimeDir(this.options.runtimeDir), '/__wxa__/runtime', 0, prefix),
      express.static(findRuntimeDir(this.options.runtimeDir))
    );
    // Game SDKs are executed by runGameScript, which supplies their private
    // source names. Keep the original static route (no generated SDK maps here).
    app.use('/__baselib__', express.static(baseLib.dir));
    app.use('/__wxa__/proxy', express.raw({ type: () => true, limit: '100mb' }), handleProxy);
    app.use('/__wxa__/api', codeApiRouter(manifest.appid, this.options.codeApi || { url: '' }));
    const sessions = new Map<string, FileStore>();
    const filesFor = (session: string) => {
      if (this.options.deviceSession && session !== this.options.deviceSession.fileSession) throw new Error('禁止其他设备文件会话');
      if (!/^[a-z0-9-]{1,80}$/i.test(session)) throw new Error('invalid filesystem session');
      if (!sessions.has(session))
        sessions.set(session, new FileStore([`${prefix}/__wxa__/usr/${session}`, `${prefix}/__wxa__/tmp/${session}`]));
      const files = sessions.get(session)!;
      if (this.options.deviceSession && !(files as any).__restored) {
        restoreFileStore(files, this.options.deviceSession.directory, session);
        (files as any).__restored = true;
      }
      return files;
    };
    const packagePath = (name: string) => {
      const file = path.resolve(root, name.replace(/^\/+/, ''));
      if (file !== root && !file.startsWith(root + path.sep)) throw new Error('文件路径越界');
      const real = fs.realpathSync(file);
      if (real !== root && !real.startsWith(root + path.sep)) throw new Error('文件路径越界');
      return real;
    };
    // Unity payloads exceed 100 MiB after decompression. Keep this binary instead
    // of expanding it again into base64 JSON and a JS string in the browser.
    app.post('/__wxa__/wasm/:session', express.json(), (req, res) => {
      try {
        const name = String(req.body.filePath || '');
        const packaged = !/^[a-z]+:\/\//i.test(name) && !name.startsWith(prefix + '/__wxa__/');
        const source = packaged ? fs.readFileSync(packagePath(name)) : filesFor(req.params.session).read(name);
        const bytes = name.endsWith('.br') ? brotliDecompressSync(source, { maxOutputLength: 512 * 1024 * 1024 }) : source;
        res.type('application/wasm').send(Buffer.from(bytes));
      } catch (error) {
        res.status(400).json({ error: (error as Error).message });
      }
    });
    app.post('/__wxa__/fs/:session', express.json({ limit: '150mb' }), (req, res) => {
      try {
        const files = filesFor(req.params.session);
        const { operation, args = {} } = req.body;
        const name = String(args.filePath ?? args.dirPath ?? args.path ?? args.srcPath ?? args.oldPath ?? '');
        const packaged = !/^[a-z]+:\/\//i.test(name) && !name.startsWith(prefix + '/__wxa__/');
        let result;
        if (operation === 'readCompressedFile') {
          if (args.compressionAlgorithm !== 'br') throw new Error('只支持 br 压缩的文件');
          const bytes = brotliDecompressSync(packaged ? fs.readFileSync(packagePath(name)) : files.read(name), {
            maxOutputLength: 100 * 1024 * 1024
          });
          result = { binary: true, data: bytes.toString('base64') };
        } else if (packaged) {
          const file = packagePath(name);
          if (operation === 'readFile') {
            const bytes = fs.readFileSync(file);
            result = args.encoding ? { data: bytes.toString(args.encoding) } : { binary: true, data: bytes.toString('base64') };
          } else if (operation === 'copyFile') {
            files.write(args.destPath, fs.readFileSync(file));
            result = {};
          } else if (operation === 'access') result = {};
          else if (operation === 'readdir') result = { files: fs.readdirSync(file) };
          else if (operation === 'stat') {
            const stat = fs.statSync(file);
            result = { stats: { mode: stat.mode, size: stat.size, lastAccessedTime: stat.atimeMs, lastModifiedTime: stat.mtimeMs } };
          } else throw new Error('代码包只读');
        } else result = files.execute(operation, args);
        if (this.options.deviceSession && fileOperationWrites(operation)) {
          fs.mkdirSync(this.options.deviceSession.directory, { recursive: true });
          saveFileStore(files, this.options.deviceSession.directory, req.params.session);
        }
        res.json({ result });
      } catch (error) {
        res.json({ error: (error as Error).message });
      }
    });
    app.post('/__wxa__/tmp/:session', express.raw({ type: () => true, limit: '100mb' }), (req, res) => {
      try {
        const type = String(req.query.type || 'bin');
        if (!/^[a-z0-9]+$/i.test(type)) throw new Error('非法的文件类型');
        const file = `${prefix}/__wxa__/tmp/${req.params.session}/${randomUUID()}.${type}`;
        const files = filesFor(req.params.session);
        files.write(file, req.body);
        if (this.options.deviceSession) {
          fs.mkdirSync(this.options.deviceSession.directory, { recursive: true });
          saveFileStore(files, this.options.deviceSession.directory, req.params.session);
        }
        res.json({ url: `http://${req.get('host')}${file}` });
      } catch (error) {
        res.status(400).json({ error: (error as Error).message });
      }
    });
    app.get('/__wxa__/:kind(usr|tmp)/:session/*', (req, res) => {
      try {
        res
          .type(path.extname(req.params[0]))
          .send(
            Buffer.from(filesFor(req.params.session).read(`${prefix}/__wxa__/${req.params.kind}/${req.params.session}/${req.params[0]}`))
          );
      } catch {
        res.status(404).end();
      }
    });
    app.use(express.static(root, { dotfiles: 'deny' }));
    this.server = http.createServer(app);
    this.address = `http://localhost:${await listen(this.server, this.options.port, this.options.host || 'localhost', this.options.logger || console)}`;
    return this.address;
  }
  async close() {
    if (!this.server) return;
    this.server.closeAllConnections();
    await new Promise<void>(resolve => this.server!.close(() => resolve()));
    this.server = null;
  }
}
