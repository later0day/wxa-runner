/** Exact remaining 13 API failures + 9 event cases, preserving each evidence layer. */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const [input = 'logs/device-failure-details-2026-12-10', output = 'reports/platform/device-failure-details-2026-12-10'] =
  process.argv.slice(2);
const records = JSON.parse(fs.readFileSync(path.join(input, 'devices.json'), 'utf8'));
const { CASES } = createRequire(import.meta.url)('../examples/device-capture/verify.js');
const reports = { 京东: 'jd', 拼多多: 'pdd', 美团: 'meituan', 小象: 'xiaoxiang' };
if (records.length !== 4 || new Set(records.map(d => d.report)).size !== 4 || records.some(d => d.failure || !d.observed?.diagnostics))
  throw Error('Four completed device observations required');
const causes = {
  location: ['MISSING_CONFIG', '缺少来源坐标及坐标系；权限标记为允许不等于存在定位值'],
  wifi: ['MISSING_CONFIG', 'startWifi 先因缺 SSID/BSSID 失败；getConnectedWifi 的 12000 是连带错误'],
  localip: ['MISSING_CONFIG', '缺少设备局域网 IP/掩码；代理出口 IP 不能代替'],
  recording: ['NATIVE_NOT_IMPLEMENTED', '运行器明确返回不支持，当前没有微信原生录屏状态适配'],
  profile: ['SDK_GATE_AND_MISSING_PROVIDER', '公共 SDK 无 TAP 被拒；原生处理器另测也缺真实资料来源'],
  risk: ['NATIVE_NOT_IMPLEMENTED', '原生风险接口明确不支持，业务 DFP 成功不替代此接口'],
  accelerometer: ['NO_SENSOR_SAMPLE', '存在浏览器传感器适配，但启动等待期间未收到硬件样本'],
  captureEvent: ['NATIVE_EVENT_SOURCE_ABSENT', '存在 SDK 监听入口，当前运行器没有系统截屏事件生产端'],
  recordingEvent: ['NATIVE_EVENT_SOURCE_ABSENT', '当前运行器没有微信系统录屏开始/停止事件生产端'],
  memoryEvent: ['NATIVE_EVENT_SOURCE_ABSENT', '当前运行器没有 iOS/Android 小程序进程内存告警生产端'],
  accelerometerEvent: ['NO_SENSOR_SAMPLE', '先注册后启动，实际观察窗口内没有加速度样本']
};
const apps = records.map(d => ({
  id: d.id,
  name: d.name,
  appid: d.appid,
  version: d.version,
  report: d.report,
  checkedAt: d.checkedAt,
  runnerReady: d.runnerReady,
  fingerprintUnchanged: d.templateHashBefore === d.templateHashAfter,
  eventObservationMs: d.observed.diagnostics.eventObservationMs,
  syntheticEventsInjected: d.observed.diagnostics.syntheticEventsInjected,
  sensorEnvironment: d.observed.diagnostics.sensorEnvironment,
  missingSources: d.observed.diagnostics.missingSources,
  wxEchoStatus: d.observed.echo?.statusCode,
  rendererEchoStatus: d.renderer?.echo?.status
}));
if (apps.some(d => d.eventObservationMs < 20000 || d.syntheticEventsInjected !== false || !d.fingerprintUnchanged))
  throw Error('Require at least 20 seconds without event injection or changing the saved fingerprint');
const rows = CASES.flatMap(([id, api, names], index) =>
  names.map(name => {
    const d = records.find(d => d.report === reports[name]);
    const r = d.observed.records,
      event = d.observed.registrations.find(r => r.api === api);
    const row = {
      app: name,
      id: d.id,
      appid: d.appid,
      version: d.version,
      api,
      category: index < 7 ? 'original-failed-api' : 'original-event',
      rootCategory: causes[id][0],
      rootCause: causes[id][1]
    };
    if (index < 7) {
      const v = r[api];
      if (!v) throw Error('Missing actual API probe: ' + api);
      Object.assign(row, { outcome: v.outcome, errMsg: v.value?.errMsg, errCode: v.value?.errCode });
      if (id === 'wifi')
        row.firstFailure = {
          api: 'startWifi',
          outcome: r.startWifi.outcome,
          errMsg: r.startWifi.value?.errMsg,
          errCode: r.startWifi.value?.errCode
        };
      if (id === 'profile') row.nativeHandlerProbe = d.observed.diagnostics.nativeProfileProvider;
    } else {
      if (!event) throw Error('Missing listener observation: ' + api);
      Object.assign(row, {
        outcome: event.outcome,
        callbacks: event.callbacks,
        invalid: event.invalid,
        eventObservationMs: d.observed.diagnostics.eventObservationMs,
        syntheticEventsInjected: false
      });
    }
    return row;
  })
);
if (rows.length !== 22) throw Error('Incorrect original case inventory');
const result = {
  checkedAt: new Date().toISOString(),
  scope:
    'Four original app/version devices using the saved reference template; diagnostic probes, not physical phone capture or all business branches',
  counts: {
    apiCases: rows.filter(r => r.category === 'original-failed-api').length,
    eventCases: rows.filter(r => r.category === 'original-event').length,
    apiFailed: rows.filter(r => r.category === 'original-failed-api' && r.outcome === 'fail').length,
    noEvent: rows.filter(r => r.category === 'original-event' && !r.callbacks).length
  },
  corrections: [
    'Older broad audit registered and immediately removed listeners; it established registration only, not a physical event observation window.',
    'Current audit registers before starting sensors, keeps live listeners for at least 20 seconds, then removes its own listeners.',
    'The native profile probe diagnoses a missing provider separately; it does not bypass the public SDK tap gate to claim public API success.',
    'Generic page E2E now waits for the new tap result, not the already-rendered preceding report.'
  ],
  apps,
  rows,
  sources: [
    'https://raw.githubusercontent.com/wechat-miniprogram/api-typings/master/types/wx/lib.wx.api.d.ts',
    'https://www.w3.org/TR/orientation-event/',
    'https://www.w3.org/TR/screen-capture/'
  ],
  realDeviceVerified: false,
  businessFullyVerified: false
};
fs.mkdirSync(output, { recursive: true });
fs.writeFileSync(path.join(output, 'details.json'), JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify(result.counts));
