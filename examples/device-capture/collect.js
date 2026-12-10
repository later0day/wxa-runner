/* Run in your own authorized mini-program on a physical phone. No network,
 * login, identity, clipboard reads, risk tokens or automatic sensor starts. */
async function collectDevice(wx, options = {}) {
  const results = {};
  const timeoutMs = options.timeoutMs || 10000;
  const ask = (api, args = {}, key = api) =>
    new Promise(resolve => {
      let settled = false;
      const finish = (status, value) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        results[key] = status === 'success' ? { status, value } : { status, error: String(value?.errMsg || value || 'failed') };
        resolve(results[key]);
      };
      const timer = setTimeout(() => finish('failed', 'timeout'), timeoutMs);
      if (typeof wx[api] !== 'function') return finish('failed', 'API unavailable');
      try {
        wx[api]({ ...args, success: value => finish('success', value), fail: error => finish('failed', error) });
      } catch (error) {
        finish('failed', error.message);
      }
    });
  for (const api of [
    'getSystemInfoSync',
    'getDeviceInfo',
    'getWindowInfo',
    'getAppBaseInfo',
    'getSystemSetting',
    'getAppAuthorizeSetting'
  ]) {
    try {
      if (typeof wx[api] !== 'function') throw new Error('API unavailable');
      results[api] = { status: 'success', value: wx[api]() };
    } catch (error) {
      results[api] = { status: 'failed', error: error.message };
    }
  }
  await Promise.all(
    ['getNetworkType', 'getBatteryInfo', 'getScreenBrightness', 'getRendererUserAgent', 'checkIsOpenAccessibility'].map(api => ask(api))
  );
  if (options.networkDetails) {
    const started = await ask('startWifi');
    if (started.status === 'success') await ask('getConnectedWifi');
    await ask('getLocalIPAddress');
    // Do not stop Wifi: this collector may be embedded in an existing app.
  }
  if (options.location) {
    for (const type of ['wgs84', 'gcj02']) await ask('getLocation', { type }, 'getLocation:' + type);
  }
  const platform = results.getDeviceInfo?.value?.platform || results.getSystemInfoSync?.value?.platform;
  return {
    kind: 'wxa-device-capture',
    schemaVersion: 1,
    capturedAt: new Date().toISOString(),
    environment: ['ios', 'android'].includes(platform) ? 'wechat-device' : 'devtools',
    results
  };
}
module.exports = { collectDevice };
