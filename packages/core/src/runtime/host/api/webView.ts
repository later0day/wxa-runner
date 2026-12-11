/**
 * web-view 组件背后的原生网页视图
 *
 * 渲染层的 web-view 组件调 insertHTMLWebView 占位，updateHTMLWebView 设置地址和位置，
 * 销毁时 removeHTMLWebView；加载进度通过渲染层的 onWebviewStartLoad / onWebviewFinishLoad
 * 告诉组件，组件据此触发 bindload。
 *
 * 网页放在所在页面渲染层里的 iframe 中，跟着页面显示、隐藏和关闭。
 * CLI 直接嵌入网页；设备模式通过独立的 H5 源和绑定代理承载。
 */

import { ApiHandler, fail, ok } from './registry';
import { h5Origin, h5Url } from '../../../platform/h5';
import { appBasePath } from '../../appUrl';

export interface WebViewApiOptions {
  /** 页面渲染层的 document，页面已关闭时为 undefined */
  deviceMode?: boolean;
  emitToService?(webviewId: number, event: string, data: unknown): void;
  documentOf(webviewId: number): Document | undefined;
  /** 派发给渲染层的原生事件（渲染层里 WeixinJSBridge.on 收到） */
  emitToWebview(webviewId: number, event: string, data: unknown): void;
}

interface Position {
  left: number;
  top: number;
  width: number;
  height: number;
}

