import { labelInlineScriptSources } from '../runtime/scriptSource';

/** Separate-origin, fail-closed HTML transport for device web-view documents. */
export function h5Origin(previewOrigin: string, prefix: string) {
  const url = new URL(previewOrigin);
  const lease = /\/session\/([a-f\d-]+)/.exec(prefix)?.[1]?.replaceAll('-', '');
  if (!lease) throw Error('H5 lease missing');
  url.hostname = url.hostname.replace('wxa-', 'wxa-h5-').replace('.localhost', '.' + lease + '.localhost');
  return url.origin;
}
export function h5Url(prefix: string, target: string, integrity = false) {
  const url = new URL(target);
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) throw Error('Invalid H5 URL');
  return (
    prefix + (integrity ? '/__h5_sri__/' : '/__h5__/') + url.protocol.slice(0, -1) + '/' + url.host + url.pathname + url.search + url.hash
  );
}
export function h5Runtime(prefix: string, target: string, userAgent = '') {
  return `(${installH5.toString()})(${JSON.stringify(prefix)},${JSON.stringify(target)},${JSON.stringify(userAgent)})`;
}
function installH5(prefix: string, original: string, userAgent: string) {
  const key = prefix + '/__h5__/';
  const localOrigin = location.origin;
  const originalURL = new URL(original);
  if (userAgent) Object.defineProperty(navigator, 'userAgent', { configurable: true, get: () => userAgent });
  (window as any).__wxjs_environment = 'miniprogram';
  history.replaceState(history.state, '', originalURL.pathname + originalURL.search + originalURL.hash);
  const urlOf = (value: string, integrity = false) => {
    const url = new URL(value, originalURL);
    if (['data:', 'blob:', 'about:'].includes(url.protocol)) return url.href;
    if (url.origin === localOrigin) {
      if (url.pathname.startsWith(key) || url.pathname.startsWith(prefix + '/__h5_sri__/')) return url.href;
      url.host = originalURL.host;
      url.port = originalURL.port;
      url.protocol = originalURL.protocol;
    }
    if (!['http:', 'https:'].includes(url.protocol)) throw Error('H5 non-HTTP transport unavailable');
    return (
      localOrigin +
      (integrity ? prefix + '/__h5_sri__/' : key) +
      url.protocol.slice(0, -1) +
      '/' +
      url.host +
      url.pathname +
      url.search +
      url.hash
    );
  };
  const cssUrls = (value: string) =>
    value.replace(/url\(\s*(['"]?)(.*?)\1\s*\)/gi, (_all, _quote, url) => 'url("' + urlOf(url).replaceAll('"', '%22') + '")');
  const setProperty = CSSStyleDeclaration.prototype.setProperty;
  CSSStyleDeclaration.prototype.setProperty = function (name, value, priority) {
    return setProperty.call(this, name, cssUrls(String(value)), priority);
  };
  for (const name of ['background', 'backgroundImage', 'maskImage', 'borderImageSource', 'listStyleImage']) {
    const descriptor = Object.getOwnPropertyDescriptor(CSSStyleDeclaration.prototype, name);
    if (descriptor?.set)
      Object.defineProperty(CSSStyleDeclaration.prototype, name, {
        ...descriptor,
        set(value) {
          descriptor.set!.call(this, cssUrls(String(value)));
        }
      });
  }
  const nativeFetch = window.fetch.bind(window);
  window.fetch = (input, init) => {
    if (input instanceof Request) return nativeFetch(new Request(urlOf(input.url), input), init);
    return nativeFetch(urlOf(String(input)), init);
  };
  const open = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (method: string, url: string | URL, ...args: any[]) {
    return (open as any).call(this, method, urlOf(String(url)), ...args);
  };
  const beacon = navigator.sendBeacon.bind(navigator);
  navigator.sendBeacon = (url, data) => beacon(urlOf(String(url)), data);
  for (const [type, names] of [
    [HTMLScriptElement, ['src']],
    [HTMLImageElement, ['src', 'srcset']],
    [HTMLLinkElement, ['href']],
    [HTMLMediaElement, ['src']],
    [HTMLSourceElement, ['src', 'srcset']],
    [HTMLIFrameElement, ['src']]
  ] as const) {
    for (const name of names) {
      const descriptor = Object.getOwnPropertyDescriptor(type.prototype, name);
      if (!descriptor?.set) continue;
      Object.defineProperty(type.prototype, name, {
        ...descriptor,
        get() {
          const value = descriptor.get?.call(this);
          if (typeof value !== 'string') return value;
          try {
            const url = new URL(value, localOrigin);
            const match = /^\/__devices__\/[^/]+\/session\/[^/]+\/__h5(?:_sri)?__\/(https?)\/([^/]+)(\/.*)?$/.exec(url.pathname);
            return url.origin === localOrigin && match ? match[1] + '://' + match[2] + (match[3] || '/') + url.search + url.hash : value;
          } catch {
            return value;
          }
        },
        set(value) {
          const rewritten =
            name === 'srcset'
              ? String(value)
                  .split(',')
                  .map(part => {
                    const [url, ...rest] = part.trim().split(/\s+/);
                    return [urlOf(url), ...rest].join(' ');
                  })
                  .join(',')
              : urlOf(String(value), type === HTMLScriptElement && !!(this as HTMLScriptElement).integrity);
          descriptor.set!.call(this, rewritten);
        }
      });
    }
  }
  const integrityDescriptor = Object.getOwnPropertyDescriptor(HTMLScriptElement.prototype, 'integrity')!;
  if (integrityDescriptor?.set)
    Object.defineProperty(HTMLScriptElement.prototype, 'integrity', {
      ...integrityDescriptor,
      set(value) {
        integrityDescriptor.set!.call(this, value);
        if (value && this.src) this.src = this.src.replace('/__h5__/', '/__h5_sri__/');
      }
    });
  const setAttribute = Element.prototype.setAttribute;
  Element.prototype.setAttribute = function (name, value) {
    if (name.toLowerCase() === 'style') value = cssUrls(String(value));
    if (['src', 'href', 'action', 'poster'].includes(name.toLowerCase()) && !String(value).startsWith('#')) value = urlOf(String(value));
    const result = setAttribute.call(this, name, value);
    if (this instanceof HTMLScriptElement && name.toLowerCase() === 'integrity' && value && this.src)
      this.src = this.src.replace('/__h5__/', '/__h5_sri__/');
    return result;
  };
  // CSP prohibits unproxied connections, frames, workers and forms, including
  // APIs not handled above. Never report unsupported WeChat native calls as OK.
  const notify = (name: string, arg: unknown) => parent.postMessage({ type: 'wxa-h5-invoke', name, arg }, '*');
  {
    // Install before parser-blocking/deferred vendor scripts. Waiting for
    // DOMContentLoaded leaves the screen blank while those scripts stall.
    parent.postMessage({ type: 'wxa-h5-bootstrap' }, '*');
    // An empty SPA root is not a rendered business screen. Keep a visible
    // transport status while its asynchronous scripts are loading.
    const status = document.createElement('div');
    status.textContent = '网页正在通过设备代理加载…';
    status.dataset.wxaH5Status = 'loading';
    status.style.cssText =
      'position:fixed;inset:0;display:grid;place-items:center;padding:24px;background:#fff;color:#526078;font:15px/1.7 system-ui;z-index:2147483647;text-align:center';
    document.documentElement.append(status);
    const hasContent = () => {
      const root = document.getElementById('main') || document.body;
      if (!root) return false;
      return [root, ...root.querySelectorAll('*')].some(node => {
        if (node === status || status.contains(node) || ['SCRIPT', 'STYLE', 'LINK', 'META'].includes(node.tagName)) return false;
        const rect = node.getBoundingClientRect();
        if (
          rect.width <= 1 ||
          rect.height <= 1 ||
          rect.bottom <= 0 ||
          rect.right <= 0 ||
          rect.top >= innerHeight ||
          rect.left >= innerWidth
        )
          return false;
        for (let parent: Element | null = node; parent; parent = parent.parentElement) {
          const style = getComputedStyle(parent);
          if (style.display === 'none' || style.visibility !== 'visible' || Number(style.opacity) === 0) return false;
        }
        const text = [...node.childNodes].some(child => child.nodeType === Node.TEXT_NODE && child.textContent?.trim());
        const image = node instanceof HTMLImageElement && node.complete && node.naturalWidth > 0;
        return text || image || ['CANVAS', 'svg', 'INPUT', 'BUTTON', 'VIDEO'].includes(node.tagName);
      });
    };
    const slow = setTimeout(() => {
      status.textContent = '网页仍在加载，请检查设备代理和网络流量。';
      status.dataset.wxaH5Status = 'slow';
    }, 15000);
    window.addEventListener(
      'error',
      event => {
        if (event.target instanceof HTMLScriptElement || event.target instanceof HTMLLinkElement) {
          status.textContent = '网页资源加载失败，请查看设备网络流量后重试。';
          status.dataset.wxaH5Status = 'failed';
          clearTimeout(slow);
        }
      },
      true
    );
    const check = () => {
      if (hasContent()) {
        status.remove();
        observer.disconnect();
        clearTimeout(slow);
        clearInterval(timer);
      }
    };
    const observer = new MutationObserver(check);
    observer.observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true });
    const timer = setInterval(check, 500);
    check();
    document.addEventListener('DOMContentLoaded', () => parent.postMessage({ type: 'wxa-h5-ready' }, '*'), { once: true });
  }
  (window as any).WeixinJSBridge = {
    invoke(name: string, args: any, callback?: (value: unknown) => void) {
      if (
        name === 'invokeMiniProgramAPI' &&
        ['postMessage', 'navigateBack', 'navigateTo', 'redirectTo', 'reLaunch', 'switchTab'].includes(args?.name)
      ) {
        notify(args.name, args.arg);
        callback?.({ errMsg: name + ':ok' });
      } else callback?.({ errMsg: name + ':fail native capability unavailable' });
    },
    on() {}
  };
  (window as any).wx = {
    miniProgram: {
      postMessage: (args: any) => notify('postMessage', args?.data),
      navigateBack: (args: any = {}) => notify('navigateBack', { delta: args.delta || 1 }),
      getEnv: (callback: any) => callback({ miniprogram: true })
    }
  };
  for (const name of ['navigateTo', 'redirectTo', 'reLaunch', 'switchTab'])
    (window as any).wx.miniProgram[name] = (args: unknown) => notify(name, args);
  queueMicrotask(() => document.dispatchEvent(new Event('WeixinJSBridgeReady')));
  document.addEventListener(
    'click',
    event => {
      const anchor = (event.target as Element)?.closest?.('a[href]') as HTMLAnchorElement | null;
      if (anchor) {
        event.preventDefault();
        location.href = urlOf(anchor.getAttribute('href')!);
      }
    },
    true
  );
  document.addEventListener(
    'submit',
    event => {
      const form = event.target as HTMLFormElement;
      form.action = urlOf(form.getAttribute('action') || original);
    },
    true
  );
}

export function rewriteH5(text: string, mime: string, target: string, prefix: string, userAgent = '') {
  const rewrite = (value: string, integrity = false) => {
    if (!value || /^(?:data:|blob:|#)/i.test(value)) return value;
    try {
      return h5Url(prefix, new URL(value.replaceAll('&amp;', '&'), target).href, integrity);
    } catch {
      return '';
    }
  };
  const css = (value: string) =>
    value.replace(/url\(\s*(['"]?)(.*?)\1\s*\)/gi, (_all, _quote, url) => 'url("' + rewrite(url).replaceAll('"', '%22') + '")');
  if (/text\/css/i.test(mime)) return css(text);
  if (!/text\/html/i.test(mime)) return text;
  // Treat script/style bodies as raw text. Rewriting attribute-looking strings
  // inside vendor JavaScript changes the program and can leave an empty page.
  text = text.replace(
    /<!--[\s\S]*?-->|<script\b[^>]*>[\s\S]*?<\/script\s*>|<style\b[^>]*>[\s\S]*?<\/style\s*>|<(?:"[^"]*"|'[^']*'|[^'">])*>/gi,
    tag => {
      if (tag.startsWith('<!--')) return tag;
      if (/^<base\b/i.test(tag) || /^<meta\b[^>]*http-equiv\s*=\s*['"]?(?:refresh|content-security-policy)/i.test(tag)) return '';
      const end = tag.indexOf('>') + 1;
      const head = tag
        .slice(0, end)
        .replace(
          /\b(src|href|action|poster)\s*=\s*(["'])(.*?)\2/gi,
          (_all, key, quote, value) =>
            key +
            '=' +
            quote +
            rewrite(value, /^<script\b/i.test(tag) && /\bintegrity\s*=/i.test(tag)).replaceAll(quote, quote === '"' ? '&quot;' : '&#39;') +
            quote
        );
      const body = tag.slice(end);
      return head + (/^<style\b/i.test(tag) ? css(body) : body);
    }
  );
  const injection = '<script>' + h5Runtime(prefix, target, userAgent).replace(/<\/script/gi, '<\\/script') + '</script>';
  const clean = new URL(target);
  clean.search = clean.hash = '';
  return labelInlineScriptSources(
    /<head\b[^>]*>/i.test(text) ? text.replace(/<head\b[^>]*>/i, match => match + injection) : injection + text,
    clean.href
  );
}
