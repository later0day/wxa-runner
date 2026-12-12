import { prepareDeviceSession } from './deviceSession';
import { createGameGlobal, gameScriptScope } from './gameGlobal';
import { hookConsole } from './consoleHook';
import { installTransportFallbacks } from './networkTransport';
import { installTrafficPanel } from './host/ui/TrafficPanel';
import { appUrl } from './appUrl';
import { labelScriptSource, scriptSourceUrl } from './scriptSource';
import { fileSession } from './fileSession';
import { ApiRegistry, fail, ok } from './host/api/registry';
import { createSystemApis } from './host/api/system';
import { createStorageApis, MiniProgramStorage } from './host/api/storage';
import { createFileSystemApis } from './host/api/fs';
import { createMiscApis } from './host/api/misc';
import { createNetworkApis, RequestLog } from './host/api/network';
import { createAudioApis } from './host/api/audio';
import { PROXY_PREFIX, toServerPath } from './networkPanel';

const g = window as any;
const dom = document;
const NativeWasm = WebAssembly;
const nativeEval = g.eval;
const nativeCreateElement = dom.createElement.bind(dom);
const nativeAppend = dom.head.appendChild.bind(dom.head);
const nativeBody = dom.body;
const NativeXHR = XMLHttpRequest;
const nativeFetch = fetch.bind(window);
function readSync(url: string) {
  const xhr = new NativeXHR();
  xhr.open('GET', appUrl(url), false);
  xhr.send();
  if (xhr.status !== 200) throw new Error(`加载 ${scriptSourceUrl(url)} 失败：HTTP ${xhr.status}`);
  return xhr.responseText;
}
function runGameScript(url: string, code: string) {
  const script = nativeCreateElement('script');
  script.text = labelScriptSource(code, url);
  nativeAppend(script);
}
const nativeRaf = requestAnimationFrame.bind(window);
const nativeImage = Image;
const state = {
  kind: 'minigame',
  appid: '',
  phase: 'loading',
  entryExecuted: false,
  draws: 0,
  loaded: [] as string[],
  errors: [] as string[],
  errorDetails: [] as string[],
  diagnostics: [] as string[],
  login: { status: 'idle' as 'idle' | 'pending' | 'failed' | 'succeeded', message: '' },
  missingApis: [] as string[],
  unavailableApis: [{ api: 'createPageManager', reason: 'Requires the WeChat native half-screen page host' }],
  pluginReports: [] as Array<{
    provider: string;
    key: string;
    value: string;
    immediately: boolean;
    destination: 'runner-local';
    timestamp: number;
  }>,
  requests: [] as unknown[]
};
g.__wxa_game__ = state;
const panel = dom.createElement('aside');
panel.style.cssText =
  'position:fixed;bottom:56px;left:8px;right:8px;z-index:2147483647;max-height:35vh;overflow:auto;background:#172033eF;color:white;padding:12px;border-radius:10px;font:13px/1.6 sans-serif;white-space:pre-wrap';