export function createWebViewApis({ documentOf, emitToWebview, emitToService, deviceMode }: WebViewApiOptions): Record<string, ApiHandler> {
  const pending = new WeakMap<HTMLIFrameElement, () => void>();
  const loading = (frame: HTMLIFrameElement) => {
    pending.get(frame)?.();
    const doc = frame.ownerDocument;
    const notice = doc.createElement('div');
    notice.dataset.wxaWebviewStatus = 'loading';
    notice.style.cssText =
      frame.style.cssText +
      ';box-sizing:border-box;padding:24px;display:grid;place-content:center;gap:16px;text-align:center;font:15px/1.7 system-ui;color:#526078';
    const text = doc.createElement('p');
    text.textContent = '正在通过设备代理连接网页…';
    notice.append(text);
    const retry = doc.createElement('button');
    retry.textContent = '重试网页';
    retry.style.cssText = 'padding:10px;border:1px solid #bbc7da;border-radius:8px;background:#fff;color:#2455c5';
    retry.onclick = () => {
      const requested = frame.src;
      loading(frame);
      frame.src = requested;
    };
    const timer = setTimeout(() => {
      notice.dataset.wxaWebviewStatus = 'slow';
      text.textContent = '网页尚未就绪。可能是设备代理连接缓慢或浏览器阻止了网页，请查看设备流量后重试。';
      notice.append(retry);
    }, 15000);
    pending.set(frame, () => {
      clearTimeout(timer);
      notice.remove();
      pending.delete(frame);
    });
    frame.after(notice);
  };
  // 三个接口都由网页所在的渲染层调用，到那个文档里按 htmlId 找；不另存引用，页面关闭时随文档一起释放
  const find = (webviewId: number, htmlId: unknown) =>
    documentOf(webviewId)?.querySelector<HTMLIFrameElement>(`iframe[data-wxa-html-id="${Number(htmlId)}"]`) ?? null;

  const reportStart = (webviewId: number, htmlId: number, src: string) =>
    emitToWebview(webviewId, 'onWebviewStartLoad', { htmlId, src, isMainFrame: true });
  const reportFinish = (webviewId: number, htmlId: number, src: string) => emitToWebview(webviewId, 'onWebviewFinishLoad', { htmlId, src });

  const place = (frame: HTMLIFrameElement, position?: Partial<Position>) => {
    if (!position) return;
    for (const side of ['left', 'top', 'width', 'height'] as const) {
      if (typeof position[side] === 'number') frame.style[side] = `${position[side]}px`;
    }
  };

  return {
    insertHTMLWebView: (args, { api, webviewId }) => {
      const doc = documentOf(webviewId);
      if (!doc) return fail(api, 'page not found');

      const htmlId = Number(args.htmlId);
      const frame = doc.createElement('iframe');
      if (deviceMode) {
        frame.sandbox.add('allow-scripts', 'allow-same-origin');
        doc.defaultView?.addEventListener('message', event => {
          if (!event.isTrusted || event.source !== frame.contentWindow || event.origin !== h5Origin(location.origin, appBasePath())) return;
          if (event.data?.type === 'wxa-h5-bootstrap' || event.data?.type === 'wxa-h5-ready') pending.get(frame)?.();
          if (event.data?.type === 'wxa-h5-ready') {
            const src = frame.dataset.wxaLoading;
            if (src) {
              delete frame.dataset.wxaLoading;
              reportFinish(webviewId, htmlId, src);
            }
          }
          if (
            event.data?.type === 'wxa-h5-invoke' &&
            ['postMessage', 'navigateBack', 'navigateTo', 'redirectTo', 'reLaunch', 'switchTab'].includes(event.data.name)
          )
            emitToService?.(webviewId, 'onWebInvokeAppService', { name: event.data.name, arg: event.data.arg });
        });
      }
      frame.dataset.wxaHtmlId = String(htmlId);
      frame.style.cssText = 'position:fixed;z-index:2147483647;border:0;background:#fff';
      place(frame, args.position);
      frame.addEventListener('load', () => {
        // The local failure document is diagnostic UI, never a successful H5 load.
        if (frame.dataset.wxaBlocked) return;
        if (frame.dataset.wxaH5) return;
        const requested = frame.dataset.wxaLoading;
        if (requested) {
          delete frame.dataset.wxaLoading;
          reportFinish(webviewId, htmlId, requested);
          return;
        }
        // 网页里自己跳转的：同源时报告新地址；跨域读不到地址就不报，免得拿旧地址冒充
        const src = readableUrl(frame);
        if (!src || src === 'about:blank') return;
        reportStart(webviewId, htmlId, src);
        reportFinish(webviewId, htmlId, src);
      });
      doc.body.appendChild(frame);
      return ok(api);
    },

    updateHTMLWebView: (args, { api, webviewId }) => {
      const frame = find(webviewId, args.htmlId);
      if (!frame) return fail(api, 'web-view not found');
      place(frame, args.position);
      if (args.src) {
        pending.get(frame)?.();
        const src = String(args.src);
        if (deviceMode && ['http:', 'https:'].includes(new URL(src, location.href).protocol)) {
          delete frame.dataset.wxaBlocked;
          frame.removeAttribute('srcdoc');
          frame.dataset.wxaH5 = 'true';
          frame.dataset.wxaLoading = src;
          reportStart(webviewId, Number(args.htmlId), src);
          loading(frame);
          frame.src = h5Origin(location.origin, appBasePath()) + h5Url(appBasePath(), new URL(src, location.href).href);
          return ok(api);
        }
        if (deviceMode && new URL(src, location.href).origin !== location.origin) {
          frame.dataset.wxaBlocked = 'true';
          delete frame.dataset.wxaLoading;
          const message = frame.ownerDocument.createElement('main');
          message.style.cssText = 'padding:24px;font:16px/1.7 system-ui;color:#182235';
          const title = frame.ownerDocument.createElement('h2');
          title.textContent = '外部网页已阻止加载';
          const reason = frame.ownerDocument.createElement('p');
          reason.textContent =
            '当前设备无法通过绑定代理接管 web-view 网页导航，因此没有直接连接外部网站。若这是业务验证页面，请在微信客户端完成验证。';
          const target = frame.ownerDocument.createElement('p');
          target.textContent = '目标站点：' + new URL(src, location.href).hostname;
          message.append(title, reason, target);
          // No URL query, verification token, untrusted HTML, script or links.
          frame.srcdoc = '<!doctype html><meta charset="utf-8">' + message.outerHTML;
          return fail(api, '设备网络无法接管外部网页导航，已阻止加载');
        }
        delete frame.dataset.wxaBlocked;
        frame.removeAttribute('srcdoc');
        frame.dataset.wxaLoading = src;
        reportStart(webviewId, Number(args.htmlId), src);
        frame.src = src;
      }
      return ok(api);
    },

    removeHTMLWebView: (args, { api, webviewId }) => {
      const frame = find(webviewId, args.htmlId);
      if (frame) {
        pending.get(frame)?.();
        frame.remove();
      }
      return ok(api);
    }
  };
}

function readableUrl(frame: HTMLIFrameElement): string | null {
  try {
    return frame.contentWindow?.location.href ?? null;
  } catch {
    return null;
  }
}
