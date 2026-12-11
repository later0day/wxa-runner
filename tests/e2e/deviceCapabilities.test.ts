import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { e2eReady, startRunner, type Runner } from './runner';

const JS = `
const ask = (name, args={}) => new Promise(resolve => wx[name]({...args, success: r=>resolve({outcome:'success',...r}), fail:r=>resolve({outcome:'fail',...r})}));
Page({
 data: {},
 async system() {
  await ask('startWifi');
  return {sync:wx.getSystemInfoSync(), async:await ask('getSystemInfoAsync'), device:wx.getDeviceInfo(), app:wx.getAppBaseInfo(),
   permissions:wx.getAppAuthorizeSetting(), settings:wx.getSystemSetting(), network:await ask('getNetworkType'), battery:await ask('getBatteryInfo'),
   ua:await wx.getRendererUserAgent(), benchmark:await ask('getDeviceBenchmarkInfo'), accessibility:await ask('checkIsOpenAccessibility'),
   location:await ask('getLocation',{type:'gcj02'}), wifi:await ask('getConnectedWifi'), ip:await ask('getLocalIPAddress')};
 },
 async brightness(value) {await ask('setScreenBrightness',{value}); return ask('getScreenBrightness');},
 async clipboard(value) {await ask('setClipboardData',{data:value});return ask('getClipboardData');},
 wake(value) {return ask('setKeepScreenOn',{keepScreenOn:value});},
 async debug(value) {await ask('setEnableDebug',{enableDebug:value});return this.system();},
 async unsupported() {
  const rows={}; for(const api of ['getScreenRecordingState','getRiskControlFingerprint','checkIsSoterEnrolledInDevice','startSoterAuthentication','getBackgroundFetchData','setBackgroundFetchToken','getBackgroundFetchToken','getBeacons','getHCEState'])
   rows[api]=await ask(api,{checkAuthMode:'fingerPrint',requestAuthModes:['fingerPrint'],challenge:'local-test',authContent:'local-test',token:'local-test',fetchType:'pre'});
  rows.soter=await ask('checkIsSupportSoterAuthentication'); return rows;
 },
 watchNetwork() {this.net=[];this.listener=r=>this.net.push(r);wx.onNetworkStatusChange(this.listener);},
 network() {return this.net;},
 unwatchNetwork() {wx.offNetworkStatusChange(this.listener);},
 sensorStart() {
  this.samples={};
  for(const [kind,method] of [['accel','onAccelerometerChange'],['gyro','onGyroscopeChange'],['compass','onCompassChange'],['motion','onDeviceMotionChange']])
   wx[method](r=>{this.samples[kind]=r;});
  this.started=Promise.all(['startAccelerometer','startGyroscope','startCompass','startDeviceMotionListening'].map(api=>ask(api,{interval:'game'})));
 },
 sensorResults() {return this.samples;}, sensorStarted() {return this.started;},
 async sensorStop() {for(const api of ['stopAccelerometer','stopGyroscope','stopCompass','stopDeviceMotionListening'])await ask(api);this.samples={};},
 keyboardWatch(){this.keyboards=[];wx.onKeyboardHeightChange(r=>this.keyboards.push(r));}, keyboardValues(){return this.keyboards;},
 resizeWatch(){this.resizes=[];wx.onWindowResize(r=>this.resizes.push(r));}, resizeValues(){return this.resizes;},
 sensorUnavailable(){return ask('startAccelerometer');}
});`;

