import { afterEach, describe, expect, it, vi } from 'vitest';
import { installTransportFallbacks } from '../../packages/core/src/runtime/networkTransport';
import { createNetworkApis } from '../../packages/core/src/runtime/host/api/network';

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
describe('HTTP-only transport boundaries', () => {
  it('default policy preserves original APIs and browser socket', () => {
    const native = vi.fn(),
      global = { WebSocket: native },
      wx = { connectSocket: native };
    installTransportFallbacks(wx, { global });
    expect(wx.connectSocket).toBe(native);
    expect(global.WebSocket).toBe(native);
  });
  it('legacy socket callbacks, repeated writes and close all settle without duplicate lifecycle events', async () => {
    vi.useFakeTimers();
    const wx: any = { onSocketError() {}, onSocketClose() {}, sendSocketMessage() {}, closeSocket() {}, canIUse: () => true };
    const report = vi.fn(),
      error = vi.fn(),
      close = vi.fn(),
      fail = vi.fn(),
      complete = vi.fn();
    installTransportFallbacks(wx, { mode: 'http-only', onFallback: report });
    installTransportFallbacks(wx, { mode: 'http-only', onFallback: report });
    wx.onSocketError(error);
    wx.onSocketClose(close);
    wx.connectSocket({ url: 'wss://must-not-connect.invalid', fail, complete });
    await vi.runAllTimersAsync();
    expect(fail).toHaveBeenCalledOnce();
    expect(complete).toHaveBeenCalledOnce();
    expect(error).toHaveBeenCalledOnce();
    expect(close).toHaveBeenCalledOnce();
    const write = vi.fn(),
      closed = vi.fn();
    wx.sendSocketMessage({ data: 'after close', fail: write, complete });
    wx.closeSocket({ complete: closed });
    await vi.runAllTimersAsync();
    expect(write).toHaveBeenCalledWith(expect.objectContaining({ code: 'WXA_HTTP_ONLY' }));
    expect(closed).toHaveBeenCalledOnce();
    expect(complete).toHaveBeenCalledTimes(2);
    expect(error).toHaveBeenCalledOnce();
    expect(close).toHaveBeenCalledOnce();
    expect(report).toHaveBeenCalledOnce();
    expect(wx.canIUse('SocketTask.onOpen')).toBe(false);
    expect(wx.canIUse('request')).toBe(true);
  });
  it.each([
    ['createRequestTask', 'onRequestTaskStateChange', 'requestTaskId'],
    ['createDownloadTask', 'onDownloadTaskStateChange', 'downloadTaskId'],
    ['createUploadTask', 'onUploadTaskStateChange', 'uploadTaskId']
  ])('%s rejects non-HTTP URL before fetch and completes its SDK task', async (api, event, key) => {
    vi.useFakeTimers();
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    const emit = vi.fn();
    const apis = createNetworkApis({ transport: 'http-only', emit, defaultTimeout: () => 100 });
    const result: any = apis[api]({ url: 'udp://127.0.0.1:9', filePath: 'must-not-read' }, { api, from: 'service', webviewId: 0 });
    expect(result[key]).toBeTruthy();
    await vi.runAllTimersAsync();
    expect(emit).toHaveBeenCalledWith(
      event,
      expect.objectContaining({ [key]: result[key], state: 'fail', code: 'WXA_HTTP_ONLY', fallback: 'http' })
    );
    expect(fetch).not.toHaveBeenCalled();
  });
  it.each(['createTCPSocket', 'bindUDPSocket', 'connectQUICSocket', 'createSocketTask'])('%s cannot bypass the business wrapper', api => {
    const apis = createNetworkApis({ transport: 'http-only', emit() {}, defaultTimeout: () => 0 });
    for (const alias of [
      'sendTCPSocketMessage',
      'sendUDPSocketMessage',
      'sendUDP',
      'bindUDP',
      'receiveUDPMessage',
      'setUDPSocketTTL',
      'createTCPServer',
      'listenTCPServer',
      'acceptTCPSocket'
    ]) {
      expect(apis[alias]({}, { api: alias, from: 'service', webviewId: 0 })).toMatchObject({ code: 'WXA_HTTP_ONLY', retryable: false });
    }
    expect(apis[api]({ url: 'wss://must-not-connect.invalid' }, { api, from: 'service', webviewId: 0 })).toMatchObject({
      code: 'WXA_HTTP_ONLY',
      fallback: 'http',
      retryable: false
    });
  });
});

describe('HTTP + proxied WS policy', () => {
  it('retains the SDK socket API while raw TCP/UDP/QUIC still fail and report no verified HTTP fallback', async () => {
    vi.useFakeTimers();
    const connectSocket = vi.fn(),
      wx: any = { connectSocket, canIUse: () => true };
    installTransportFallbacks(wx, { mode: 'http-ws-proxy' });
    expect(wx.connectSocket).toBe(connectSocket);
    expect(wx.canIUse('connectSocket')).toBe(true);
    for (const name of ['TCP', 'UDP', 'QUIC']) {
      expect(wx.canIUse('create' + name + 'Socket')).toBe(false);
      const error = vi.fn(),
        task = wx['create' + name + 'Socket']();
      task.onError(error);
      task.connect?.({ address: '127.0.0.1', port: 9 });
      task.send?.({ address: '127.0.0.1', port: 9, message: 'blocked' });
      await vi.runAllTimersAsync();
      expect(error).toHaveBeenCalledOnce();
      expect(error).toHaveBeenCalledWith(expect.objectContaining({ code: 'WXA_HTTP_ONLY' }));
    }
    const apis = createNetworkApis({ transport: 'http-ws-proxy', emit() {}, defaultTimeout: () => 0 });
    expect(apis.createTCPSocket({}, { api: 'createTCPSocket', from: 'service', webviewId: 0 })).toMatchObject({ code: 'WXA_HTTP_ONLY' });
  });
});