dom.body.appendChild(panel);
const reloadPreview = nativeCreateElement('button');
reloadPreview.textContent = '重新加载预览';
reloadPreview.type = 'button';
reloadPreview.style.cssText = 'display:block;margin-top:10px;padding:6px 12px;cursor:pointer';
reloadPreview.title = '取码服务恢复后，重新加载当前预览；已保存的数据保留';
reloadPreview.addEventListener('click', () => window.location.reload());
dom.body.style.cssText = 'margin:0;overflow:hidden;background:#111827';
const sheet = nativeCreateElement('style');
sheet.textContent = '#game-canvas{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;display:block}';
nativeAppend(sheet);
function update() {
  state.requests = requests.list();
  const loginBlocked = state.login.status === 'failed';
  const loginPending = state.login.status === 'pending';
  const loginMessage = loginBlocked
    ? '小游戏登录受阻\n' + state.login.message + '\n恢复取码服务后，可重新加载预览。'
    : loginPending
      ? '正在获取小游戏登录凭据…'
      : '';
  panel.textContent = state.errors.length
    ? '小游戏加载异常\n' + state.errors.slice(-5).join('\n') + (loginMessage ? '\n\n' + loginMessage : '')
    : loginMessage ||
      (state.diagnostics.length
        ? '小游戏运行日志\n' + state.diagnostics.slice(-5).join('\n')
        : state.phase === 'loading'
          ? '正在加载小游戏…'
          : `小游戏入口已执行 · 已加载 ${state.loaded.length} 个包 · 绘制 ${state.draws} 次`);
  if (loginBlocked) panel.appendChild(reloadPreview);
  panel.hidden =
    state.draws > 0 &&
    state.errors.length === 0 &&
    state.diagnostics.length === 0 &&
    !loginBlocked &&
    !loginPending &&
    !new URLSearchParams(location.search).has('diagnostics');
}
function diagnostic(message: string) {
  if (!state.diagnostics.includes(message)) state.diagnostics.push(message.slice(0, 1500));
  if (state.diagnostics.length > 100) state.diagnostics.shift();
  update();
}
function report(error: unknown) {
  const detail =
    error instanceof Error
      ? error.stack || error.message
      : typeof error === 'string'
        ? error
        : (error as any)?.message || (error as any)?.errMsg || JSON.stringify(error);
  const message = String(detail || '')
    .split('\n')
    .filter(Boolean)
    .slice(0, 2)
    .join('：');
  if (detail && !state.errorDetails.includes(detail)) {
    state.errorDetails.push(detail.slice(0, 4000));
    if (state.errorDetails.length > 100) state.errorDetails.shift();
  }
  if (message) state.phase = 'failed';
  if (message && !state.errors.includes(message)) state.errors.push(message.slice(0, 1500));
  if (state.errors.length > 100) state.errors.shift();
  update();
}
let scriptFailures = 0;
window.addEventListener('error', event => {
  scriptFailures++;
  report(event.error || event.message);
});
window.addEventListener('unhandledrejection', event => report(event.reason));
installTrafficPanel();
const requests = new RequestLog();
void boot().catch(error => {
  state.phase = 'failed';
  report(error);
});

