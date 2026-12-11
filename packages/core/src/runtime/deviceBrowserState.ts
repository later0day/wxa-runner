import type { KeyValueStore } from './host/api/storage';
/** Isolate SDKs that use DOM storage directly, in addition to native wx/global-storage APIs. */
export function installDeviceBrowserState(win: Window, store: KeyValueStore, session: string) {
  const scoped = (prefix: string) => {
    const keys = () => Array.from({ length: store.length }, (_, i) => store.key(i)).filter((k): k is string => !!k && k.startsWith(prefix));
    const api = {
      getItem: (key: string) => store.getItem(prefix + key),
      setItem: (key: string, value: any) => store.setItem(prefix + key, String(value)),
      removeItem: (key: string) => store.removeItem(prefix + key),
      clear: () => keys().forEach(k => store.removeItem(k)),
      key: (i: number) => keys()[i]?.slice(prefix.length) ?? null,
      get length() {
        return keys().length;
      }
    };
    return new Proxy(api, {
      get: (obj, key) => (typeof key === 'string' && !(key in obj) ? obj.getItem(key) : Reflect.get(obj, key)),
      set: (obj, key, value) => {
        if (typeof key === 'string') obj.setItem(key, value);
        return true;
      },
      ownKeys: () => keys().map(k => k.slice(prefix.length)),
      getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }),
      deleteProperty: (obj, key) => {
        obj.removeItem(String(key));
        return true;
      }
    });
  };
  // Game adapters copy their wx-backed storage onto GameGlobal in strict mode.
  // Keep these slots writable; native wx storage retains the device-owned store
  // captured during startup even after an adapter replaces the DOM facade.
  Object.defineProperty(win, 'localStorage', { value: scoped('browser:local:'), writable: true, configurable: true });
  Object.defineProperty(win, 'sessionStorage', { value: scoped('browser:session:' + session + ':'), writable: true, configurable: true });
  const cookieKey = 'browser:cookies';
  const read = () => {
    try {
      return JSON.parse(store.getItem(cookieKey) || '[]').filter((c: any) => !c.expires || c.expires > Date.now());
    } catch {
      return [];
    }
  };
  Object.defineProperty(win.document, 'cookie', {
    configurable: true,
    get() {
      return read()
        .map((c: any) => c.name + '=' + c.value)
        .join('; ');
    },
    set(text: string) {
      const parts = String(text)
          .split(';')
          .map(s => s.trim()),
        first = parts.shift() || '',
        at = first.indexOf('=');
      if (at < 1) return;
      const row: any = { name: first.slice(0, at), value: first.slice(at + 1) };
      for (const part of parts) {
        const i = part.indexOf('='),
          key = (i < 0 ? part : part.slice(0, i)).toLowerCase(),
          value = part.slice(i + 1);
        if (key === 'domain' && value.replace(/^\./, '') !== win.location.hostname) return;
        if (key === 'max-age') row.expires = Date.now() + Number(value) * 1000;
        if (key === 'expires' && !row.expires) row.expires = Date.parse(value);
      }
      const rows = read().filter((c: any) => c.name !== row.name);
      if (!row.expires || row.expires > Date.now()) rows.push(row);
      store.setItem(cookieKey, JSON.stringify(rows));
    }
  });
}
