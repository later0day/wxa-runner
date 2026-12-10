import type { FrameKind, HostApi } from './types';

const ADAPTED = Symbol.for('wxa-runner.deviceApiAdapters');
/** SDK-owned wrappers that otherwise use desktop-only data or omit a native API. */
export function installDeviceApiAdapters(wx: Record<string, any>, host: HostApi, win: Window, kind: FrameKind) {
  for (const name of ['getDeviceBenchmarkInfo', 'getRiskControlFingerprint', ...(host.device.fingerprint ? ['getNetworkType'] : [])]) {
    if (wx[name]?.[ADAPTED]) continue;
    const fn = (options: any = {}) => {
      const promise = new Promise((resolve, reject) => {
        host.invoke(kind, win, name, {}, result => {
          const value = result as Record<string, any>;
          try {
            if (value.errMsg?.includes(':fail')) {
              reject(value);
              options.fail?.(value);
            } else {
              resolve(value);
              options.success?.(value);
            }
          } finally {
            options.complete?.(value);
          }
        });
      });
      // Callback-only callers must not produce unhandled rejection warnings.
      promise.catch(() => undefined);
      return promise;
    };
    (fn as any)[ADAPTED] = true;
    Object.defineProperty(wx, name, { value: fn, writable: true, configurable: true, enumerable: true });
  }
  // The devtools SDK rewrites platform/debug and drops captured fields in legacy
  // aggregates. Keep SDK validation, then use the same normalized native source
  // as the dedicated device/app/settings APIs (never an unvalidated CSV blob).
  const nativeSystem = (type?: string) => {
    let fields: Record<string, any> = {};
    host.invoke(kind, win, 'getSystemInfo', type ? { type } : {}, result => {
      if (result && typeof result === 'object' && !String(result.errMsg || '').includes(':fail')) {
        const { errMsg: _message, ...data } = result;
        fields = data;
      }
    });
    return fields;
  };
  for (const [name, type] of [
    ['getSystemInfoSync', undefined],
    ['getDeviceInfo', 'deviceInfo'],
    ['getAppBaseInfo', 'appBaseInfo'],
    ['getSystemSetting', 'systemSetting']
  ] as const) {
    if (!host.device.fingerprint || typeof wx[name] !== 'function' || wx[name][ADAPTED]) continue;
    const original = wx[name];
    const fn = function (this: unknown, ...args: unknown[]) {
      return { ...original.apply(this, args), ...nativeSystem(type) };
    };
    (fn as any)[ADAPTED] = true;
    Object.defineProperty(wx, name, { value: fn, configurable: true, writable: true, enumerable: true });
  }
  for (const name of ['getSystemInfo', 'getSystemInfoAsync']) {
    if (!host.device.fingerprint || typeof wx[name] !== 'function' || wx[name][ADAPTED]) continue;
    const original = wx[name];
    const fn = function (this: unknown, options: any = {}) {
      const promise = new Promise((resolve, reject) => {
        original.call(this, {
          ...options,
          success: (result: any) => {
            const value = { ...result, ...nativeSystem() };
            resolve(value);
            try {
              options.success?.(value);
            } finally {
              options.complete?.(value);
            }
          },
          fail: (result: any) => {
            reject(result);
            try {
              options.fail?.(result);
            } finally {
              options.complete?.(result);
            }
          },
          complete: undefined
        });
      });
      promise.catch(() => undefined);
      return promise;
    };
    (fn as any)[ADAPTED] = true;
    Object.defineProperty(wx, name, { value: fn, configurable: true, writable: true, enumerable: true });
  }
}
