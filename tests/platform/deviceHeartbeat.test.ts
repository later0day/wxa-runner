import vm from 'node:vm';
import { afterEach, expect, it, vi } from 'vitest';
import { startDeviceControl } from '../../packages/core/src/runtime/deviceHeartbeat';

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it('keeps the worker lease on a temporary gateway error and ends it only on explicit revocation', async () => {
  let source: Blob;
  let channel: any;
  vi.spyOn(URL, 'createObjectURL').mockImplementation(blob => {
    source = blob;
    return 'blob:control';
  });
  vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
  vi.stubGlobal('location', { href: 'http://localhost/device/' });
  vi.stubGlobal(
    'Worker',
    class {
      constructor() {
        return (channel = {
          onmessage: undefined as any,
          initial: undefined as any,
          postMessage(value: any) {
            this.initial = value;
          },
          terminate() {}
        });
      }
    }
  );
  const ended = vi.fn();
  const control = startDeviceControl('/device', 'controller', ended);
  let beat: () => Promise<void>;
  const worker = { onmessage: undefined as any, postMessage: (value: any) => channel.onmessage({ data: value }), close: vi.fn() };
  const fetch = vi.fn().mockResolvedValue({ status: 503 });
  vm.runInNewContext(await source!.text(), {
    self: worker,
    URL,
    AbortSignal,
    fetch,
    WebSocket: class {
      static OPEN = 1;
      readyState = 0;
    },
    setInterval: (callback: () => Promise<void>) => {
      beat = callback;
      return 1;
    },
    setTimeout
  });
  worker.onmessage({ data: channel.initial });
  await new Promise(resolve => setImmediate(resolve));
  expect(fetch).toHaveBeenCalledOnce();
  expect(ended).not.toHaveBeenCalled();
  fetch.mockResolvedValue({ status: 409 });
  await beat!();
  await new Promise(resolve => setImmediate(resolve));
  expect(ended).toHaveBeenCalledOnce();
  expect(worker.close).toHaveBeenCalledOnce();
  control.stop();
});

it('keeps the HTTP fallback lease through a gateway failure', async () => {
  vi.useFakeTimers();
  vi.stubGlobal(
    'Worker',
    class {
      constructor() {
        throw new Error('Worker unavailable');
      }
    }
  );
  const fetch = vi.fn().mockResolvedValue({ status: 502 });
  vi.stubGlobal('fetch', fetch);
  const ended = vi.fn();
  const control = startDeviceControl('/device', 'controller', ended);
  await vi.advanceTimersByTimeAsync(5000);
  expect(fetch).toHaveBeenCalledOnce();
  expect(ended).not.toHaveBeenCalled();
  fetch.mockResolvedValue({ status: 410 });
  await vi.advanceTimersByTimeAsync(5000);
  expect(ended).toHaveBeenCalledOnce();
  control.stop();
});

it('synchronizes shared storage through HTTP when the worker is unavailable', async () => {
  vi.useFakeTimers();
  vi.stubGlobal(
    'Worker',
    class {
      constructor() {
        throw new Error('Worker unavailable');
      }
    }
  );
  const updated = vi.fn();
  const fetch = vi
    .fn()
    .mockImplementation((url: string, options: any) =>
      Promise.resolve(
        url.endsWith('/heartbeat')
          ? { status: 200, ok: true }
          : options?.method === 'POST'
            ? { ok: true, json: async () => ({ revision: 1, values: { own: 'confirmed' } }) }
            : {
                ok: true,
                headers: new Headers({ 'x-wxa-storage-revision': '2' }),
                json: async () => ({ own: 'confirmed', peer: 'shared' })
              }
      )
    );
  vi.stubGlobal('fetch', fetch);
  const control = startDeviceControl('/device', 'controller', vi.fn(), updated);
  await control.save('{"__wxaPatch":true}');
  expect(updated).toHaveBeenLastCalledWith({ revision: 1, values: { own: 'confirmed' } });
  expect(fetch.mock.calls[0][1].headers['x-wxa-controller']).toBe('controller');
  await vi.advanceTimersByTimeAsync(5000);
  expect(updated).toHaveBeenLastCalledWith({ revision: 2, values: { own: 'confirmed', peer: 'shared' } });
  control.stop();
});

it('resends an unacknowledged storage command after reconnect without losing peer updates', async () => {
  let source: Blob, channel: any;
  vi.spyOn(URL, 'createObjectURL').mockImplementation(blob => {
    source = blob;
    return 'blob:control';
  });
  vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
  vi.stubGlobal('location', { href: 'http://localhost/device/' });
  vi.stubGlobal(
    'Worker',
    class {
      constructor() {
        return (channel = { onmessage: undefined, postMessage: vi.fn(), terminate() {} });
      }
    }
  );
  const updated = vi.fn(),
    control = startDeviceControl('/device', 'controller', vi.fn(), updated);
  const sockets: any[] = [],
    callbacks: Array<() => void> = [];
  const worker = { onmessage: undefined as any, postMessage: (value: any) => channel.onmessage({ data: value }), close() {} };
  vm.runInNewContext(await source!.text(), {
    self: worker,
    URL,
    AbortSignal,
    fetch: vi.fn().mockResolvedValue({ status: 200 }),
    WebSocket: class {
      static OPEN = 1;
      readyState = 1;
      send = vi.fn();
      constructor() {
        sockets.push(this);
      }
    },
    setInterval: () => 1,
    setTimeout: (fn: () => void) => callbacks.push(fn)
  });
  worker.onmessage({ data: channel.postMessage.mock.calls[0][0] });
  const snapshot = JSON.stringify({ __wxaPatch: true, client: 'controller', sequence: 1, changes: { a: 'A' } });
  const saved = control.save(snapshot);
  worker.onmessage({ data: channel.postMessage.mock.calls.at(-1)[0] });
  expect(sockets[0].send).toHaveBeenCalledWith(JSON.stringify({ type: 'storage', id: 1, snapshot }));
  sockets[0].onclose({ code: 1006 });
  callbacks.shift()!();
  sockets[1].onopen();
  expect(sockets[1].send).toHaveBeenCalledWith(JSON.stringify({ type: 'storage', id: 1, snapshot }));
  sockets[1].onmessage({ data: JSON.stringify({ type: 'storage-update', revision: 2, values: { a: 'A', b: 'B' } }) });
  sockets[1].onmessage({ data: JSON.stringify({ type: 'storage-ack', id: 1, ok: true }) });
  await saved;
  expect(updated).toHaveBeenCalledWith({ type: 'storage-update', revision: 2, values: { a: 'A', b: 'B' } });
  control.stop();
});
