import type { DeviceProfile } from '../../types';
import { fail, ok, type ApiHandler } from './registry';

export const DEVICE_UNSUPPORTED = 'not supported in browser runtime';
type Emit = (event: string, data: unknown) => void;
type Sensor = 'accelerometer' | 'gyroscope' | 'compass' | 'motion';

/** Per-host state. No synthetic hardware samples or authentication credentials. */
export class DeviceCapabilities {
  private readonly source: Record<string, any>;
  private brightness: number;
  private readonly cleanup: Array<() => void> = [];
  private readonly sensors = new Map<Sensor, { stop: () => void; ready: Promise<any> }>();
  private wakeLock?: { release(): Promise<void> };
  private keepScreenOn = false;
  private wakeRequest?: Promise<void>;
  private disposed = false;
  private wifiStarted = false;
  private enableDebug: boolean;
  constructor(
    private readonly options: {
      device: DeviceProfile;
      window?: Window;
      emit?: Emit;
      loadBrightness?: () => number | undefined;
      saveBrightness?: (value: number) => void;
    }
  ) {
    this.source = options.device.fingerprint?.systemInfo || {};
    this.enableDebug = this.source.enableDebug ?? false;
    const brightness = options.loadBrightness?.() ?? this.source.brightness ?? this.source.screenBrightness ?? 0.8;
    this.brightness = Number.isFinite(brightness) && brightness >= 0 && brightness <= 1 ? brightness : 0.8;
    const win = options.window;
    if (win) {
      const network = () =>
        options.emit?.('onNetworkStatusChange', { ...this.network(), isConnected: this.network().networkType !== 'none' });
      this.listen(win, 'online', network);
      this.listen(win, 'offline', network);
      const connection = (win.navigator as any).connection;
      if (connection?.addEventListener) this.listen(connection, 'change', network);
      this.listen(win, 'pagehide', () => this.dispose());
      this.listen(win.document, 'visibilitychange', () => {
        if (win.document.hidden) {
          void this.wakeLock?.release();
          this.wakeLock = undefined;
        } else if (this.keepScreenOn) void this.setWakeLock(true).catch(() => undefined);
      });
    }
  }
  private listen(target: EventTarget, name: string, listener: EventListener) {
    target.addEventListener(name, listener);
    this.cleanup.push(() => target.removeEventListener(name, listener));
  }
  network() {
    const s = this.source,
      nested = s.network || {};
    const win = this.options.window;
    const networkType =
      win?.navigator.onLine === false ? 'none' : this.options.device.fingerprint?.network || s.networkType || nested.networkType || 'wifi';
    const proxy = this.options.device.hasSystemProxy ?? s.hasSystemProxy ?? nested.hasSystemProxy ?? false;
    return {
      ...nested,
      networkType,
      signalStrength: s.signalStrength ?? nested.signalStrength ?? 100,
      hasSystemProxy: Boolean(proxy),
      weakNet: s.weakNet ?? nested.weakNet ?? false
    };
  }
  battery() {
    const s = this.source;
    const lowPower = s.isLowPowerModeEnabled ?? s.battery?.isLowPowerModeEnabled;
    return {
      level: s.batteryLevel ?? s.battery?.level ?? 100,
      isCharging: s.isCharging ?? s.battery?.isCharging ?? true,
      ...(typeof lowPower === 'boolean' ? { isLowPowerModeEnabled: lowPower } : {})
    };
  }
  debug() {
    return this.enableDebug;
  }
  private async setWakeLock(enabled: boolean) {
    if (!enabled) {
      this.keepScreenOn = false;
      await this.wakeLock?.release();
      this.wakeLock = undefined;
      return;
    }
    const wakeLock = (this.options.window?.navigator as any)?.wakeLock;
    if (!wakeLock?.request) throw new Error(DEVICE_UNSUPPORTED + ': screen wake lock unavailable');
    this.keepScreenOn = true;
    if (!this.wakeLock) {
      if (!this.wakeRequest)
        this.wakeRequest = (async () => {
          const lock = await wakeLock.request('screen');
          if (!this.keepScreenOn || this.disposed) await lock.release();
          else this.wakeLock = lock;
        })().finally(() => {
          this.wakeRequest = undefined;
        });
      try {
        await this.wakeRequest;
      } catch (error) {
        this.keepScreenOn = false;
        throw error;
      }
    }
  }
  private sensor(kind: Sensor, args: any, api: string): Promise<any> | any {
    if (args.enable === false) {
      this.sensors.get(kind)?.stop();
      return ok(api);
    }
    if (this.disposed) return fail(api, DEVICE_UNSUPPORTED + ': preview stopped');
    const running = this.sensors.get(kind);
    if (running) return running.ready.then(result => ({ ...result, errMsg: result.errMsg.replace(/^[^:]+/, api) }));
    const win = this.options.window as any;
    const orientation = kind === 'compass' || kind === 'motion';
    const Constructor = win?.[orientation ? 'DeviceOrientationEvent' : 'DeviceMotionEvent'];
    if (!Constructor) return fail(api, DEVICE_UNSUPPORTED + ': sensor unavailable');
    const interval = typeof args.interval === 'number' ? Math.max(16, args.interval) : 200;
    let finish: (value: any) => void,
      settled = false,
      last = -Infinity;
    const ready = new Promise(resolve => {
      finish = resolve;
    });
    const done = (value: any) => {
      if (!settled) {
        settled = true;
        finish(value);
      }
    };
    const eventName = orientation ? 'deviceorientation' : 'devicemotion';
    let timer: ReturnType<typeof setTimeout>;
    const stop = () => {
      clearTimeout(timer);
      win.removeEventListener(eventName, listener);
      if (this.sensors.get(kind) === entry) this.sensors.delete(kind);
      done(fail(api, DEVICE_UNSUPPORTED + ': sensor stopped'));
    };
    const listener = (event: any) => {
      let payload: Record<string, number> | undefined;
      if (kind === 'accelerometer') {
        const a = event.accelerationIncludingGravity;
        if (a && [a.x, a.y, a.z].every(Number.isFinite)) payload = { x: a.x / 9.80665, y: a.y / 9.80665, z: a.z / 9.80665 };
      } else if (kind === 'gyroscope') {
        const r = event.rotationRate,
          rad = Math.PI / 180;
        if (r && [r.alpha, r.beta, r.gamma].every(Number.isFinite)) payload = { x: r.beta * rad, y: r.gamma * rad, z: r.alpha * rad };
      } else if (kind === 'motion' && [event.alpha, event.beta, event.gamma].every(Number.isFinite)) {
        payload = { alpha: event.alpha, beta: event.beta, gamma: event.gamma };
      } else if (kind === 'compass') {
        const heading =
          event.webkitCompassHeading ?? (event.absolute === true && Number.isFinite(event.alpha) ? (360 - event.alpha) % 360 : undefined);
        if (Number.isFinite(heading)) payload = { direction: heading, accuracy: event.webkitCompassAccuracy ?? 0 };
      }
      if (!payload) return;
      clearTimeout(timer);
      done(ok(api));
      if (Date.now() - last < interval) return;
      last = Date.now();
      this.options.emit?.(
        {
          accelerometer: 'onAccelerometerChange',
          gyroscope: 'onGyroscopeChange',
          compass: 'onCompassChange',
          motion: 'onDeviceMotionChange'
        }[kind],
        payload
      );
    };
    const entry = { stop, ready };
    this.sensors.set(kind, entry);
    const start = async () => {
      if (typeof Constructor.requestPermission === 'function' && (await Constructor.requestPermission()) !== 'granted')
        throw new Error('sensor permission denied');
      if (this.disposed || this.sensors.get(kind) !== entry) return;
      win.addEventListener(eventName, listener);
      timer = setTimeout(() => {
        done(fail(api, DEVICE_UNSUPPORTED + ': no sensor samples'));
        stop();
      }, 750);
    };
    void start().catch(error => {
      done(fail(api, String(error.message || error)));
      stop();
    });
    return ready;
  }
  apis(): Record<string, ApiHandler> {
    const unsupported: ApiHandler = (_args, { api }) => fail(api, DEVICE_UNSUPPORTED);
    return {
      setEnableDebug: (args, { api }) => {
        if (typeof args.enableDebug !== 'boolean') return fail(api, 'enableDebug must be boolean');
        this.enableDebug = args.enableDebug;
        return ok(api);
      },
      getNetworkType: (_args, { api }) => ok(api, this.network()),
      getBatteryInfo: (_args, { api }) => ok(api, this.battery()),
      getBatteryInfoSync: (_args, { api }) => ok(api, this.battery()),
      getScreenBrightness: (_args, { api }) => ok(api, { value: this.brightness }),
      setScreenBrightness: (args, { api }) => {
        if (!Number.isFinite(args.value) || args.value < 0 || args.value > 1) return fail(api, 'value must be between 0 and 1');
        this.brightness = args.value;
        this.options.saveBrightness?.(args.value);
        return ok(api);
      },
      setKeepScreenOn: (args, { api }) =>
        typeof args.keepScreenOn !== 'boolean'
          ? fail(api, 'keepScreenOn must be boolean')
          : this.setWakeLock(args.keepScreenOn).then(() => ok(api)),
      getRendererUserAgent: (_args, { api }) =>
        ok(api, { userAgent: this.options.device.fingerprint?.userAgent || this.options.window?.navigator.userAgent || '' }),
      getDeviceBenchmarkInfo: (_args, { api }) =>
        ok(api, { benchmarkLevel: this.source.benchmarkLevel ?? -1, modelLevel: this.source.modelLevel ?? 0 }),
      startWifi: (_args, { api }) => {
        if (this.source.wifiEnabled === false) return fail(api, 'Wi-Fi disabled', { errCode: 12005 });
        const wifi = this.source.wifi?.wifi || this.source.wifi;
        if (!wifi?.SSID || !wifi?.BSSID) return fail(api, DEVICE_UNSUPPORTED + ': Wi-Fi details not configured', { errCode: 12001 });
        this.wifiStarted = true;
        return ok(api);
      },
      stopWifi: (_args, { api }) => {
        this.wifiStarted = false;
        return ok(api);
      },
      getConnectedWifi: (args, { api }) => {
        if (!this.wifiStarted) return fail(api, 'Wi-Fi not initialized; call startWifi first', { errCode: 12000 });
        const wifi = this.source.wifi?.wifi || this.source.wifi;
        if (this.network().networkType !== 'wifi' || !wifi?.SSID || !wifi?.BSSID)
          return fail(api, DEVICE_UNSUPPORTED + ': Wi-Fi details not configured', { errCode: 12001 });
        const partial = this.options.device.platform === 'ios' ? { SSID: wifi.SSID, BSSID: wifi.BSSID } : { SSID: wifi.SSID };
        return ok(api, { wifi: args.partialInfo === true ? partial : { ...wifi } });
      },
      getLocalIPAddress: (_args, { api }) => {
        const local = this.source.localIPAddress || this.source.localip;
        if (!local) return fail(api, DEVICE_UNSUPPORTED + ': local IP not configured');
        return ok(api, typeof local === 'string' ? { localip: local, netmask: this.source.netmask || '' } : { ...local });
      },
      checkIsOpenAccessibility: (_args, { api }) =>
        typeof this.source.isOpenAccessibility === 'boolean'
          ? ok(api, { open: this.source.isOpenAccessibility })
          : fail(api, DEVICE_UNSUPPORTED + ': accessibility state not configured'),
      getLocation: (args, { api }) => {
        const type = args.type || 'wgs84';
        if (!['wgs84', 'gcj02'].includes(type)) return fail(api, 'invalid coordinate type');
        if (
          this.source.locationEnabled === false ||
          this.source.locationAuthorized === false ||
          this.source.locationAuthorized === 'denied'
        )
          return fail(api, 'location permission denied or location disabled');
        const location = this.source.locations?.[type] || this.source.location;
        if (!location || !Number.isFinite(location.latitude) || !Number.isFinite(location.longitude))
          return fail(api, 'location not configured; configure device coordinates or setup mock');
        if (type !== (location.type || 'wgs84')) return fail(api, 'configured location coordinate system differs from requested type');
        return ok(api, { speed: 0, accuracy: 0, altitude: 0, verticalAccuracy: 0, horizontalAccuracy: 0, ...location });
      },
      enableAccelerometer: (args, { api }) => this.sensor('accelerometer', args, api),
      enableGyroscope: (args, { api }) => this.sensor('gyroscope', args, api),
      enableCompass: (args, { api }) => this.sensor('compass', args, api),
      enableDeviceMotionChangeListening: (args, { api }) => this.sensor('motion', args, api),
      getScreenRecordingState: (_args, { api }) =>
        ['on', 'off'].includes(this.source.simulatedRecordingState)
          ? ok(api, { state: this.source.simulatedRecordingState })
          : fail(api, DEVICE_UNSUPPORTED),
      // Cloud prefetch and proximity/NFC need native services, not empty success.
      getBackgroundFetchData: unsupported,
      setBackgroundFetchToken: unsupported,
      getBackgroundFetchToken: unsupported,
      getBeacons: unsupported,
      startBeaconDiscovery: unsupported,
      stopBeaconDiscovery: unsupported,
      getHCEState: unsupported,
      getRiskControlFingerprint: unsupported,
      startSoterAuthentication: unsupported,
      checkIsSoterEnrolledInDevice: unsupported,
      checkIsSupportSoterAuthentication: (_args, { api }) => ok(api, { supportMode: [] })
    };
  }
  /** Use real viewport/focus changes. Desktop physical keyboards legitimately report height 0. */
  attachViewport(
    win: Window,
    size: () => { windowWidth: number; windowHeight: number; deviceOrientation: string },
    active: () => boolean,
    webviewId?: number
  ) {
    let keyboard = -1;
    const resize = () => {
      if (!active()) return;
      this.options.emit?.('onViewDidResize', {
        size: size(),
        deviceOrientation: size().deviceOrientation,
        ...(webviewId === undefined ? {} : { changedWebviewIds: [webviewId] })
      });
      measure();
    };
    const measure = () => {
      if (!active()) return;
      const focused = win.document.activeElement;
      const input = focused?.matches('input,textarea,[contenteditable="true"]');
      const height =
        input && win.visualViewport
          ? Math.max(0, Math.round(win.innerHeight - win.visualViewport.height - win.visualViewport.offsetTop))
          : 0;
      if (height !== keyboard) {
        keyboard = height;
        this.options.emit?.('onKeyboardHeightChange', { height });
      }
    };
    const remove: Array<() => void> = [];
    const on = (target: EventTarget, event: string, listener: EventListener) => {
      target.addEventListener(event, listener);
      remove.push(() => target.removeEventListener(event, listener));
    };
    on(win, 'resize', resize);
    on(win.document, 'focusin', measure);
    on(win.document, 'focusout', measure);
    if (win.visualViewport) on(win.visualViewport, 'resize', measure);
    const detach = () => {
      remove.splice(0).forEach(fn => fn());
      const i = this.cleanup.indexOf(detach);
      if (i >= 0) this.cleanup.splice(i, 1);
    };
    on(win, 'pagehide', detach);
    this.cleanup.push(detach);
  }
  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    for (const sensor of [...this.sensors.values()]) sensor.stop();
    this.cleanup.splice(0).forEach(fn => fn());
    void this.setWakeLock(false).catch(() => undefined);
  }
}
