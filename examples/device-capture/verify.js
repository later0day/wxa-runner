/* One contract for a physical WeChat client, devtools and wxa-runner.
 * Reports contain structural evidence, never credentials or raw measurements. */
const { collectDevice } = require('./collect');
const STATUSES = ['PASS', 'FAIL', 'BLOCKED', 'UNSUPPORTED', 'NOT_TRIGGERED'];
const CASES = [
  ['location', 'getLocation', ['京东', '拼多多', '小象']],
  ['wifi', 'getConnectedWifi', ['京东', '美团']],
  ['localip', 'getLocalIPAddress', ['拼多多', '美团']],
  ['recording', 'getScreenRecordingState', ['拼多多', '小象']],
  ['profile', 'getUserProfile', ['京东', '拼多多']],
  ['risk', 'getRiskControlFingerprint', ['美团']],
  ['accelerometer', 'startAccelerometer', ['小象']],
  ['captureEvent', 'onUserCaptureScreen', ['拼多多', '美团', '小象']],
  ['recordingEvent', 'onScreenRecordingStateChanged', ['拼多多', '美团', '小象']],
  ['memoryEvent', 'onMemoryWarning', ['京东', '拼多多']],
  ['accelerometerEvent', 'onAccelerometerChange', ['小象']]
];
function failure(error) {
  const text = String(error?.errMsg || error?.message || error || '');
  if (/unavailable|not supported|not support|unsupported/i.test(text)) return 'UNSUPPORTED';
  if (
    /not configured|not initialized|permission|authoriz|denied|user deny|scope|session|expired|TAP gesture|frequen|rate limit/i.test(text)
  )
    return 'BLOCKED';
  return 'FAIL';
}
function ip(value) {
  if (typeof value !== 'string') return false;
  const v4 = s => /^(\d{1,3}\.){3}\d{1,3}$/.test(s) && s.split('.').every(n => Number(n) <= 255 && String(Number(n)) === n);
  if (v4(value)) return true;
  let text = value;
  if (text.includes('.')) {
    const at = text.lastIndexOf(':');
    if (at < 0 || !v4(text.slice(at + 1))) return false;
    text = text.slice(0, at) + ':0:0';
  }
  if (!/^[\da-f:]+$/i.test(text) || text.includes(':::') || text.split('::').length > 2) return false;
  if (!text.includes('::') && (text.startsWith(':') || text.endsWith(':'))) return false;
  const groups = text.split(':').filter(Boolean);
  if (!groups.every(n => n.length <= 4)) return false;
  return text.includes('::') ? groups.length < 8 : groups.length === 8;
}
function netmask(value) {
  return (
    typeof value === 'string' &&
    /^(\d{1,3}\.){3}\d{1,3}$/.test(value) &&
    ip(value) &&
    /^1*0*$/.test(
      value
        .split('.')
        .map(n => Number(n).toString(2).padStart(8, '0'))
        .join('')
    )
  );
}
function createVerification(wx, options = {}) {
  const state = Object.fromEntries(CASES.map(([id, api]) => [id, { id, api, status: 'BLOCKED', reason: '尚未执行', evidence: {} }]));
  const cleanup = [];
  const auxiliary = { wechatSession: { status: 'BLOCKED', businessIdentityVerified: false } };
  let cancelWait, closing;
  let closed = false,
    started = false,
    running;
  const startedAt = new Date().toISOString();
  const env = ['runner', 'wechat-device', 'devtools', 'controlled-fixture'].includes(options.environment) ? options.environment : 'unknown';
  const set = (id, status, reason, evidence = {}) => {
    state[id] = { id, api: state[id].api, status, reason, evidence };
  };
  const ask = (api, args = {}) =>
    new Promise(resolve => {
      let settled = false;
      const done = (status, value) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve({ status, value });
      };
      const timer = setTimeout(() => done('FAIL', { message: 'timeout' }), options.timeoutMs || 10000);
      if (typeof wx[api] !== 'function') {
        done('UNSUPPORTED', {});
        return;
      }
      try {
        const promise = wx[api]({ ...args, success: v => done('PASS', v), fail: e => done(failure(e), e) });
        if (promise?.then)
          promise.then(
            v => done('PASS', v),
            e => done(failure(e), e)
          );
      } catch (e) {
        done(failure(e), {});
      }
    });
  const checked = (id, result, valid, evidence = {}) => {
    if (result.status !== 'PASS') set(id, result.status, '接口未取得可用结果', { ...evidence, responseContractValid: false });
    else {
      let matched = false;
      try {
        matched = valid(result.value) === true;
      } catch {}
      set(id, matched ? 'PASS' : 'FAIL', '检查实际返回契约', { ...evidence, responseContractValid: matched });
    }
  };
  const watch = (id, api, off, valid, complete) => {
    if (typeof wx[api] !== 'function' || typeof wx[off] !== 'function') {
      set(id, 'UNSUPPORTED', '缺少监听或取消监听接口');
      return;
    }
    let count = 0,
      invalid = 0;
    const states = new Set();
    const listener = value => {
      if (closed) return;
      if (!valid(value)) invalid++;
      else {
        count++;
        if (id === 'recordingEvent') states.add(value.state);
      }
      const passed = count > 0 && (!complete || complete(states));
      set(
        id,
        invalid ? 'FAIL' : passed ? 'PASS' : 'NOT_TRIGGERED',
        invalid ? '收到非法事件结构' : passed ? '观察到事件回调' : '仍缺少所需事件',
        { registered: true, samples: count, invalid, ...(id === 'recordingEvent' ? { states: [...states] } : {}) }
      );
    };
    try {
      wx[api](listener);
      set(id, 'NOT_TRIGGERED', '已注册，尚未观察到事件', { registered: true, samples: 0 });
      cleanup.push(() => wx[off](listener));
    } catch (e) {
      set(id, failure(e), '监听注册失败');
    }
  };
  const report = () => ({
    kind: 'wxa-device-verification',
    schemaVersion: 1,
    startedAt,
    reportedAt: new Date().toISOString(),
    environment: env,
    provenance: 'client-declared; not hardware attestation',
    checks: Object.values(state),
    auxiliary,
    applicationChecks: CASES.flatMap(([id, api, apps]) => apps.map(app => ({ app, id, api, status: state[id].status }))),
    summary: Object.fromEntries(STATUSES.map(status => [status, Object.values(state).filter(c => c.status === status).length])),
    apiContractsComplete: Object.values(state).every(c => c.status === 'PASS'),
    business: {
      identity: 'BLOCKED',
      pddOriginal46Inputs: 'BLOCKED',
      xiaoxiangSigning: 'BLOCKED',
      reason: '需要原应用、账号及服务端证据，通用探针不能代替业务验收'
    }
  });
  const close = () => {
    if (closing) return closing;
    closed = true;
    cancelWait?.();
    closing = (async () => {
      for (const remove of cleanup.splice(0)) {
        try {
          remove();
        } catch {}
      }
      if (started) {
        started = false;
        auxiliary.accelerometerCleanup = { status: (await ask('stopAccelerometer')).status };
      }
    })();
    return closing;
  };
  return {
    report,
    close,
    // Call directly as the FIRST operation in the actual bindtap handler.
    async profileFromTap() {
      const result = await ask('getUserProfile', { desc: '验证用户资料接口调用契约' });
      checked(
        'profile',
        result,
        v => !!v?.userInfo && ['nickName', 'avatarUrl'].every(k => typeof v.userInfo[k] === 'string' && v.userInfo[k].length > 0),
        {
          identityVerified: false,
          note: '资料返回不证明有效身份；头像昵称规则已调整'
        }
      );
      return report();
    },
    async nativeRisk(args, validate) {
      if (!args || typeof validate !== 'function') {
        set('risk', 'BLOCKED', '需对应接口参数及已核实的返回契约');
        return report();
      }
      const result = await ask('getRiskControlFingerprint', args);
      let valid = false;
      if (result.status === 'PASS') {
        try {
          valid = validate(result.value) === true;
        } catch {}
      }
      checked('risk', result, () => valid, { responseContractChecked: valid, serverAccepted: false });
      return report();
    },
    run() {
      if (running) return running;
      if (closed) return Promise.reject(new Error('verification closed'));
      running = (async () => {
        watch('captureEvent', 'onUserCaptureScreen', 'offUserCaptureScreen', () => true);
        watch(
          'recordingEvent',
          'onScreenRecordingStateChanged',
          'offScreenRecordingStateChanged',
          v => ['start', 'stop'].includes(v?.state),
          states => states.has('start') && states.has('stop')
        );
        watch('memoryEvent', 'onMemoryWarning', 'offMemoryWarning', () => true);
        watch(
          'accelerometerEvent',
          'onAccelerometerChange',
          'offAccelerometerChange',
          v => !!v && ['x', 'y', 'z'].every(k => Number.isFinite(v[k]))
        );
        const capture = await collectDevice(wx, {
          location: !!options.location,
          networkDetails: !!options.networkDetails,
          timeoutMs: options.timeoutMs
        });
        const fromCapture = key => {
          const row = capture.results[key];
          return row?.status === 'success' ? { status: 'PASS', value: row.value } : { status: row ? failure(row.error) : 'BLOCKED' };
        };
        if (options.location) {
          const values = ['wgs84', 'gcj02'].map(t => fromCapture('getLocation:' + t));
          const bad = values.find(v => v.status !== 'PASS');
          checked(
            'location',
            bad || { status: 'PASS', value: values.map(v => v.value) },
            rows =>
              rows.every(
                v =>
                  !!v &&
                  Number.isFinite(v.latitude) &&
                  Math.abs(v.latitude) <= 90 &&
                  Number.isFinite(v.longitude) &&
                  Math.abs(v.longitude) <= 180
              ),
            { coordinateSystems: ['wgs84', 'gcj02'], rawCoordinatesExported: false }
          );
        } else set('location', 'BLOCKED', '未选择定位采集');
        if (options.networkDetails) {
          const platform = capture.results.getDeviceInfo?.value?.platform || capture.results.getSystemInfoSync?.value?.platform;
          const wifiResult = capture.results.startWifi?.status === 'success' ? fromCapture('getConnectedWifi') : fromCapture('startWifi');
          checked(
            'wifi',
            wifiResult,
            v => {
              const w = v?.wifi;
              return (
                !!w &&
                typeof w.SSID === 'string' &&
                w.SSID.length > 0 &&
                /^([\da-f]{2}:){5}[\da-f]{2}$/i.test(w.BSSID) &&
                typeof w.secure === 'boolean' &&
                Number.isFinite(w.signalStrength) &&
                w.signalStrength >= 0 &&
                w.signalStrength <= (platform === 'ios' ? 1 : 100)
              );
            },
            { initialized: capture.results.startWifi?.status === 'success', identifiersExported: false }
          );
          checked('localip', fromCapture('getLocalIPAddress'), v => ip(v?.localip) && netmask(v?.netmask), { proxyExitIsNotLocalIP: true });
        } else {
          set('wifi', 'BLOCKED', '未选择网络详情采集');
          set('localip', 'BLOCKED', '未选择网络详情采集');
        }
        auxiliary.wechatSession = { status: (await ask('checkSession')).status, businessIdentityVerified: false };
        checked('recording', await ask('getScreenRecordingState'), v => ['on', 'off'].includes(v?.state));
        if (options.accelerometer && !closed) {
          started = true; // A timed-out acknowledgement does not prove the native start was cancelled.
          const result = await ask('startAccelerometer', { interval: 'normal' });
          checked('accelerometer', result, () => true, { samplesRequiredSeparately: true });
          if (closed && started) {
            started = false;
            await ask('stopAccelerometer');
          }
        } else set('accelerometer', 'BLOCKED', '未选择实时传感器采样');
        const ms = Math.max(0, Math.min(60000, options.observeMs ?? 20000));
        if (!closed)
          await new Promise(resolve => {
            const timer = setTimeout(resolve, ms);
            cancelWait = () => {
              clearTimeout(timer);
              resolve();
            };
          });
        await close();
        return report();
      })().catch(async error => {
        await close();
        throw error;
      });
      return running;
    }
  };
}
module.exports = { CASES, STATUSES, createVerification };