async function boot() {
  const response = await fetch(appUrl('/__wxa__/app-info.json'));
  if (!response.ok) throw new Error(`小游戏配置加载失败：HTTP ${response.status}`);
  const info = await response.json();
  const deviceStorage = await prepareDeviceSession(info);
  state.appid = info.appid;
  const config = info.wxConfig;
  const { screenWidth: width, screenHeight: height } = info.device;
  config.env.USER_DATA_PATH = location.origin + appUrl('/__wxa__/usr/') + fileSession();
  g.__wxConfig = config;
  g.__global = g;
  // Each plugin factory closes over its own environment. requirePlugin supplies
  // the caller's customEnv before the SDK evaluates the module factory.
  const pluginEnvs: Record<string, any> = {};
  g.__wxaGamePluginEnvs = pluginEnvs;
  const events = new Map<string, Array<(value: any) => void>>();
  const emit = (event: string, data: any) => {
    for (const fn of events.get(event) || []) fn(data);
  };
  const apis = new ApiRegistry(context => {
    if (!state.missingApis.includes(context.api)) state.missingApis.push(context.api);
  });
  apis.register(
    createSystemApis({ device: info.device, baseLibVersion: info.baseLibVersion, windowHeight: () => height, screenTop: () => 0 })
  );
  apis.register(
    createStorageApis(
      new MiniProgramStorage(deviceStorage || localStorage, info.deviceSession ? info.deviceSession.id + ':' + info.appid : info.appid)
    )
  );
  apis.register(createFileSystemApis());
  apis.register(
    createMiscApis(info.appid, {
      codeApiLogin: true,
      mockLogin: false,
      accountInfo: { envVersion: config.envVersion, version: String(config.appContactInfo?.user_version || '') }
    })
  );
  apis.register(
    createNetworkApis({
      transport: info.networkTransport,
      emit,
      defaultTimeout: (kind = 'request') => config.networkTimeout?.[kind] || 60000,
      onRequest: request => {
        requests.add(request);
        update();
      }
    })
  );
  apis.register(createAudioApis({ emit }));
  const loaded = new Set<string>();
  const loading = new Set<string>();
  const execute = (file: string) => {
    if (loaded.has(file) || loading.has(file)) return;
    loading.add(file);
    const before = scriptFailures;
    try {
      let code = readSync(appUrl('/' + file));
      const provider = /^__plugin__\/(wx[\da-f]{16})\/plugin\.js$/.exec(file)?.[1];
      if (provider) code = `{let pluginEnv=globalThis.__wxaGamePluginEnvs[${JSON.stringify(provider)}];\n${code}\n}`;
      runGameScript(appUrl('/' + file), gameScriptScope(code));
      if (scriptFailures > before) throw new Error(state.errors[state.errors.length - 1]);
      loaded.add(file);
      state.loaded = [...loaded];
    } finally {
      loading.delete(file);
    }
  };
  let taskSeq = 0;
  const packages: any[] = info.game.subpackages;
  const findPackage = (name: string) =>
    packages.find(pkg => [pkg.name, pkg.root, pkg.root.replace(/\/$/, '')].includes(name?.replace(/^\//, '')));
  apis.register({
    createLoadSubPackageTask: (args, { api }) => {
      const pkg = findPackage(args.moduleName || args.name);
      if (!pkg?.present) return fail(api, 'subpackage missing: ' + (args.moduleName || args.name));
      const taskId = String(++taskSeq);
      setTimeout(() => {
        try {
          // Validate execution before signalling success; the SDK's evaluate call reuses the loaded entry.
          if (pkg.entry) execute(pkg.entry);
          else loaded.add(pkg.root);
          state.loaded = [...loaded];
          emit('onLoadSubPackageTaskStateChange', { taskId, moduleName: args.moduleName, state: 'success' });
          update();
        } catch (error) {
          report(error);
          emit('onLoadSubPackageTaskStateChange', { taskId, moduleName: args.moduleName, state: 'fail', errMsg: String(error) });
        }
      }, 0);
      return ok(api, { loadTaskId: taskId });
    },
    injectSubPackages: (args, { api }) => {
      for (const name of args.subPackages || []) {
        const pkg = findPackage(name);
        if (!pkg?.present) return fail(api, 'subpackage missing: ' + name);
        if (pkg.entry) execute(pkg.entry);
      }
      return ok(api);
    },
    getPermissionBytes: () => ({}),
    getPluginPermissionBytes: () => ({}),
    getABTestConfig: () => ({}),
    enableDeviceOrientationChangeListening: () => ({}),
    listenLoadSubPackageTaskStateChange: () => ({})
  });
  let loginAttempt = 0;
  g.WeixinJSBridge = {
    invoke(api: string, args: any, callback?: (value: any) => void) {
      const attempt = api === 'login' ? ++loginAttempt : 0;
      if (attempt) {
        state.login = { status: 'pending', message: '' };
        update();
      }
      const deliver = (value: any) => {
        if (attempt && attempt === loginAttempt) {
          const succeeded = value?.errMsg === 'login:ok';
          // Only retain the status and public failure reason. Successful codes
          // belong to the business callback, never to diagnostics or reports.
          state.login = {
            status: succeeded ? 'succeeded' : 'failed',
            message: succeeded ? '' : String(value?.errMsg || 'login:fail 未获得有效登录结果').slice(0, 1000)
          };
          window.dispatchEvent(new CustomEvent('wxa:login-state', { detail: { ...state.login } }));
          update();
        }
        callback?.(value);
      };
      const result = apis.invoke(api, args, { api, from: 'service', webviewId: 0 });
      if (result instanceof Promise) result.then(deliver);
      else deliver(result);
    },
    on(event: string, callback: (data: any) => void) {
      events.set(event, [...(events.get(event) || []), callback]);
    },
    addEventListener(event: string, callback: (data: any) => void) {
      this.on(event, callback);
    },
    removeEventListener(event: string, callback: (data: any) => void) {
      events.set(
        event,
        (events.get(event) || []).filter(fn => fn !== callback)
      );
    },
    publish() {},
    subscribe() {},
    addSubscribeListener() {},
    removeSubscribeListener() {}
  };
  let canvasSeq = 0;
  function Canvas(screen = false) {
    screen ||= canvasSeq === 0;
    canvasSeq++;
    const canvas = nativeCreateElement('canvas');
    canvas.width = width;
    canvas.height = height;
    if (screen) {
      canvas.id = 'game-canvas';
      canvas.style.cssText = 'display:block;width:100%;height:100%;object-fit:contain;position:absolute;inset:0';
      nativeBody.prepend(canvas);
      const bounds = canvas.getBoundingClientRect.bind(canvas);
      const capturePointer = canvas.setPointerCapture.bind(canvas);
      const touches = new Map<number, any>();
      canvas.style.touchAction = 'none';
      for (const type of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel'])
        canvas.addEventListener(type, event => {
          const rect = bounds();
          const scale = Math.min(rect.width / width, rect.height / height);
          const x = (event.clientX - rect.left - (rect.width - width * scale) / 2) / scale;
          const y = (event.clientY - rect.top - (rect.height - height * scale) / 2) / scale;
          if (type === 'pointerdown' && (x < 0 || y < 0 || x > width || y > height)) return;
          const touch = {
            identifier: event.pointerId,
            clientX: x,
            clientY: y,
            pageX: x,
            pageY: y,
            force: event.pressure
          };
          if (type === 'pointerdown') capturePointer(event.pointerId);
          if (type !== 'pointerdown' && !touches.has(event.pointerId)) return;
          const ended = type === 'pointerup' || type === 'pointercancel';
          if (ended) touches.delete(event.pointerId);
          else touches.set(event.pointerId, touch);
          const eventName = (
            {
              pointerdown: 'ontouchstart',
              pointermove: 'ontouchmove',
              pointerup: 'ontouchend',
              pointercancel: 'ontouchcancel'
            } as const
          )[type as 'pointerdown'];
          g.NativeGlobal.EventHandler[eventName]?.({
            touches: [...touches.values()],
            changedTouches: [touch],
            timeStamp: event.timeStamp
          });
          event.preventDefault();
        });
    }
    const getContext = canvas.getContext.bind(canvas) as any;
    const contexts = new Map<string, any>();
    canvas.getContext = ((type: string, ...args: any[]) => {
      if (contexts.has(type)) return contexts.get(type);
      const ctx = getContext(type, ...args);
      if (!ctx) return ctx;
      const proxy = new Proxy(ctx, {
        get(target, key) {
          const value = Reflect.get(target, key, target);
          if (typeof value !== 'function') return value;
          return (...params: any[]) => {
            const result = value.apply(target, params);
            if (
              screen &&
              ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawImage', 'fillRect', 'fillText'].includes(
                String(key)
              )
            ) {
              state.draws++;
              if (state.draws === 1) update();
            }
            return result;
          };
        },
        set(target, key, value) {
          return Reflect.set(target, key, value, target);
        }
      });
      contexts.set(type, proxy);
      return proxy;
    }) as any;
    return canvas;
  }
  class GameImage extends nativeImage {
    get src() {
      return super.src;
    }
    set src(value: string) {
      super.src = /^(?:data:|blob:)/.test(value)
        ? value
        : /^https?:/.test(value)
          ? value.startsWith(location.origin + '/')
            ? value
            : toServerPath(PROXY_PREFIX, value) || value
          : new URL(appUrl('/' + value.replace(/^\//, '')), location.origin).href;
    }
  }
  g.NativeGlobal = {
    Canvas: function () {
      return Canvas();
    },
    ScreenCanvas: function () {
      return Canvas(true);
    },
    Image: GameImage,
    ImageData,
    Path2D,
    WebAssembly: NativeWasm,
    requestAnimationFrame: nativeRaf,
    cancelAnimationFrame: cancelAnimationFrame.bind(window),
    performanceNow: () => performance.now() * 1000,
    setTimeout: setTimeout.bind(window),
    clearTimeout: clearTimeout.bind(window),
    setInterval: setInterval.bind(window),
    clearInterval: clearInterval.bind(window),
    EventHandler: {},
    log(text: string) {
      try {
        const row = JSON.parse(text);
        if (row.level === 'error') diagnostic(row.logs?.join(' ') || '');
      } catch {
        /* Native logging payloads can differ across SDKs. */
      }
    }
  };
  g.WeixinWorker = { __workerId__: 0 };
  g.__initHelper = 1;
  const wasmBytes = async (source: any) => {
    if (typeof source !== 'string') return source;
    const result = await nativeFetch(appUrl('/__wxa__/wasm/') + fileSession(), {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ filePath: source })
    });
    if (!result.ok) throw new Error('WASM 加载失败：' + source + ' ' + (await result.text()));
    return result.arrayBuffer();
  };
  g.WXWebAssembly = Object.create(NativeWasm);
  g.WXWebAssembly.instantiate = async (source: any, imports: any) => NativeWasm.instantiate(await wasmBytes(source), imports);
  g.WXWebAssembly.compile = async (source: any) => NativeWasm.compile(await wasmBytes(source));
  g.WeixinJSContext = {
    mainContextId: 1,
    evaluateScriptFile(_id: number, file: string, callback?: () => void) {
      execute(file.replace(/^\//, ''));
      callback?.();
      return 1;
    },
    loadLibFiles(_id: number, input: string) {
      for (const file of JSON.parse(input)) {
        if (!/^WA[\w.-]+\.js$/.test(file)) throw new Error('非法的基础库文件');
        runGameScript('/__baselib__/' + file, readSync('/__baselib__/' + file));
      }
      return 1;
    }
  };
  // Use the official game SDK's module cache, require.async and wx implementation.
  runGameScript('/__baselib__/WAGame.js', readSync('/__baselib__/WAGame.js'));
  // WAGame protects eval on native hosts; retain the browser's own evaluator for DevTools/Playwright.
  g.eval = nativeEval;
  g.WebAssembly = NativeWasm;
  if (!g.wx || typeof g.define !== 'function') throw new Error('WAGame 基础库未完成初始化');
  // The SDK exports this factory even in devtools, where load() always rejects.
  // Imported games guard it by existence before preloading WeCare/game-circle
  // pages. Do not advertise a native host capability that the runner cannot run.
  delete g.wx.createPageManager;
  if (typeof g.wx.canIUse === 'function') {
    const canIUse = g.wx.canIUse;
    g.wx.canIUse = (name: string) => (/^createPageManager(?:\.|$)/.test(String(name)) ? false : canIUse.call(g.wx, name));
  }
  g.GameGlobal = g.__wxaGameGlobal = createGameGlobal(g);
  installTransportFallbacks(g.wx, {
    mode: info.networkTransport,
    onSocketTraffic: detail => apis.invoke('reportSocketTraffic', detail, { api: 'reportSocketTraffic', from: 'service', webviewId: 0 }),
    global: g,
    onFallback: attempt =>
      apis.invoke('reportTransportFallback', attempt, { api: 'reportTransportFallback', from: 'service', webviewId: 0 })
  });
  g.wx.onError?.(report);
  hookConsole(['error'], (_level, args) =>
    diagnostic(
      args.map(value => (value instanceof Error ? value.stack : typeof value === 'string' ? value : JSON.stringify(value))).join(' ')
    )
  );
  state.phase = 'loading';
  if (g.getCloudSDKGlobalVar) runGameScript('/__baselib__/WACloud.js', readSync('/__baselib__/WACloud.js'));
  for (const plugin of info.game.plugins)
    if (plugin.cached) {
      pluginEnvs[plugin.provider] = {
        customEnv: {},
        // Native WeChat hosts supply this callback to their plugins. Keep a
        // bounded, device-local trace; this does not upload to WeChat telemetry.
        reportKeyValue(data: { key?: unknown; value?: unknown; immediately?: boolean }) {
          state.pluginReports.push({
            provider: plugin.provider,
            key: String(data?.key ?? '').slice(0, 64),
            value: String(data?.value ?? '').slice(0, 4096),
            immediately: data?.immediately === true,
            destination: 'runner-local',
            timestamp: Date.now()
          });
          if (state.pluginReports.length > 100) state.pluginReports.shift();
        }
      };
      execute('__plugin__/' + plugin.provider + '/plugin.js');
    }
  g.requirePlugin = (alias: string, options?: { customEnv?: Record<string, unknown> }) => {
    const plugin = info.game.plugins.find((item: any) => item.alias === alias.split('/')[0]);
    if (!plugin?.cached) throw new Error(`小游戏插件缺失：${alias}`);
    Object.assign(pluginEnvs[plugin.provider].customEnv, options?.customEnv);
    const suffix = alias.includes('/') ? '/' + alias.split('/').slice(1).join('/') : '';
    return g.require('__plugin__/' + plugin.provider + suffix);
  };
  execute(info.game.entry);
  state.entryExecuted = true;
  state.phase = state.errors.length ? 'failed' : 'entry-executed';
  update();
  g.__wxa_game_load__ = (name: string) => new Promise((resolve, reject) => g.wx.loadSubpackage({ name, success: resolve, fail: reject }));
}