describe.skipIf(!e2eReady)('real SDK device capability contracts', () => {
  let runner: Runner;
  beforeAll(async () => {
    runner = await startRunner(
      {
        'app.json': {
          pages: ['pages/index/index'],
          requiredPrivateInfos: ['getLocation'],
          permission: { 'scope.userLocation': { desc: 'Local test' } }
        },
        'pages/index/index.js': JS,
        'pages/index/index.wxml': '<view>Device capabilities</view><input id="keyboard" placeholder="Test keyboard" />'
      },
      {
        baseLibVersion: '3.18.2',
        chromeArgs: ['--no-sandbox'],
        device: {
          model: 'ProfilePhone',
          system: 'Android 14',
          platform: 'android',
          screenWidth: 390,
          screenHeight: 844,
          pixelRatio: 3,
          statusBarHeight: 47,
          safeAreaBottom: 34,
          fingerprint: {
            userAgent: 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Mobile MicroMessenger/8.0.60',
            network: 'wifi',
            memorySize: 6144,
            systemInfo: {
              version: '8.0.60',
              SDKVersion: '2.10.0',
              language: 'en',
              enableDebug: false,
              fontSizeScaleFactor: 1.2,
              appName: 'WeChat',
              translateLanguage: 'en',
              microphoneEnabled: false,
              brightness: 0.23,
              batteryLevel: 62,
              isCharging: false,
              cameraAuthorized: false,
              bluetoothAuthorized: 'not determined',
              network: { signalStrength: 37, hasSystemProxy: true, weakNet: true },
              isOpenAccessibility: false,
              benchmarkLevel: 7,
              modelLevel: 2,
              location: { latitude: 31.23, longitude: 121.47, type: 'gcj02' },
              wifi: { SSID: 'Lab', BSSID: '02:00:00:00:00:01', secure: true, signalStrength: 37 },
              localIPAddress: { localip: '192.0.2.31', netmask: '255.255.255.0' }
            }
          }
        }
      }
    );
    await runner.open('/');
  });
  afterAll(async () => runner?.close());
  const call = (name: string, ...args: any[]) =>
    runner.page.evaluate(([n, a]) => window.__wxa_test_api__.callPageMethod(n, ...a), [name, args] as const) as Promise<any>;

  it('observes profile values through real SDK wrappers, including old/new permission types', async () => {
    const r = await call('system');
    expect(r.sync).toMatchObject({ model: 'ProfilePhone', platform: 'android', cameraAuthorized: false, SDKVersion: '3.18.2' });
    expect(r.async).toMatchObject({ platform: 'android', cameraAuthorized: false, SDKVersion: '3.18.2' });
    expect(r.device.platform).toBe('android');
    expect(r.permissions).toMatchObject({ cameraAuthorized: 'denied', bluetoothAuthorized: 'not determined' });
    expect(r.app).toMatchObject({ version: '8.0.60', language: 'en', SDKVersion: '3.18.2' });
    for (const value of [r.sync, r.async, r.app])
      expect(value).toMatchObject({ enableDebug: false, fontSizeScaleFactor: 1.2, appName: 'WeChat', translateLanguage: 'en' });
    expect(r.sync).toMatchObject({ batteryLevel: 62, memorySize: 6144, microphoneEnabled: false });
    expect(r.settings.microphoneEnabled).toBe(false);
    expect(r.device.memorySize).toBe(6144);
    expect(r.network).toMatchObject({ networkType: 'wifi', signalStrength: 37, hasSystemProxy: true, weakNet: true });
    expect(r.battery).toMatchObject({ level: 62, isCharging: false });
    expect(typeof r.ua === 'string' ? r.ua : r.ua.userAgent).toBe(
      'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Mobile MicroMessenger/8.0.60'
    );
    expect(r.benchmark).toMatchObject({ benchmarkLevel: 7, modelLevel: 2 });
    expect(r.accessibility).toMatchObject({ outcome: 'success', open: false });
    expect(r.location).toMatchObject({ outcome: 'success', latitude: 31.23, longitude: 121.47 });
    expect(r.wifi.wifi).toMatchObject({ SSID: 'Lab', BSSID: '02:00:00:00:00:01' });
    expect(r.ip).toMatchObject({ localip: '192.0.2.31', netmask: '255.255.255.0' });
  });
  it('keeps debug state consistent across legacy, async and dedicated app APIs', async () => {
    try {
      const r = await call('debug', true);
      for (const value of [r.sync, r.async, r.app]) expect(value.enableDebug).toBe(true);
    } finally {
      await call('debug', false);
    }
  });
  it('makes brightness get/set stateful through the SDK', async () => {
    expect(await call('brightness', 0.41)).toMatchObject({ value: 0.41 });
    expect(await call('brightness', 0)).toMatchObject({ value: 0 });
  });
  it('round trips the device clipboard through the real SDK', async () => {
    expect(await call('clipboard', '独立设备剪贴板')).toMatchObject({ outcome: 'success', data: '独立设备剪贴板' });
  });
  it('reports missing screen wake-lock capability through the SDK fail callback', async () => {
    await runner.page.evaluate(() => Object.defineProperty(navigator, 'wakeLock', { value: undefined, configurable: true }));
    expect(await call('wake', true)).toMatchObject({ outcome: 'fail', errMsg: expect.stringContaining('wake lock unavailable') });
    expect(await call('wake', false)).toMatchObject({ outcome: 'success' });
  });
  it('delivers unsupported fail callbacks, never empty biometric or risk success', async () => {
    const rows = await call('unsupported');
    for (const api of [
      'getRiskControlFingerprint',
      'checkIsSoterEnrolledInDevice',
      'startSoterAuthentication',
      'getBackgroundFetchData',
      'setBackgroundFetchToken',
      'getBackgroundFetchToken',
      'getBeacons',
      'getHCEState'
    ])
      expect(rows[api], api).toMatchObject({ outcome: 'fail', errMsg: expect.stringContaining(':fail') });
    expect(rows.getScreenRecordingState).toMatchObject({ outcome: 'success', state: 'off' });
    expect(rows.soter.supportMode).toEqual([]);
  });
  it('delivers real browser offline/online events and respects off()', async () => {
    await call('watchNetwork');
    await runner.page.context().setOffline(true);
    await runner.page.waitForFunction(() => (window as any).__wxaHost.serviceWindow().getCurrentPages()[0].net?.length > 0);
    expect(await call('network')).toContainEqual(expect.objectContaining({ networkType: 'none', isConnected: false }));
    await runner.page.context().setOffline(false);
    await runner.page.waitForFunction(() => (window as any).__wxaHost.serviceWindow().getCurrentPages()[0].net?.length > 1);
    expect(await call('network')).toContainEqual(expect.objectContaining({ networkType: 'wifi', isConnected: true }));
    await call('unwatchNetwork');
  });
  it('bridges controlled browser sensor events through the native bridge and SDK, then stops delivery', async () => {
    await call('sensorStart');
    const send = () =>
      runner.page.evaluate(() => {
        window.dispatchEvent(
          new DeviceMotionEvent('devicemotion', {
            accelerationIncludingGravity: { x: 9.80665, y: 0, z: 0 },
            rotationRate: { alpha: 90, beta: 180, gamma: 0 }
          })
        );
        window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: 90, beta: 2, gamma: 3, absolute: true }));
      });
    await send();
    const started = await call('sensorStarted');
    expect(started.every((r: any) => r.outcome === 'success')).toBe(true);
    const samples = await call('sensorResults');
    expect(samples.accel).toMatchObject({ x: 1, y: 0, z: 0 });
    expect(samples.gyro).toMatchObject({ x: Math.PI, y: 0, z: Math.PI / 2 });
    expect(samples.compass).toMatchObject({ direction: 270 });
    expect(samples.motion).toMatchObject({ alpha: 90, beta: 2, gamma: 3 });
    await call('sensorStop');
    await send();
    expect(await call('sensorResults')).toEqual({});
  });
  it('fails unavailable physical sampling after a bounded wait', async () => {
    expect(await call('sensorUnavailable')).toMatchObject({ outcome: 'fail', errMsg: expect.stringContaining('no sensor samples') });
  });
  it('emits physical keyboard height zero on real input focus', async () => {
    await call('keyboardWatch');
    const frame = runner.page.frames().find(f => f.name().startsWith('wxa-webview'))!;
    await frame.locator('input').last().focus();
    await runner.page.waitForTimeout(50);
    expect(await call('keyboardValues')).toContainEqual({ height: 0 });
  });
  it('delivers a controlled device viewport change through the SDK onWindowResize event', async () => {
    await call('resizeWatch');
    const frame = runner.page.frames().find(f => f.name().startsWith('wxa-webview'))!;
    try {
      await runner.page.evaluate(() => {
        (window as any).__wxaHost.device.screenWidth = 400;
      });
      await frame.evaluate(() => window.dispatchEvent(new Event('resize')));
      // The official SDK batches resize callbacks on a 16 ms timer.
      await runner.page.waitForTimeout(50);
      expect(await call('resizeValues')).toContainEqual(expect.objectContaining({ size: expect.objectContaining({ windowWidth: 400 }) }));
    } finally {
      await runner.page.evaluate(() => {
        (window as any).__wxaHost.device.screenWidth = 390;
      });
    }
  });
});
