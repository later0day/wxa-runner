import { fingerprintCoverage } from './fingerprintCoverage';
import { deviceFileTarget } from './deviceFileTarget';
import { h5Origin, rewriteH5 } from './h5';
import { h5CacheControl } from './h5Cache';
import { previewIsolation, isPreviewHost, isH5PreviewHost, validateRemotePreview, type RemotePreview } from './previewIsolation';
import { privateProxyScript } from '../server/privateProxyScript';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { WebSocketServer, type WebSocket } from 'ws';
import { isIP, type Socket } from 'node:net';
import express from 'express';
import compression from 'compression';
import { packageIntegrity } from './integrity';
import { resolveBaseLib } from '@open-wxa/wxa-runner-extractor';
import { randomUUID, randomBytes, scryptSync, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';
import { execFile } from 'node:child_process';
import { CatalogServer, CatalogServerOptions } from '../server/CatalogServer';
import { listen } from '../server/DevServer';
import { PlatformStore } from './store';
import { fingerprint, fingerprintCsv, fingerprintWindowInsets } from './fingerprints';
import { deviceCapture } from './deviceCapture';
import { DeviceSockets } from './deviceSockets';
import { generateEnvironment, resolveEnvironment } from './deviceEnvironment';
import { validateProxy, outboundFetch, decodeBody, parseProxyExitIP } from './proxy';
import { proxyFetch, relayResponse } from '../server/proxyFetch';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { capabilities } from './capabilities';
import { platformHtml } from './ui';
import { platformWorker } from './worker';
import { CookieJar } from 'tough-cookie';
import { prepareImportedProject } from './importer';

const run = promisify(execFile);
export interface PlatformOptions extends CatalogServerOptions {
  dataDirectory: string;
  importerRoot?: string;
  remotePreview?: RemotePreview;
  requireDeviceProxy?: boolean;
}
const now = () => new Date().toISOString();
function requireValue(test: unknown, message: string): asserts test {
  if (!test) throw new Error(message);
}
function passwordHash(password: string, salt: string) {
  return scryptSync(password, salt, 32).toString('hex');
}
function cookies(req: express.Request) {
  return Object.fromEntries(
    (req.headers.cookie || '')
      .split(';')
      .filter(x => x.includes('='))
      .map(x => {
        const i = x.indexOf('=');
        return [x.slice(0, i).trim(), x.slice(i + 1)];
      })
  );
}
const hash = (s: string) => createHash('sha256').update(s).digest('hex');
export class PlatformServer {
  readonly store: PlatformStore;
  private server?: http.Server;
  private runners = new Map<
    string,
    {
      server: CatalogServer;
      backendToken: string;
      managerOrigin: string;
      previewOrigin: string;
      lease: string;
      owners: Map<string, { seen: number; managerOrigin: string; claimed?: boolean }>;
      clients: Map<string, { owner: string; seen: number; sequence: number; digest?: string }>;
      origins: Map<string, Set<string>>;
      revision: number;
      seen: number;
      claimed?: boolean;
      sequence?: number;
      heartbeats: Set<WebSocket>;
      sockets: DeviceSockets;
      send: ReturnType<typeof outboundFetch>;
      h5Send: ReturnType<typeof outboundFetch>;
      h5TargetOrigin?: string;
      h5TargetUrl?: string;
    }
  >();
  private starting = new Set<string>();
  private startWaiters = new Map<string, Promise<void>>();
  private stopping = new Map<string, Promise<void>>();
  private heartbeatSockets = new WebSocketServer({ noServer: true, maxPayload: 32 * 1024 * 1024 + 65536 });
  private connections = new Set<Socket>();
  private timer?: ReturnType<typeof setInterval>;
  private checking = new Set<string>();
  private address = '';
  private lockFile: string;
  private pendingJobs = new Set<Promise<unknown>>();
  private patrol?: Promise<void>;
  private closing?: Promise<void>;
  private loginAttempts = new Map<string, { count: number; until: number }>();
  constructor(readonly options: PlatformOptions) {
    const directory = path.resolve(options.dataDirectory);
    fs.mkdirSync(directory, { recursive: true, mode: 0o700 });
    this.lockFile = path.join(directory, 'server.lock');
    if (fs.existsSync(this.lockFile)) {
      const previous = JSON.parse(fs.readFileSync(this.lockFile, 'utf8'));
      let alive = true;
      try {
        process.kill(previous.pid, 0);
      } catch (error) {
        if ((error as any).code === 'ESRCH') alive = false;
        else throw error;
      }
      requireValue(!alive, '该平台数据目录已被运行中的服务占用');
      fs.unlinkSync(this.lockFile);
    }
    fs.writeFileSync(this.lockFile, JSON.stringify({ pid: process.pid }), { flag: 'wx', mode: 0o600 });
    try {
      this.store = new PlatformStore(directory);
      if (!this.store.get('settings', 'main'))
        this.store.put('settings', {
          id: 'main',
          baseLibVersion: options.baseLibVersion || '3.18.2',
          checkIntervalMs: 300000,
          checkTimeoutMs: 10000,
          checkConcurrency: 5,
          maxPreviews: 2,
          logRetentionDays: 30,
          checkUrl: 'https://api.ipify.org?format=json',
          codeApiEncrypted: this.store.encrypt(JSON.stringify(options.codeApi || { url: '', method: 'POST' }))
        });
      this.migrate();
      for (const d of this.store.list('devices'))
        this.store.put('devices', { ...d, browserEpoch: d.browserEpoch || randomUUID(), state: 'stopped' });
      for (const job of this.store.list('jobs').filter(j => j.state === 'running' || j.state === 'queued'))
        this.store.put('jobs', { ...job, state: 'failed', error: '服务重启，任务已中断；请重新提交' });
    } catch (error) {
      fs.rmSync(this.lockFile, { force: true });
      throw error;
    }
  }
  get url() {
    return this.address;
  }
  private migrate() {
    if (!this.store.get('migrations', 'catalog-v1'))
      this.store.transaction(() => {
        for (const app of this.options.catalog.apps) {
          const id = randomUUID();
          let report: any;
          try {
            report = JSON.parse(fs.readFileSync(path.join(this.options.reportDirectory!, app.appid + '.json'), 'utf8'));
          } catch {}
          const integrity = packageIntegrity(path.resolve(app.projectPath), app.kind);
          this.store.put('packages', {
            ...app,
            integrity,
            state: app.state === 'ready' && integrity.state === 'complete' ? 'ready' : 'blocked',
            error: integrity.issues.join('; ') || app.error,
            compatibility: { runner: '历史报告见版本详情', picture: '待实测', business: '未确认' },
            id,
            projectPath: path.resolve(app.projectPath),
            importedAt: null,
            migratedAt: now(),
            hash: app['archiveSHA256' as keyof typeof app] || hash(JSON.stringify(app)),
            validation: report || null,
            managed: false
          });
        }
        this.store.put('migrations', { id: 'catalog-v1', completedAt: now() });
      });
    if (!this.store.get('migrations', 'embedded-plugins-v1'))
      this.store.transaction(() => {
        for (const pkg of this.store.list('packages')) {
          const issues = pkg.integrity?.issues;
          // Revisit only the old structural diagnosis; preserve independent import/business failures.
          if (
            pkg.state !== 'blocked' ||
            !issues?.length ||
            !issues.every((issue: string) => /^缺少插件 wx[0-9a-f]{16}$/.test(issue)) ||
            pkg.error !== issues.join('; ')
          )
            continue;
          const integrity = packageIntegrity(pkg.projectPath, pkg.kind);
          this.store.put('packages', {
            ...pkg,
            integrity,
            state: integrity.state === 'complete' ? 'ready' : 'blocked',
            error: integrity.issues.join('; ')
          });
        }
        this.store.put('migrations', { id: 'embedded-plugins-v1', completedAt: now() });
      });
  }
  settings() {
    return this.store.get('settings', 'main')!;
  }
  private codeApi() {
    return JSON.parse(this.store.decrypt(this.settings().codeApiEncrypted));
  }
  private publicCodeUrl(value: string) {
    if (!value) return '';
    const url = new URL(value);
    url.username = '';
    url.password = '';
    for (const key of url.searchParams.keys()) url.searchParams.set(key, '[redacted]');
    return url.href;
  }
  private authorized(req: express.Request) {
    const token = cookies(req)[req.secure ? '__Host-wxa_admin' : 'wxa_admin'];
    const row = token && this.store.get('sessions', hash(token));
    return row && row.expires > Date.now();
  }
  private publicRecord(kind: string, row: any) {
    if (!row) return row;
    const value = { ...row };
    if (kind === 'fingerprints') delete value.raw;
    if (kind === 'devices') value.previewParticipants = this.runners.get(row.id)?.owners.size || 0;
    if (kind === 'proxies') {
      value.hasCredentials = !!value.secret;
      delete value.secret;
    }
    if (kind === 'settings') {
      value.requireDeviceProxy = !!this.options.requireDeviceProxy;
      value.username = this.store.get('admin', 'main')?.username || 'admin';
      const code = this.codeApi();
      delete value.codeApiEncrypted;
      value.codeApi = {
        url: this.publicCodeUrl(code.url),
        method: code.method || 'POST',
        codePath: code.codePath || '',
        timeoutMs: code.timeoutMs || 15000,
        requireWxid: code.requireWxid !== false,
        allowInsecureTls: code.allowInsecureTls === true,
        hasHeaders: !!Object.keys(code.headers || {}).length
      };
    }
    if (kind === 'packages') {
      delete value.projectPath;
      delete value.archiveDirectory;
      delete value.validation;
      value.validationSummary = row.validation
        ? {
            state: row.validation.state || '历史分包加载报告，业务未确认',
            checkedAt: row.validation.checkedAt,
            passed: row.validation.packages?.filter((p: any) => p.passed).length,
            total: row.validation.packages?.length
          }
        : null;
    }
    return value;
  }
  async start() {
    const app = express();
    app.disable('x-powered-by');
    const remote = this.options.remotePreview && validateRemotePreview(this.options.remotePreview);
    if (remote) app.set('trust proxy', 'loopback');
    app.get('/__platform_tls__/allowed', (req, res) => {
      if (!['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress || '') || !remote) return res.sendStatus(403);
      const domain = String(req.query.domain || '').toLowerCase();
      if (domain === new URL(remote.managerOrigin).hostname) return res.sendStatus(204);
      const allowed = this.store.list('devices').some(d => {
        const origin = previewIsolation(d.id, d.browserEpoch, remote.managerOrigin, remote).previewOrigin;
        return (
          domain === new URL(origin).hostname ||
          domain === new URL(h5Origin(origin, this.previewUrl(d.id, '00000000-0000-0000-0000-000000000000'))).hostname
        );
      });
      return res.sendStatus(allowed ? 204 : 403);
    });
    app.use((_req, res, next) => {
      res.set({ 'Origin-Agent-Cluster': '?1', 'Referrer-Policy': 'strict-origin-when-cross-origin', 'X-Content-Type-Options': 'nosniff' });
      next();
    });
    app.use(compression());
    const api = express.Router();
    api.use((_req, res, next) => {
      if (this.closing) {
        res.status(503).json({ error: '服务正在停止' });
        return;
      }
      next();
    });
    api.use(express.json({ limit: '256mb' }));
    api.use((req, res, next) => {
      if (
        !['GET', 'HEAD'].includes(req.method) &&
        ((req.get('origin') && req.get('origin') !== req.protocol + '://' + req.get('host')) || req.get('sec-fetch-site') === 'cross-site')
      ) {
        res.status(403).json({ error: '不允许跨站操作' });
        return;
      }
      next();
    });
    api.get('/auth', (req, res) => res.json({ initialized: !!this.store.get('admin', 'main'), authenticated: !!this.authorized(req) }));
    const auth = (setup: boolean) => (req: express.Request, res: express.Response) => {
      const admin = this.store.get('admin', 'main');
      const password = String(req.body.password || '');
      if (setup) {
        requireValue(!admin, '管理员已初始化');
        requireValue(password.length >= 12, '管理员密码至少 12 位');
        const salt = randomBytes(16).toString('hex');
        this.store.put('admin', {
          id: 'main',
          username: String(req.body.username || 'admin'),
          salt,
          password: passwordHash(password, salt)
        });
      } else {
        requireValue(
          admin &&
            admin.username === req.body.username &&
            timingSafeEqual(Buffer.from(admin.password, 'hex'), Buffer.from(passwordHash(password, admin.salt), 'hex')),
          '账号或密码错误'
        );
      }
      const token = randomBytes(32).toString('hex');
      this.store.put('sessions', { id: hash(token), expires: Date.now() + 8 * 3600000 });
      res
        .cookie(req.secure ? '__Host-wxa_admin' : 'wxa_admin', token, {
          httpOnly: true,
          sameSite: 'strict',
          secure: req.secure,
          maxAge: 8 * 3600000,
          path: '/'
        })
        .json({ ok: true });
    };
    const safe = (handler: any) => (req: express.Request, res: express.Response, next: express.NextFunction) =>
      Promise.resolve()
        .then(() => handler(req, res))
        .catch(next);
    api.post('/auth/setup', safe(auth(true)));
    api.post('/auth/login', safe(auth(false)));
    api.use((req, res, next) => {
      if (!this.authorized(req)) return res.status(401).json({ error: '请登录管理员账号' });
      if (!['GET', 'HEAD'].includes(req.method) && req.get('sec-fetch-site') === 'cross-site')
        return res.status(403).json({ error: '不允许跨站操作' });
      next();
    });
    api.post('/auth/logout', (req, res) => {
      const token = cookies(req)[req.secure ? '__Host-wxa_admin' : 'wxa_admin'];
      if (token) this.store.remove('sessions', hash(token));
      res.clearCookie(req.secure ? '__Host-wxa_admin' : 'wxa_admin', { path: '/', secure: req.secure }).json({ ok: true });
    });
    api.get(
      '/fingerprint-coverage',
      safe((req: any, res: any) => {
        res.json(fingerprintCoverage(this.store.list('fingerprints'), req.query.templateId ? String(req.query.templateId) : undefined));
      })
    );
    api.get('/tools', (_req, res) => res.json({ mcpAvailable: false, tools: capabilities }));
    api.get('/settings', (_req, res) => res.json(this.publicRecord('settings', this.settings())));
    api.put(
      '/settings',
      safe(async (req: any, res: any) => {
        requireValue(!this.runners.size && !this.starting.size, '请停止全部设备再修改设置');
        const old = this.settings(),
          b = req.body;
        const next = { ...old };
        for (const key of ['checkIntervalMs', 'checkTimeoutMs', 'checkConcurrency', 'maxPreviews', 'logRetentionDays'])
          if (b[key] !== undefined) {
            requireValue(
              Number.isFinite(Number(b[key])) &&
                Number.isSafeInteger(Number(b[key])) &&
                Number(b[key]) > 0 &&
                Number(b[key]) <=
                  (
                    {
                      checkConcurrency: 20,
                      maxPreviews: 8,
                      checkTimeoutMs: 60000,
                      checkIntervalMs: 86400000,
                      logRetentionDays: 3650
                    } as any
                  )[key],
              '无效参数 ' + key
            );
            next[key] = Number(b[key]);
          }
        if (b.importDirectory !== undefined) next.importDirectory = path.resolve(String(b.importDirectory || '.'));
        if (b.baseLibVersion) next.baseLibVersion = resolveBaseLib({ version: String(b.baseLibVersion) }).version;
        if (b.checkUrl) {
          const url = new URL(b.checkUrl);
          requireValue(['http:', 'https:'].includes(url.protocol), '无效巡检 URL');
          next.checkUrl = url.href;
        }
        if (b.codeApi) {
          const oldCode = this.codeApi();
          const code = { ...oldCode, ...b.codeApi };
          if (b.codeApi.url === this.publicCodeUrl(oldCode.url)) code.url = oldCode.url;
          if (code.url) requireValue(['http:', 'https:'].includes(new URL(code.url).protocol), '无效 code API URL');
          if (code.method !== undefined) requireValue(['GET', 'POST'].includes(code.method), '无效 code API 方法');
          for (const key of ['requireWxid', 'allowInsecureTls'])
            if (code[key] !== undefined) requireValue(typeof code[key] === 'boolean', '无效 code API 参数 ' + key);
          if (code.timeoutMs !== undefined)
            requireValue(
              Number.isInteger(code.timeoutMs) && code.timeoutMs >= 1 && code.timeoutMs <= 120000,
              'code API 超时必须为 1–120000 毫秒'
            );
          next.codeApiEncrypted = this.store.encrypt(JSON.stringify(code));
        }
        if (b.username) {
          const username = String(b.username).trim();
          requireValue(username.length > 0 && username.length <= 80, '无效管理员账号');
          this.store.put('admin', { ...this.store.get('admin', 'main')!, username });
        }
        if (b.password) {
          requireValue(String(b.password).length >= 12, '密码至少 12 位');
          const oldAdmin = this.store.get('admin', 'main')!,
            salt = randomBytes(16).toString('hex');
          this.store.put('admin', { ...oldAdmin, salt, password: passwordHash(b.password, salt) });
          for (const session of this.store.list('sessions')) this.store.remove('sessions', session.id);
        }
        this.store.put('settings', next);
        res.json(this.publicRecord('settings', next));
      })
    );
    for (const kind of ['devices', 'fingerprints', 'packages', 'proxies', 'jobs', 'checks', 'batches', 'backups']) {
      api.get('/' + kind, (req, res) => res.json(this.store.list(kind).map(row => this.publicRecord(kind, row))));
      api.get(
        '/' + kind + '/:id',
        safe((req: any, res: any) => {
          const row = this.store.get(kind, req.params.id);
          requireValue(row, '记录不存在');
          res.json(
            kind === 'packages'
              ? { ...this.publicRecord(kind, row), validation: row.validation }
              : kind === 'fingerprints'
                ? row
                : this.publicRecord(kind, row)
          );
        })
      );
    }
    api.post(
      '/fingerprints/preview',
      safe((req: any, res: any) => {
        const result = fingerprintCsv(String(req.body.csv || ''));
        const existing = new Set(this.store.list('fingerprints').map(f => f.hash));
        const reusable = result.templates.filter(t => existing.has(t.hash)).length;
        res.json({
          ...result,
          duplicates: result.duplicates + reusable,
          newTemplates: result.templates.length - reusable,
          existingTemplates: reusable,
          templates: result.templates.map(t => ({ name: t.name, hash: t.hash, line: t.line, exists: existing.has(t.hash) }))
        });
      })
    );
    api.post(
      '/fingerprints/import',
      safe((req: any, res: any) => res.json(this.importFingerprints(String(req.body.csv || ''), String(req.body.source || 'CSV'))))
    );
    api.post(
      '/fingerprints',
      safe((req: any, res: any) => res.json(this.store.put('fingerprints', { ...fingerprint(req.body), createdAt: now() })))
    );
    api.post(
      '/fingerprints/capture/preview',
      safe((req: any, res: any) => res.json(deviceCapture(req.body.capture, req.body.name)))
    );
    api.post(
      '/fingerprints/capture/import',
      safe((req: any, res: any) => {
        const profile = deviceCapture(req.body.capture, req.body.name);
        res.json(this.store.put('fingerprints', { ...profile, createdAt: now() }));
      })
    );
    api.put(
      '/fingerprints/:id',
      safe((req: any, res: any) => {
        const old = this.store.get('fingerprints', req.params.id);
        requireValue(old, '模板不存在');
        const next = fingerprint({ ...old, ...req.body });
        res.json(
          this.store.put('fingerprints', {
            ...old,
            ...next,
            id: old.id,
            ...(old.capture && next.hash !== old.hash ? { capture: { ...old.capture, editedAfterImport: true } } : {}),
            ...(old.reference && next.hash !== old.hash ? { reference: { ...old.reference, editedAfterImport: true } } : {})
          })
        );
      })
    );
    api.post(
      '/fingerprints/:id/copy',
      safe((req: any, res: any) => {
        const old = this.store.get('fingerprints', req.params.id);
        requireValue(old, '模板不存在');
        res.json(this.store.put('fingerprints', { ...old, id: undefined, name: old.name + '（副本）', createdAt: now() }));
      })
    );
    api.delete(
      '/fingerprints/:id',
      safe((req: any, res: any) => {
        this.store.remove('fingerprints', req.params.id);
        res.json({ ok: true });
      })
    );
    api.post(
      '/devices',
      safe((req: any, res: any) => res.json(this.createDevice(req.body)))
    );
    api.put(
      '/devices/:id',
      safe((req: any, res: any) => {
        const old = this.device(req.params.id);
        requireValue(old.state === 'stopped', '请先停止设备');
        requireValue(!req.body.appid && !req.body.packageId, '不能更换 appid；版本请使用升级操作');
        const changes = this.deviceFields(req.body, old);
        res.json(this.store.put('devices', { ...old, ...changes }));
      })
    );
    api.delete(
      '/devices/:id',
      safe(async (req: any, res: any) => {
        const d = this.device(req.params.id);
        requireValue(d.state === 'stopped', '请先停止设备');
        this.store.remove('devices', d.id);
        this.store.remove('storage', d.id);
        this.store.remove('cookies', d.id);
        fs.rmSync(this.deviceDirectory(d.id), { recursive: true, force: true });
        res.json({ ok: true });
      })
    );
    api.post(
      '/devices/:id/environment',
      safe((req: any, res: any) => {
        const d = this.device(req.params.id);
        requireValue(d.state === 'stopped' && !this.starting.has(d.id), '请先停止设备');
        requireValue(!req.body.proxyLocation || d.proxyId, '代理定位需要绑定代理');
        const environment = generateEnvironment(req.body, d.environment);
        res.json(this.store.put('devices', { ...d, environment }));
      })
    );
    api.post(
      '/devices/:id/start',
      safe(async (req: any, res: any) =>
        res.json(await this.startDevice(req.params.id, String(req.body.owner || ''), !!req.body.takeover, this.managerOrigin(req)))
      )
    );
    api.post(
      '/devices/:id/stop',
      safe(async (req: any, res: any) => {
        await this.stopDevice(req.params.id);
        res.json({ ok: true });
      })
    );
    api.post(
      '/devices/:id/release',
      safe(async (req: any, res: any) => {
        const live = this.runners.get(req.params.id);
        if (live && live.lease === req.body.lease) await this.releaseParticipant(req.params.id, String(req.body.owner || ''));
        res.json({ ok: true });
      })
    );
    api.post(
      '/devices/:id/restart',
      safe(async (req: any, res: any) => {
        await this.stopDevice(req.params.id);
        res.json(await this.startDevice(req.params.id, String(req.body.owner || ''), false, this.managerOrigin(req)));
      })
    );
    api.post(
      '/devices/:id/upgrade',
      safe((req: any, res: any) => {
        const d = this.device(req.params.id),
          pkg = this.store.get('packages', req.body.packageId);
        requireValue(d.state === 'stopped', '请先停止设备');
        requireValue(pkg && pkg.appid === d.appid && pkg.state === 'ready', '只能升级到同 appid 的可用包');
        const backupId = this.backupDevice(d);
        res.json(this.store.put('devices', { ...d, packageId: pkg.id, version: pkg.version, backupId }));
      })
    );
    api.post(
      '/devices/:id/reset-storage',
      safe((req: any, res: any) => {
        const d = this.device(req.params.id);
        requireValue(d.state === 'stopped', '请先停止设备');
        this.backupDevice(d);
        this.store.put('devices', { ...d, browserEpoch: randomUUID() });
        this.store.remove('storage', d.id);
        this.store.remove('cookies', d.id);
        fs.rmSync(this.deviceDirectory(d.id), { recursive: true, force: true });
        res.json({ ok: true });
      })
    );
    api.post(
      '/devices/:id/restore',
      safe((req: any, res: any) => {
        const d = this.device(req.params.id);
        requireValue(d.state === 'stopped', '请先停止设备');
        this.restoreDevice(d, req.body.backupId);
        res.json({ ok: true });
      })
    );
    api.get(
      '/devices/:id/traffic',
      safe((req: any, res: any) => {
        this.device(req.params.id);
        res.json(this.store.list('traffic').filter(r => r.deviceId === req.params.id));
      })
    );
    api.get(
      '/devices/:id/errors',
      safe((req: any, res: any) => {
        this.device(req.params.id);
        res.json(this.store.list('errors').filter(r => r.deviceId === req.params.id));
      })
    );
    api.get(
      '/devices/:id/storage',
      safe((req: any, res: any) => res.json(this.store.get('storage', this.device(req.params.id).id)?.values || {}))
    );
    api.post(
      '/proxies',
      safe((req: any, res: any) => res.json(this.saveProxy(req.body)))
    );
    api.put(
      '/proxies/:id',
      safe((req: any, res: any) => {
        requireValue(!this.store.list('devices').some(d => d.proxyId === req.params.id && d.state !== 'stopped'), '绑定设备正在预览');
        res.json(this.saveProxy(req.body, req.params.id));
      })
    );
    api.post(
      '/proxies/import',
      safe((req: any, res: any) => {
        const lines = String(req.body.text || '')
            .split(/\r?\n/)
            .filter(Boolean),
          results: any[] = [];
        for (const [i, url] of lines.entries()) {
          try {
            results.push({ line: i + 1, proxy: this.saveProxy({ url }) });
          } catch (e) {
            results.push({ line: i + 1, error: (e as Error).message });
          }
        }
        res.json({ results });
      })
    );
    api.delete(
      '/proxies/:id',
      safe((req: any, res: any) => {
        requireValue(!this.store.list('devices').some(d => d.proxyId === req.params.id), '代理仍被设备引用');
        requireValue(!this.checking.has(req.params.id), '代理正在巡检');
        this.store.remove('proxies', req.params.id);
        res.json({ ok: true });
      })
    );
    api.post(
      '/proxies/:id/check',
      safe((req: any, res: any) => {
        requireValue(this.store.get('proxies', req.params.id), '代理不存在');
        const job = this.job('proxy-check', () => this.checkProxy(req.params.id));
        res.status(202).json(job);
      })
    );
    api.get('/package-versions/:appid', (req, res) =>
      res.json(
        this.store
          .list('packages')
          .filter(p => p.appid === req.params.appid)
          .map(p => this.publicRecord('packages', p))
      )
    );
    api.post(
      '/packages/import',
      safe((req: any, res: any) => res.status(202).json(this.job('package-import', progress => this.importPackage(req.body, progress))))
    );
    api.delete(
      '/packages/:id',
      safe((req: any, res: any) => {
        requireValue(!this.store.list('devices').some(d => d.packageId === req.params.id), '包版本仍被设备引用');
        requireValue(!this.store.list('backups').some(b => b.packageId === req.params.id), '包版本仍被设备备份引用');
        const p = this.store.get('packages', req.params.id);
        requireValue(p, '包不存在');
        if (p.managed) {
          const others = this.store.list('packages').filter(other => other.id !== p.id);
          if (!others.some(other => other.projectPath === p.projectPath)) fs.rmSync(p.projectPath, { recursive: true, force: true });
          if (p.archiveDirectory && !others.some(other => other.archiveDirectory === p.archiveDirectory))
            fs.rmSync(p.archiveDirectory, { recursive: true, force: true });
        }
        this.store.remove('packages', p.id);
        res.json({ ok: true });
      })
    );
    api.post(
      '/settings/backup',
      safe((_req: any, res: any) => res.json(this.backupPlatform()))
    );
    api.post(
      '/settings/restore',
      safe((req: any, res: any) => {
        this.restorePlatform(req.body.backupId);
        res.json({ ok: true });
      })
    );
    app.use((req, res, next) => {
      if (isH5PreviewHost(req.get('host') || '', remote?.domain)) {
        let match: string[] | null = /^\/__devices__\/([\da-f-]+)\/session\/([\da-f-]+)\/__h5(?:_sri)?__\/(https?)\/([^/]+)(\/.*)?$/.exec(
          req.path
        );
        if (!match) {
          const entry = [...this.runners].find(([id, live]) =>
            [...live.origins.keys()].some(origin => new URL(h5Origin(origin, this.previewUrl(id, live.lease))).host === req.get('host'))
          );
          if (entry && entry[1].h5TargetOrigin) {
            const target = new URL(req.originalUrl, entry[1].h5TargetOrigin);
            match = ['', entry[0], entry[1].lease, target.protocol.slice(0, -1), target.host, target.pathname];
          }
        }
        const live = match && this.runners.get(match[1]);
        const previewOrigin =
          live &&
          [...live.origins.keys()].find(
            origin => new URL(h5Origin(origin, this.previewUrl(match![1], live.lease))).host === req.get('host')
          );
        if (!match || !live || live.lease !== match[2] || !previewOrigin) return res.status(403).send('H5 device/session mismatch');
        if (req.get('origin') && req.get('origin') !== h5Origin(previewOrigin, this.previewUrl(match[1], live.lease)))
          return res.status(403).send('H5 origin mismatch');
        safe(async () => {
          const target = match[3] + '://' + match[4] + (match[5] || '/') + new URL(req.originalUrl, 'http://localhost').search;
          const prefix = this.previewUrl(match[1], match[2]).replace(/\/$/, '');
          const headers = new Headers();
          const forwarded: Record<string, string> = {};
          for (const [key, value] of Object.entries(req.headers)) {
            if (
              !value ||
              /^(?:host|connection|cookie|proxy-authorization|content-length|origin|referer|accept-encoding|forwarded|x-forwarded-.+|x-real-ip|sec-.+|x-wxa-.+)$/i.test(
                key
              )
            )
              continue;
            forwarded[key] = Array.isArray(value) ? value.join(', ') : value;
          }
          if (req.get('origin') && live.h5TargetOrigin) forwarded.origin = live.h5TargetOrigin;
          if (live.h5TargetUrl) {
            const from = new URL(live.h5TargetUrl);
            forwarded.referer = new URL(target).origin === from.origin ? from.href : from.origin + '/';
          }
          headers.set('x-wxa-headers', JSON.stringify(forwarded));
          const abort = new AbortController();
          res.once('close', () => abort.abort());
          const started = Date.now();
          let effectiveTarget = target;
          let cacheControl = 'no-store';
          const bytes = ['GET', 'HEAD'].includes(req.method) ? undefined : await this.readBytes(req, 100 * 1024 * 1024);
          // SOCKS handshakes can stall before a socket exists, so the socket's
          // inactivity timeout alone cannot bound them. Images also need a
          // deadline or a captcha grid can remain empty indefinitely.
          const bounded = ['script', 'style', 'iframe', 'document', 'image', 'font'].includes(req.get('sec-fetch-dest') || '');
          const sendH5 = async () => {
            const deadline = new AbortController();
            const timeout = setTimeout(() => deadline.abort(), 30000);
            try {
              let response = await proxyFetch(
                new Request('http://localhost/__wxa__/proxy/' + target.replace('://', '/'), {
                  method: req.method,
                  headers,
                  signal: AbortSignal.any([abort.signal, deadline.signal]),
                  body: bytes
                }),
                {
                  fetch: async (input, init) => {
                    effectiveTarget = String(input);
                    return live.h5Send(input, init);
                  },
                  isAllowed: url => this.businessAllowed(url, live.managerOrigin)
                }
              );
              cacheControl = h5CacheControl(req.method, req.get('sec-fetch-dest') || '', response, new Headers(forwarded));
              response = await privateProxyScript(
                response,
                effectiveTarget,
                req.get('sec-fetch-dest') || '',
                req.path.includes('/__h5_sri__/')
              );
              if (bounded && response.body)
                response = new Response(await response.arrayBuffer(), { status: response.status, headers: response.headers });
              return response;
            } catch {
              return new Response('H5 upstream transfer failed or exceeded 30 seconds', {
                status: 502,
                headers: { 'x-wxa-proxy-error': '1', 'content-type': 'text/plain' }
              });
            } finally {
              // Bound connection establishment for every request, but allow
              // audio/video and other streaming bodies to outlive this timer.
              clearTimeout(timeout);
            }
          };
          let attempts = 1;
          let upstream = await sendH5();
          if (
            !abort.signal.aborted &&
            ['GET', 'HEAD'].includes(req.method) &&
            upstream.status === 502 &&
            upstream.headers.get('x-wxa-proxy-error')
          ) {
            await upstream.body?.cancel();
            attempts++;
            upstream = await sendH5();
          }
          this.store.put('traffic', {
            deviceId: match[1],
            proxyId: this.device(match[1]).proxyId,
            scope: 'H5',
            privacyBlocked: upstream.headers.get('x-wxa-privacy-block') === '1',
            attempts,
            method: req.method,
            status: upstream.status,
            latencyMs: Date.now() - started,
            url: target
          });
          const mime = upstream.headers.get('content-type') || '';
          if (/text\/html/i.test(mime) && upstream.ok && ['iframe', 'document'].includes(req.get('sec-fetch-dest') || '')) {
            live.h5TargetOrigin = new URL(effectiveTarget).origin;
            live.h5TargetUrl = effectiveTarget;
          }
          if (!upstream.ok)
            return res
              .status(upstream.status)
              .type('text/plain')
              .send('H5 请求失败：HTTP ' + upstream.status);
          res.set({
            'Cache-Control': cacheControl,
            'Content-Security-Policy': `default-src 'self' data: blob:; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; connect-src 'self'; frame-src 'self'; worker-src 'none'; form-action 'self'; base-uri 'none'; frame-ancestors 'self' ${previewOrigin} ${[...live.origins.get(previewOrigin)!].join(' ')}`,
            'Origin-Agent-Cluster': '?1',
            'Referrer-Policy': 'no-referrer',
            'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()'
          });
          for (const key of ['content-type', 'content-range', 'accept-ranges', 'x-wxa-proxy-error'])
            if (upstream.headers.get(key)) res.set(key, upstream.headers.get(key)!);
          if (req.method === 'HEAD') return res.status(upstream.status).end();
          if (/text\/(?:html|css)/i.test(mime)) {
            res.set('content-type', mime.replace(/;\s*charset=[^;]+/i, '') + '; charset=utf-8');
            return res
              .status(upstream.status)
              .send(
                rewriteH5(
                  new TextDecoder(/charset=([^;\s]+)/i.exec(mime)?.[1] || 'utf-8').decode(await upstream.arrayBuffer()),
                  mime,
                  effectiveTarget,
                  prefix,
                  this.device(match[1]).fingerprint.userAgent
                )
              );
          }
          res.status(upstream.status);
          if (upstream.body) await pipeline(Readable.fromWeb(upstream.body as any), res);
          else res.end();
        })(req, res, next);
        return;
      }
      if (!isPreviewHost(req.get('host') || '', remote?.domain)) return next();
      const m = /^\/__devices__\/([\da-f-]+)\/session\/([\da-f-]+)(\/.*)?$/.exec(req.path);
      const live = m && this.runners.get(m[1]);
      if (!m && !/^\/(?:api\/|__devices__\/)/.test(req.path)) {
        try {
          const from = new URL(req.get('referer') || '');
          const scope = /^(\/__devices__\/([\da-f-]+)\/session\/([\da-f-]+))\//.exec(from.pathname);
          const parent = scope && this.runners.get(scope[2]);
          if (scope && parent && parent.lease === scope[3] && parent.origins.has(from.origin) && this.deviceRequest(req, parent))
            return res.redirect(307, scope[1] + req.url);
        } catch {
          /* No valid referring device. */
        }
      }
      if (!m || !live || m[2] !== live.lease || !this.deviceRequest(req, live))
        return res.status(403).json({ error: '设备源或预览会话不匹配' });
      safe((q: express.Request, r: express.Response) => this.preview(q, r))(req, res, next);
    });
    app.use('/api/platform/v1', api);
    app.get('/', (req, res) => {
      if (
        remote &&
        !['localhost', '127.0.0.1', '[::1]'].includes(new URL(req.protocol + '://' + req.get('host')).hostname) &&
        req.protocol + '://' + req.get('host') !== remote.managerOrigin
      )
        return res.redirect(308, remote.managerOrigin + '/');
      const port = new URL(req.protocol + '://' + req.get('host')).port;
      const frames =
        remote && req.protocol + '://' + req.get('host') === remote.managerOrigin
          ? 'https://*.' + remote.domain + (new URL(remote.managerOrigin).port ? ':' + new URL(remote.managerOrigin).port : '')
          : req.protocol + '://*.localhost' + (port ? ':' + port : '');
      res.set('Content-Security-Policy', `frame-src 'self' ${frames}; frame-ancestors 'none'; object-src 'none'; base-uri 'none'`);
      res.set('Cache-Control', 'no-store').type('html').send(platformHtml());
    });
    app.use((req, res, next) => {
      if (!this.authorized(req)) return res.status(401).json({ error: '请登录管理员账号' });
      next();
    });
    app.all(
      /^\/__devices__\/([\da-f-]+)\/session\/([\da-f-]+)(\/.*)?$/,
      safe((req: any, res: any) => {
        const live = this.runners.get(req.params[0]);
        // Never execute a browser document on the management origin, including legacy URLs.
        if (
          live &&
          (req.get('sec-fetch-dest') === 'document' ||
            req.get('sec-fetch-dest') === 'iframe' ||
            String(req.get('accept')).includes('text/html'))
        ) {
          const manager = req.protocol + '://' + req.get('host');
          const origin = [...live.origins].find(([, value]) => value.has(manager))?.[0] || live.previewOrigin;
          res.redirect(307, origin + req.originalUrl);
          return;
        }
        return this.preview(req, res);
      })
    );
    app.get(/^\/__devices__\/([\da-f-]+)\/?$/, (_req, res) => res.redirect('/?device=' + _req.params[0] + '#devices'));
    app.use(
      safe(async (req: any, res: any) => {
        const from = /^(\/__devices__\/[\da-f-]+\/session\/[\da-f-]+)\//.exec(new URL(req.get('referer') || 'http://localhost').pathname);
        if (from && !req.path.startsWith('/api/') && !req.path.startsWith('/__devices__/')) {
          res.redirect(307, from[1] + req.url);
          return;
        }
        if (req.url === '/legacy' || req.url.startsWith('/__apps__/') || req.url.startsWith('/__catalog__/')) {
          res.status(410).json({ error: '管理台禁止同源执行应用；请创建设备使用隔离预览。独立 catalog CLI 保持可用。' });
          return;
        }
        res.status(404).json({ error: '入口不存在' });
      })
    );
    app.use((error: any, _req: any, res: any, _next: any) => {
      if (!res.headersSent) res.status(400).json({ error: String(error.message || error).slice(0, 1000) });
    });
    this.server = http.createServer(app);
    this.server.on('connection', socket => {
      this.connections.add(socket);
      socket.once('close', () => this.connections.delete(socket));
    });
    // Only the device's live lease may open its inspector/hot-reload socket.
    this.server.on('upgrade', (req, socket, head) => {
      const heartbeat = /^\/__devices__\/([\da-f-]+)\/session\/([\da-f-]+)\/__platform__\/heartbeat-ws\?client=([\da-f-]+)$/.exec(
        req.url || ''
      );
      if (heartbeat) {
        const live = this.runners.get(heartbeat[1]);
        if (
          !live ||
          live.lease !== heartbeat[2] ||
          !live.clients.has(heartbeat[3]) ||
          !this.previewAuthorized(req, live) ||
          !['http://' + req.headers.host, 'https://' + req.headers.host].includes(String(req.headers.origin))
        ) {
          socket.destroy();
          return;
        }
        this.heartbeatSockets.handleUpgrade(req, socket, head, ws => {
          live.heartbeats.add(ws);
          (ws as any).deviceClient = heartbeat[3];
          ws.send(
            JSON.stringify({
              type: 'storage-update',
              revision: live.revision,
              values: this.store.get('storage', heartbeat[1])?.values || {}
            })
          );
          ws.on('close', () => live.heartbeats.delete(ws));
          ws.on('error', () => ws.terminate());
          // Browser protocol pong is independent of background JS timer throttling.
          ws.on('pong', () => {
            if (this.runners.get(heartbeat[1]) === live) this.touchClient(live, heartbeat[3]);
          });
          ws.on('message', data => {
            if (this.runners.get(heartbeat[1]) !== live || !live.clients.has(heartbeat[3]) || !this.previewAuthorized(req, live)) {
              ws.close(4001, 'Preview ended');
              return;
            }
            if (data.toString() === 'heartbeat') {
              this.touchClient(live, heartbeat[3]);
              ws.send('ok');
              return;
            }
            let message: any;
            try {
              message = JSON.parse(data.toString());
              requireValue(message.type === 'storage' && Number.isSafeInteger(message.id) && message.id > 0, '无效控制命令');
              requireValue(typeof message.snapshot === 'string' && Buffer.byteLength(message.snapshot) <= 16 * 1024 * 1024, '无效快照大小');
              this.saveSharedStorage(heartbeat[1], live, JSON.parse(message.snapshot), heartbeat[3]);
              ws.send(JSON.stringify({ type: 'storage-ack', id: message.id, ok: true }));
            } catch {
              if (Number.isSafeInteger(message?.id)) ws.send(JSON.stringify({ type: 'storage-ack', id: message.id, ok: false }));
              else ws.close(1008, 'Invalid control command');
            }
          });
        });
        return;
      }
      const business = /^\/__devices__\/([\da-f-]+)\/session\/([\da-f-]+)\/__platform__\/socket\/([\da-f-]+)$/.exec(req.url || '');
      if (business) {
        const live = this.runners.get(business[1]);
        if (
          !live ||
          live.lease !== business[2] ||
          !this.previewAuthorized(req, live) ||
          !['http://' + req.headers.host, 'https://' + req.headers.host].includes(String(req.headers.origin))
        ) {
          socket.destroy();
          return;
        }
        live.sockets.upgrade(business[3], req, socket, head);
        return;
      }
      const m = /^\/__devices__\/([\da-f-]+)\/session\/([\da-f-]+)(\/__wxa__\/ws.*)$/.exec(req.url || '');
      const live = m && this.runners.get(m[1]);
      if (!m || !live || live.lease !== m[2] || !this.previewAuthorized(req, live)) {
        socket.destroy();
        return;
      }
      const d = this.device(m[1]);
      const upstream = http.request(new URL(live.server.url + '/__apps__/' + d.appid + m[3]), {
        headers: { ...req.headers, 'x-wxa-backend-token': live.backendToken }
      });
      upstream.on('upgrade', (response, remote, first) => {
        socket.write(
          'HTTP/1.1 101 Switching Protocols\r\n' +
            Object.entries(response.headers)
              .map(([k, v]) => k + ': ' + v)
              .join('\r\n') +
            '\r\n\r\n'
        );
        if (first.length) socket.write(first);
        if (head.length) remote.write(head);
        socket.pipe(remote).pipe(socket);
        socket.on('error', () => remote.destroy());
        remote.on('error', () => socket.destroy());
        socket.once('close', () => remote.destroy());
        remote.once('close', () => socket.destroy());
      });
      upstream.on('error', () => socket.destroy());
      upstream.end();
    });
    const port = await listen(this.server, this.options.port, this.options.host || 'localhost', this.options.logger || console);
    this.address = 'http://localhost:' + port;
    this.timer = setInterval(() => {
      if (!this.patrol)
        this.patrol = this.tick()
          .catch(error => this.options.logger?.error(error))
          .finally(() => {
            this.patrol = undefined;
          });
    }, 5000);
    this.timer.unref();
    return this.address;
  }
  importFingerprints(csv: string, source = 'CSV') {
    const result = fingerprintCsv(csv);
    let imported = 0;
    const batchId = randomUUID();
    this.store.transaction(() => {
      const existing = this.store.list('fingerprints'),
        hashes = new Set(existing.map(t => t.hash));
      for (const t of result.templates) {
        if (!hashes.has(t.hash)) {
          this.store.put('fingerprints', { ...t, batches: [batchId], createdAt: now() });
          hashes.add(t.hash);
          imported++;
        } else {
          const old = existing.find(f => f.hash === t.hash);
          if (old) this.store.put('fingerprints', { ...old, batches: [...new Set([...(old.batches || []), batchId])] });
        }
      }
      this.store.put('batches', {
        id: batchId,
        kind: 'fingerprints',
        source,
        total: result.total,
        valid: result.valid,
        imported,
        duplicates: result.valid - imported,
        errors: result.errors,
        createdAt: now()
      });
    });
    return { ...result, templates: undefined, imported, duplicates: result.valid - imported, batchId };
  }
  private device(id: string) {
    const d = this.store.get('devices', id);
    requireValue(d, '设备不存在');
    return d;
  }
  private deviceDirectory(id: string) {
    return path.join(this.store.directory, 'devices', id);
  }
  private deviceFields(input: any, old?: any) {
    const f = input.fingerprintId ? this.store.get('fingerprints', input.fingerprintId) : old?.fingerprint;
    requireValue(f, '请选择指纹模板');
    const proxyId = input.proxyId === undefined ? (old?.proxyId ?? null) : input.proxyId;
    requireValue(!this.options.requireDeviceProxy || proxyId, '当前部署要求绑定代理，禁止业务直连');
    if (proxyId) requireValue(this.store.get('proxies', proxyId), '代理不存在');
    else requireValue(input.direct === true || old?.direct === true, '请选择代理或明确选择直连');
    const networkTransport = input.networkTransport ?? old?.networkTransport ?? 'http-only';
    requireValue(['http-only', 'http-ws-proxy'].includes(networkTransport), '无效业务传输策略');
    return {
      networkTransport,
      name: String(input.name ?? old?.name ?? '新设备'),
      wxid: String(input.wxid ?? old?.wxid ?? ''),
      fingerprint: JSON.parse(JSON.stringify(f)),
      fingerprintId: input.fingerprintId ?? old?.fingerprintId,
      proxyId,
      direct: !proxyId
    };
  }
  createDevice(input: any) {
    const pkg = this.store.get('packages', input.packageId);
    requireValue(pkg?.state === 'ready', '请选择可用的小程序包版本');
    return this.store.put('devices', {
      ...this.deviceFields(input),
      appid: pkg.appid,
      packageId: pkg.id,
      version: pkg.version,
      state: 'stopped',
      createdAt: now(),
      browserEpoch: randomUUID(),
      fileSession: randomUUID()
    });
  }
  async startDevice(id: string, owner: string, _takeover = false, managerOrigin = this.address) {
    requireValue(owner.length >= 8 && owner.length <= 128, '无效预览控制端');
    while (this.startWaiters.has(id) || this.stopping.has(id)) await (this.startWaiters.get(id) || this.stopping.get(id));
    const active = this.runners.get(id);
    if (active) {
      const d = this.device(id);
      const isolation = previewIsolation(d.id, d.browserEpoch, managerOrigin, this.options.remotePreview);
      const managers = active.origins.get(isolation.previewOrigin) || new Set<string>();
      managers.add(isolation.managerOrigin);
      active.origins.set(isolation.previewOrigin, managers);
      active.owners.set(owner, { ...active.owners.get(owner), seen: Date.now(), managerOrigin: isolation.managerOrigin });
      active.seen = Date.now();
      return this.joinedPreview(id, active.lease, isolation.previewOrigin, owner);
    }
    this.starting.add(id);
    let finished!: () => void;
    this.startWaiters.set(
      id,
      new Promise<void>(resolve => {
        finished = resolve;
      })
    );
    let allocated: CatalogServer | undefined,
      sender: ReturnType<typeof outboundFetch> | undefined,
      h5Sender: ReturnType<typeof outboundFetch> | undefined;
    try {
      requireValue(this.runners.size + this.starting.size <= Number(this.settings().maxPreviews), '已达到同时预览数量上限');
      const d = this.device(id),
        pkg = this.store.get('packages', d.packageId);
      requireValue(pkg?.state === 'ready', '包版本不可用');
      const isolation = previewIsolation(d.id, d.browserEpoch, managerOrigin, this.options.remotePreview);
      const backendToken = randomBytes(32).toString('hex');
      const lease = randomUUID(),
        publicPath = this.previewUrl(id, lease).replace(/\/$/, '');

      const proxy = d.proxyId && this.store.get('proxies', d.proxyId);
      requireValue(!this.options.requireDeviceProxy || proxy, '当前部署要求绑定代理，禁止业务直连');
      requireValue(!d.proxyId || proxy, '设备代理不存在');
      requireValue(proxy || d.direct === true, '未明确配置业务网络，禁止直连');
      // A corrupt or empty saved proxy must fail before allocating a business runner.
      const proxyUrl = proxy ? validateProxy({ url: this.store.decrypt(proxy.secret) }) : undefined;
      const privateHosts = [isolation.managerOrigin, isolation.previewOrigin, h5Origin(isolation.previewOrigin, publicPath)].map(
        origin => new URL(origin).hostname
      );
      const cookieState = this.store.get('cookies', id);
      const jar = cookieState ? CookieJar.fromJSON(cookieState.jar) : new CookieJar();
      const send = outboundFetch(
        proxyUrl,
        d.fingerprint.userAgent,
        {
          jar,
          save: () => this.store.put('cookies', { id, jar: jar.toJSON() })
        },
        `https://servicewechat.com/${d.appid}/${encodeURIComponent(String(pkg.version))}/page-frame.html`,
        { privateHosts }
      );
      sender = send;
      const h5Send = outboundFetch(
        proxyUrl,
        d.fingerprint.userAgent,
        { jar, save: () => this.store.put('cookies', { id, jar: jar.toJSON() }) },
        undefined,
        { compressed: true, privateHosts }
      );
      h5Sender = h5Send;
      requireValue(!d.environment?.proxyLocation || proxy, '代理定位需要绑定代理');
      this.store.put('devices', { ...d, state: 'starting' });
      const resolved = await resolveEnvironment(d.fingerprint, d.environment, send);
      d.environment = resolved.environment;
      const info = resolved.profile.systemInfo;
      const server = new CatalogServer({
        ...this.options,
        catalog: { format: 1, apps: [{ ...pkg, projectPath: pkg.projectPath } as any] },
        port: 0,
        host: '127.0.0.1',
        publicPrefix: publicPath,
        backendToken,
        baseLibVersion: this.settings().baseLibVersion,
        device: {
          model: info.model,
          screenWidth: Number(info.screenWidth),
          screenHeight: Number(info.screenHeight),
          pixelRatio: Number(info.pixelRatio),
          ...fingerprintWindowInsets(info),
          system: info.system,
          platform: info.platform,
          fingerprint: resolved.profile,
          hasSystemProxy: !!d.proxyId
        },
        deviceSession: {
          id: d.id,
          fileSession: d.fileSession,
          directory: this.deviceDirectory(d.id),
          managerOrigin: isolation.managerOrigin
        },
        codeApi: { ...this.codeApi(), wxid: d.wxid, lockedWxid: true },
        networkTransport: d.networkTransport || 'http-only'
      });
      allocated = server;
      await server.start();
      const sockets = new DeviceSockets({
        proxyUrl,
        privateHosts,
        userAgent: d.fingerprint.userAgent,
        referer: `https://servicewechat.com/${d.appid}/${encodeURIComponent(String(pkg.version))}/page-frame.html`,
        jar,
        saveCookies: () => this.store.put('cookies', { id, jar: jar.toJSON() }),
        active: () => this.runners.get(id)?.lease === lease,
        isAllowed: url => this.businessAllowed(url, isolation.managerOrigin),
        record: value => this.store.put('traffic', { ...value, deviceId: id, proxyId: d.proxyId, scope: 'WebSocket' })
      });
      this.runners.set(id, {
        server,
        lease,
        owners: new Map([[owner, { seen: Date.now(), managerOrigin: isolation.managerOrigin }]]),
        clients: new Map(),
        origins: new Map([[isolation.previewOrigin, new Set([isolation.managerOrigin])]]),
        revision: 0,
        ...isolation,
        backendToken,
        seen: Date.now(),
        send,
        h5Send,
        sockets,
        heartbeats: new Set()
      });
      this.store.put('devices', { ...d, state: 'previewing', lastUsedAt: now() });
      return this.joinedPreview(id, lease, isolation.previewOrigin, owner);
    } catch (error) {
      if (!this.runners.has(id)) {
        sender?.close();
        h5Sender?.close();
        await allocated?.close();
        const d = this.store.get('devices', id);
        if (d) this.store.put('devices', { ...d, state: 'stopped' });
      }
      throw error;
    } finally {
      this.starting.delete(id);
      this.startWaiters.delete(id);
      finished();
    }
  }
  private joinedPreview(id: string, lease: string, origin: string, owner: string) {
    const url = this.previewUrl(id, lease);
    return { url, isolatedUrl: origin + url + '?__wxa_participant=' + encodeURIComponent(owner), lease, shared: true };
  }
  private touchClient(live: any, client: string) {
    const controller = live.clients.get(client);
    if (!controller) return;
    controller.seen = live.seen = Date.now();
    const owner = live.owners.get(controller.owner);
    if (owner) {
      owner.seen = live.seen;
      owner.claimed = true;
    }
  }
  private async releaseParticipant(id: string, owner: string) {
    const live = this.runners.get(id);
    if (!live || !live.owners.delete(owner)) return;
    for (const [client, controller] of live.clients) {
      if (controller.owner !== owner) continue;
      live.clients.delete(client);
      for (const ws of live.heartbeats) if ((ws as any).deviceClient === client) ws.close(4001, 'participant-left');
    }
    if (!live.owners.size) await this.stopDevice(id);
  }
  private saveSharedStorage(id: string, live: any, body: any, client?: string) {
    requireValue(body && typeof body === 'object' && !Array.isArray(body), '无效存储数据');
    if (body.__wxaPatch) {
      requireValue(body.client === client && live.clients.has(client), '存储控制端不匹配');
      const controller = live.clients.get(client);
      const digest = hash(JSON.stringify(body));
      requireValue(Number.isSafeInteger(body.sequence) && body.sequence > 0, '无效存储序号');
      if (body.sequence === controller.sequence && digest === controller.digest) return;
      requireValue(body.sequence > controller.sequence, '存储修改已过期');
      requireValue(
        body.changes &&
          typeof body.changes === 'object' &&
          !Array.isArray(body.changes) &&
          Object.values(body.changes).every(v => v === null || typeof v === 'string'),
        '无效存储修改'
      );
      const values = { ...this.store.get('storage', id)?.values };
      for (const [key, value] of Object.entries(body.changes)) {
        if (value === null) delete values[key];
        else Object.defineProperty(values, key, { value, enumerable: true, writable: true, configurable: true });
      }
      requireValue(Buffer.byteLength(JSON.stringify(values)) <= 16 * 1024 * 1024, '设备存储超出限制');
      this.store.put('storage', { id, values });
      controller.sequence = body.sequence;
      controller.digest = digest;
      this.touchClient(live, client!);
      const update = JSON.stringify({ type: 'storage-update', revision: ++live.revision, values });
      for (const ws of live.heartbeats) if (ws.readyState === 1) ws.send(update);
      return;
    }
    // Compatibility for administrative/old single-preview callers. Never allow
    // an obsolete full snapshot to erase another active participant's changes.
    requireValue(live.owners.size <= 1 && live.clients.size <= 1, '共享预览必须按键保存存储修改');
    const values = body.__wxaSnapshot ? body.values : body;
    requireValue(
      values && typeof values === 'object' && !Array.isArray(values) && Object.values(values).every(v => typeof v === 'string'),
      '无效存储快照'
    );
    if (body.__wxaSnapshot) {
      requireValue(Number.isSafeInteger(body.sequence) && body.sequence > (live.sequence ?? -1), '存储快照已过期');
    }
    this.store.put('storage', { id, values });
    if (body.__wxaSnapshot) live.sequence = body.sequence;
  }
  private managerOrigin(req: express.Request) {
    const origin = String(req.body.managerOrigin || req.protocol + '://' + req.get('host'));
    requireValue(origin === req.protocol + '://' + req.get('host'), '管理台源不匹配');
    return origin;
  }
  private requestOrigin(req: http.IncomingMessage, live: { origins: Map<string, Set<string>>; previewOrigin: string }) {
    return [...live.origins.keys()].find(origin => new URL(origin).host === req.headers.host) || live.previewOrigin;
  }
  private deviceRequest(req: http.IncomingMessage, live: { origins: Map<string, Set<string>>; previewOrigin: string }) {
    const origin = this.requestOrigin(req, live);
    if (req.headers.host !== new URL(origin).host) return false;
    if (req.headers.origin && req.headers.origin !== origin) return false;
    const site = req.headers['sec-fetch-site'];
    if (site === 'cross-site' || site === 'same-site') {
      // Only the management page may bootstrap an iframe or open an inspector document.
      if (!['document', 'iframe'].includes(String(req.headers['sec-fetch-dest']))) return false;
      try {
        if (!live.origins.get(origin)?.has(new URL(String(req.headers.referer)).origin)) return false;
      } catch {
        return false;
      }
    }
    return true;
  }
  private previewAuthorized(req: http.IncomingMessage, live: { previewOrigin: string; origins: Map<string, Set<string>> }) {
    return isPreviewHost(req.headers.host || '', this.options.remotePreview?.domain)
      ? this.deviceRequest(req, live)
      : !!this.authorized(req as any);
  }
  private businessAllowed(url: URL, managerOrigin: string) {
    const normalized = new URL(url.href.replace(/^ws/, 'http'));
    if (
      isPreviewHost(normalized.host, this.options.remotePreview?.domain) ||
      isH5PreviewHost(normalized.host, this.options.remotePreview?.domain) ||
      normalized.origin === managerOrigin ||
      normalized.origin === this.address
    )
      return false;
    if (/^\/(?:api\/platform\/|__devices__\/)/.test(normalized.pathname)) return false;
    const port = normalized.port;
    if (port && (new URL(this.address).port === port || [...this.runners.values()].some(r => new URL(r.server.url).port === port)))
      return false;
    return true;
  }
  private previewUrl(id: string, lease: string) {
    return '/__devices__/' + id + '/session/' + lease + '/';
  }
  async stopDevice(id: string, internal = false, reason = 'stopped') {
    requireValue(internal || !this.starting.has(id), '设备正在启动，请稍后停止');
    const pending = this.stopping.get(id);
    if (pending) return pending;
    const stop = (async () => {
      const live = this.runners.get(id);
      this.runners.delete(id);
      if (live) {
        for (const ws of live.heartbeats) ws.close(4001, reason);
        live.sockets.close();
        live.send.close();
        live.h5Send.close();
        await live.server.close();
      }
      const d = this.store.get('devices', id);
      if (d) this.store.put('devices', { ...d, state: 'stopped', ...(live ? { lastStopReason: reason, lastStoppedAt: now() } : {}) });
    })();
    this.stopping.set(id, stop);
    try {
      await stop;
    } finally {
      if (this.stopping.get(id) === stop) this.stopping.delete(id);
    }
  }
  private async preview(req: express.Request, res: express.Response) {
    const [, id, lease, tail = '/'] = /^\/__devices__\/([\da-f-]+)\/session\/([\da-f-]+)(\/.*)?$/.exec(req.path)!;
    if (!['GET', 'HEAD'].includes(req.method) && req.get('origin') && req.get('origin') !== req.protocol + '://' + req.get('host'))
      return res.status(403).json({ error: '不允许跨站操作' });
    const live = this.runners.get(id);
    if (!live || live.lease !== lease) return res.status(409).json({ error: '设备预览已停止，请在管理台重新打开预览' });
    const previewOrigin = this.requestOrigin(req, live);
    res.setHeader(
      'Content-Security-Policy',
      `frame-src 'self' blob: ${h5Origin(previewOrigin, this.previewUrl(id, lease))}; frame-ancestors 'self' ${[...new Set([...live.origins.values()].flatMap(managers => [...managers]))].join(' ')}; form-action 'none'; base-uri 'self'; object-src 'none'; sandbox allow-scripts allow-same-origin allow-downloads`
    );
    const d = this.device(id),
      prefix = this.previewUrl(id, lease).replace(/\/$/, '');
    if (tail === '/__platform__/socket') {
      requireValue(req.method === 'POST', 'WebSocket ticket requires POST');
      requireValue(d.networkTransport === 'http-ws-proxy', '设备 WebSocket 代理未启用');
      const ticket = live.sockets.prepare(await this.readJson(req, 32 * 1024));
      res.set('Cache-Control', 'no-store').json({ url: prefix + '/__platform__/socket/' + ticket });
      return;
    }
    if (tail === '/__platform__/sw.js') {
      res
        .set({ 'Service-Worker-Allowed': prefix + '/', 'Cache-Control': 'no-store' })
        .type('js')
        .send(platformWorker(prefix, this.settings().baseLibVersion, h5Origin(previewOrigin, prefix)));
      return;
    }
    if (tail === '/__platform__/claim') {
      const b = await this.readJson(req, 8192);
      requireValue(typeof b.client === 'string' && b.client.length >= 8, '无效控制端');
      const owner = b.owner || (live.owners.size === 1 ? live.owners.keys().next().value : undefined);
      requireValue(live.owners.has(owner), '请先在管理台加入设备预览');
      const previous = live.clients.get(b.client);
      requireValue(!previous || previous.owner === owner, '控制端不匹配');
      live.clients.set(b.client, previous || { owner, seen: Date.now(), sequence: 0 });
      this.touchClient(live, b.client);
      live.claimed = true;
      live.seen = Date.now();
      res.json({ ok: true, managerOrigin: live.owners.get(owner)!.managerOrigin });
      return;
    }
    if (tail === '/__platform__/detach') {
      const b = await this.readJson(req, 8192);
      live.clients.delete(b.client);
      res.json({ ok: true });
      return;
    }
    if (tail === '/__platform__/heartbeat') {
      if (!live.clients.has(req.get('x-wxa-controller') || '')) return res.status(409).json({ error: '预览参与者已离开' });
      this.touchClient(live, req.get('x-wxa-controller')!);
      res.json({ ok: true });
      return;
    }
    if (tail === '/__platform__/release') {
      const body = await this.readJson(req, 8192);
      const controller = live.clients.get(body.client);
      if (controller) await this.releaseParticipant(id, controller.owner);
      res.json({ ok: true });
      return;
    }
    if (tail === '/__platform__/report') {
      const body = await this.readJson(req, 64 * 1024);
      this.store.put('errors', { deviceId: id, createdAt: now(), message: String(body.message || '').slice(0, 4000) });
      res.json({ ok: true });
      return;
    }
    if (tail === '/__platform__/storage') {
      if (req.method === 'GET') {
        res.set('x-wxa-storage-revision', String(live.revision)).json(this.store.get('storage', id)?.values || {});
        return;
      }
      const body = await this.readJson(req, 16 * 1024 * 1024);
      this.saveSharedStorage(id, live, body, req.get('x-wxa-controller') || body.client);
      res.json({ ok: true, revision: live.revision, values: this.store.get('storage', id)?.values || {} });
      return;
    }
    if (tail.startsWith('/__wxa__/proxy/') || tail === '/__platform__/resource') {
      let targetPath = tail;
      if (tail === '/__platform__/resource') {
        const url = new URL(String(req.query.url || ''));
        requireValue(['http:', 'https:'].includes(url.protocol), '非 HTTP 资源已禁用');
        targetPath = '/__wxa__/proxy/' + url.protocol.slice(0, -1) + '/' + url.host + url.pathname + url.search;
      } else targetPath += new URL(req.originalUrl, 'http://localhost').search;
      const headers = new Headers();
      let forwarded: any = {};
      try {
        forwarded = JSON.parse(req.get('x-wxa-headers') || '{}');
      } catch {}
      if (tail === '/__platform__/resource')
        for (const key of ['range', 'if-range', 'accept', 'content-type']) {
          const v = req.get(key);
          if (v) forwarded[key] = v;
        }
      headers.set('x-wxa-headers', JSON.stringify(forwarded));
      if (req.get('content-type')) headers.set('content-type', req.get('content-type')!);
      const controller = new AbortController();
      res.once('close', () => controller.abort());
      const bytes = ['GET', 'HEAD'].includes(req.method) ? undefined : await this.readBytes(req, 100 * 1024 * 1024);
      const request = new Request('http://localhost' + targetPath, { method: req.method, headers, body: bytes, signal: controller.signal });
      const started = Date.now();
      const ownedFile = (url: URL) =>
        deviceFileTarget(url, {
          id: d.id,
          fileSession: d.fileSession,
          previewDomain: this.options.remotePreview?.domain,
          legacyDomains: this.settings().legacyPreviewDomains,
          legacyOrigins: this.settings().legacyPreviewOrigins
        });
      const send: typeof fetch = async (input, init = {}) => {
        const target = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url);
        const file = ownedFile(target);
        if (!file) return live.send(input, init);
        if (!['GET', 'HEAD'].includes(String(init.method || 'GET'))) return new Response('设备文件只支持读取', { status: 405 });
        // Local files use only the authenticated private runner. No business
        // proxy, browser cookie, Authorization, or obsolete host is forwarded.
        const headers = new Headers();
        headers.set('x-wxa-backend-token', live.backendToken);
        for (const name of ['range', 'if-range', 'accept']) {
          const value = new Headers(init.headers).get(name);
          if (value) headers.set(name, value);
        }
        return fetch(live.server.url + '/__apps__/' + d.appid + file, { ...init, headers, redirect: 'manual' });
      };
      const localFile = !!ownedFile(new URL(targetPath.replace('/__wxa__/proxy/', '').replace(/^(https?)\//, '$1://')));
      const targetUrl = targetPath.replace('/__wxa__/proxy/', '').replace(/^(https?)\//, '$1://');
      const response = await privateProxyScript(
        localFile
          ? relayResponse(await send(targetUrl, { method: req.method, headers: new Headers(forwarded), signal: controller.signal }))
          : await proxyFetch(request, { fetch: send, isAllowed: url => this.businessAllowed(url, live.managerOrigin) }),
        targetUrl,
        req.get('x-wxa-resource-destination') || '',
        req.get('x-wxa-resource-integrity') === '1'
      );
      this.store.put('traffic', {
        deviceId: id,
        createdAt: now(),
        method: req.method,
        url: targetPath.replace('/__wxa__/proxy/', ''),
        status: response.status,
        proxyId: localFile ? null : d.proxyId,
        scope: localFile ? '设备本地文件' : 'HTTP',
        privacyBlocked: response.headers.get('x-wxa-privacy-block') === '1',
        latencyMs: Date.now() - started
      });
      response.headers.forEach((v, k) => {
        if (!['content-security-policy', 'x-frame-options'].includes(k)) res.setHeader(k, v);
      });
      res.status(response.status);
      if (response.body) await pipeline(Readable.fromWeb(response.body as any), res);
      else res.end();
      return;
    }
    return this.relay(
      req,
      res,
      live.server.url,
      '/__apps__/' + d.appid + tail + new URL(req.originalUrl, 'http://localhost').search,
      live.backendToken
    );
  }
  private backendHeaders(input: http.IncomingHttpHeaders, token: string) {
    const headers = { ...input, 'x-wxa-backend-token': token };
    delete headers.cookie;
    delete headers.authorization;
    return headers;
  }
  private async relay(req: express.Request, res: express.Response, origin: string, url: string, backendToken: string) {
    await new Promise<void>((resolve, reject) => {
      const destination = new URL(origin + url);
      destination.hostname = '127.0.0.1';
      const request = http.request(
        destination,
        // Preserve the browser-facing Host: file APIs construct absolute URLs.
        // Replacing it with the private runner port makes saved files unreachable.
        { method: req.method, headers: this.backendHeaders(req.headers, backendToken), agent: false },
        response => {
          const headers = { ...response.headers };
          for (const key of ['content-security-policy', 'origin-agent-cluster', 'referrer-policy', 'x-content-type-options'])
            delete headers[key];
          res.writeHead(response.statusCode || 502, headers);
          response.pipe(res);
          response.on('end', resolve);
          response.on('error', reject);
          res.on('close', () => {
            response.destroy();
            request.destroy();
            resolve();
          });
        }
      );
      request.on('error', reject);
      req.pipe(request);
    });
  }
  private async readBytes(req: express.Request, limit: number) {
    const chunks: Buffer[] = [];
    let size = 0;
    for await (const chunk of req) {
      size += chunk.length;
      requireValue(size <= limit, '上传内容过大');
      chunks.push(Buffer.from(chunk));
    }
    return Buffer.concat(chunks);
  }
  private async readJson(req: express.Request, limit: number) {
    return JSON.parse((await this.readBytes(req, limit)).toString());
  }
  private saveProxy(input: any, id?: string) {
    const old = id ? this.store.get('proxies', id) : undefined;
    requireValue(!id || old, '代理不存在');
    requireValue(!id || !this.checking.has(id), '代理正在巡检');
    const previous = old ? new URL(this.store.decrypt(old.secret)) : undefined;
    const url = validateProxy({
      username: previous ? decodeURIComponent(previous.username) : undefined,
      password: previous ? decodeURIComponent(previous.password) : undefined,
      ...input,
      url: input.url || previous?.href
    });
    const parsed = new URL(url);
    const secret = this.store.encrypt(url);
    parsed.username = '';
    parsed.password = '';
    return this.publicRecord(
      'proxies',
      this.store.put('proxies', {
        ...old,
        id,
        name: String(input.name || old?.name || parsed.host),
        url: parsed.href,
        protocol: parsed.protocol,
        secret,
        health: 'unknown',
        failures: 0,
        createdAt: old?.createdAt || now()
      })
    );
  }
  private job(type: string, fn: (progress: (phase: string) => void) => Promise<any>) {
    requireValue(this.pendingJobs.size < 5, '后台任务已满，请稍后重试');
    const job = this.store.put('jobs', { type, state: 'queued', createdAt: now() });
    const task = new Promise<void>(resolve => setTimeout(resolve, 0)).then(async () => {
      this.store.put('jobs', { ...job, state: 'running' });
      try {
        const result = await fn(phase => this.store.put('jobs', { ...job, state: 'running', phase }));
        this.store.put('jobs', { ...job, state: 'completed', result, completedAt: now() });
      } catch (error) {
        this.store.put('jobs', { ...job, state: 'failed', error: String((error as Error).message).slice(0, 2000), completedAt: now() });
      }
    });
    this.pendingJobs.add(task);
    void task.finally(() => this.pendingJobs.delete(task));
    return job;
  }
  private async checkProxy(id: string) {
    requireValue(this.checking.size < Number(this.settings().checkConcurrency), '巡检并发已满，请稍后重试');
    if (this.checking.has(id)) return { pending: true };
    this.checking.add(id);
    const started = Date.now();
    const p = this.store.get('proxies', id);
    if (!p) {
      this.checking.delete(id);
      return;
    }
    const check: any = { proxyId: id, createdAt: now() };
    const send = outboundFetch(this.store.decrypt(p.secret));
    try {
      const response = await send(this.settings().checkUrl, { signal: AbortSignal.timeout(this.settings().checkTimeoutMs) });
      requireValue(response.ok, '巡检返回 HTTP ' + response.status);
      const body = (await decodeBody(response)).toString();
      const ip = parseProxyExitIP(body);
      requireValue(isIP(ip) > 0, '巡检未返回有效出口 IP');
      Object.assign(check, { ok: true, ip, latencyMs: Date.now() - started });
      this.store.put('proxies', { ...p, health: 'healthy', failures: 0, lastCheckedAt: now(), lastCheck: check });
    } catch (error) {
      const detail = String((error as any)?.code || (error as Error).message || '连接失败或超时')
        .replace(/\w+:\/\/[^@\s]+@/g, 'proxy://***@')
        .slice(0, 300);
      Object.assign(check, { ok: false, error: detail, latencyMs: Date.now() - started });
      const failures = (p.failures || 0) + 1;
      this.store.put('proxies', {
        ...p,
        health: failures >= 3 ? 'unhealthy' : 'degraded',
        failures,
        lastCheckedAt: now(),
        lastCheck: check
      });
    } finally {
      send.close();
      this.checking.delete(id);
    }
    this.store.put('checks', check);
    return check;
  }
  private async tick() {
    for (const [id, live] of this.runners) {
      for (const [client, controller] of live.clients) {
        if (Date.now() - controller.seen > 45000) {
          live.clients.delete(client);
          for (const ws of live.heartbeats) if ((ws as any).deviceClient === client) ws.close(4001, 'participant-timeout');
        }
      }
      for (const [owner, participant] of live.owners) {
        if (
          ![...live.clients.values()].some(c => c.owner === owner) &&
          Date.now() - participant.seen > (participant.claimed ? 45000 : 60000)
        )
          live.owners.delete(owner);
      }
      if (!live.owners.size) {
        await this.stopDevice(id, false, 'heartbeat-timeout');
        continue;
      }
      for (const ws of live.heartbeats) if (ws.readyState === 1) ws.ping();
    }
    const settings = this.settings();
    const due = this.store
      .list('proxies')
      .filter(p => !p.lastCheckedAt || Date.now() - Date.parse(p.lastCheckedAt) > settings.checkIntervalMs);
    await Promise.all(due.slice(0, Math.max(0, settings.checkConcurrency - this.checking.size)).map(p => this.checkProxy(p.id)));
    const cutoff = Date.now() - settings.logRetentionDays * 86400000;
    for (const kind of ['traffic', 'errors']) {
      const rows = this.store.list(kind);
      for (const row of rows.slice(5000)) this.store.remove(kind, row.id);
    }
    for (const kind of ['checks', 'traffic', 'errors'])
      for (const row of this.store.list(kind)) if (Date.parse(row.createdAt) < cutoff) this.store.remove(kind, row.id);
  }
  private backupDevice(d: any) {
    const id = randomUUID(),
      directory = path.join(this.store.directory, 'backups', id);
    fs.mkdirSync(directory, { recursive: true });
    if (fs.existsSync(this.deviceDirectory(d.id)))
      fs.cpSync(this.deviceDirectory(d.id), path.join(directory, 'files'), { recursive: true });
    fs.writeFileSync(
      path.join(directory, 'state.json'),
      JSON.stringify({ device: d, storage: this.store.get('storage', d.id), cookies: this.store.get('cookies', d.id) })
    );
    this.store.put('backups', { id, deviceId: d.id, packageId: d.packageId, createdAt: now(), kind: 'device' });
    return id;
  }
  private restoreDevice(d: any, id: string) {
    const backup = this.store.get('backups', id);
    requireValue(backup && backup.deviceId === d.id, '设备备份不存在');
    const root = path.join(this.store.directory, 'backups', backup.id);
    const saved = JSON.parse(fs.readFileSync(path.join(root, 'state.json'), 'utf8'));
    requireValue(this.store.get('packages', saved.device.packageId), '备份使用的包已删除');
    this.store.put('devices', { ...saved.device, browserEpoch: randomUUID(), state: 'stopped' });
    if (saved.cookies) this.store.put('cookies', saved.cookies);
    else this.store.remove('cookies', d.id);
    if (saved.storage) this.store.put('storage', saved.storage);
    else this.store.remove('storage', d.id);
    fs.rmSync(this.deviceDirectory(d.id), { recursive: true, force: true });
    if (fs.existsSync(path.join(root, 'files'))) fs.cpSync(path.join(root, 'files'), this.deviceDirectory(d.id), { recursive: true });
  }
  private backupPlatform() {
    requireValue(!this.runners.size && !this.starting.size, '请先停止所有设备');
    requireValue(!this.pendingJobs.size && !this.checking.size, '请等待后台任务和巡检结束');
    const id = randomUUID(),
      root = path.join(this.store.directory, 'backups', id);
    fs.mkdirSync(root, { recursive: true });
    const data = Object.fromEntries(
      ['devices', 'fingerprints', 'packages', 'proxies', 'settings', 'storage', 'cookies', 'batches'].map(kind => [
        kind,
        this.store.list(kind)
      ])
    );
    fs.writeFileSync(path.join(root, 'platform.json'), JSON.stringify(data));
    for (const pkg of this.store.list('packages').filter(p => p.managed))
      fs.cpSync(pkg.projectPath, path.join(root, 'packages', pkg.id), { recursive: true });
    if (fs.existsSync(path.join(this.store.directory, 'archives')))
      fs.cpSync(path.join(this.store.directory, 'archives'), path.join(root, 'archives'), { recursive: true });
    if (fs.existsSync(path.join(this.store.directory, 'devices')))
      fs.cpSync(path.join(this.store.directory, 'devices'), path.join(root, 'devices'), { recursive: true });
    this.store.put('backups', { id, kind: 'platform', createdAt: now() });
    return { id, createdAt: now() };
  }
  private restorePlatform(id: string) {
    requireValue(!this.runners.size && !this.starting.size, '请先停止所有设备');
    const backup = this.store.get('backups', id);
    requireValue(backup?.kind === 'platform', '平台备份不存在');
    const root = path.join(this.store.directory, 'backups', id),
      data = JSON.parse(fs.readFileSync(path.join(root, 'platform.json'), 'utf8'));
    this.backupPlatform();
    for (const pkg of data.packages || [])
      if (pkg.managed) {
        requireValue(fs.existsSync(path.join(root, 'packages', pkg.id)), '备份包文件缺失');
        fs.rmSync(pkg.projectPath, { recursive: true, force: true });
        fs.cpSync(path.join(root, 'packages', pkg.id), pkg.projectPath, { recursive: true });
      }
    if (fs.existsSync(path.join(root, 'archives')))
      fs.cpSync(path.join(root, 'archives'), path.join(this.store.directory, 'archives'), { recursive: true });
    this.store.transaction(() => {
      for (const [kind, rows] of Object.entries(data)) {
        for (const row of this.store.list(kind)) this.store.remove(kind, row.id);
        for (const row of rows as any[])
          this.store.put(kind, kind === 'devices' ? { ...row, browserEpoch: randomUUID(), state: 'stopped' } : row);
      }
    });
    fs.rmSync(path.join(this.store.directory, 'devices'), { recursive: true, force: true });
    if (fs.existsSync(path.join(root, 'devices')))
      fs.cpSync(path.join(root, 'devices'), path.join(this.store.directory, 'devices'), { recursive: true });
  }
  private async importPackage(input: any, progress: (phase: string) => void = () => {}) {
    progress('receiving');
    const staging = path.join(this.store.directory, 'imports', randomUUID());
    fs.mkdirSync(staging, { recursive: true });
    const payload = path.join(staging, 'payload');
    let published: string | undefined,
      ownedArchive = false,
      archiveDirectory: string | undefined,
      committed = false;
    let project = String(input.projectPath || '');
    let original = project;
    if (project && !path.isAbsolute(project)) project = path.resolve(this.settings().importDirectory || '.', project);
    original = project;
    try {
      if (input.files) {
        fs.mkdirSync(payload, { recursive: true });
        for (const file of input.files) {
          requireValue(
            typeof file.name === 'string' &&
              !file.name.includes('\\') &&
              !file.name.split('/').includes('..') &&
              !path.isAbsolute(file.name),
            '不安全文件名'
          );
          const target = path.join(payload, file.name);
          fs.mkdirSync(path.dirname(target), { recursive: true });
          fs.writeFileSync(target, Buffer.from(file.data, 'base64'));
        }
        project = payload;
        original = payload;
      }
      if (input.manifest) {
        fs.mkdirSync(payload, { recursive: true });
        const manifest = { ...input.manifest, appid: input.appid || input.manifest.appid };
        fs.writeFileSync(path.join(payload, 'manifest.json'), JSON.stringify(manifest));
        const target = staging + '-project';
        requireValue(this.options.importerRoot, '尚未配置导入器目录');
        await run(
          process.execPath,
          [path.join(this.options.importerRoot, 'scripts/import-wxapkg.mjs'), path.join(payload, 'manifest.json'), '--out', target],
          { maxBuffer: 8 * 1024 * 1024 }
        );
        project = target;
      }
      progress('parsing');
      requireValue(project && fs.existsSync(project), '请选择已有项目目录或上传包与 manifest');
      if (
        !fs.statSync(project).isDirectory() ||
        !['app-config.json', 'app.json', 'wxa.game.json'].some(name => fs.existsSync(path.join(project, name)))
      ) {
        requireValue(this.options.importerRoot, '未配置导入器目录');
        project = await prepareImportedProject(staging, input, this.options.importerRoot, project);
      }
      progress('validating');
      let appid = String(input.appid || ''),
        config: any,
        kind = 'miniprogram';
      if (fs.existsSync(path.join(project, 'wxa.game.json'))) {
        kind = 'minigame';
        config = JSON.parse(fs.readFileSync(path.join(project, 'wxa.game.json'), 'utf8')).config;
      } else if (fs.existsSync(path.join(project, 'app-config.json')))
        config = JSON.parse(fs.readFileSync(path.join(project, 'app-config.json'), 'utf8'));
      else if (fs.existsSync(path.join(project, 'app.json'))) config = JSON.parse(fs.readFileSync(path.join(project, 'app.json'), 'utf8'));
      else if (fs.existsSync(path.join(project, 'game.js'))) {
        config = {};
        kind = 'minigame';
      } else throw new Error('缺少小程序配置或 game.js');
      if (!appid && fs.existsSync(path.join(project, 'project.config.json')))
        appid = JSON.parse(fs.readFileSync(path.join(project, 'project.config.json'), 'utf8')).appid;
      requireValue(/^wx[\da-f]{16}$/.test(appid), '请提供有效 appid');
      for (const file of ['project.config.json', 'wxa.compiled.json', 'wxa.game.json'])
        if (fs.existsSync(path.join(project, file))) {
          const meta = JSON.parse(fs.readFileSync(path.join(project, file), 'utf8'));
          requireValue(!meta.appid || meta.appid === appid, '声明的 appid 与包内容不一致');
          if (file === 'wxa.compiled.json') {
            for (const name of [...(meta.serviceFiles || []), ...(meta.frameFiles || [])])
              requireValue(fs.existsSync(path.join(project, name)), '缺少编译文件 ' + name);
            for (const declaration of Object.values(config.plugins || {}) as any[]) {
              requireValue(
                meta.plugins?.some((p: any) => p.provider === declaration.provider),
                '缺少插件 ' + declaration.provider
              );
            }
          }
          if (file === 'wxa.game.json') {
            requireValue(fs.existsSync(path.join(project, meta.entry)), '缺少小游戏入口');
            for (const sub of meta.subpackages || [])
              requireValue(sub.present && sub.entry && fs.existsSync(path.join(project, sub.entry)), '缺少小游戏分包 ' + sub.root);
          }
        }
      if (kind === 'miniprogram') {
        requireValue(Array.isArray(config.pages) && config.pages.length, '缺少页面清单');
        requireValue(fs.existsSync(path.join(project, 'app-service.js')) || fs.existsSync(path.join(project, 'app.js')), '缺少逻辑主入口');
        for (const sub of config.subPackages || config.subpackages || []) {
          if (fs.existsSync(path.join(project, 'app-service.js')))
            requireValue(fs.existsSync(path.join(project, sub.root, 'app-service.js')), '缺少分包 ' + sub.root);
        }
      }
      const integrity = packageIntegrity(path.resolve(project), kind);
      requireValue(integrity.state === 'complete', integrity.issues.join('; '));
      const digest = createHash('sha256');
      const walk = async (root: string, relative = '') => {
        for (const entry of fs.readdirSync(root, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
          requireValue(!entry.isSymbolicLink(), '导入目录不能包含符号链接');
          if (entry.name === 'node_modules' || entry.name === '.git') continue;
          const rel = path.join(relative, entry.name),
            f = path.join(root, entry.name);
          if (entry.isDirectory()) await walk(f, rel);
          else {
            digest.update(rel);
            for await (const chunk of fs.createReadStream(f)) digest.update(chunk);
          }
        }
      };
      await walk(project);
      const sha = digest.digest('hex');
      const matches = this.store.list('packages').filter(p => p.appid === appid && p.hash === sha);
      const duplicate = matches.find(p => String(p.version) === String(input.version || 'unknown'));
      const shared = matches.find(p => p.managed);
      if (duplicate) return { duplicate: true, packageId: duplicate.id };
      const id = randomUUID(),
        destination = shared?.projectPath || path.join(this.store.directory, 'packages', id);
      if (!shared) {
        fs.mkdirSync(path.dirname(destination), { recursive: true });
        published = destination;
        fs.cpSync(project, destination, {
          recursive: true,
          errorOnExist: true,
          force: false,
          filter: src => !['node_modules', '.git'].includes(path.basename(src))
        });
        if (original && fs.existsSync(original) && (input.files || fs.statSync(original).isFile())) {
          archiveDirectory = path.join(this.store.directory, 'archives', id);
          ownedArchive = true;
          fs.mkdirSync(archiveDirectory, { recursive: true });
          if (fs.statSync(original).isDirectory()) fs.cpSync(original, archiveDirectory, { recursive: true });
          else fs.copyFileSync(original, path.join(archiveDirectory, path.basename(original)));
        }
      } else archiveDirectory = shared.archiveDirectory;
      const versionConflict = this.store
        .list('packages')
        .some(p => p.appid === appid && String(p.version) === String(input.version || 'unknown') && p.hash !== sha);
      const row = this.store.put('packages', {
        id,
        versionConflict,
        integrity,
        compatibility: { runner: 'untested', picture: 'untested', business: 'untested' },
        appid,
        name: String(input.name || appid),
        version: String(input.version || 'unknown'),
        kind,
        state: 'ready',
        pages: config.pages?.length || 0,
        projectPath: destination,
        archiveDirectory,
        hash: sha,
        managed: true,
        importedAt: now(),
        validation: null
      });
      committed = true;
      return this.publicRecord('packages', row);
    } finally {
      if (!committed) {
        if (published) fs.rmSync(published, { recursive: true, force: true });
        if (ownedArchive && archiveDirectory) fs.rmSync(archiveDirectory, { recursive: true, force: true });
      }
      fs.rmSync(staging, { recursive: true, force: true });
      fs.rmSync(staging + '-project', { recursive: true, force: true });
    }
  }
  close(): Promise<void> {
    if (this.closing) return this.closing;
    this.closing = (async () => {
      if (this.timer) clearInterval(this.timer);
      if (this.server) {
        const closed = new Promise<void>(resolve => this.server!.close(() => resolve()));
        this.server.closeAllConnections();
        // HTTP closeAllConnections excludes upgraded inspector/hot-reload sockets.
        // Close them before awaiting close(), otherwise shutdown never reaches runners.
        for (const socket of this.connections) socket.destroy();
        await closed;
      }
      while (this.starting.size) await new Promise(r => setTimeout(r, 20));
      for (const id of [...this.runners.keys()]) await this.stopDevice(id);
      await Promise.all(this.stopping.values());
      this.heartbeatSockets.close();
      await this.patrol;
      await Promise.allSettled([...this.pendingJobs]);
      this.store.close();
      fs.rmSync(this.lockFile, { force: true });
    })();
    return this.closing;
  }
}
