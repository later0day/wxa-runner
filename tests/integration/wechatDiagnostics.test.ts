import { afterEach, describe, expect, it, vi } from 'vitest';
import { checkWechatEnvironment } from '../../packages/core/src/server/wechatDiagnostics';

const appid = 'wx336dcaf6a1ecf632';
afterEach(() => vi.unstubAllGlobals());

describe('微信联调诊断', () => {
  it('缺少票据时说明原因，不向微信发送带空票据的请求', async () => {
    const network = vi.fn();
    vi.stubGlobal('fetch', network);
    const report = await checkWechatEnvironment({ appid, probeLogin: true, findTicket: () => null });
    expect(report.authentication.state).toBe('missing');
    expect(report.login.state).toBe('blocked');
    expect(report.login.message).toContain('WECHAT_DEV_TICKET');
    expect(report.regions).toEqual({ districts: true, streets: true });
    expect(network).not.toHaveBeenCalled();
  });

  it('票据过期时说明需要重新登录，不把过期票据发给微信', async () => {
    const network = vi.fn();
    vi.stubGlobal('fetch', network);
    const report = await checkWechatEnvironment({
      appid,
      probeLogin: true,
      findTicket: () => ({ newticket: 'expired-secret', expiredAt: 1 })
    });
    expect(report.authentication.state).toBe('expired');
    expect(report.login.state).toBe('blocked');
    expect(network).not.toHaveBeenCalled();
    expect(JSON.stringify(report)).not.toContain('expired-secret');
  });

  it('真实 code 探测成功后只报告状态，票据和 code 都不进入报告', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(JSON.stringify({ baseresponse: { errcode: 0 }, code: 'private-code' })))
    );
    const report = await checkWechatEnvironment({ appid, probeLogin: true, findTicket: () => ({ newticket: 'private-ticket' }) });
    expect(report.login.state).toBe('passed');
    expect(JSON.stringify(report)).not.toMatch(/private-code|private-ticket/);
  });

  it('微信拒绝 appid 权限时保留微信错误码，给出开发者权限提示', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(JSON.stringify({ baseresponse: { errcode: 85023, errmsg: 'not developer' } })))
    );
    const report = await checkWechatEnvironment({ appid, probeLogin: true, findTicket: () => ({ newticket: 'private-ticket' }) });
    expect(report.login.state).toBe('failed');
    expect(report.login.message).toContain('85023');
    expect(report.login.message).toContain('不是该小程序的开发者');
    expect(JSON.stringify(report)).not.toContain('private-ticket');
  });
});
