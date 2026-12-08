/** Local prerequisites and an optional real wx.login probe. Never returns tickets or login codes. */
import { findDeveloperTicket, readRegionData, resolveBaseLib, compareVersions } from '@open-wxa/wxa-runner-extractor';
import { developerTicketSource } from './developerTicket';
import { FindTicket, requireOk, requireUsableTicket, WechatDevClient } from './wechatDev';

export async function checkWechatEnvironment(options: {
  appid: string;
  projectPath?: string;
  baseLibVersion?: string;
  probeLogin?: boolean;
  findTicket?: FindTicket;
}) {
  const findTicket =
    options.findTicket ??
    (options.projectPath ? developerTicketSource(options.projectPath, { log: () => undefined }) : findDeveloperTicket);
  const appidValid = /^wx[\da-f]{16}$/.test(options.appid);
  let authentication: { state: 'available' | 'missing' | 'expired' | 'error'; message: string };
  try {
    const ticket = await findTicket();
    const state = !ticket ? 'missing' : ticket.expiredAt !== undefined && ticket.expiredAt <= Date.now() ? 'expired' : 'available';
    try {
      requireUsableTicket(ticket);
      authentication = { state: 'available', message: '本机有开发者票据；appid 权限仍需向微信验证' };
    } catch (error) {
      authentication = { state, message: (error as Error).message };
    }
  } catch (error) {
    authentication = { state: 'error', message: (error as Error).message };
  }
  let baseLib: { version: string | null; serviceMarketSupported: boolean; error?: string };
  try {
    const lib = resolveBaseLib({ version: options.baseLibVersion });
    baseLib = { version: lib.version, serviceMarketSupported: compareVersions(lib.version, '3.7.1') >= 0 };
  } catch (error) {
    baseLib = { version: null, serviceMarketSupported: false, error: (error as Error).message };
  }
  const login: { state: 'not-probed' | 'blocked' | 'passed' | 'failed'; message: string } = {
    state: authentication.state === 'available' && appidValid ? 'not-probed' : 'blocked',
    message: !appidValid
      ? 'appid 必须是 wx 开头的 16 位十六进制标识'
      : authentication.state !== 'available'
        ? authentication.message
        : '尚未向微信换取真实 code'
  };
  if (options.probeLogin && login.state === 'not-probed') {
    try {
      const client = new WechatDevClient(options.appid, findTicket);
      const result = requireOk(await client.postJson('wxa-dev-logic/jslogin', { scope: ['snsapi_base'] }), '微信登录失败');
      if (typeof result.code !== 'string' || !result.code) throw new Error('微信没有返回 code');
      login.state = 'passed';
      login.message = '微信已签发真实 code（不输出 code）；手机号、服务市场和插件仍需分别验证业务权限';
    } catch (error) {
      login.state = 'failed';
      login.message = (error as Error).message;
    }
  }
  return {
    appid: options.appid,
    appidValid,
    baseLib,
    regions: { districts: !!readRegionData('districts'), streets: !!readRegionData('streets') },
    authentication,
    login,
    notes: [
      '启动真实联调必须加 --devtools-login；默认 wx.login / 手机号使用 Mock',
      '手机 wxapkg 和 pagesidx 包含应用代码，不是开发者工具的登录票据',
      '手机号需要用户授权；服务市场需开通对应服务；线上插件需获得使用授权'
    ]
  };
}
