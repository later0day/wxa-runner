import { installDeviceBrowserState } from './deviceBrowserState';
import { appBasePath } from './appUrl';
import type { KeyValueStore } from './host/api/storage';

export async function prepareDeviceSession(info: any): Promise<KeyValueStore | undefined> {
  if (!info.deviceSession) return;
  const base = appBasePath(),
    client = crypto.randomUUID();
  const claim = await fetch(base + '/__platform__/claim', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ client })
  });
  if (!claim.ok) throw new Error((await claim.json()).error || '设备已被占用');
  if (!navigator.serviceWorker) throw new Error('设备网络接管需要 localhost 或 HTTPS 安全上下文');
  for (const old of await navigator.serviceWorker.getRegistrations())
    if (old.scope.startsWith(location.origin + '/__devices__/' + info.deviceSession.id + '/') && old.scope !== location.origin + base + '/')
      await old.unregister();
  const registration = await navigator.serviceWorker.register(base + '/__platform__/sw.js', { scope: base + '/' });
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
  const values: Record<string, string> = await response.json();
  let pending: Promise<void> | undefined,
    sequence = 0,
    dirty = false,
    frozen = false;
  // At most one request in flight and one latest snapshot. A busy SDK must not
  // build an unbounded queue of obsolete full snapshots on a slow connection.
  const save = () => {
    dirty = true;
    if (!pending) {
      pending = Promise.resolve()
        .then(async () => {
          while (dirty) {
            dirty = false;
            const snapshot = JSON.stringify({ __wxaSnapshot: true, sequence: ++sequence, values });
            try {
              const r = await fetch(base + '/__platform__/storage', {
                method: 'POST',
                headers: { 'content-type': 'application/json' },
                body: snapshot
              });
              if (!r.ok) throw new Error('设备存储保存失败');
            } catch (error) {
              dirty = true;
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
      if (frozen) return;
      values[key] = value;
      save();
    },
    removeItem(key) {
      if (frozen) return;
      delete values[key];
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
    try {
      await save();
      await registration.unregister();
    } catch (error) {
      frozen = false;
      throw error;
    }
  };
  const report = (message: string) => {
    void fetch(base + '/__platform__/report', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ message })
    }).catch(() => {});
  };
  window.addEventListener('error', e => report(e.message));
  window.addEventListener('unhandledrejection', e => report(String(e.reason?.message || e.reason)));
  const heartbeat = setInterval(() => {
    fetch(base + '/__platform__/heartbeat', { method: 'POST', headers: { 'x-wxa-controller': client } })
      .then(r => {
        if (!r.ok) {
          clearInterval(heartbeat);
          void registration.unregister();
          document.body.textContent = '设备预览已结束或被接管';
          for (const frame of Array.from(document.querySelectorAll('iframe'))) frame.remove();
        }
      })
      .catch(() => {});
  }, 5000);
  window.addEventListener(
    'pagehide',
    () => {
      clearInterval(heartbeat);
      navigator.sendBeacon(base + '/__platform__/storage', JSON.stringify({ __wxaSnapshot: true, sequence: ++sequence, values }));
      navigator.sendBeacon(base + '/__platform__/detach', JSON.stringify({ client }));
    },
    { once: true }
  );
  return storage;
}
