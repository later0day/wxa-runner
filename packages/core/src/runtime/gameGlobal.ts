/** Mini-game adapters may replace DOM-like globals without owning the host DOM. */
export function createGameGlobal(host: Window) {
  const documentBindings = new Set<(document: Document) => void>();
  // Game scripts retain lexical bindings, including handlers registered before
  // the engine finishes installing its document adapter.
  (host as any).__wxaBindGameDocument = (bind: (document: Document) => void) => {
    documentBindings.add(bind);
    bind(facade.document);
  };
  const shadows: Record<PropertyKey, any> = Object.create(null);
  const protectedKeys = new Set([
    'window',
    'self',
    'globalThis',
    'top',
    'parent',
    'document',
    'location',
    'navigator',
    'localStorage',
    'sessionStorage',
    'addEventListener',
    'removeEventListener',
    'dispatchEvent'
  ]);
  const bound = new Map<Function, Function>();
  const facade: any = new Proxy(shadows, {
    get(target, key) {
      if (Object.hasOwn(target, key)) return Reflect.get(target, key);
      if (['window', 'self', 'globalThis', 'top', 'parent'].includes(String(key))) return facade;
      const value = Reflect.get(host, key, host);
      if (typeof value !== 'function' || 'prototype' in value) return value;
      if (!bound.has(value)) bound.set(value, value.bind(host));
      return bound.get(value);
    },
    set(target, key, value) {
      const descriptor = Object.getOwnPropertyDescriptor(host, key);
      if (
        Object.hasOwn(target, key) ||
        protectedKeys.has(String(key)) ||
        (descriptor && ('value' in descriptor ? !descriptor.writable : !descriptor.set))
      ) {
        const result = Reflect.set(target, key, value);
        if (result && key === 'document') for (const bind of documentBindings) bind(value);
        return result;
      }
      return Reflect.set(host, key, value, host);
    },
    has: (target, key) => Reflect.has(target, key) || Reflect.has(host, key),
    defineProperty(target, key, descriptor) {
      const result = Reflect.defineProperty(target, key, descriptor);
      if (result && key === 'document') for (const bind of documentBindings) bind(Reflect.get(target, key));
      return result;
    },
    deleteProperty(target, key) {
      const result = Reflect.deleteProperty(target, key);
      if (result && key === 'document') for (const bind of documentBindings) bind(host.document);
      return result;
    },
    ownKeys: target => [...new Set([...Reflect.ownKeys(host), ...Reflect.ownKeys(target)])],
    getOwnPropertyDescriptor(target, key) {
      const own = Reflect.getOwnPropertyDescriptor(target, key);
      if (own) return own;
      const descriptor = Reflect.getOwnPropertyDescriptor(host, key);
      return descriptor && { ...descriptor, configurable: true };
    }
  });
  return facade;
}

export function gameScriptScope(code: string) {
  // A script block keeps var declarations global for later game chunks, while
  // window assignments stay lexical and cannot navigate or replace the host.
  const strict = /^\s*(['"])use strict\1\s*;/.test(code) ? '"use strict";' : '';
  return `${strict}{let window=__wxaGameGlobal,self=window,globalThis=window,document=window.document;__wxaBindGameDocument(value=>{document=value;});${code}\n}`;
}
