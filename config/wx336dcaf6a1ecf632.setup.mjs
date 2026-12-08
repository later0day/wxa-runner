// 同程发布包的未登录预览配置。真实 code API 接入前，不模拟账号或登录成功。
export default {
  run(wxa) {
    // 酒店日志组装时也会获取 unionid，失败又生成 init_openid_unionid_fail 日志，形成自循环。
    // 使用业务自带的黑名单配置关闭这条重复上报；其余配置、请求和登录失败回调照常保留。
    wxa.route('GET https://quic-hotel.17u.cn/api/sub/flow/hotconfig/global', async request => {
      const response = await wxa.fetch(request.url, { method: request.method, header: request.header });
      const body = await response.json();
      if (response.ok && body.error === false && Array.isArray(body.data?.preLoadConfigs)) {
        const configs = body.data.preLoadConfigs;
        let blacklist = configs.find(item => item.cacheKey === 'XLOG_BLACK_CONFIG' && item.type === 'json');
        if (!blacklist) configs.push((blacklist = { cacheKey: 'XLOG_BLACK_CONFIG', type: 'json', data: {} }));
        blacklist.data ||= {};
        for (const type of ['lib', 'g_lib']) {
          const rule = (blacklist.data[type] ||= {});
          rule.keys = [...new Set([...(rule.keys || []), 'init_openid_unionid_fail'])];
        }
      }
      return { status: response.status, body };
    });
  }
};
