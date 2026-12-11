/** Observe every installed package on isolated devices; do not rewrite outgoing business diagnostics. */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createHash, randomBytes } from 'node:crypto';
import { gunzipSync, inflateSync, brotliDecompressSync } from 'node:zlib';
import { chromium } from 'playwright';
import { PlatformServer } from '../packages/core/dist/index.mjs';
import { withPlatformOperator } from './lib/platform-operator.mjs';

const directory = path.resolve(process.env.WXA_CATALOG_PRIVACY_OUTPUT || 'logs/catalog-diagnostic-privacy-2026-12-11');
const observe = Number(process.env.WXA_CATALOG_PRIVACY_MS || 10000);
if (!Number.isSafeInteger(observe) || observe < 1000 || observe > 60000) throw Error('Observation must be 1000–60000 ms');
fs.mkdirSync(directory, { recursive: true, mode: 0o700 });
const results = [];
const filter = process.env.WXA_CATALOG_PRIVACY_FILTER && new RegExp(process.env.WXA_CATALOG_PRIVACY_FILTER);
const sanitized = text =>
  String(text)
    .replace(/\/__devices__\/[^/\s]+\/session\/[^/\s]+/g, '/__devices__/<device>/session/<lease>')
    .replace(/([?&](?:token|ticket|lease|code|session_key)=)[^&\s)"']+/gi, '$1<redacted>')
    .slice(0, 400);

await withPlatformOperator(async ({ store }) => {
  const packages = store.list('packages').filter(p => !filter || filter.test(p.appid));
  const existing = store.list('devices'),
    reference = existing.find(d => d.appid === 'wx91d27dbf599dff74');
  if (!reference?.proxyId) throw Error('Expected existing reference device and proxy');
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'wxa-catalog-privacy-'));
  const config = JSON.parse(fs.readFileSync('config/catalog-preview.json', 'utf8'));
  const server = new PlatformServer({
    ...config,
    catalog: { format: 1, apps: packages },
    dataDirectory: root,
    port: 0,
    host: '127.0.0.1',
    baseLibVersion: '3.18.2',
    logger: { log() {}, warn() {}, error() {} }
  });
  let browser;
  try {
    for (const proxy of store.list('proxies'))
      server.store.put('proxies', {
        ...proxy,
        secret: server.store.encrypt(store.decrypt(proxy.secret)),
        lastCheckedAt: new Date().toISOString()
      });
    const token = randomBytes(32).toString('hex');
    server.store.put('sessions', { id: createHash('sha256').update(token).digest('hex'), expires: Date.now() + 7200000 });
    const base = await server.start();
    for (const pkg of packages) {
      const source = existing.find(d => d.appid === pkg.appid) || reference;
      const proxy = store.get('proxies', source.appid === pkg.appid ? source.proxyId : reference.proxyId);
      server.store.put('fingerprints', source.fingerprint);
      const imported = server.store.list('packages').find(p => p.appid === pkg.appid && String(p.version) === String(pkg.version));
      const row = {
        appid: pkg.appid,
        name: pkg.name,
        version: pkg.version,
        kind: pkg.kind,
        checkedAt: new Date().toISOString(),
        sharedProxy: proxy.id === reference.proxyId,
        existingIdentity: source.appid === pkg.appid,
        scriptResponses: 0,
        scriptsWithoutVirtualSource: [],
        errors: [],
        payloadsChecked: 0,
        payloadFindings: [],
        stackFindings: [],
        crashes: 0,
        observedStacks: 0,
        socketFrames: 0,
        requestChannels: {}
      };
      let device, context;
      const pending = new Set();
      const scan = (text, category, target) => {
        const seen = new Set();
        const inspect = (value, depth = 0) => {
          if (typeof value !== 'string' || !value || depth > 3 || value.length > 2500000 || seen.has(value)) return;
          seen.add(value);
          const expression =
            /https?:\/\/(?:localhost|127\.0\.0\.1|\[::1\])[^\s"'<>\\]*|\/__devices__\/[^\s"'<>\\]+|\/__wxa__\/[^\s"'<>\\]+|(?:file:\/\/|\/root\/|\/tmp\/)[^\s"'<>\\]+/g;
          const matches = [...value.matchAll(expression)].slice(0, 5);
          if (matches.length && (category !== 'stack' || /(?:at\s|@|Error|\.js:\d+)/.test(value))) {
            const finding = {
              target: sanitized(target),
              matches: matches.map(m => sanitized(m[0])),
              stackLike: /(?:\bat\s|Error[^\n]*\n|\.js:\d+:\d+)/.test(value)
            };
            const list = category === 'stack' ? row.stackFindings : row.payloadFindings;
            if (list.length < 100) list.push(finding);
          }
          try {
            const decoded = decodeURIComponent(value.replace(/\+/g, '%20'));
            if (decoded !== value) inspect(decoded, depth + 1);
          } catch {}
          try {
            const parsed = JSON.parse(value);
            const walk = (v, n) => {
              if (n > 4) return;
              if (typeof v === 'string') inspect(v, depth + 1);
              else if (v && typeof v === 'object') Object.values(v).forEach(x => walk(x, n + 1));
            };
            walk(parsed, 0);
          } catch {}
        };
        inspect(text);
      };
      try {
        if (imported?.state !== 'ready') throw Error('Package unavailable: ' + (imported?.error || pkg.state));
        device = server.createDevice({
          name: 'Diagnostic audit ' + pkg.appid,
          packageId: imported.id,
          fingerprintId: source.fingerprint.id,
          proxyId: proxy.id,
          direct: false,
          wxid: source.appid === pkg.appid ? source.wxid : '',
          networkTransport: source.appid === pkg.appid ? source.networkTransport : 'http-only'
        });
        // Use existing saved state only for the same app; never copy another app's identity or files.
        if (source.appid === pkg.appid) {
          server.store.put('devices', { ...device, environment: source.environment });
          for (const kind of ['storage', 'cookies']) {
            const saved = store.get(kind, source.id);
            if (saved) server.store.put(kind, { ...saved, id: device.id });
          }
          const files = path.join(store.directory, 'devices', source.id);
          if (fs.existsSync(files)) fs.cpSync(files, path.join(root, 'devices', device.id), { recursive: true });
        }
        // Close Chromium between packages to bound memory retained by SDKs and games.
        browser = await chromium.launch({
          executablePath: process.env.WXA_CHROME || '/root/.cache/ms-playwright/chromium-1248/chrome-linux64/chrome',
          args: ['--no-sandbox']
        });
        context = await browser.newContext();
        await context.addCookies([{ name: 'wxa_admin', value: token, url: base, httpOnly: true, sameSite: 'Strict' }]);
        const page = await context.newPage();
        const debuggerSession = await context.newCDPSession(page);
        row.executedScriptCount = 0;
        row.executedPlatformSources = [];
        await debuggerSession.send('Debugger.enable');
        debuggerSession.on('Debugger.scriptParsed', event => {
          if (!event.url) return;
          row.executedScriptCount++;
          if (event.url.startsWith(base + '/') && row.executedPlatformSources.length < 100)
            row.executedPlatformSources.push(sanitized(event.url));
        });

        page.on('crash', () => row.crashes++);
        page.on('pageerror', error => {
          row.observedStacks++;
          scan(error.stack || error.message, 'stack', 'pageerror');
          if (row.errors.length < 20) row.errors.push(sanitized(error.message));
        });
        context.on('request', request => {
          const url = new URL(request.url());
          let target, channel;
          if (url.origin === new URL(base).origin && url.pathname.includes('/__wxa__/proxy/')) {
            if (request.serviceWorker()) return; // the original page request already records this body
            target = request.url().split('/__wxa__/proxy/')[1];
            channel = 'wx-proxy';
          } else if (url.origin === new URL(base).origin && url.pathname.includes('/__platform__/resource')) {
            target = url.searchParams.get('url') || '';
            channel = 'sw-resource';
          } else if (url.origin !== new URL(base).origin && /^https?:$/.test(url.protocol)) {
            target = url.href;
            channel = 'external-original';
          } else return;
          row.payloadsChecked++;
          row.requestChannels[channel] = (row.requestChannels[channel] || 0) + 1;
          scan(target, 'payload', 'target query');
          const body = request.postDataBuffer();
          if (!body || body.length > 2500000) return;
          scan(body.toString('utf8'), 'payload', target?.split('?')[0]);
          for (const decompress of [gunzipSync, inflateSync, brotliDecompressSync]) {
            try {
              scan(decompress(body, { maxOutputLength: 2500000 }).toString('utf8'), 'payload', target?.split('?')[0]);
              break;
            } catch {}
          }
        });
        page.on('websocket', socket => {
          if (!socket.url().includes('/__platform__/socket/')) return;
          socket.on('framesent', ({ payload }) => {
            row.socketFrames++;
            if (Buffer.byteLength(payload) <= 2500000) scan(payload.toString('utf8'), 'payload', 'business WebSocket frame');
          });
        });
        page.on('response', response => {
          const url = response.url();
          if (!response.ok() || !/\/(?:__wxa__|__baselib__|__plugin__)\//.test(url) || !/\.js(?:\?|$)/.test(url)) return;
          const task = (async () => {
            const code = await response.text();
            row.scriptResponses++;
            const last = /\/\/[#@] sourceURL=([^\s]+)\s*$/.exec(code);
            if (!last || !/^app(?:-runtime|-plugin)?:\/\//.test(last[1]))
              row.scriptsWithoutVirtualSource.push(sanitized(new URL(url).pathname));
          })()
            .catch(() => {})
            .finally(() => pending.delete(task));
          pending.add(task);
        });
        const preview = await server.startDevice(device.id, 'catalog-diagnostic-audit');
        if (process.env.WXA_CATALOG_PRIVACY_DEBUG === '1') {
          const shell = await fetch(base + preview.url, { headers: { cookie: 'wxa_admin=' + token } });
          row.shellDebug = (await shell.text()).slice(0, 800);
          row.scriptFailures = [];
          row.navigations = [];
          row.navigationInitiators = [];
          await debuggerSession.send('Network.enable');
          debuggerSession.on('Network.requestWillBeSent', event => {
            if (event.type === 'Document') row.navigationInitiators.push(event.initiator);
          });
          page.on('framenavigated', frame => {
            if (frame === page.mainFrame()) row.navigations.push(sanitized(frame.url()));
          });
          page.on('requestfailed', req => row.scriptFailures.push({ url: sanitized(req.url()), error: req.failure()?.errorText }));
        }
        const navigation = await page.goto(base + preview.url, { waitUntil: 'domcontentloaded', timeout: 45000 });
        row.navigationStatus = navigation?.status();
        await page.waitForFunction(() => !!window.__wxa_test_api__ || !!window.__wxa_game__, undefined, { timeout: 20000 }).catch(() => {});
        await page.waitForTimeout(observe);
        const runtime = await page
          .evaluate(() => {
            const host = window.__wxaHost,
              win = host?.serviceWindow?.();
            const game = window.__wxa_game__;
            const errors = [
              ...(window.__wxa_test_api__?.errors() || []),
              ...(game?.errorDetails || game?.errors || []).map(message => ({ message }))
            ];
            return {
              errors: errors.slice(0, 100).map(e =>
                JSON.stringify(e, (_key, value) => {
                  return value && typeof value.stack === 'string' ? { message: value.message, stack: value.stack } : value;
                })
              ),
              documentTitle: document.title,
              visibleText: document.body?.innerText?.slice(0, 300),
              frameCount: document.querySelectorAll('iframe').length,
              currentPage: window.__wxa_test_api__?.currentPage()?.path,
              loadedPackages: [...(win?.__wxaCompiledLoaded || [])],
              game: game
                ? {
                    phase: game.phase,
                    entryExecuted: game.entryExecuted,
                    draws: game.draws,
                    loaded: game.loaded,
                    missingApis: game.missingApis
                  }
                : null
            };
          })
          .catch(error => ({ observationError: error.message }));
        for (const text of runtime.errors || []) {
          if (/\bat\s|Error/.test(text || '')) row.observedStacks++;
          scan(text, 'stack', 'runtime error');
        }
        row.finalPath = sanitized(new URL(page.url()).pathname);
        row.runtime = runtime;
        row.startupObservation = runtime.game
          ? runtime.game.phase === 'failed'
            ? 'game-failed'
            : runtime.game.entryExecuted
              ? 'game-entry-executed'
              : 'game-loading'
          : runtime.currentPage
            ? 'page-created'
            : 'runtime-not-ready';
        row.status = row.crashes
          ? 'crashed'
          : row.stackFindings.length || row.payloadFindings.length
            ? 'leak-observed'
            : row.executedPlatformSources.length
              ? 'source-risk-observed'
              : runtime.observationError || row.startupObservation === 'runtime-not-ready'
                ? 'incomplete'
                : 'no-leak-observed';
      } catch (error) {
        row.status = 'incomplete';
        row.failure = sanitized(error.message);
      } finally {
        await context?.close().catch(() => {});
        await browser?.close().catch(() => {});
        browser = undefined;
        if (device) await server.stopDevice(device.id).catch(() => {});
        await Promise.allSettled([...pending]);
        results.push(row);
        fs.writeFileSync(path.join(directory, pkg.appid + '.json'), JSON.stringify(row, null, 2) + '\n', { mode: 0o600 });
        fs.writeFileSync(
          path.join(directory, 'summary.json'),
          JSON.stringify(
            { checkedAt: new Date().toISOString(), observationMs: observe, expected: packages.length, completed: results.length, results },
            null,
            2
          ) + '\n',
          { mode: 0o600 }
        );
        console.log(
          JSON.stringify({
            appid: row.appid,
            name: row.name,
            status: row.status,
            scripts: row.scriptResponses,
            unlabeled: row.scriptsWithoutVirtualSource.length,
            payloads: row.payloadsChecked,
            payloadFindings: row.payloadFindings.length,
            stackFindings: row.stackFindings.length,
            crashes: row.crashes
          })
        );
      }
    }
  } finally {
    await browser?.close();
    await server.close();
    fs.rmSync(root, { recursive: true, force: true });
  }
});
