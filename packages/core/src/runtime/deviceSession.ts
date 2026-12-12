import { installDeviceBrowserState } from './deviceBrowserState';
import { appBasePath } from './appUrl';
import { startDeviceControl } from './deviceHeartbeat';
import type { KeyValueStore } from './host/api/storage';

export async function prepareDeviceSession(info: any): Promise<KeyValueStore | undefined> {
  if (!info.deviceSession) return;
  const base = appBasePath(),
    client = crypto.randomUUID(),
    owner = new URL(location.href).searchParams.get('__wxa_participant') || sessionStorage.getItem('wxa-participant:' + base) || undefined;
  if (owner) sessionStorage.setItem('wxa-participant:' + base, owner);
  const claim = await fetch(base + '/__platform__/claim', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ client, owner })
  });
  const claimed = await claim.json();
  if (!claim.ok) throw new Error(claimed.error || '无法加入设备预览');
  let ended = false;
  let applyUpdate: ((message: any) => void) | undefined, latest: any;
  // Keep the claimed lease alive during SW installation and storage restoration,
  // not only after all of the asynchronous preparation has completed.
  const control = startDeviceControl(
    base,
    client,
    reason => {
      ended = true;
      document.body.textContent = reason;
      for (const frame of Array.from(document.querySelectorAll('iframe'))) frame.remove();
    },
    message => {
      if (!latest || message.revision >= latest.revision) latest = message;
      applyUpdate?.(latest);
    }
  );
  try {
    if (!navigator.serviceWorker) throw new Error('设备网络接管需要 localhost 或 HTTPS 安全上下文');
    for (const old of await navigator.serviceWorker.getRegistrations())
      if (
        old.scope.startsWith(location.origin + '/__devices__/' + info.deviceSession.id + '/') &&
        old.scope !== location.origin + base + '/'
      )
        await old.unregister();
    await navigator.serviceWorker.register(base + '/__platform__/sw.js', { scope: base + '/' });
    await Promise.race([
      navigator.serviceWorker.ready,
      new Promise((_, reject) => setTimeout(() => reject(new Error('设备网络接管超时')), 15000))
    ]);
    if (!navigator.serviceWorker.controller)
      await new Promise<void>((resolve, reject) => {
        const timeout = setTimeout(() => reject(new Error('设备网络尚未接管，已阻止业务启动')), 15000);
        navigator.serviceWorker.addEventListener(
          'controllerchange',
          () => {
            clearTimeout(timeout);
            resolve();
          },
          { once: true }
        );
      });
    if (!navigator.serviceWorker.controller?.scriptURL.startsWith(location.origin + base + '/'))
      throw new Error('设备网络接管范围不匹配，已阻止启动');
    const response = await fetch(base + '/__platform__/storage');
    if (!response.ok) throw new Error('读取设备存储失败');
    const values: Record<string, string> = Object.assign(Object.create(null), await response.json());
    if (ended) throw new Error('预览会话已结束，请重新打开预览');
    let pending: Promise<void> | undefined,
      sequence = 0,
      frozen = false;
    let dirty = new Map<string, string | null>(),
      inFlight = new Map<string, string | null>();
    const restore = () => {
      if (!latest) return;
      for (const key of Object.keys(values)) if (!dirty.has(key) && !inFlight.has(key)) delete values[key];
      for (const [key, value] of Object.entries(latest.values)) if (!dirty.has(key) && !inFlight.has(key)) values[key] = value as string;
    };
    applyUpdate = restore;
    const revision = Number(response.headers.get('x-wxa-storage-revision') || 0);
    if (!latest || revision > latest.revision) latest = { revision, values: { ...values } };
    restore();
    // Merge only changed keys. Each participant has its own sequence; a stale
    // complete snapshot must never erase another participant's confirmed writes.
    const save = () => {
      if (!dirty.size) return pending || Promise.resolve();
      if (!pending) {
        pending = Promise.resolve()
          .then(async () => {
            while (dirty.size) {
              inFlight = dirty;
              dirty = new Map();
              const snapshot = JSON.stringify({ __wxaPatch: true, client, sequence: ++sequence, changes: Object.fromEntries(inFlight) });
              try {
                await control.save(snapshot);
                inFlight.clear();
                restore();
              } catch (error) {
                for (const [key, value] of inFlight) if (!dirty.has(key)) dirty.set(key, value);
                inFlight.clear();
                throw error;
              }
            }
          })
          .finally(() => {
            pending = undefined;
          });
        (window as any).__wxaStorageSaved = pending;
        pending.catch(error => console.error(error.message));
      }
      return pending;
    };
    const storage: KeyValueStore = {
      getItem: key => values[key] ?? null,
      setItem(key, value) {
        if (frozen || ended) return;
        values[key] = value;
        dirty.set(key, value);
        save();
      },
      removeItem(key) {
        if (frozen || ended) return;
        delete values[key];
        dirty.set(key, null);
        save();
      },
      key: index => Object.keys(values)[index] ?? null,
      get length() {
        return Object.keys(values).length;
      }
    };
    (window as any).__wxaDeviceFileSession = info.deviceSession.fileSession;
    (window as any).__wxaDeviceBrowserStore = storage;
    installDeviceBrowserState(window, storage, base);
    (window as any).__wxaDeviceStop = async () => {
      frozen = true;
      if (ended) {
        control.stop();
        return;
      }
      try {
        await save();
        // Persistence acknowledgement is the stop barrier. Unregister can wait
        // behind active SW fetch jobs; detaching the preview releases those jobs.
        control.stop();
        // The same Service Worker is shared by other previews of this device.
        // Closing this participant must not unregister their network interception.
      } catch (error) {
        frozen = false;
        throw error;
      }
    };
    const stop = (window as any).__wxaDeviceStop;
    const manager = claimed.managerOrigin || info.deviceSession.managerOrigin;
    const managerWindow = window.parent;
    window.addEventListener('message', event => {
      if (
        !event.isTrusted ||
        !manager ||
        event.origin !== manager ||
        event.source !== managerWindow ||
        event.data?.type !== 'wxa-device-control'
      )
        return;
      const port = event.ports[0];
      if (!port) return;
      void (async () => {
        try {
          if (event.data.action === 'stop') await stop();
          else if (event.data.action === 'open-path') {
            const host = (window as any).__wxaHost;
            if (!host) throw new Error('当前业务不支持页面导航或尚未就绪');
            const route = String(event.data.path || host.info?.pages?.[0] || '');
            if (route.length > 4096) throw new Error('页面路径过长');
            await host.enqueueRoute(() => host.reLaunch('/' + route.replace(/^\//, '')));
          } else throw new Error('不支持的预览命令');
          port.postMessage({ ok: true });
        } catch (error) {
          port.postMessage({ ok: false, error: String((error as Error).message) });
        } finally {
          port.close();
        }
      })();
    });
    const report = (message: string) => {
      void fetch(base + '/__platform__/report', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ message })
      }).catch(() => {});
    };
    window.addEventListener('error', e => report(e.message));
    window.addEventListener('unhandledrejection', e => report(String(e.reason?.message || e.reason?.errMsg || e.reason)));
    window.addEventListener('wxa:login-state', event => {
      const login = (event as CustomEvent).detail;
      if (login?.status === 'failed') report(JSON.stringify({ type: 'login-failed', error: String(login.message).slice(0, 1000) }));
    });
    // A browser timeout can happen before the relay receives the request, or
    // after upstream headers returned 200. Keep client failures separately so
    // the management error list does not misleadingly show only HTTP successes.
    const requests = new Map<number, { method: string; url: string }>();
    window.addEventListener('wxa:traffic', event => {
      const row = (event as CustomEvent).detail;
      if (row.state === 'pending') {
        try {
          const url = new URL(row.url);
          requests.set(row.id, { method: String(row.method).slice(0, 16), url: (url.origin + url.pathname).slice(0, 2048) });
          if (requests.size > 500) requests.delete(requests.keys().next().value!);
        } catch {
          /* Invalid business URLs are still reported by the caller. */
        }
      } else if (row.state === 'fail' || row.state === 'success') {
        const request = requests.get(row.id);
        requests.delete(row.id);
        if (request && row.state === 'fail' && !row.degraded)
          report(
            JSON.stringify({
              type: 'client-request-failed',
              ...request,
              durationMs: row.duration,
              error: String(row.error || '').slice(0, 1000)
            })
          );
      }
    });
    window.addEventListener(
      'pagehide',
      () => {
        control.stop();
        const changes = Object.fromEntries(new Map([...inFlight, ...dirty]));
        if (Object.keys(changes).length)
          navigator.sendBeacon(base + '/__platform__/storage', JSON.stringify({ __wxaPatch: true, client, sequence: ++sequence, changes }));
        navigator.sendBeacon(base + '/__platform__/detach', JSON.stringify({ client }));
      },
      { once: true }
    );
    return storage;
  } catch (error) {
    control.stop();
    throw error;
  }
}
