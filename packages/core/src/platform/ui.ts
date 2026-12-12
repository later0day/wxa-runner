/** The admin UI and preview share a port; business code exists only inside an opened preview. */
export function platformHtml() {
  return `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>wxa 设备管理</title><style>
*{box-sizing:border-box}body{margin:0;font:14px/1.6 system-ui,sans-serif;color:#182235;background:#f5f7fb}button,input,select,textarea{font:inherit}button{cursor:pointer;border:1px solid #ccd5e2;border-radius:8px;padding:8px 15px;background:white;color:#255ad5}button:hover{background:#edf3ff}button.primary{background:#255ad5;color:white;border-color:#255ad5}button.danger{color:#b5293b}button:disabled{opacity:.45;cursor:default}input,select,textarea{border:1px solid #ccd5e2;border-radius:7px;padding:9px;width:100%;background:white;color:inherit}textarea{min-height:110px;font-family:monospace}aside{position:fixed;width:204px;background:#111d35;color:white;height:100vh;padding:25px 16px;display:flex;flex-direction:column;gap:8px}aside strong{font-size:21px;margin:0 12px 25px}aside button{text-align:left;background:transparent;color:#c3cee2;border:0;padding:12px 18px}aside button.active{background:#264369;color:white}main{margin-left:204px;padding:30px;max-width:1700px}header{display:flex;gap:12px;align-items:center;margin-bottom:24px}h1{margin:0;font-size:26px}h2{font-size:20px}header span{color:#71819a}header button:last-child{margin-left:auto}.panel{background:white;border:1px solid #e0e6ef;border-radius:12px;padding:22px;margin-bottom:20px}.toolbar{display:flex;flex-wrap:wrap;gap:12px;margin-bottom:18px;align-items:center}.toolbar button{flex-shrink:0;white-space:nowrap}.toolbar a{overflow-wrap:anywhere}.toolbar input{max-width:350px}.muted{color:#71819a}.badge{display:inline-block;border-radius:5px;background:#edf2fb;padding:1px 7px;font-size:12px}.coverage td button{white-space:nowrap}table{width:100%;border-collapse:collapse}th,td{text-align:left;padding:13px 10px;border-bottom:1px solid #edf0f5;vertical-align:top}th{font-size:12px;color:#71819a}td small{display:block;color:#71819a}td button{padding:4px 8px;margin:2px;font-size:13px}.scroll{overflow:auto}dialog{border:1px solid #dce3ed;border-radius:14px;padding:26px;width:min(800px,95vw);max-height:90vh;box-shadow:0 18px 80px #10223c33}dialog::backdrop{background:#10223c55}label{display:block;margin-bottom:14px}label.check{display:flex;align-items:center;gap:10px}label.check input{width:auto;margin:0}label span{display:block;margin-bottom:5px}.grid{display:grid;grid-template-columns:1fr 1fr;gap:0 18px}.actions{display:flex;gap:10px;justify-content:flex-end;margin-top:20px}pre{white-space:pre-wrap;overflow-wrap:anywhere;background:#f4f6fa;border-radius:8px;padding:15px;max-height:50vh;overflow:auto;font:12px/1.7 monospace}.notice{background:#fff4d9;border:1px solid #edd7a4;padding:12px 16px;border-radius:8px;margin-bottom:18px}.auth{max-width:440px;margin:14vh auto}.preview{width:100%;height:820px;border:0;background:#edf1f6}#toast{position:fixed;bottom:22px;right:24px;background:#182235;color:white;border-radius:9px;padding:12px 20px;max-width:600px;z-index:100}a{color:#255ad5}details{margin:10px 0}summary{cursor:pointer} @media(max-width:850px){aside{width:130px;padding:15px 7px}aside strong{font-size:15px;margin-left:7px}main{margin-left:130px;padding:15px}.grid{grid-template-columns:1fr}td{min-width:90px}}
</style><div id="root"></div><div id="toast" hidden></div><script>(${platformClient.toString()})();</script></html>`;
}
function platformClient() {
  const root = document.getElementById('root')!;
  const names: any = {
    devices: '设备',
    fingerprints: '指纹',
    coverage: '指纹覆盖',
    packages: '小程序包',
    proxies: '代理',
    mcp: 'MCP',
    settings: '设置'
  };
  let section = 'devices',
    data: any = {},
    current: any = null,
    preview: any = null,
    filter = '',
    timer: any;
  // HTTP LAN/IP origins lack randomUUID, but still provide cryptographic random bytes.
  const owner =
    typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : Array.from(crypto.getRandomValues(new Uint8Array(16)), value => value.toString(16).padStart(2, '0')).join('');
  const esc = (v: any) =>
    String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
  const date = (v: any) => (v ? new Date(v).toLocaleString() : '未知');
  const toast = (s: any) => {
    const el = document.getElementById('toast')!;
    el.textContent = String(s);
    el.hidden = false;
    clearTimeout(timer);
    timer = setTimeout(() => (el.hidden = true), 6500);
  };
  async function api(p: string, method = 'GET', body?: any) {
    const init: RequestInit = { method, headers: body ? { 'content-type': 'application/json' } : {} };
    if (body !== undefined) init.body = JSON.stringify(body);
    const r = await fetch('/api/platform/v1/' + p, init);
    const value = await r.json();
    if (!r.ok) throw new Error(value.error || '请求失败');
    return value;
  }
  const act = (label: string, fn: () => any, kind = '') => {
    const b = document.createElement('button');
    b.textContent = label;
    b.className = kind;
    b.onclick = () =>
      Promise.resolve()
        .then(fn)
        .catch(e => toast(e.message));
    return b;
  };
  function element(html: string) {
    const d = document.createElement('div');
    d.innerHTML = html;
    return d;
  }
  function modal(title: string, html: string, submit?: (form: HTMLFormElement) => any) {
    const d = document.createElement('dialog');
    d.innerHTML = '<h2>' + esc(title) + '</h2><form>' + html + '<div class="actions"></div></form>';
    document.body.append(d);
    const form = d.querySelector('form')!;
    const buttons = d.querySelector('.actions')!;
    buttons.append(act('取消', () => d.close()));
    if (submit) {
      const b = act('保存', () => form.requestSubmit(), 'primary');
      buttons.append(b);
      form.onsubmit = e => {
        e.preventDefault();
        b.disabled = true;
        Promise.resolve(submit(form))
          .then(() => {
            d.close();
            return load();
          })
          .catch(e => toast(e.message))
          .finally(() => (b.disabled = false));
      };
    }
    d.onclose = () => d.remove();
    d.showModal();
    return d;
  }
  const field = (key: string, title: string, value = '', type = 'text') =>
    '<label><span>' + esc(title) + '</span><input name="' + key + '" type="' + type + '" value="' + esc(value) + '"></label>';
  const select = (key: string, title: string, rows: any[], value?: string) =>
    '<label><span>' +
    esc(title) +
    '</span><select required name="' +
    key +
    '"><option value="">请选择</option>' +
    rows
      .map(
        r =>
          '<option value="' +
          esc(r.id) +
          '" ' +
          (r.id === value ? 'selected ' : '') +
          (r.disabled ? 'disabled ' : '') +
          (r.reason ? 'title="' + esc(r.reason) + '" ' : '') +
          '>' +
          esc(r.name) +
          '</option>'
      )
      .join('') +
    '</select></label>';
  const values = (f: HTMLFormElement) => {
    const result: Record<string, FormDataEntryValue> = {};
    new FormData(f).forEach((value, key) => {
      result[key] = value;
    });
    return result;
  };
  function details(title: string, value: any) {
    modal(title, '<pre>' + esc(JSON.stringify(value, null, 2)) + '</pre>');
  }
  function rowActions(td: HTMLElement, buttons: any[]) {
    for (const b of buttons) td.append(b);
  }
  function table(columns: string[], rows: any[], render: (r: any) => string, actions?: (td: HTMLElement, r: any) => void) {
    const wrap = element(
      '<div class="scroll"><table><thead><tr>' +
        columns.map(c => '<th>' + esc(c) + '</th>').join('') +
        '</tr></thead><tbody>' +
        rows.map(r => '<tr>' + render(r) + (actions ? '<td></td>' : '') + '</tr>').join('') +
        '</tbody></table>' +
        (rows.length ? '' : '<p class="muted">暂无记录</p>') +
        '</div>'
    );
    if (actions) wrap.querySelectorAll('tbody tr').forEach((tr, i) => actions(tr.lastElementChild as HTMLElement, rows[i]));
    return wrap;
  }
  async function authenticate() {
    const auth = await api('auth');
    if (auth.authenticated) return true;
    root.innerHTML =
      '<div class="panel auth"><h1>' +
      (!auth.initialized ? '初始化管理员' : '管理员登录') +
      '</h1><p class="muted">wxa-runner 0.11 · 六板块管理平台</p><form>' +
      field('username', '管理员账号', 'admin') +
      field('password', !auth.initialized ? '密码（至少 12 位）' : '密码', '', 'password') +
      '<button class="primary" type="submit">' +
      (!auth.initialized ? '创建管理员' : '登录') +
      '</button><p id="authError"></p></form></div>';
    root.querySelector('form')!.onsubmit = async e => {
      e.preventDefault();
      try {
        await api('auth/' + (auth.initialized ? 'login' : 'setup'), 'POST', values(e.target as HTMLFormElement));
        await boot();
      } catch (e) {
        root.querySelector('#authError')!.textContent = (e as Error).message;
      }
    };
    return false;
  }
  function lifecycleBusy(busy: boolean) {
    document.querySelectorAll<HTMLButtonElement>('#buttons button').forEach(b => (b.disabled = busy));
  }
  function previewCommand(action: 'stop' | 'open-path', path?: string): Promise<void> {
    const frame = document.querySelector('iframe.preview') as HTMLIFrameElement | null;
    if (!frame?.contentWindow || !preview) return Promise.resolve();
    const target = new URL(preview.url, location.href).origin;
    return new Promise((resolve, reject) => {
      const channel = new MessageChannel();
      const timeout = setTimeout(() => {
        channel.port1.close();
        reject(new Error('预览尚未确认操作或存储保存，请稍后重试'));
      }, 15000);
      channel.port1.onmessage = event => {
        clearTimeout(timeout);
        channel.port1.close();
        if (event.data?.ok) resolve();
        else reject(new Error(event.data?.error || '预览操作失败'));
      };
      frame.contentWindow!.postMessage({ type: 'wxa-device-control', action, path }, target, [channel.port2]);
    });
  }
  async function stop() {
    lifecycleBusy(true);
    try {
      if (!preview) {
        // No local preview to release. Other participants keep running.
        return;
      }
      const p = preview,
        iframe = document.querySelector('iframe.preview') as HTMLIFrameElement;
      await previewCommand('stop');
      if (iframe) {
        iframe.src = 'about:blank';
        iframe.remove();
      }
      await api('devices/' + p.id + '/release', 'POST', { owner, lease: p.lease });
      preview = null;
    } finally {
      lifecycleBusy(false);
    }
  }

  function shell() {
    root.innerHTML =
      '<aside><strong>wxa 管理平台</strong>' +
      Object.entries(names)
        .map(([k, v]) => '<button data-section="' + k + '" class="' + (k === section ? 'active' : '') + '">' + v + '</button>')
        .join('') +
      '<span style="flex:1"></span><small class="muted">runner 0.11 / SDK 3.18.2</small></aside><main><header><h1>' +
      names[section] +
      '</h1><span>单管理员</span><button id="logout">退出登录</button></header><div id="content"></div></main>';
    root.querySelectorAll('[data-section]').forEach(
      b =>
        ((b as HTMLElement).onclick = () => {
          location.hash = (b as HTMLElement).dataset.section!;
        })
    );
    root.querySelector('#logout')!.addEventListener('click', async () => {
      try {
        await stop();
        await api('auth/logout', 'POST', {});
        location.reload();
      } catch (e) {
        toast((e as Error).message);
      }
    });
  }
  async function drawCoverage(c: HTMLElement) {
    c.classList.add('coverage');
    c.innerHTML = '<div class="panel">正在读取报告索引和模板覆盖…</div>';
    let templateId = '',
      app = '',
      mode = '',
      tab = 'items',
      search = '';
    let coverage = await api('fingerprint-coverage');
    if (section !== 'coverage') return;
    function draw() {
      const summary = coverage.summary;
      c.innerHTML =
        '<div class="notice">配置覆盖 ≠ 真实采集 ≠ 对应业务验收。固定 off、默认值、空对象与监听注册分别标记，业务通过数不推算。</div>' +
        '<div class="grid" id="coverage-summary"></div><div class="panel" id="coverage-sources"></div>' +
        '<div class="panel"><div class="toolbar" id="coverage-controls"></div><div id="coverage-tabs" class="toolbar"></div><p id="coverage-count" class="muted"></p><div id="coverage-results"></div></div>';
      document.getElementById('coverage-summary')!.innerHTML = [
        ['原文完整索引', summary.tableRows + ' 条表格 / ' + summary.proseFragments + ' 段正文'],
        ['拼多多序列化', summary.pddSlots + ' / 46 槽，含 7 个条件槽'],
        ['当前模板', summary.selectedTemplates + ' / ' + summary.totalTemplates + ' 个'],
        ['模板字段盘点', summary.sourceFields + ' 个路径；逐字段区分来源与映射']
      ]
        .map(([label, value]) => '<div class="panel"><small class="muted">' + esc(label) + '</small><h2>' + esc(value) + '</h2></div>')
        .join('');
      const sources = document.getElementById('coverage-sources')!;
      sources.innerHTML =
        '<h2>四份来源 · ' +
        esc(coverage.sourceRevision) +
        '</h2>' +
        coverage.reports
          .map(
            (r: any) =>
              '<details><summary>' +
              esc(r.label) +
              ' · ' +
              esc(r.versions) +
              ' · ' +
              r.rowCount +
              ' 条 / ' +
              r.proseCount +
              ' 段</summary><p><a target="_blank" rel="noopener noreferrer" href="' +
              esc(r.url) +
              '">查看原报告</a></p><small>HTTP ' +
              r.httpStatus +
              ' · SHA-256 ' +
              esc(r.sha256) +
              '</small><pre>' +
              esc(r.visibleText) +
              '</pre></details>'
          )
          .join('');
      const controls = document.getElementById('coverage-controls')!;
      const chooser = (label: string, options: any[], value: string, onchange: (value: string) => any) => {
        const el = element(
          '<label><span>' +
            esc(label) +
            '</span><select>' +
            options
              .map(o => '<option value="' + esc(o.id) + '" ' + (o.id === value ? 'selected' : '') + '>' + esc(o.name) + '</option>')
              .join('') +
            '</select></label>'
        );
        el.querySelector('select')!.onchange = e =>
          Promise.resolve(onchange((e.target as HTMLSelectElement).value)).catch(e => toast(e.message));
        controls.append(el);
      };
      chooser('模板', [{ id: '', name: '全部模板' }, ...coverage.templates], templateId, async value => {
        const next = await api('fingerprint-coverage' + (value ? '?templateId=' + encodeURIComponent(value) : ''));
        templateId = value;
        coverage = next;
        draw();
      });
      chooser('报告', [{ id: '', name: '全部业务' }, ...coverage.reports.map((r: any) => ({ id: r.name, name: r.label }))], app, value => {
        app = value;
        results();
      });
      chooser(
        '来源 / 能力',
        [{ id: '', name: '全部' }, ...Object.entries(coverage.modes).map(([id, name]) => ({ id, name }))],
        mode,
        value => {
          mode = value;
          results();
        }
      );
      const input = document.createElement('input');
      input.placeholder = '搜索字段、API、原文 ID 或缺口';
      input.value = search;
      input.oninput = () => {
        search = input.value;
        results();
      };
      controls.append(input);
      const tabs = document.getElementById('coverage-tabs')!;
      for (const [key, label] of [
        ['items', '指纹与 API 清单'],
        ['fields', '当前模板字段'],
        ['pdd', '拼多多 46 槽'],
        ['source', '全部原文追溯']
      ])
        tabs.append(
          act(
            label,
            () => {
              tab = key;
              draw();
            },
            tab === key ? 'primary' : ''
          )
        );
      tabs.append(
        act('导出完整 JSON', () => {
          const url = URL.createObjectURL(new Blob([JSON.stringify(coverage, null, 2)], { type: 'application/json' }));
          const link = document.createElement('a');
          link.href = url;
          link.download = 'fingerprint-coverage.json';
          link.click();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
        })
      );
      results();
    }
    function results() {
      const destination = document.getElementById('coverage-results')!;
      destination.innerHTML = '';
      const text = (row: any) => !search || JSON.stringify(row).toLowerCase().includes(search.toLowerCase());
      const modeMatch = (row: any) => !mode || row.mode === mode;
      let rows: any[] = [];
      if (tab === 'items') {
        rows = coverage.items.filter((r: any) => text(r) && modeMatch(r) && (!app || r.apps.includes(app)));
        destination.append(
          table(
            ['指纹项 / API', '来源类别', '模板有值 / 选择数', '状态与边界', '追溯'],
            rows,
            r =>
              '<td>' +
              esc(r.terms.join(' / ')) +
              '<small>' +
              esc(r.id) +
              '</small></td><td>' +
              esc(r.category) +
              '<small>' +
              esc(r.modeLabel) +
              '</small></td><td>' +
              (r.paths.length ? r.configured + ' / ' + coverage.summary.selectedTemplates : '不适用') +
              '<small>' +
              esc(r.paths.join(', ')) +
              '</small></td><td>' +
              esc(r.note) +
              '</td>',
            (td, r) =>
              rowActions(td, [
                act(r.references.length + ' 条引用', () =>
                  details(r.id, { ...r, sources: coverage.records.filter((s: any) => r.references.includes(s.id)) })
                )
              ])
          )
        );
      } else if (tab === 'fields') {
        rows = coverage.fields.filter(
          (r: any) =>
            text(r) &&
            modeMatch(r) &&
            (!app || r.itemIds.some((id: string) => coverage.items.some((i: any) => i.id === id && i.apps.includes(app))))
        );
        destination.append(
          table(
            ['模板字段路径', '存在 / 非空 / 模板数', '实际使用方式', '边界'],
            rows,
            r =>
              '<td>' +
              esc(r.path) +
              '</td><td>' +
              r.present +
              ' / ' +
              r.populated +
              ' / ' +
              coverage.summary.selectedTemplates +
              '</td><td>' +
              esc(r.modeLabel) +
              '</td><td>' +
              esc(r.note) +
              '</td>'
          )
        );
      } else if (tab === 'pdd') {
        rows = coverage.pddSlots.filter((r: any) => text(r) && modeMatch(r) && (!app || app === 'pdd'));
        destination.append(
          table(
            ['序号 / 字段', '序列化条件', '来源', '模板有值', '边界'],
            rows,
            r =>
              '<td>' +
              r.number +
              ' · ' +
              esc(r.field) +
              '<small>' +
              esc(r.sourceId) +
              '</small></td><td>' +
              esc(r.condition) +
              '</td><td>' +
              esc(r.modeLabel) +
              '</td><td>' +
              (r.paths.length ? r.configured + ' / ' + coverage.summary.selectedTemplates : '不适用') +
              '</td><td>' +
              esc(r.note) +
              '</td>'
          )
        );
      } else {
        rows = coverage.records.filter(
          (r: any) =>
            text(r) &&
            (!app || r.app === app) &&
            (!mode || r.itemIds.some((id: string) => coverage.items.some((i: any) => i.id === id && i.mode === mode)))
        );
        destination.append(
          table(
            ['原文 ID / 类型', '章节', '完整内容', '关联项'],
            rows,
            r =>
              '<td>' +
              esc(r.id) +
              '<small>' +
              esc(r.kind) +
              '</small></td><td>' +
              esc(r.section) +
              '<small>' +
              esc(r.subsection) +
              '</small></td><td>' +
              r.cells.map((v: string, i: number) => '<div><small>' + esc(r.headers[i] || '') + '</small>' + esc(v) + '</div>').join('') +
              '</td><td>' +
              esc(r.scopeNote) +
              '<small>' +
              esc(r.itemIds.join(', ')) +
              '</small></td>'
          )
        );
      }
      document.getElementById('coverage-count')!.textContent = '当前显示 ' + rows.length + ' 项 · 统计为配置与原文覆盖，不表示业务验收通过';
    }
    draw();
  }
  async function load() {
    data = Object.fromEntries(
      await Promise.all(['devices', 'fingerprints', 'packages', 'proxies', 'jobs', 'backups', 'settings'].map(async k => [k, await api(k)]))
    );
    if (!preview || !document.querySelector('iframe.preview')) render();
  }
  function render() {
    shell();
    const c = document.getElementById('content')!;
    if (section === 'coverage') {
      void drawCoverage(c).catch(e => toast(e.message));
      return;
    }
    if (section === 'devices' && current) {
      deviceDetail(c);
      return;
    }
    const panel = element(
      '<div class="panel"><div class="toolbar"><input placeholder="搜索名称、appid、机型或版本" value="' +
        esc(filter) +
        '"><div id="commands"></div></div><div id="list"></div></div>'
    );
    c.append(panel);
    const input = panel.querySelector('input')!;
    input.oninput = () => {
      filter = input.value;
      drawList();
    };
    const commands = panel.querySelector('#commands')!;
    if (section === 'devices') commands.append(act('创建设备', () => editDevice(), 'primary'));
    if (section === 'fingerprints')
      commands.append(
        act('导入 CSV', () => importCsv(), 'primary'),
        act('导入真机采集', () => importCapture()),
        act('新建模板', () => editFingerprint())
      );
    if (section === 'packages')
      commands.append(
        act('导入小程序包', () => importPackage(), 'primary'),
        act('导入任务', async () =>
          details(
            '导入任务',
            (await api('jobs')).filter((j: any) => j.type === 'package-import')
          )
        )
      );
    if (section === 'proxies')
      commands.append(
        act('录入代理', () => editProxy(), 'primary'),
        act('批量导入', () =>
          modal(
            '批量代理',
            '<p>每行一个 HTTP、HTTPS 或 SOCKS5 URL，可包含用户名密码。</p><textarea name="text" required></textarea>',
            async f => details('导入结果', await api('proxies/import', 'POST', values(f)))
          )
        )
      );
    drawList();
  }
  const matching = (r: any) => !filter || JSON.stringify(r).toLowerCase().includes(filter.toLowerCase());
  function drawList() {
    const list = document.getElementById('list')!;
    list.replaceChildren();
    if (section === 'devices')
      list.append(
        table(
          ['名称 / appid', '版本', '指纹', 'wxid', '代理', '状态 / 最近使用', '操作'],
          data.devices.filter(matching),
          r =>
            '<td>' +
            esc(r.name) +
            '<small>' +
            esc(r.appid) +
            '</small></td><td>' +
            esc(r.version) +
            '</td><td>' +
            esc(r.fingerprint?.name) +
            '</td><td>' +
            esc(r.wxid || '未设置') +
            '</td><td>' +
            esc(data.proxies.find((p: any) => p.id === r.proxyId)?.name || '直连') +
            '</td><td>' +
            esc(r.state) +
            '<small>' +
            date(r.lastUsedAt) +
            '</small></td>',
          (td, r) =>
            rowActions(td, [
              act('详情', () => {
                current = r;
                render();
              }),
              act('编辑', () => editDevice(r)),
              act(
                '删除',
                async () => {
                  if (confirm('删除设备及设备数据？')) {
                    await api('devices/' + r.id, 'DELETE');
                    await load();
                  }
                },
                'danger'
              )
            ])
        )
      );
    if (section === 'fingerprints')
      list.append(
        table(
          ['模板 / 机型', '系统 / 微信', '屏幕', '网络 / 内存', '操作'],
          data.fingerprints.filter(matching),
          r =>
            '<td>' +
            esc(r.name) +
            (r.reference
              ? '<small>公开规格与 CSV 参考 · 非真机采集' + (r.reference.editedAfterImport ? ' · 已修改' : '') + '</small>'
              : '') +
            (r.capture
              ? '<small>' +
                esc(r.capture.environment === 'devtools' ? '开发者工具采样' : '真机采样 · 客户端声明') +
                (r.capture.editedAfterImport ? ' · 已手动修改' : '') +
                '<br>' +
                esc(date(r.capture.capturedAt)) +
                '</small>'
              : '') +
            '</td><td>' +
            esc(r.systemInfo.system) +
            '<small>微信 ' +
            esc(r.systemInfo.version) +
            '</small></td><td>' +
            esc(r.systemInfo.screenWidth) +
            ' × ' +
            esc(r.systemInfo.screenHeight) +
            ' @' +
            esc(r.systemInfo.pixelRatio) +
            '</td><td>' +
            esc(r.network) +
            ' / ' +
            esc(r.memorySize) +
            ' MB</td>',
          (td, r) =>
            rowActions(td, [
              act('创建设备', () => editDevice(undefined, r.id)),
              act('编辑', () => editFingerprint(r)),
              ...(r.reference ? [act('参考来源', () => details('参考来源、已核实字段和缺项', r.reference))] : []),
              ...(r.capture ? [act('采集详情', () => details('采集来源与缺项', r.capture))] : []),
              act('复制', async () => {
                await api('fingerprints/' + r.id + '/copy', 'POST', {});
                await load();
              }),
              act('删除', async () => {
                if (confirm('删除模板？已有设备的指纹快照会保留。')) {
                  await api('fingerprints/' + r.id, 'DELETE');
                  await load();
                }
              })
            ])
        )
      );
    if (section === 'packages')
      list.append(
        table(
          ['应用 / appid', '类型 / 版本', '导入时间', '完整性', '运行兼容性', '操作'],
          data.packages.filter(matching),
          r =>
            '<td>' +
            esc(r.name) +
            '<small>' +
            esc(r.appid) +
            '</small></td><td>' +
            esc(r.kind) +
            ' / ' +
            esc(r.version) +
            (r.versionConflict ? '<small>同版本内容冲突</small>' : '') +
            '</td><td>' +
            date(r.importedAt) +
            (r.migratedAt ? '<small>迁移 ' + date(r.migratedAt) + '</small>' : '') +
            '</td><td>' +
            esc(r.state) +
            '<small>' +
            esc(r.error || '') +
            '</small></td><td>' +
            esc(r.validationSummary?.state || '待实测') +
            '</td>',
          (td, r) =>
            rowActions(td, [
              act('版本详情', async () => details('包版本详情', await api('packages/' + r.id))),
              act('删除', async () => {
                if (confirm('删除未使用的包版本？')) {
                  await api('packages/' + r.id, 'DELETE');
                  await load();
                }
              })
            ])
        )
      );
    if (section === 'proxies')
      list.append(
        table(
          ['名称 / 地址', '协议', '设备绑定', '健康', '出口 / 延迟', '操作'],
          data.proxies.filter(matching),
          r =>
            '<td>' +
            esc(r.name) +
            '<small>' +
            esc(r.url) +
            '</small></td><td>' +
            esc(r.protocol) +
            '</td><td>' +
            esc(
              data.devices
                .filter((d: any) => d.proxyId === r.id)
                .map((d: any) => d.name)
                .join('、') || '无'
            ) +
            '</td><td>' +
            esc(r.health) +
            '<small>' +
            esc(r.lastCheck?.error || '') +
            '</small></td><td>' +
            esc(r.lastCheck?.ip || '—') +
            '<small>' +
            esc(r.lastCheck?.latencyMs ?? '—') +
            ' ms</small></td>',
          (td, r) =>
            rowActions(td, [
              act('编辑', () => editProxy(r)),
              act('立即检查', async () => {
                await waitJob(await api('proxies/' + r.id + '/check', 'POST', {}));
                await load();
              }),
              act('历史', async () =>
                details(
                  '巡检历史',
                  (await api('checks')).filter((x: any) => x.proxyId === r.id)
                )
              ),
              act('删除', async () => {
                if (confirm('删除代理？')) {
                  await api('proxies/' + r.id, 'DELETE');
                  await load();
                }
              })
            ])
        )
      );
    if (section === 'mcp') {
      list.innerHTML = '<div class="notice">MCP 服务暂未开放。以下为平台实际能力目录；没有 MCP 连接地址。</div>';
      api('tools')
        .then(v => {
          for (const tool of v.tools) {
            const d = document.createElement('details');
            d.innerHTML =
              '<summary><b>' +
              esc(tool.name) +
              '</b> <span class="badge">' +
              esc(tool.access) +
              '</span> ' +
              esc(tool.description) +
              '</summary><pre>' +
              esc(JSON.stringify({ method: tool.method, path: tool.path, parameters: tool.parameters, example: tool.example }, null, 2)) +
              '</pre>';
            list.append(d);
          }
        })
        .catch(e => toast(e.message));
    }
    if (section === 'settings') settings(list).catch(e => toast(e.message));
  }
  function devicePackageSelect() {
    const packages = data.packages,
      unavailable = packages.filter((p: any) => p.state !== 'ready'),
      apps = new Set(packages.map((p: any) => p.appid)).size;
    return (
      '<div class="package-selector" style="min-width:0;overflow-wrap:anywhere">' +
      select(
        'packageId',
        '1. 小程序及版本',
        packages.map((p: any) => ({
          id: p.id,
          name: p.name + ' · ' + p.appid + ' · ' + p.version + (p.state !== 'ready' ? '（暂不可创建）' : ''),
          disabled: p.state !== 'ready',
          reason: p.state !== 'ready' ? p.error || '包完整性校验未通过' : ''
        }))
      ) +
      '<p id="package-availability" class="muted">共 ' +
      apps +
      ' 个应用 / ' +
      packages.length +
      ' 个版本：' +
      (packages.length - unavailable.length) +
      ' 个可创建，' +
      unavailable.length +
      ' 个暂不可创建。全部版本均已列出。</p>' +
      (unavailable.length
        ? '<details><summary>查看不可用版本及原因（' +
          unavailable.length +
          '）</summary>' +
          unavailable
            .map((p: any) => '<p><b>' + esc(p.name) + ' · ' + esc(p.version) + '</b><br>' + esc(p.error || '包完整性校验未通过') + '</p>')
            .join('') +
          '</details>'
        : '') +
      '</div>'
    );
  }
  function editDevice(d?: any, fingerprintId?: string) {
    modal(
      d ? '编辑设备' : '创建设备',
      '<div class="grid">' +
        (d ? '<p>固定 appid：' + esc(d.appid) + '<br>版本：' + esc(d.version) + '</p>' : devicePackageSelect()) +
        select(
          'fingerprintId',
          '2. 指纹模板',
          d ? [{ id: '__snapshot__', name: '沿用当前设备快照 · ' + d.fingerprint.name }, ...data.fingerprints] : data.fingerprints,
          d ? '__snapshot__' : fingerprintId
        ) +
        field('name', '3. 设备名称', d?.name || '') +
        field('wxid', '微信账号 wxid（可选）', d?.wxid || '') +
        select(
          'networkTransport',
          '业务传输策略',
          [
            { id: 'http-only', name: '仅 HTTP：阻止 WS，通知业务自行回退' },
            { id: 'http-ws-proxy', name: 'HTTP + WebSocket：通过设备绑定代理转发' }
          ],
          d?.networkTransport || 'http-only'
        ) +
        select(
          'connection',
          '4. 业务网络',
          [
            ...(data.settings.requireDeviceProxy ? [] : [{ id: 'direct', name: '直连（明确不使用代理）' }]),
            ...data.proxies.map((p: any) => ({
              ...p,
              name: p.name + ' · 已绑定 ' + data.devices.filter((device: any) => device.proxyId === p.id).length + ' 台（可复用）'
            }))
          ],
          d ? d.proxyId || 'direct' : undefined
        ) +
        '</div><p class="muted">创建后保持停止。同一代理可供多台设备共用；指纹、账号与应用数据分别保存。</p>',
      async f => {
        const b: any = values(f);
        if (b.fingerprintId === '__snapshot__') delete b.fingerprintId;
        b.proxyId = b.connection === 'direct' ? null : b.connection;
        b.direct = b.connection === 'direct';
        delete b.connection;
        await api('devices' + (d ? '/' + d.id : ''), d ? 'PUT' : 'POST', b);
      }
    );
  }
  function editFingerprint(r?: any) {
    modal(
      r ? '编辑指纹快照来源' : '新建指纹模板',
      field('name', '名称', r?.name) +
        field('userAgent', 'User-Agent', r?.userAgent) +
        field('network', '网络类型', r?.network || 'wifi') +
        field('memorySize', '内存 MB', r?.memorySize || '4096', 'number') +
        '<label><span>系统信息 JSON</span><textarea name="systemInfo" required>' +
        esc(
          JSON.stringify(
            r?.systemInfo || {
              brand: 'iPhone',
              model: 'iPhone 13',
              system: 'iOS 15.0',
              platform: 'ios',
              screenWidth: 390,
              screenHeight: 844,
              pixelRatio: 3,
              statusBarHeight: 47,
              version: '8.0.50'
            },
            null,
            2
          )
        ) +
        '</textarea><small>可选状态：brightness（0–1）、isCharging、location（latitude/longitude/type，type 为 wgs84 或 gcj02）、wifi（SSID/BSSID）、localIPAddress（localip/netmask）、isOpenAccessibility。未配置定位、本地 IP 和 Wi-Fi 详情时会明确失败；微信原生认证与录屏能力在浏览器不可用。</small></label>',
      async f => {
        const v: any = values(f);
        v.systemInfo = JSON.parse(v.systemInfo);
        await api('fingerprints' + (r ? '/' + r.id : ''), r ? 'PUT' : 'POST', v);
      }
    );
  }
  function importCsv() {
    const d = modal(
      '导入指纹 CSV',
      '<p>四列：user_agent、system_info、network、memory_size</p><input name="file" type="file" accept=".csv"><pre id="preflight">请先选择 CSV 查看预检结果。</pre>',
      async f => {
        const file = (f.elements.namedItem('file') as HTMLInputElement).files?.[0];
        if (!file) throw new Error('请选择 CSV');
        const result = await api('fingerprints/import', 'POST', { csv: await file.text(), source: file.name });
        details('导入结果', result);
      }
    );
    d.querySelector('input')!.onchange = async e => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file)
        try {
          d.querySelector('pre')!.textContent = JSON.stringify(
            await api('fingerprints/preview', 'POST', { csv: await file.text() }),
            null,
            2
          );
        } catch (e) {
          toast((e as Error).message);
        }
    };
  }
  function importCapture() {
    let checked: any;
    const d = modal(
      '导入真机采集',
      '<p>从自有小程序真机采集页导出 JSON，或粘贴同格式 API 采集结果。先预检，再保存为独立模板；已有设备不会自动改变。</p>' +
        '<p class="muted">采集示例：仓库 examples/device-capture。来源是客户端声明，不是硬件认证。位置、Wi-Fi、IP 是采集时快照；传感器、录屏事件和微信身份仍需实时来源。</p>' +
        field('name', '模板名称（可选）') +
        '<label><span>JSON 文件（可选）</span><input name="file" type="file" accept=".json,application/json"></label>' +
        '<label><span>采集 JSON</span><textarea required name="capture" placeholder="粘贴 wxa-device-capture JSON"></textarea></label>' +
        '<button type="button" id="capture-check">预检采集</button><pre id="capture-result">尚未预检</pre>',
      async f => {
        const v = values(f);
        if (checked !== String(v.capture)) throw new Error('请先预检当前采集内容');
        await api('fingerprints/capture/import', 'POST', { capture: JSON.parse(String(v.capture)), name: v.name });
      }
    );
    const text = d.querySelector<HTMLTextAreaElement>('textarea')!;
    d.querySelector<HTMLInputElement>('input[type=file]')!.onchange = async e => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file) {
        text.value = await file.text();
        checked = undefined;
      }
    };
    d.querySelector<HTMLButtonElement>('#capture-check')!.onclick = async () => {
      checked = undefined;
      try {
        const result = await api('fingerprints/capture/preview', 'POST', { capture: JSON.parse(text.value) });
        checked = text.value;
        d.querySelector('pre')!.textContent = JSON.stringify(
          {
            model: result.systemInfo.model,
            network: result.network,
            memorySize: result.memorySize,
            coordinates: Object.keys(result.systemInfo.locations || {}),
            wifi: !!result.systemInfo.wifi,
            localIPAddress: !!result.systemInfo.localIPAddress,
            capture: result.capture
          },
          null,
          2
        );
      } catch (e) {
        d.querySelector('pre')!.textContent = (e as Error).message;
      }
    };
  }
  function editProxy(r?: any) {
    modal(
      r ? '编辑代理' : '录入代理',
      field('name', '名称', r?.name) +
        field('url', 'HTTP / HTTPS / SOCKS5 URL', r?.url || '') +
        field('username', '用户名（留空保留现有）') +
        field('password', '密码（留空保留现有）', '', 'password'),
      async f => {
        const b: any = values(f);
        if (!b.username) delete b.username;
        if (!b.password) delete b.password;
        await api('proxies' + (r ? '/' + r.id : ''), r ? 'PUT' : 'POST', b);
      }
    );
  }
  async function waitJob(job: any) {
    toast('任务执行中：' + job.id);
    for (let i = 0; i < 600; i++) {
      await new Promise(r => setTimeout(r, 500));
      job = await api('jobs/' + job.id);
      toast('任务 ' + job.id + ' · ' + (job.phase || job.state));
      if (job.state === 'failed') throw new Error(job.error);
      if (job.state === 'completed') {
        toast('任务完成');
        return job.result;
      }
    }
    throw new Error('任务仍在后台执行，可在导入任务查看');
  }
  function importPackage() {
    modal(
      '导入小程序包',
      field('name', '应用名称') +
        field('appid', 'appid') +
        field('version', '版本') +
        field('projectPath', '服务器已有项目 / 备份归档路径') +
        '<label><span>或上传文件（wxapkg、pagesidx、归档，可多选）</span><input type="file" multiple name="files"></label><label><span>包 manifest（可选；使用现有导入器格式）</span><textarea name="manifest" placeholder="可填写 main 与分包路径"></textarea></label>',
      async f => {
        const b: any = values(f);
        delete b.files;
        if (!b.manifest) delete b.manifest;
        else b.manifest = JSON.parse(b.manifest);
        const files = (f.elements.namedItem('files') as HTMLInputElement).files;
        if (files?.length) {
          b.files = [];
          for (const file of Array.from(files)) {
            const bytes = new Uint8Array(await file.arrayBuffer());
            let binary = '';
            for (let i = 0; i < bytes.length; i += 32768) binary += String.fromCharCode(...bytes.subarray(i, i + 32768));
            b.files.push({ name: file.name, data: btoa(binary) });
          }
        }
        await waitJob(await api('packages/import', 'POST', b));
      }
    );
  }
  async function start(d: any) {
    lifecycleBusy(true);
    try {
      const result = await api('devices/' + d.id + '/start', 'POST', { owner, managerOrigin: location.origin });
      preview = { ...result, url: result.isolatedUrl, id: d.id };
      current = d;
      await load();
    } finally {
      lifecycleBusy(false);
    }
  }
  function deviceDetail(c: HTMLElement) {
    const d = data.devices.find((x: any) => x.id === current.id);
    if (!d) {
      current = null;
      render();
      return;
    }
    current = d;
    const p = element(
      '<div class="panel"><div class="toolbar"><h2>' +
        esc(d.name) +
        '</h2><span>' +
        esc(d.appid) +
        ' · ' +
        esc(d.version) +
        ' · ' +
        esc(d.state) +
        ' · ' +
        (d.previewParticipants || 0) +
        ' 个共享预览' +
        '</span></div><p class="muted">共享预览：多人可同时打开和操作；关闭本页不影响其他人。停止或重启所有预览会影响所有参与者。</p><div id="buttons" class="toolbar"></div><div id="preview"></div></div>'
    );
    c.append(p);
    const b = p.querySelector('#buttons')!;
    b.append(
      act('返回列表', async () => {
        await stop();
        current = null;
        await load();
      }),
      act(
        '打开预览',
        async () => {
          await stop();
          await start(d);
        },
        'primary'
      ),
      act('停止 / 关闭预览', async () => {
        await stop();
        await load();
      }),
      act('停止所有预览', async () => {
        await stop();
        await api('devices/' + d.id + '/stop', 'POST', {});
        await load();
      }),
      act('重启所有预览', async () => {
        await stop();
        const result = await api('devices/' + d.id + '/restart', 'POST', { owner, managerOrigin: location.origin });
        preview = { ...result, url: result.isolatedUrl, id: d.id };
        await load();
      }),
      act('编辑', () => editDevice(d)),
      act('环境模拟', () =>
        modal(
          '设备环境模拟',
          '<p>定位使用绑定代理出口的城市估计；局域网 IP 为随机模拟值，保存后保持稳定。录屏状态固定为 off。请先停止设备。</p>' +
            '<label class="check"><input type="checkbox" name="proxyLocation" ' +
            (d.environment?.proxyLocation ? 'checked' : '') +
            '>定位匹配代理出口（启动时查询，失败则不启动）</label>' +
            '<label class="check"><input type="checkbox" name="randomLocalIP" ' +
            (d.environment?.localIPAddress ? 'checked' : '') +
            '>随机局域网 IP</label>' +
            '<p>录屏状态：off（固定模拟值）</p><pre>' +
            esc(JSON.stringify(d.environment || {}, null, 2)) +
            '</pre>',
          async f => {
            await api('devices/' + d.id + '/environment', 'POST', {
              ...Object.fromEntries(
                ['proxyLocation', 'randomLocalIP'].map(k => [k, (f.elements.namedItem(k) as HTMLInputElement).checked])
              ),
              randomRecording: false
            });
            await load();
          }
        )
      ),
      act('升级版本', () =>
        modal(
          '升级包版本',
          select(
            'packageId',
            '选择同一 appid 的可用版本',
            data.packages
              .filter((p: any) => p.appid === d.appid && p.state === 'ready')
              .map((p: any) => ({ id: p.id, name: p.version + ' · ' + p.id.slice(0, 8) }))
          ) + '<p>升级前自动备份设备数据。请先停止预览。</p>',
          async f => {
            await api('devices/' + d.id + '/upgrade', 'POST', values(f));
          }
        )
      ),
      act('流量列表', async () => details('设备业务 HTTP / WebSocket 流量', await api('devices/' + d.id + '/traffic'))),
      act('运行错误', async () => details('设备运行错误', await api('devices/' + d.id + '/errors'))),
      act('存储', async () => details('设备存储', await api('devices/' + d.id + '/storage'))),
      act('清空数据', async () => {
        if (confirm('备份后清空设备存储、Cookie 和文件？')) {
          await api('devices/' + d.id + '/reset-storage', 'POST', {});
          await load();
        }
      }),
      act('恢复备份', () =>
        modal(
          '恢复设备备份',
          select(
            'backupId',
            '备份',
            data.backups.filter((b: any) => b.deviceId === d.id).map((b: any) => ({ id: b.id, name: date(b.createdAt) }))
          ),
          async f => {
            await api('devices/' + d.id + '/restore', 'POST', values(f));
          }
        )
      )
    );
    if (preview?.id === d.id) {
      const area = p.querySelector('#preview')!;
      const bar = element(
        '<div class="toolbar"><input id="pagePath" placeholder="默认启动页，或输入页面路径"><button id="openPath">打开页面</button><a id="inspector" target="_blank" rel="noopener">开发者面板 / 流量 / 运行错误</a></div>'
      );
      area.append(bar);
      bar.querySelector('a')!.href = preview.url + '__wxa-inspector__/';
      const iframe = document.createElement('iframe');
      iframe.className = 'preview';
      iframe.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-downloads');
      iframe.allow = 'clipboard-read; clipboard-write';
      iframe.src = preview.url;
      area.append(iframe);
      bar.querySelector('button')!.onclick = () => {
        void previewCommand('open-path', (bar.querySelector('input') as HTMLInputElement).value).catch(e => toast(e.message));
      };
    } else p.querySelector('#preview')!.innerHTML = '<p class="muted">设备已停止。点击打开预览后才执行业务代码。</p>';
  }
  async function settings(el: HTMLElement) {
    const s = await api('settings');
    el.innerHTML =
      '<form class="grid">' +
      field('username', '管理员账号', s.username) +
      field('baseLibVersion', '默认基础库', s.baseLibVersion) +
      field('importDirectory', '默认导入目录', s.importDirectory || '') +
      field('codeUrl', '统一 code API URL', s.codeApi.url) +
      select(
        'codeMethod',
        'code API 方法',
        [
          { id: 'POST', name: 'POST' },
          { id: 'GET', name: 'GET' }
        ],
        s.codeApi.method
      ) +
      field('codePath', '响应 code 字段路径', s.codeApi.codePath) +
      select(
        'codeWxidMode',
        'code API 账号模式',
        [
          { id: 'required', name: '传入 wxid 和 appid' },
          { id: 'appid', name: '仅 appid（账号由 code 服务分配）' }
        ],
        s.codeApi.requireWxid ? 'required' : 'appid'
      ) +
      field('codeTimeoutMs', 'code API 超时（毫秒，最大 120000）', s.codeApi.timeoutMs, 'number') +
      select(
        'codeTlsMode',
        'code API 证书验证',
        [
          { id: 'strict', name: '验证 HTTPS 证书' },
          { id: 'insecure', name: '兼容未受信任证书（仅此 code 服务）' }
        ],
        s.codeApi.allowInsecureTls ? 'insecure' : 'strict'
      ) +
      field('codeHeaders', 'code API 请求头 JSON（留空保留）', '', 'password') +
      field('checkUrl', '出口 IP 巡检地址', s.checkUrl) +
      field('checkIntervalMs', '巡检间隔（毫秒）', s.checkIntervalMs, 'number') +
      field('checkTimeoutMs', '巡检超时（毫秒）', s.checkTimeoutMs, 'number') +
      field('checkConcurrency', '巡检并发', s.checkConcurrency, 'number') +
      field('maxPreviews', '同时预览上限', s.maxPreviews, 'number') +
      field('logRetentionDays', '日志保留天数', s.logRetentionDays, 'number') +
      field('password', '修改管理员密码（留空不修改）', '', 'password') +
      '<div class="actions"><button class="primary" type="submit">保存设置</button></div></form><p class="muted">代理凭据及 code API 密钥仅保存于服务端。修改运行设置前请停止全部预览。</p>';
    el.querySelector('form')!.onsubmit = async e => {
      e.preventDefault();
      try {
        const v: any = values(e.target as HTMLFormElement);
        v.codeApi = {
          url: v.codeUrl,
          method: v.codeMethod,
          codePath: v.codePath,
          requireWxid: v.codeWxidMode === 'required',
          timeoutMs: Number(v.codeTimeoutMs),
          allowInsecureTls: v.codeTlsMode === 'insecure'
        };
        if (v.codeHeaders) v.codeApi.headers = JSON.parse(v.codeHeaders);
        delete v.codeUrl;
        delete v.codeMethod;
        delete v.codePath;
        delete v.codeHeaders;
        delete v.codeWxidMode;
        delete v.codeTimeoutMs;
        delete v.codeTlsMode;
        await api('settings', 'PUT', v);
        toast('设置已保存');
      } catch (e) {
        toast((e as Error).message);
      }
    };
    el.append(
      act('创建平台备份', async () => {
        await api('settings/backup', 'POST', {});
        await load();
      }),
      act('恢复平台备份', () =>
        modal(
          '恢复平台备份',
          select(
            'backupId',
            '选择备份',
            data.backups.filter((b: any) => b.kind === 'platform').map((b: any) => ({ id: b.id, name: date(b.createdAt) }))
          ) + '<p>恢复前会再次备份当前状态。</p>',
          async f => {
            await api('settings/restore', 'POST', values(f));
          }
        )
      )
    );
  }
  async function boot() {
    if (!(await authenticate())) return;
    section = names[location.hash.slice(1)] ? location.hash.slice(1) : 'devices';
    await load();
    const id = new URLSearchParams(location.search).get('device');
    if (id && data.devices.some((d: any) => d.id === id)) {
      current = data.devices.find((d: any) => d.id === id);
      render();
    }
  }
  window.addEventListener('hashchange', async () => {
    try {
      await stop();
      current = null;
      filter = '';
      section = names[location.hash.slice(1)] ? location.hash.slice(1) : 'devices';
      await load();
    } catch (e) {
      toast((e as Error).message);
    }
  });
  window.addEventListener('pagehide', () => {
    // Normal stop waits for persistence; an abrupt close keeps the last confirmed snapshot.
    // Release only this participant; keep other shared previews running.
    if (preview)
      navigator.sendBeacon(
        '/api/platform/v1/devices/' + preview.id + '/release',
        new Blob([JSON.stringify({ owner, lease: preview.lease })], { type: 'application/json' })
      );
  });
  boot().catch(e => toast(e.message));
}
