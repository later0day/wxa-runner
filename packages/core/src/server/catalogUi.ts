export function catalogHtml(): string {
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>业务工作台 · wxa-runner</title><style>
*{box-sizing:border-box}body{margin:0;font:14px/1.5 system-ui,sans-serif;color:#172235;background:#f3f5f8}button,input,select{font:inherit}button,a{cursor:pointer}header{height:72px;background:white;border-bottom:1px solid #dde3eb;display:flex;align-items:center;gap:20px;padding:12px 24px}h1{font-size:20px;margin:0}header span{color:#667388}header a{color:#2456d9;text-decoration:none}main{display:grid;grid-template-columns:280px 1fr;height:calc(100vh - 72px)}aside{background:#fff;border-right:1px solid #dde3eb;padding:16px;display:flex;flex-direction:column;gap:12px;overflow:hidden}input,select{padding:9px 11px;border:1px solid #d2dae6;border-radius:8px;background:#fff;color:inherit;width:100%}#apps{overflow:auto;display:flex;flex-direction:column;gap:5px}.app{border:1px solid transparent;background:transparent;border-radius:9px;padding:10px;text-align:left;display:flex;flex-direction:column;gap:3px}.app:hover{background:#f3f6fc}.app.selected{background:#edf3ff;border-color:#9db8ff}.app small{color:#758196}.app.blocked small{color:#a35027}section{min-width:0;display:flex;flex-direction:column}.controls{display:flex;align-items:center;gap:12px;padding:14px 20px;background:white;border-bottom:1px solid #dde3eb}.controls strong{font-size:16px}.controls small{color:#6b778b}#status{margin-left:auto;color:#61718a}.action{border:1px solid #d2dae6;border-radius:7px;background:white;padding:6px 12px;color:#2456d9;text-decoration:none}.routes{display:flex;gap:10px;padding:10px 20px}.routes input{max-width:650px}.preview{position:relative;flex:1;min-height:0}iframe{width:100%;height:100%;border:0}#empty{padding:40px;max-width:780px;white-space:pre-wrap}details{padding:8px 0;border-top:1px solid #edf0f5}summary{cursor:pointer}label{display:block;font-size:12px;color:#61718a;margin:10px 0 5px}#login-state{font-size:12px;color:#61718a}#report{max-height:35vh;overflow:auto;font:12px/1.6 monospace;white-space:pre-wrap;padding:0 20px;margin:0;background:white}#count{font-size:12px;color:#758196}@media(max-width:760px){main{grid-template-columns:190px 1fr}header{padding:12px}aside{padding:10px}.controls{flex-wrap:wrap;padding:10px}.routes{padding:10px}}
</style><style>#empty{position:absolute;z-index:2;top:12px;left:12px;right:12px;padding:18px;background:#fff;border:1px solid #dde3eb;border-radius:8px;box-shadow:0 2px 12px #0001}</style></head><body><header><h1>业务工作台</h1><span>wxa-runner 0.11</span><span id="count"></span></header>
<main><aside><input id="search" aria-label="搜索业务" placeholder="搜索名称或 appid"><div id="apps"></div>
<details open><summary>统一登录</summary><p id="login-state">读取 code API 配置…</p><label for="wxid">微信账号 wxid</label><input id="wxid" placeholder="用于 code API 获取登录 code"><p id="login-note">切换业务时自动使用对应 appid。</p></details></aside>
<section><div class="controls"><div><strong id="name">选择业务</strong><br><small id="identity"></small></div><span id="status"></span><button class="action" id="refresh">刷新预览</button><a class="action" id="inspector" target="_blank">开发者面板</a><button class="action" id="validation">验证结果</button></div>
<div class="routes"><input id="route" list="pages" aria-label="指定页面" placeholder="默认启动页，或输入页面路径"><datalist id="pages"></datalist><button class="action" id="open-route">打开页面</button></div>
<div class="preview"><div id="empty">正在读取业务目录…</div><iframe id="preview" title="小程序预览" hidden></iframe></div><pre id="report" hidden></pre></section></main>
<script>(${catalogClient.toString()})();</script></body></html>`;
}

function catalogClient() {
  const $ = (id: string) => document.getElementById(id) as any;
  let apps: any[] = [];
  let selected: any;
  let generation = 0;
  let preview = $('preview') as HTMLIFrameElement;
  let pending: AbortController | undefined;
  let startupTimer: ReturnType<typeof setTimeout> | undefined;
  const report = $('report');
  function render() {
    const filter = $('search').value.trim().toLowerCase();
    $('apps').replaceChildren();
    for (const app of apps.filter(item => (item.name + item.appid).toLowerCase().includes(filter))) {
      const button = document.createElement('button');
      button.className = 'app' + (app.appid === selected?.appid ? ' selected' : '') + (app.state === 'blocked' ? ' blocked' : '');
      button.dataset.appid = app.appid;
      const name = document.createElement('span');
      name.textContent = app.name;
      const info = document.createElement('small');
      info.textContent =
        app.state === 'ready'
          ? 'v' + app.version + (app.kind === 'minigame' ? ' · 小游戏' : ' · ' + app.pages + ' 页')
          : '待处理 · ' + (app.kind === 'minigame' ? '小游戏' : '包不完整');
      button.append(name, info);
      if (app.declaredPlugins > app.cachedPlugins) {
        const plugins = document.createElement('small');
        plugins.textContent = '插件缓存 ' + app.cachedPlugins + '/' + app.declaredPlugins + '，仍缺代码';
        button.append(plugins);
      }
      if (app.kind === 'minigame' && app.validation) {
        const check = document.createElement('small');
        check.textContent = (app.validation.draws ? '已绘制画面' : '尚未绘制画面') + ' · 异常 ' + (app.validation.errors || 0);
        button.append(check);
      }
      if (app.validation?.total) {
        const check = document.createElement('small');
        check.textContent =
          (app.validation.state === 'startup-visible' ? '首屏有内容' : '首屏待修复') +
          ' · 加载 ' +
          app.validation.passed +
          '/' +
          app.validation.total;
        button.append(check);
      }
      button.onclick = () => reopen(app);
      $('apps').append(button);
    }
  }
  function reopen(app: any, route = '', push = true) {
    ++generation;
    pending?.abort();
    clearTimeout(startupTimer);
    sessionStorage.setItem('wxa:catalog:search', $('search').value);
    sessionStorage.setItem('wxa:catalog:scroll', String($('apps').scrollTop));
    const url = new URL('/', location.href);
    url.searchParams.set('app', app.appid);
    if (route) url.searchParams.set('path', route);
    $('status').textContent = '启动中';
    $('empty').hidden = false;
    $('empty').textContent = '正在切换到 ' + app.name + '…';
    preview.hidden = true;
    // 业务切换同时重建工作台文档，释放旧启动检查捕获的跨 iframe 对象。
    // 用 reload 避免把整套旧基础库文档放入前进后退缓存；服务端构建仍然复用。
    // 先让旧 iframe 完成一次空文档导航，结束其 SDK、Worker 和请求。
    // 仅 remove/立即改成新 URL 会让新旧上下文在同一轮加载里重叠。
    let finished = false;
    let fallback: ReturnType<typeof setTimeout>;
    const finish = () => {
      if (finished) return;
      finished = true;
      clearTimeout(fallback);
      preview.remove();
      if (push) history.pushState({}, '', url);
      else history.replaceState({}, '', url);
      setTimeout(() => location.reload(), 0);
    };
    preview.addEventListener('load', finish, { once: true });
    fallback = setTimeout(finish, 1000);
    preview.src = 'about:blank';
  }
  async function select(app: any, updateHistory = true, route = '') {
    const id = ++generation;
    pending?.abort();
    pending = new AbortController();
    selected = app;
    // 切换时释放旧文档树，尚未完成的启动检查也不能继续操作新业务。
    const next = document.createElement('iframe');
    next.id = 'preview';
    next.title = '小程序预览';
    next.hidden = true;
    preview.replaceWith(next);
    preview = next;
    $('empty').hidden = false;
    $('empty').textContent = app.state === 'ready' ? '正在启动 ' + app.name + '…' : app.error;
    $('name').textContent = app.name;
    $('identity').textContent = app.appid + ' · v' + app.version;
    $('status').textContent = app.state === 'ready' ? '启动中' : '待处理';
    $('route').value = route;
    $('pages').replaceChildren();
    report.hidden = true;
    $('inspector').href = '/__apps__/' + app.appid + '/__wxa-inspector__/';
    if (updateHistory) history.pushState({}, '', '/?app=' + app.appid);
    render();
    if (app.state !== 'ready') return;
    try {
      const response = await fetch('/__apps__/' + app.appid + '/__wxa__/app-info.json?summary=1', { signal: pending.signal });
      const info = await response.json();
      if (!response.ok || info.buildError || info.appid !== app.appid) throw new Error(info.buildError || info.error || '业务启动失败');
      if (id !== generation) return;
      for (const path of info.pages) {
        const option = document.createElement('option');
        option.value = path;
        $('pages').append(option);
      }
      preview.src = '/__apps__/' + app.appid + '/' + (route ? '?path=' + encodeURIComponent(route) : '');
      preview.hidden = false;
      const started = Date.now();
      const deadline = started + 125000;
      let watchedApi: any;
      let ready = false;
      let readyAt = 0;
      const message = (text: string) => {
        $('empty').textContent = text;
        $('empty').hidden = false;
      };
      const check = () => {
        if (id !== generation) return;
        const win = preview.contentWindow as any;
        if (win?.__wxaStartupError) {
          $('status').textContent = '启动失败';
          message(app.name + ' 启动失败：' + win.__wxaStartupError);
          return;
        }
        const game = win?.__wxa_game__;
        if (info.kind === 'minigame' && game) {
          $('empty').hidden = true;
          $('status').textContent = game.errors.length
            ? '小游戏加载异常，查看画面内详情'
            : game.entryExecuted
              ? game.draws
                ? '小游戏已绘制画面'
                : '小游戏入口已执行 · 画面待验证'
              : '小游戏启动中';
          if (Date.now() < deadline) startupTimer = setTimeout(check, 500);
          return;
        }
        const api = win?.__wxa_test_api__;
        if (api && api !== watchedApi) {
          watchedApi = api;
          api.ready.then(() => {
            ready = true;
            readyAt = Date.now();
          });
        }
        if (ready) {
          const view = win.document.querySelector('iframe[data-current]')?.contentDocument;
          const visible =
            view?.body?.innerText?.trim() ||
            Array.from(view?.querySelectorAll('img,canvas,svg') || []).some((el: any) => {
              const box = el.getBoundingClientRect();
              return box.width > 1 && box.height > 1;
            });
          if (visible) {
            $('empty').hidden = true;
            $('status').textContent = app.validation?.passed < app.validation?.total ? '已启动 · 部分加载检查未通过' : '已启动';
            return;
          }
          if (Date.now() - readyAt > 5000) {
            $('status').textContent = '已启动 · 当前页面为空';
            const error = api
              .errors()
              .filter((item: any) => !item.api)
              .at(-1)?.message;
            message(
              app.name +
                ' 的逻辑层已就绪，但当前页面没有可见内容。' +
                (error ? '最近错误：' + error : '请打开开发者面板查看运行错误和网络请求。')
            );
          }
        } else {
          const seconds = Math.floor((Date.now() - started) / 1000);
          message('正在启动 ' + app.name + '（' + seconds + ' 秒）…' + (api ? '正在加载基础库和业务代码。' : '正在加载运行器。'));
        }
        if (Date.now() < deadline) startupTimer = setTimeout(check, 500);
        else {
          $('status').textContent = '启动超时';
          message(app.name + ' 启动超时，请查看开发者面板中的资源加载和运行错误，然后刷新预览重试。');
        }
      };
      check();
    } catch (error) {
      if (id === generation) {
        $('status').textContent = '启动失败';
        $('empty').textContent = (error as Error).message;
      }
    }
  }
  $('search').value = sessionStorage.getItem('wxa:catalog:search') || '';
  $('search').oninput = render;
  $('wxid').value = localStorage.getItem('wxa:code-api:wxid') || '';
  $('wxid').onchange = () => {
    localStorage.setItem('wxa:code-api:wxid', $('wxid').value.trim());
    $('login-note').textContent = '账号已保存，刷新预览后使用新账号登录。';
  };
  $('refresh').onclick = () => {
    if (selected) reopen(selected, '', false);
  };
  $('open-route').onclick = () => {
    if (selected?.state === 'ready') reopen(selected, $('route').value.trim(), false);
  };
  $('validation').onclick = async () => {
    if (!selected) return;
    report.hidden = !report.hidden;
    if (report.hidden) return;
    const response = await fetch('/__catalog__/reports/' + selected.appid);
    report.textContent = JSON.stringify(await response.json(), null, 2);
  };
  window.onpopstate = () => location.reload();
  fetch('/__catalog__/apps')
    .then(response => response.json())
    .then(data => {
      apps = data.apps;
      $('count').textContent = apps.filter(item => item.state === 'ready').length + ' / ' + apps.length + ' 个业务包已导入';
      $('login-state').textContent = data.login.configured
        ? 'code API 已配置；真实登录结果以服务返回为准。'
        : 'code API 待配置；当前可以检查未登录页面。';
      if (!$('wxid').value && data.login.defaultWxid) {
        $('wxid').value = data.login.defaultWxid;
        localStorage.setItem('wxa:code-api:wxid', data.login.defaultWxid);
      }
      const preferred = new URLSearchParams(location.search).get('app') || 'wx336dcaf6a1ecf632';
      const app = apps.find(item => item.appid === preferred) || apps.find(item => item.state === 'ready') || apps[0];
      if (app) {
        select(app, false, new URLSearchParams(location.search).get('path') || '');
        $('apps').scrollTop = Number(sessionStorage.getItem('wxa:catalog:scroll') || 0);
      } else $('empty').textContent = '目录中还没有业务包。';
    })
    .catch(error => {
      $('empty').textContent = error.message;
    });
}
