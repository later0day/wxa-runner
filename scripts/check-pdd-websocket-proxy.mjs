/** Authorized PDD device transport activation and original-business WebSocket evidence.
 * Does not supply identity, rewrite Titan packets, replace proxies or fake handshakes.
 */
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { withPlatformOperator } from './lib/platform-operator.mjs';
const observationSeconds = Number(process.env.WXA_WS_AUDIT_SECONDS || 60);
if (!Number.isFinite(observationSeconds) || observationSeconds < 10 || observationSeconds > 300)
  throw Error('Observation must be 10–300 seconds');
const id = '784ed26c-e1f6-4105-abb3-ef4c5fe54690';
const output = path.resolve(process.env.WXA_WS_AUDIT_OUTPUT || 'logs/pdd-websocket-proxy-2026-12-11');
fs.mkdirSync(output, { recursive: true, mode: 0o700 });
const audit = {
  startedAt: new Date().toISOString(),
  deviceId: id,
  samples: [],
  browserSockets: [],
  httpStatuses: {},
  identitySupplied: false
};
const safeURL = value => {
  try {
    const u = new URL(value);
    return u.origin + u.pathname;
  } catch {
    return 'invalid';
  }
};
const summarize = r => ({
  id: r.id,
  createdAt: r.createdAt,
  url: safeURL(r.url),
  proxyId: r.proxyId,
  state: r.state,
  status: r.status,
  error: r.error,
  sentBytes: r.sentBytes,
  receivedBytes: r.receivedBytes,
  sentMessages: r.sentMessages,
  receivedMessages: r.receivedMessages,
  latencyMs: r.latencyMs,
  durationMs: r.durationMs,
  closeCode: r.closeCode
});
const save = () => fs.writeFileSync(path.join(output, 'evidence.json'), JSON.stringify(audit, null, 2) + '\n');
await withPlatformOperator(async ({ api, token, base }) => {
  const before = await api('devices');
  const d = before.find(d => d.id === id);
  if (d?.appid !== 'wx32540bd863b27570' || !d.proxyId) throw Error('Expected existing proxied PDD device');
  if (d.state !== 'stopped') throw Error('Stop the PDD preview before changing transport');
  if (!fs.existsSync(path.join(output, 'private-before.json')))
    fs.writeFileSync(path.join(output, 'private-before.json'), JSON.stringify(d, null, 2), { mode: 0o600 });
  if (d.networkTransport !== 'http-ws-proxy') {
    if (!process.argv.includes('--enable')) throw Error('Run with --enable for authorized transport activation');
    await api('devices/' + id, 'PUT', { networkTransport: 'http-ws-proxy' });
  }
  audit.proxyId = d.proxyId;
  audit.transport = 'http-ws-proxy';
  const oldIds = new Set((await api('devices/' + id + '/traffic')).map(r => r.id));
  const browser = await chromium.launch({
    executablePath: process.env.WXA_CHROME || '/root/.cache/ms-playwright/chromium-1248/chrome-linux64/chrome',
    args: ['--no-sandbox']
  });
  let started;
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1080 } });
    await context.addCookies([{ name: 'wxa_admin', value: token, url: base, httpOnly: true, sameSite: 'Strict' }]);
    const page = await context.newPage();
    audit.pageCrashes = 0;
    page.on('crash', () => audit.pageCrashes++);
    page.on('websocket', socket => {
      if (!socket.url().includes('/__platform__/socket/')) return;
      const r = { localRelay: true, sentFrames: 0, receivedFrames: 0, sentBytes: 0, receivedBytes: 0, closed: false };
      audit.browserSockets.push(r);
      socket.on('framesent', e => {
        r.sentFrames++;
        r.sentBytes += Buffer.byteLength(e.payload);
      });
      socket.on('framereceived', e => {
        r.receivedFrames++;
        r.receivedBytes += Buffer.byteLength(e.payload);
      });
      socket.on('close', () => (r.closed = true));
      socket.on('socketerror', () => (r.failed = true));
    });
    page.on('response', r => {
      if (r.url().includes('/__wxa__/proxy/')) audit.httpStatuses[r.status()] = (audit.httpStatuses[r.status()] || 0) + 1;
    });
    const mark = Date.now();
    started = await api('devices/' + id + '/start', 'POST', { owner: 'pdd-ws-audit-' + Date.now() });
    audit.runnerStartMs = Date.now() - mark;
    await page.goto(base + started.url, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForFunction(() => !!window.__wxa_test_api__, undefined, { timeout: 60000 });
    audit.hostReadyMs = Date.now() - mark;
    // Poll actual persistent server records; no manual Titan connect or fabricated packets.
    for (let i = 0; i < Math.ceil(observationSeconds / 5); i++) {
      await new Promise(r => setTimeout(r, 5000));
      const all = await api('devices/' + id + '/traffic');
      const rows = all.filter(r => !oldIds.has(r.id) && r.method === 'WEBSOCKET');
      audit.samples.push({ elapsedMs: Date.now() - mark, connections: rows.map(summarize) });
      save();
      if (i % 3 === 2)
        console.log(
          JSON.stringify({
            elapsedMs: Date.now() - mark,
            sockets: rows.map(r => ({
              url: safeURL(r.url),
              state: r.state,
              status: r.status,
              error: r.error,
              sent: r.sentMessages,
              received: r.receivedMessages
            }))
          })
        );
    }
    await page.locator('.wxa-traffic-toggle').click({ timeout: 10000 });
    await page.locator('.wxa-traffic input').fill('titan');
    await page.screenshot({ path: path.join(output, 'pdd-titan-traffic.png') });
    audit.panelText = (await page.locator('.wxa-traffic').innerText()).slice(0, 6000).replace(/\?[^\s]+/g, '?[redacted]');
    audit.visibleFrames = await page
      .frames()
      .filter(f => /webview/.test(f.url()))
      .reduce(async (acc, f) => {
        const rows = await acc;
        return [
          ...rows,
          {
            url: safeURL(f.url()),
            text: (
              await f
                .locator('body')
                .innerText()
                .catch(() => '')
            ).slice(0, 1200)
          }
        ];
      }, Promise.resolve([]));
    audit.stopInitiatedAt = new Date().toISOString();
    await api('devices/' + id + '/stop', 'POST', {});
    started = undefined;
    audit.connections = (await api('devices/' + id + '/traffic')).filter(r => !oldIds.has(r.id) && r.method === 'WEBSOCKET').map(summarize);
    audit.allServerConnectionsClosed = audit.connections.every(r => !['open', 'connecting'].includes(r.state));
    if (!audit.allServerConnectionsClosed) throw Error('Device stop did not close all business sockets');
    audit.onlyBoundProxy = audit.connections.every(r => r.proxyId === d.proxyId);
    audit.actualHandshakes = audit.connections.filter(r => r.status === 101).length;
    audit.actualBidirectional = audit.connections.filter(r => r.sentMessages > 0 && r.receivedMessages > 0).length;
    audit.transportPassed =
      audit.actualHandshakes > 0 &&
      audit.actualBidirectional > 0 &&
      audit.onlyBoundProxy &&
      audit.allServerConnectionsClosed &&
      audit.pageCrashes === 0;
    audit.businessAuthenticationVerified = false;
    audit.otherDevicePoliciesUnchanged = (await api('devices'))
      .filter(x => x.id !== id)
      .every(x => (x.networkTransport || 'http-only') === (before.find(b => b.id === x.id)?.networkTransport || 'http-only'));
    audit.finalDevice = (await api('devices'))
      .filter(x => x.id === id)
      .map(x => ({ id: x.id, state: x.state, networkTransport: x.networkTransport, proxyId: x.proxyId }))[0];
    audit.completedAt = new Date().toISOString();
    save();
    if (!audit.transportPassed) throw Error('Original business WS transport verification failed; inspect evidence.json');
    console.log(
      JSON.stringify({
        report: path.join(output, 'evidence.json'),
        handshakes: audit.actualHandshakes,
        bidirectional: audit.actualBidirectional,
        otherPoliciesUnchanged: audit.otherDevicePoliciesUnchanged,
        pageCrashes: audit.pageCrashes
      })
    );
  } finally {
    if (started) await api('devices/' + id + '/stop', 'POST', {}).catch(() => {});
    await browser.close();
    save();
  }
});
