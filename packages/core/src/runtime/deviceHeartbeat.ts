/** Keep the preview lease alive independently of synchronous business JS.
 * The worker dies with the document/renderer; no lease timeout is extended. */
export function startDeviceHeartbeat(base: string, client: string, ended: () => void): () => void {
  let stopped = false;
  let stop: () => void;
  const lost = () => {
    if (stopped) return;
    stop();
    ended();
  };
  const fallback = () => {
    const timer = setInterval(() => {
      void fetch(base + '/__platform__/heartbeat', { method: 'POST', headers: { 'x-wxa-controller': client } })
        .then(r => {
          if (!r.ok) lost();
        })
        .catch(() => {});
    }, 5000);
    return () => clearInterval(timer);
  };
  let cleanup: () => void;
  try {
    const url = URL.createObjectURL(new Blob([`(${heartbeatWorker.toString()})();`], { type: 'text/javascript' }));
    let worker: Worker;
    try {
      worker = new Worker(url);
    } finally {
      URL.revokeObjectURL(url);
    }
    cleanup = () => worker.terminate();
    worker.onmessage = event => {
      if (event.data === 'ended') lost();
    };
    worker.onerror = event => {
      event.preventDefault();
      worker.terminate();
      if (!stopped) cleanup = fallback();
    };
    worker.postMessage({ url: new URL(base + '/__platform__/heartbeat', location.href).href, client });
  } catch {
    cleanup = fallback();
  }
  stop = () => {
    if (!stopped) {
      stopped = true;
      cleanup();
    }
  };
  return stop;
}
function heartbeatWorker() {
  const scope = self as unknown as {
    onmessage: (event: MessageEvent) => void;
    postMessage(value: unknown): void;
    close(): void;
  };
  let timer: ReturnType<typeof setInterval> | undefined;
  let pending = false;
  scope.onmessage = event => {
    if (timer) return;
    const { url, client } = event.data;
    let socket: WebSocket | undefined;
    const finish = () => {
      scope.postMessage('ended');
      scope.close();
    };
    const connect = () => {
      const target = new URL(url);
      target.protocol = target.protocol === 'https:' ? 'wss:' : 'ws:';
      target.pathname += '-ws';
      target.searchParams.set('client', client);
      socket = new WebSocket(target.href);
      socket.onopen = () => socket?.send('heartbeat');
      socket.onclose = event => {
        if (event.code === 4001) finish();
        else setTimeout(connect, 1000);
      };
      socket.onerror = () => socket?.close();
    };
    const beat = async () => {
      if (socket?.readyState === WebSocket.OPEN) {
        socket.send('heartbeat');
        return;
      }
      if (pending) return;
      pending = true;
      try {
        const response = await fetch(url, {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'x-wxa-controller': client },
          signal: AbortSignal.timeout(10000)
        });
        if (!response.ok) {
          finish();
        }
      } catch {
        /* Temporary network failure: existing server lease still expires normally. */
      } finally {
        pending = false;
      }
    };
    timer = setInterval(() => {
      void beat();
    }, 5000);
    connect();
    void beat();
  };
}
