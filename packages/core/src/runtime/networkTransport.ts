import { DeviceWebSocket, type SocketTrace } from './deviceSocket';
/** Business transport policy; runner HMR/debug sockets live in the host realm. */
export type NetworkTransport = 'browser' | 'http-only' | 'http-ws-proxy';
export type Transport = 'TCP' | 'UDP' | 'QUIC' | 'WebSocket';
export interface TransportAttempt {
  api: string;
  transport: string;
  url?: string;
}
const MARK = Symbol.for('wxa-runner.http-only');
const NativeEventTarget = EventTarget;
const NativeEvent = Event;
const NativeCloseEvent = typeof CloseEvent === 'undefined' ? undefined : CloseEvent;

export function transportError(api: string, transport: string) {
  return {
    errMsg: `${api}:fail ${transport} disabled by HTTP-only policy; use the application's HTTP fallback`,
    errCode: -1,
    errno: -1,
    code: 'WXA_HTTP_ONLY',
    retryable: false,
    fallback: 'http'
  };
}

/** Keep failure objects callable so existing onError/close-to-HTTP fallbacks run. */
export function installTransportFallbacks(
  wx: Record<string, any>,
  options: { mode?: NetworkTransport; onFallback?: (attempt: TransportAttempt) => void; onSocketTraffic?: SocketTrace; global?: any }
) {
  if (options.mode !== 'http-only' && options.mode !== 'http-ws-proxy') return;
  const schedule = setTimeout;
  const report = (attempt: TransportAttempt) => options.onFallback?.(attempt);
  const legacy = new Map<string, Set<(value: any) => void>>();
  let lastSocket: ClosedSocket | undefined;
  class ClosedSocket {
    private listeners = new Map<string, Set<(value: any) => void>>();
    private terminal = false;
    constructor(
      private transport: Transport,
      private api: string
    ) {}
    onError(fn: (value: any) => void) {
      this.on('error', fn);
    }
    offError(fn?: (value: any) => void) {
      this.off('error', fn);
    }
    onClose(fn: (value: any) => void) {
      this.on('close', fn);
    }
    offClose(fn?: (value: any) => void) {
      this.off('close', fn);
    }
    onConnect(fn: (value: any) => void) {
      this.on('connect', fn);
    }
    offConnect(fn?: (value: any) => void) {
      this.off('connect', fn);
    }
    onOpen(fn: (value: any) => void) {
      this.on('open', fn);
    }
    offOpen(fn?: (value: any) => void) {
      this.off('open', fn);
    }
    onMessage(fn: (value: any) => void) {
      this.on('message', fn);
    }
    offMessage(fn?: (value: any) => void) {
      this.off('message', fn);
    }
    onListening(fn: (value: any) => void) {
      this.on('listening', fn);
    }
    offListening(fn?: (value: any) => void) {
      this.off('listening', fn);
    }
    onBindWifi(fn: (value: any) => void) {
      this.on('bindWifi', fn);
    }
    offBindWifi(fn?: (value: any) => void) {
      this.off('bindWifi', fn);
    }
    private on(event: string, fn: (value: any) => void) {
      if (typeof fn === 'function') {
        if (!this.listeners.has(event)) this.listeners.set(event, new Set());
        this.listeners.get(event)!.add(fn);
      }
    }
    private off(event: string, fn?: (value: any) => void) {
      if (fn) this.listeners.get(event)?.delete(fn);
      else this.listeners.delete(event);
    }
    private emit(event: string, value: any) {
      for (const fn of [...(this.listeners.get(event) || [])]) fn(value);
      if (this.transport === 'WebSocket') for (const fn of [...(legacy.get(event) || [])]) fn(value);
    }
    connect(args: any = {}) {
      this.reject(args);
    }
    bind(_port?: number) {
      this.reject({});
      return -1;
    }
    listen(args: any = {}) {
      this.reject(args);
    }
    bindWifi(args: any = {}) {
      this.reject(args);
    }
    write(_data: unknown) {
      this.reject({});
    }
    send(args: any = {}) {
      this.reject(args);
    }
    close(args: any = {}) {
      if (this.terminal) {
        schedule(() => {
          args?.success?.({ errMsg: 'close:ok' });
          args?.complete?.({ errMsg: 'close:ok' });
        }, 0);
        return;
      }
      this.terminal = true;
      schedule(() => {
        this.emit('close', { code: 1008, reason: 'HTTP-only policy' });
        args?.success?.({ errMsg: 'close:ok' });
        args?.complete?.({ errMsg: 'close:ok' });
      }, 0);
    }
    reject(args: any = {}) {
      const error = transportError(this.api, this.transport);
      if (this.terminal) {
        // A write after close still settles its callbacks, without replaying
        // socket lifecycle events (which can cause reconnect loops).
        schedule(() => {
          try {
            args.fail?.({ ...error });
          } finally {
            args.complete?.({ ...error });
          }
        }, 0);
        return;
      }
      this.terminal = true;
      const url = args.url || (args.address ? `${this.transport.toLowerCase()}://${args.address}:${args.port || ''}` : undefined);
      report({ api: this.api, transport: this.transport, url });
      schedule(() => {
        try {
          try {
            args.fail?.({ ...error });
          } finally {
            this.emit('error', { ...error });
          }
        } finally {
          try {
            args.complete?.({ ...error });
          } finally {
            this.emit('close', { code: 1008, reason: error.errMsg });
          }
        }
      }, 0);
    }
  }
  const replace = (name: string, fn: any) => {
    if (wx[name]?.[MARK]) return;
    fn[MARK] = true;
    Object.defineProperty(wx, name, { value: fn, configurable: true, writable: true, enumerable: true });
  };
  for (const [api, transport] of Object.entries({ createTCPSocket: 'TCP', createUDPSocket: 'UDP', createQUICSocket: 'QUIC' }) as Array<
    [string, Transport]
  >)
    replace(api, () => new ClosedSocket(transport, api));
  if (options.mode === 'http-only') {
    replace('connectSocket', (args: any = {}) => {
      const task = (lastSocket = new ClosedSocket('WebSocket', 'connectSocket'));
      task.reject(args);
      return task;
    });
    for (const event of ['Error', 'Close', 'Open', 'Message']) {
      const key = event.toLowerCase();
      // Older business clients use the global socket event API.
      if (typeof wx['onSocket' + event] === 'function') {
        replace('onSocket' + event, (fn: (value: any) => void) => {
          if (!legacy.has(key)) legacy.set(key, new Set());
          legacy.get(key)!.add(fn);
        });
        replace('offSocket' + event, (fn?: (value: any) => void) => {
          if (fn) legacy.get(key)?.delete(fn);
          else legacy.delete(key);
        });
      }
    }
    if (typeof wx.sendSocketMessage === 'function')
      replace('sendSocketMessage', (args: any = {}) => (lastSocket ?? new ClosedSocket('WebSocket', 'sendSocketMessage')).send(args));
    if (typeof wx.closeSocket === 'function')
      replace('closeSocket', (args: any = {}) => (lastSocket ?? new ClosedSocket('WebSocket', 'closeSocket')).close(args));
  }
  if (typeof wx.canIUse === 'function' && !wx.canIUse[MARK]) {
    const original = wx.canIUse;
    replace('canIUse', (name: string) =>
      (options.mode === 'http-only'
        ? /^(?:createTCPSocket|createUDPSocket|createQUICSocket|connectSocket|TCPSocket|UDPSocket|QUICSocket|SocketTask)(?:\.|$)/
        : /^(?:createTCPSocket|createUDPSocket|createQUICSocket|TCPSocket|UDPSocket|QUICSocket)(?:\.|$)/
      ).test(String(name))
        ? false
        : original.call(wx, name)
    );
  }
  const target = options.global;
  if (!target || target.WebSocket?.[MARK]) return;
  if (options.mode === 'http-ws-proxy') {
    class ProxiedWebSocket extends DeviceWebSocket {
      constructor(url: string | URL, protocols: string | string[] = []) {
        const trace = crypto.randomUUID();
        super(url, protocols, {}, detail => options.onSocketTraffic?.({ ...detail, trace }));
      }
    }
    (ProxiedWebSocket as any)[MARK] = true;
    target.WebSocket = ProxiedWebSocket;
    return;
  }
  class BlockedWebSocket extends NativeEventTarget {
    static readonly CONNECTING = 0;
    static readonly OPEN = 1;
    static readonly CLOSING = 2;
    static readonly CLOSED = 3;
    readonly CONNECTING = 0;
    readonly OPEN = 1;
    readonly CLOSING = 2;
    readonly CLOSED = 3;
    readyState = 0;
    binaryType = 'arraybuffer';
    bufferedAmount = 0;
    extensions = '';
    protocol = '';
    onopen: ((event: Event) => void) | null = null;
    onmessage: ((event: Event) => void) | null = null;
    onerror: ((event: Event) => void) | null = null;
    onclose: ((event: Event) => void) | null = null;
    constructor(readonly url: string) {
      super();
      report({ api: 'WebSocket', transport: 'WebSocket', url: String(url) });
      schedule(() => {
        if (this.readyState === 3) return;
        this.readyState = 3;
        const error = Object.assign(new NativeEvent('error'), transportError('WebSocket', 'WebSocket'));
        try {
          this.dispatchEvent(error);
          this.onerror?.(error);
        } finally {
          this.closed();
        }
      }, 0);
    }
    private closed() {
      const event = NativeCloseEvent
        ? new NativeCloseEvent('close', { code: 1008, reason: 'HTTP-only policy', wasClean: false })
        : Object.assign(new NativeEvent('close'), { code: 1008, reason: 'HTTP-only policy', wasClean: false });
      this.dispatchEvent(event);
      this.onclose?.(event);
    }
    close() {
      if (this.readyState === 3) return;
      this.readyState = 3;
      schedule(() => this.closed(), 0);
    }
    send(_data: unknown) {
      throw new Error(transportError('WebSocket.send', 'WebSocket').errMsg);
    }
  }
  (BlockedWebSocket as any)[MARK] = true;
  target.WebSocket = BlockedWebSocket;
}
