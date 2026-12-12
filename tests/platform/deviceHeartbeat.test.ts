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
