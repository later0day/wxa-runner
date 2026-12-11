import { describe, expect, it } from 'vitest';
import { createMiscApis } from '../../packages/core/src/runtime/host/api/misc';
import type { ApiHandler } from '../../packages/core/src/runtime/host/api/registry';
const call = (apis: Record<string, ApiHandler>, api: string) => apis[api]({}, { api, from: 'service', webviewId: 1 });
describe('账号环境元数据', () => {
  it('源码默认 develop；发布包和体验包使用传入环境与真实版本，不生成身份', () => {
    expect(call(createMiscApis('wx0000000000000001'), 'getAccountInfoSync')).toMatchObject({
      miniProgram: { envVersion: 'develop', version: '' }
    });
    for (const envVersion of ['release', 'trial'] as const)
      expect(
        call(createMiscApis('wx0000000000000001', { accountInfo: { envVersion, version: '2.3.4' } }), 'getAccountInfoSync')
      ).toMatchObject({ miniProgram: { appId: 'wx0000000000000001', envVersion, version: '2.3.4' } });
  });
});
