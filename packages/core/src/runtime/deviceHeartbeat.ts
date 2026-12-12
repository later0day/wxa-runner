/** Authenticated control channel: independent of the business HTTP pool.
 * The worker dies with the document; only a live controller can renew a lease. */
export function startDeviceHeartbeat(base: string, client: string, ended: (reason: string) => void): () => void {
  return startDeviceControl(base, client, ended).stop;
}
export function startDeviceControl(base: string, client: string, ended: (reason: string) => void, updated?: (message: any) => void) {
  let stopped = false,
    worker: Worker | undefined,
    serial = 0;
  const writes = new Map<number, { resolve(): void; reject(error: Error): void; timer: ReturnType<typeof setTimeout> }>();
  let cleanup: () => void;
  const failWrites = () => {
    for (const entry of writes.values()) {
      clearTimeout(entry.timer);
      entry.reject(new Error('设备控制通道已断开，存储未确认'));
    }
    writes.clear();
  };
  const stop = () => {
    if (!stopped) {
      stopped = true;
      cleanup();
      failWrites();
    }
  };
  const lost = (reason = '预览会话已失效，请在管理台重新打开预览') => {
    if (!stopped) {
      stop();
      ended(reason);
    }
  };
  const fallback = () => {
    const timer = setInterval(() => {
      void fetch(base + '/__platform__/heartbeat', { method: 'POST', headers: { 'x-wxa-controller': client } })
        .then(async r => {
          if (r.status === 409 || r.status === 410) lost();
          else if (r.ok && updated) {
            const response = await fetch(base + '/__platform__/storage');
            if (response.ok)
              updated({ revision: Number(response.headers.get('x-wxa-storage-revision') || 0), values: await response.json() });
          }
        })
        .catch(() => {});
    }, 5000);
    return () => clearInterval(timer);
  };
  try {
    const url = URL.createObjectURL(new Blob([`(${heartbeatWorker.toString()})();`], { type: 'text/javascript' }));
    try {
      worker = new Worker(url);
    } finally {
      URL.revokeObjectURL(url);
    }
    cleanup = () => worker?.terminate();
    worker.onmessage = event => {
      if (event.data?.type === 'ended') {
        lost(event.data.reason);
        return;
      }
      if (event.data?.type === 'storage-update') {
        updated?.(event.data);
        return;
      }
      if (event.data?.type !== 'storage-ack') return;
      const entry = writes.get(event.data.id);
      if (!entry) return;
      writes.delete(event.data.id);
      clearTimeout(entry.timer);
      if (event.data.ok) entry.resolve();
      else entry.reject(new Error('设备存储保存失败，服务端未确认'));
    };
    worker.onerror = event => {
      event.preventDefault();
      worker?.terminate();
      worker = undefined;
      failWrites();
      if (!stopped) cleanup = fallback();
    };
    worker.postMessage({ url: new URL(base + '/__platform__/heartbeat', location.href).href, client });
  } catch {
    worker?.terminate();
    worker = undefined;
    cleanup = fallback();
  }
  return {
    stop,
    save(snapshot: string): Promise<void> {
      if (stopped) return Promise.reject(new Error('设备控制通道已停止'));
      if (!worker)
        return fetch(base + '/__platform__/storage', {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-wxa-controller': client },
          body: snapshot,
          signal: AbortSignal.timeout(15000)
        }).then(async response => {
          if (!response.ok) throw new Error('设备存储保存失败');
          updated?.(await response.json());
        });
      if (writes.size) return Promise.reject(new Error('已有存储快照等待确认'));
      const id = ++serial;
      return new Promise<void>((resolve, reject) => {
        const timer = setTimeout(() => {
          writes.delete(id);
          worker?.postMessage({ type: 'cancel-storage', id });
          reject(new Error('设备存储保存超时，服务端未确认'));
        }, 15000);
        writes.set(id, { resolve, reject, timer });
        worker!.postMessage({ type: 'storage', id, snapshot });
      });
    }
  };
}
function heartbeatWorker() {
  const scope = self as unknown as { onmessage: (event: MessageEvent) => void; postMessage(value: unknown): void; close(): void };
  let timer: ReturnType<typeof setInterval> | undefined,
    pending = false,
    socket: WebSocket | undefined,
    sent = false;
  // Main thread coalesces snapshots. Keep only one unsent command here.
  let queued: { type: string; id: number; snapshot: string } | undefined;
  const flush = () => {
    if (queued && !sent && socket?.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify(queued));
      sent = true;
    }
  };
  scope.onmessage = event => {
    if (event.data?.type === 'storage') {
      queued = event.data;
      sent = false;
      flush();
      return;
    }
    if (event.data?.type === 'cancel-storage') {
      if (queued?.id === event.data.id) queued = undefined;
      return;
    }
    if (timer) return;
    const { url, client } = event.data;
    const finish = (reason = '预览会话已失效，请在管理台重新打开预览') => {
      scope.postMessage({ type: 'ended', reason });
      scope.close();
    };
    const connect = () => {
      const target = new URL(url);
      target.protocol = target.protocol === 'https:' ? 'wss:' : 'ws:';
      target.pathname += '-ws';
      target.searchParams.set('client', client);
      socket = new WebSocket(target.href);
      socket.onopen = () => {
        socket?.send('heartbeat');
        flush();
      };
      socket.onmessage = event => {
        if (event.data === 'ok') return;
        try {
          const message = JSON.parse(event.data);
          if (message.type === 'storage-ack' && message.id === queued?.id) queued = undefined;
          if (message.type === 'storage-ack' || message.type === 'storage-update') scope.postMessage(message);
        } catch {}
      };
      socket.onclose = event => {
        sent = false;
        if (event.code === 4001)
          finish(
            event.reason === 'heartbeat-timeout' || event.reason === 'participant-timeout'
              ? '预览连接持续中断，设备已停止；请在管理台重新打开预览'
              : event.reason === 'participant-left'
                ? '此页面已退出共享预览；其他参与者继续运行'
                : '设备预览已停止，请在管理台重新打开预览'
          );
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
        const r = await fetch(url, {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'x-wxa-controller': client },
          signal: AbortSignal.timeout(10000)
        });
        // A tunnel/proxy 5xx is not evidence of a revoked device lease.
        if (r.status === 409 || r.status === 410) finish();
      } catch {
        /* Transient errors leave the original server lease expiry in force. */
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
