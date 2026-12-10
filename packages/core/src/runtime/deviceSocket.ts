/** Browser WebSocket facade: same-origin one-use ticket, actual upstream opens before local 101. */
import { appUrl } from './appUrl';
const NativeSocket = typeof WebSocket === 'undefined' ? undefined : WebSocket;
const NativeTarget = EventTarget,
  NativeMessage = MessageEvent,
  NativeClose = typeof CloseEvent === 'undefined' ? undefined : CloseEvent,
  NativeEvent = Event;
const sendFetch = typeof fetch === 'undefined' ? undefined : fetch.bind(globalThis);
const closeEvent = (init: CloseEventInit): CloseEvent =>
  NativeClose ? new NativeClose('close', init) : (Object.assign(new NativeEvent('close'), init) as CloseEvent);
export type SocketTrace = (detail: Record<string, unknown>) => void;
export class DeviceWebSocket extends NativeTarget {
  static readonly CONNECTING = 0;
  static readonly OPEN = 1;
  static readonly CLOSING = 2;
  static readonly CLOSED = 3;
  readonly CONNECTING = 0;
  readonly OPEN = 1;
  readonly CLOSING = 2;
  readonly CLOSED = 3;
  readonly url: string;
  readyState = 0;
  extensions = '';
  protocol = '';
  onopen: ((event: Event) => void) | null = null;
  onmessage: ((event: MessageEvent) => void) | null = null;
  onerror: ((event: Event) => void) | null = null;
  onclose: ((event: CloseEvent) => void) | null = null;
  private native?: WebSocket;
  private startedAt = Date.now();
  private binary: BinaryType = 'blob';
  private abort = new AbortController();
  get binaryType() {
    return this.binary;
  }
  set binaryType(value: BinaryType) {
    if (['blob', 'arraybuffer'].includes(value)) {
      this.binary = value;
      if (this.native) this.native.binaryType = value;
    }
  }
  get bufferedAmount() {
    return this.native?.bufferedAmount || 0;
  }
  constructor(
    url: string | URL,
    protocols: string | string[] = [],
    header: Record<string, string> = {},
    private trace?: SocketTrace
  ) {
    super();
    const target = new URL(String(url), location.href);
    if (!['ws:', 'wss:'].includes(target.protocol) || target.hash || target.username || target.password)
      throw new DOMException('Invalid WebSocket URL', 'SyntaxError');
    const ps = typeof protocols === 'string' ? [protocols] : protocols;
    if (!Array.isArray(ps) || new Set(ps).size !== ps.length || ps.some(p => !/^[-!#$%&'*+.0-9A-Z^_`a-z|~]+$/.test(p)))
      throw new DOMException('Invalid protocols', 'SyntaxError');
    this.url = target.href;
    this.start(ps, header);
  }
  private event(name: 'open' | 'message' | 'error' | 'close', event: Event) {
    this.dispatchEvent(event);
    (this[('on' + name) as 'onopen'] as any)?.call(this, event);
  }
  private async start(protocols: string[], header: Record<string, string>) {
    this.trace?.({ state: 'pending', url: this.url, method: 'WEBSOCKET', header, startedAt: Date.now() });
    const started = this.startedAt;
    const timeout = setTimeout(() => this.abort.abort(), 10000);
    try {
      if (!NativeSocket || !sendFetch) throw Error('WebSocket unavailable');
      const result = await sendFetch(appUrl('/__platform__/socket'), {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ url: this.url, protocols, header }),
        signal: this.abort.signal
      });
      if (!result.ok) throw Error('Device WebSocket ticket rejected: ' + result.status);
      const ticket = await result.json();
      clearTimeout(timeout);
      if (this.readyState !== 0) return;
      const local = new URL(ticket.url, location.href);
      if (local.origin !== location.origin || !local.pathname.startsWith(appUrl('/__platform__/socket/')))
        throw Error('Invalid device socket endpoint');
      local.protocol = local.protocol === 'https:' ? 'wss:' : 'ws:';
      const socket = (this.native = new NativeSocket(local, protocols));
      socket.binaryType = this.binary;
      socket.onopen = () => {
        this.readyState = 1;
        this.protocol = socket.protocol;
        this.extensions = socket.extensions;
        this.trace?.({ state: 'open', statusCode: 101, duration: Date.now() - started });
        this.event('open', new NativeEvent('open'));
      };
      socket.onmessage = e => this.event('message', new NativeMessage('message', { data: e.data, origin: new URL(this.url).origin }));
      socket.onerror = () => {
        this.trace?.({ state: 'fail', error: 'Device proxy WebSocket handshake/connection failed', duration: Date.now() - started });
        this.event('error', new NativeEvent('error'));
      };
      socket.onclose = e => {
        this.readyState = 3;
        this.trace?.({ state: 'closed', closeCode: e.code, duration: Date.now() - started });
        this.event('close', closeEvent({ code: e.code, reason: e.reason, wasClean: e.wasClean }));
      };
    } catch (error) {
      if (this.readyState === 3) return;
      this.readyState = 3;
      this.trace?.({ state: 'fail', error: String((error as Error).message), duration: Date.now() - started });
      this.event('error', new NativeEvent('error'));
      this.event('close', closeEvent({ code: 1006, wasClean: false }));
    } finally {
      clearTimeout(timeout);
    }
  }
  send(data: Parameters<WebSocket['send']>[0]) {
    if (this.readyState !== 1) throw new DOMException('WebSocket is not open', 'InvalidStateError');
    this.native!.send(data);
  }
  close(code?: number, reason?: string) {
    if (code !== undefined && code !== 1000 && (code < 3000 || code > 4999))
      throw new DOMException('Invalid close code', 'InvalidAccessError');
    if (reason && new TextEncoder().encode(reason).length > 123) throw new DOMException('Close reason too long', 'SyntaxError');
    if (this.readyState === 3) return;
    if (this.native) {
      this.readyState = 2;
      this.native.close(code, reason);
    } else {
      this.readyState = 3;
      this.abort.abort();
      this.trace?.({ state: 'closed', closeCode: 1006, duration: Date.now() - this.startedAt });
      setTimeout(() => this.event('close', closeEvent({ code: 1006, wasClean: false })), 0);
    }
  }
}
