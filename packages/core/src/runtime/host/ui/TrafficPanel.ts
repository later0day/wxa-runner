/** 开发模式的 wx.request 流量面板，记录真实请求和 setup 拦截的响应。 */
export function installTrafficPanel() {
  const createElement = document.createElement.bind(document);
  const records = new Map<number, any>();
  const buttons = new Map<number, HTMLButtonElement>();
  let selected: number | undefined;
  const panel = createElement('section');
  panel.setAttribute('aria-label', '网络流量');
  panel.innerHTML = `<style>
.wxa-traffic{position:fixed;right:12px;top:12px;bottom:12px;width:min(560px,48vw);z-index:10000;background:#fff;color:#18181b;border:1px solid #ddd;border-radius:10px;box-shadow:0 8px 35px #0002;font:13px system-ui;display:flex;flex-direction:column;overflow:hidden}
.wxa-traffic header{display:flex;align-items:center;gap:8px;padding:12px;border-bottom:1px solid #ddd}.wxa-traffic button,.wxa-traffic input{font:inherit;padding:6px;border:1px solid #ddd;border-radius:5px;background:white;color:inherit}.wxa-traffic input{min-width:0;flex:1}.wxa-traffic-list{overflow:auto;flex:1;min-height:100px}.wxa-traffic-row{display:grid!important;grid-template-columns:48px 48px 1fr 65px;width:100%;border:0!important;border-bottom:1px solid #eee!important;border-radius:0!important;text-align:left;gap:6px;cursor:pointer}.wxa-traffic-row[aria-selected=true]{background:#eaf3ff}.wxa-traffic-row span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.wxa-traffic pre{margin:0;padding:12px;border-top:1px solid #ddd;overflow:auto;max-height:45%;white-space:pre-wrap;overflow-wrap:anywhere;font:12px monospace}.wxa-traffic-toggle{position:fixed;left:16px;bottom:16px;z-index:10001;padding:9px 14px;background:#18181b;color:white;border:0;border-radius:8px;cursor:pointer}.wxa-traffic[hidden]{display:none}
</style><header><strong>网络流量</strong><input aria-label="过滤请求" placeholder="过滤 URL / 方法"><button type="button">清空</button></header><div class="wxa-traffic-list"></div><pre>等待业务 HTTP / WebSocket 请求。包含真实请求和 Mock 请求；响应文本最多显示 256 KiB。</pre>`;
  panel.className = 'wxa-traffic';
  panel.hidden = true;
  const toggle = createElement('button');
  toggle.className = 'wxa-traffic-toggle';
  toggle.textContent = '网络流量 (0)';
  toggle.onclick = () => {
    panel.hidden = !panel.hidden;
    if (!panel.hidden) render();
    else {
      list.replaceChildren();
      buttons.clear();
    }
  };
  document.body.append(panel, toggle);
  const list = panel.querySelector('.wxa-traffic-list')!;
  const filter = panel.querySelector('input')!;
  const details = panel.querySelector('pre')!;
  let shown: any;
  const format = (value: unknown): string => {
    if (typeof value === 'string') {
      try {
        return JSON.stringify(JSON.parse(value), null, 2);
      } catch {
        return value;
      }
    }
    if (value instanceof ArrayBuffer) return `[二进制 ${value.byteLength} 字节]`;
    return JSON.stringify(value ?? '', null, 2);
  };
  function render() {
    toggle.textContent = `网络流量 (${records.size})`;
    // 请求仍然记录；关闭面板时不为每条请求反复创建最多 500 行 DOM。
    if (panel.hidden) return;
    const visible = new Set<number>();
    let previous: Element | null = null;
    for (const row of records.values()) {
      if (!`${row.method} ${row.url}`.toLowerCase().includes(filter.value.toLowerCase())) continue;
      visible.add(row.id);
      let button = buttons.get(row.id);
      if (!button) {
        button = createElement('button');
        button.className = 'wxa-traffic-row';
        for (let i = 0; i < 4; i++) button.append(createElement('span'));
        button.onclick = () => {
          selected = row.id;
          render();
        };
        buttons.set(row.id, button);
      }
      if (!button.parentNode || button.previousElementSibling !== previous)
        list.insertBefore(button, previous ? previous.nextSibling : list.firstChild);
      previous = button;
      button.setAttribute('aria-selected', String(selected === row.id));
      const values = [
        row.method,
        row.degraded
          ? '已阻止'
          : row.state === 'open'
            ? '已连接'
            : row.state === 'closed'
              ? '已关闭'
              : row.state === 'fail'
                ? '失败'
                : (row.statusCode ?? '…'),
        row.url,
        row.duration === undefined ? '' : `${row.duration}ms`
      ];
      values.forEach((value, index) => {
        const span = button!.children[index];
        if (span.textContent !== String(value)) span.textContent = String(value);
      });
    }
    for (const [id, button] of buttons) {
      if (visible.has(id)) continue;
      button.remove();
      buttons.delete(id);
    }
    const row = selected === undefined ? undefined : records.get(selected);
    if (shown === row) return;
    shown = row;
    details.textContent = row
      ? `${row.method} ${row.url}\n${row.degraded ? '传输已被策略阻止；已通知业务尝试 HTTP，未确认 HTTP 回退成功' : row.routedBy ? 'Mock: ' + row.routedBy : row.method === 'WEBSOCKET' ? '设备 WebSocket 转发' : '真实请求'}\n\n请求头\n${format(row.header)}\n\n请求体\n${format(row.data)}\n\n响应头\n${format(row.responseHeader)}\n\n响应体\n${format(row.error ?? row.response ?? (row.method === 'WEBSOCKET' ? { state: row.state, handshakeStatus: row.statusCode, closeCode: row.closeCode } : '等待响应…'))}`
      : '选择请求查看详情。记录最近 500 条业务 HTTP / WebSocket 请求，刷新后清空。';
  }
  filter.oninput = render;
  panel.querySelector('header button')!.addEventListener('click', () => {
    records.clear();
    selected = undefined;
    render();
  });
  window.addEventListener('wxa:traffic', event => {
    const detail = (event as CustomEvent).detail;
    if (!records.has(detail.id) && detail.state !== 'pending') return;
    records.set(detail.id, { ...records.get(detail.id), ...detail });
    if (records.size > 500) records.delete(records.keys().next().value!);
    render();
  });
}
